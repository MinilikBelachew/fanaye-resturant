import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useMemo, useState } from "react";
import { useAppSelector } from "@/context/hooks";
import {
    useCancelBillRequestMutation,
    useGenerateTableBillMutation,
    useRequestBillMutation,
    useSessionBillQuery,
} from "@/context/services/billingApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import {
    useCloseTableSessionMutation,
    useStartTableSessionMutation,
    useWaiterTablesQuery,
} from "@/context/services/floorApi";
import {
    useTableSessionOrdersQuery,
    useSendToKitchenMutation,
} from "@/context/services/ordersApi";
import { lineTotal } from "@/domains/ordering/application/mapWaiterMenu";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { toast } from "@/lib/toast";
import { useTranslations } from "next-intl";

export type WaiterTableDetailProps = { tableId: string };

export function useTableSession({ tableId }: WaiterTableDetailProps) {
    const authSession = useAppSelector(state => state.identity.session);
    const rosterMode = authSession?.waiterFloorMode === "ROSTER";
    const clockedIn = Boolean(authSession?.shiftSessionId);
    const canWorkFloor = rosterMode || clockedIn;
    const sessionWaiterCanGenerateBill = useAppSelector(
        state => state.identity.session?.waiterCanGenerateBill,
    );
    const { data: branchSettings } = useGetChefSettingsQuery(undefined, {
        pollingInterval: 30_000,
    });
    const waiterCanGenerateBill = Boolean(
        branchSettings?.waiterCanGenerateBill ?? sessionWaiterCanGenerateBill,
    );
    const polling = usePollingOptions("live");
    const { data, isLoading, isError } = useWaiterTablesQuery("all", polling);
    const [startSession, { isLoading: starting }] =
        useStartTableSessionMutation();
    const [closeSession, { isLoading: closing }] =
        useCloseTableSessionMutation();
    const [requestBill, { isLoading: requesting }] = useRequestBillMutation();
    const [generateTableBill, { isLoading: generatingBill }] =
        useGenerateTableBillMutation();
    const [cancelBillRequest, { isLoading: cancelling }] =
        useCancelBillRequestMutation();
    const [sendToKitchen, { isLoading: isSendingToKitchen }] =
        useSendToKitchenMutation();
    const tWaiter = useTranslations("waiter");
    const tCommon = useTranslations("common");
    const staff = useAppSelector(selectCurrentStaff);
    const [error, setError] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [receiptModalOpen, setReceiptModalOpen] = useState(false);
    const [sessionAction, setSessionAction] = useState<
        null | "move" | "change-waiter"
    >(null);

    const table = data?.data.find(entry => entry.tableId === tableId);
    const sessionId = table?.tableSessionId ?? "";
    const { data: orders } = useTableSessionOrdersQuery(sessionId, {
        skip: !sessionId,
        ...polling,
    });
    const { data: billing, refetch: refetchBilling } = useSessionBillQuery(
        sessionId,
        { skip: !sessionId, ...polling },
    );
    const tickets = useMemo(() => orders?.data ?? [], [orders?.data]);
    const allItemCount = useMemo(
        () => tickets.reduce((sum, order) => sum + order.items.length, 0),
        [tickets],
    );
    const chargeableItems = useMemo(
        () =>
            tickets.flatMap(order =>
                order.items.filter(
                    item =>
                        item.state !== "CANCELLED" &&
                        item.state !== "VOIDED" &&
                        item.state !== "CANNOT_PREPARE",
                ),
            ),
        [tickets],
    );
    const itemCount = chargeableItems.length;
    const sessionStatus =
        billing?.tableSession.status ?? table?.sessionStatus ?? null;
    const sessionVersion = billing?.tableSession.version ?? table?.version ?? 1;
    const bill = billing?.bill ?? null;
    const pendingRequest =
        billing?.billRequest?.status === "PENDING" ? billing.billRequest : null;

    // Running tab: exclude cancelled/voided; bill total wins once generated
    const runningTotal = useMemo(() => {
        if (bill?.total) return Number(bill.total);
        return chargeableItems.reduce(
            (sum, item) =>
                sum + lineTotal(item.unitPrice, item.quantity, item.modifiers),
            0,
        );
    }, [bill, chargeableItems]);

    const pendingKitchenCount = useMemo(() => {
        return tickets.reduce(
            (sum, order) =>
                sum + order.items.filter(i => i.state === "CONFIRMED").length,
            0,
        );
    }, [tickets]);

    async function onSendToKitchen(orderId?: string) {
        if (!sessionId) return;
        setError("");
        try {
            const res = await sendToKitchen({
                tableSessionId: sessionId,
                orderId,
            }).unwrap();
            toast.success(
                tWaiter("sentToKitchenToast"),
                res.message || tWaiter("itemsDispatched"),
            );
        } catch (err) {
            const message = tWaiter("couldNotSendKitchen");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    async function takeTable() {
        setError("");
        if (!canWorkFloor) {
            const message = tWaiter("clockInBeforeTable");
            setError(message);
            toast.error(message);
            return;
        }
        try {
            await startSession({ tableId }).unwrap();
            toast.success(tWaiter("tableTaken"));
        } catch (err) {
            const message = tWaiter("couldNotTakeTable");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    async function releaseTable() {
        if (!table?.tableSessionId) return;
        setError("");
        try {
            await closeSession({
                tableSessionId: table.tableSessionId,
                expectedVersion: sessionVersion,
            }).unwrap();
            toast.success(tWaiter("tableClosedToast"));
        } catch (err) {
            if (err && typeof err === "object" && "data" in err) {
                const code = (err as { data?: { code?: string } }).data?.code;
                if (code === "TABLE_CLOSE_BLOCKED") {
                    const message = tWaiter("finishPaymentBeforeClose");
                    setError(message);
                    toast.error(message);
                    return;
                }
            }
            const message = tWaiter("couldNotCloseTable");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    async function onRequestOrGenerateBill() {
        if (!table?.tableSessionId) return;
        const tableSessionId = table.tableSessionId;
        setError("");
        const runMutation = (version: number) =>
            waiterCanGenerateBill
                ? generateTableBill({
                      tableSessionId,
                      expectedTableSessionVersion: version,
                  }).unwrap()
                : requestBill({
                      tableSessionId,
                      expectedTableSessionVersion: version,
                  }).unwrap();
        const successTitle = waiterCanGenerateBill
            ? tWaiter("billGeneratedToast")
            : tWaiter("billRequestedToast");
        const successDesc = waiterCanGenerateBill
            ? tWaiter("collectPaymentNow")
            : tWaiter("cashierNotified");
        const failMsg = waiterCanGenerateBill
            ? tWaiter("couldNotGenerateBill")
            : tWaiter("couldNotRequestBill");

        try {
            await runMutation(sessionVersion);
            toast.success(successTitle, successDesc);
        } catch (err) {
            const status = (err as { status?: number })?.status;
            if (status === 409) {
                try {
                    const fresh = await refetchBilling().unwrap();
                    await runMutation(fresh.tableSession.version);
                    toast.success(successTitle, successDesc);
                    return;
                } catch (retryErr) {
                    setError(failMsg);
                    toast.fromUnknown(retryErr, failMsg);
                    return;
                }
            }
            setError(failMsg);
            toast.fromUnknown(err, failMsg);
        }
    }

    async function onResumeOrdering() {
        if (!table?.tableSessionId || !pendingRequest) return;
        setError("");
        try {
            await cancelBillRequest({
                billRequestId: pendingRequest.billRequestId,
                tableSessionId: table.tableSessionId,
            }).unwrap();
            toast.success(tWaiter("orderingResumed"));
        } catch (err) {
            const message = tWaiter("couldNotResumeOrdering");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    return {
        canWorkFloor,
        waiterCanGenerateBill,
        isLoading,
        isError,
        starting,
        closing,
        requesting,
        generatingBill,
        cancelling,
        isSendingToKitchen,
        tWaiter,
        tCommon,
        staff,
        error,
        menuOpen,
        setMenuOpen,
        receiptModalOpen,
        setReceiptModalOpen,
        sessionAction,
        setSessionAction,
        table,
        tickets,
        allItemCount,
        itemCount,
        sessionStatus,
        sessionVersion,
        bill,
        pendingRequest,
        runningTotal,
        pendingKitchenCount,
        onSendToKitchen,
        takeTable,
        releaseTable,
        onRequestOrGenerateBill,
        onResumeOrdering,
    };
}
export type TableSessionState = ReturnType<typeof useTableSession>;
