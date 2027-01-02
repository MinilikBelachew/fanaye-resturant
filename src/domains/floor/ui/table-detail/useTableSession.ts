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
    useUpdateTableSessionCustomerNameMutation,
    useWaiterTablesQuery,
} from "@/context/services/floorApi";
import type { FloorTableSessionSummary } from "@/domains/floor/domain/floorApi";
import {
    useTableSessionOrdersQuery,
    useSendToKitchenMutation,
} from "@/context/services/ordersApi";
import { lineTotal } from "@/domains/ordering/application/mapWaiterMenu";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { toast } from "@/lib/toast";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

export type WaiterTableDetailProps = {
    tableId: string;
    initialSessionId?: string;
};

export function useTableSession({
    tableId,
    initialSessionId,
}: WaiterTableDetailProps) {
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
    const allowMultipleSessionsPerTable = Boolean(
        branchSettings?.allowMultipleSessionsPerTable ??
            data?.allowMultipleSessionsPerTable,
    );
    const [startSession, { isLoading: starting }] =
        useStartTableSessionMutation();
    const [updateCustomerName, { isLoading: renaming }] =
        useUpdateTableSessionCustomerNameMutation();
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
    const tExtra = useTranslations("waiterExtra");
    const tCommon = useTranslations("common");
    const router = useRouter();
    const staff = useAppSelector(selectCurrentStaff);
    const [error, setError] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [receiptModalOpen, setReceiptModalOpen] = useState(false);
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
        initialSessionId ?? null,
    );
    const [sessionAction, setSessionAction] = useState<
        null | "move" | "change-waiter"
    >(null);

    const rawTable = data?.data.find(entry => entry.tableId === tableId);
    const openSessions = useMemo<FloorTableSessionSummary[]>(() => {
        if (!rawTable) return [];
        if (rawTable.sessions && rawTable.sessions.length > 0) {
            return rawTable.sessions;
        }
        if (rawTable.tableSessionId) {
            return [
                {
                    tableSessionId: rawTable.tableSessionId,
                    sessionStatus: rawTable.sessionStatus ?? "OPEN",
                    customerName: rawTable.customerName ?? null,
                    guestCount: rawTable.guestCount ?? null,
                    openedAt:
                        rawTable.visitStartedAt ?? new Date().toISOString(),
                    primaryWaiterMembershipId:
                        rawTable.primaryWaiterMembershipId ?? "",
                    waiterName: rawTable.waiterName ?? "Server",
                    mine: rawTable.mine,
                    readyItemCount: rawTable.readyItemCount,
                    cookingItemCount: rawTable.cookingItemCount,
                    delayedItemCount: rawTable.delayedItemCount,
                    itemCount: 0,
                    version: rawTable.version,
                },
            ];
        }
        return [];
    }, [rawTable]);

    const activeSession = useMemo(() => {
        if (openSessions.length === 0) return null;
        return (
            openSessions.find(s => s.tableSessionId === selectedSessionId) ??
            openSessions.find(s => s.mine) ??
            openSessions[0]
        );
    }, [openSessions, selectedSessionId]);

    const table = useMemo(() => {
        if (!rawTable) return undefined;
        if (!activeSession) return rawTable;
        return {
            ...rawTable,
            tableSessionId: activeSession.tableSessionId,
            sessionStatus: activeSession.sessionStatus,
            customerName: activeSession.customerName,
            visitStartedAt: activeSession.openedAt,
            guestCount: activeSession.guestCount,
            primaryWaiterMembershipId: activeSession.primaryWaiterMembershipId,
            waiterName: activeSession.waiterName,
            mine: activeSession.mine,
            readyItemCount: activeSession.readyItemCount,
            cookingItemCount: activeSession.cookingItemCount,
            delayedItemCount: activeSession.delayedItemCount,
            version: activeSession.version,
        };
    }, [rawTable, activeSession]);

    const sessionId = activeSession?.tableSessionId ?? "";
    const activeCustomerName = activeSession?.customerName ?? null;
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

    async function takeTable(customerName?: string) {
        setError("");
        if (!canWorkFloor) {
            const message = tWaiter("clockInBeforeTable");
            setError(message);
            toast.error(message);
            return null;
        }
        try {
            const created = await startSession({
                tableId,
                ...(customerName?.trim()
                    ? { customerName: customerName.trim() }
                    : {}),
            }).unwrap();
            setSelectedSessionId(created.tableSessionId);
            toast.success(
                created.customerName
                    ? tExtra("openedCustomerTabToast", {
                          name: created.customerName,
                      })
                    : tWaiter("tableTaken"),
            );
            return created;
        } catch (err) {
            const message = tWaiter("couldNotTakeTable");
            setError(message);
            toast.fromUnknown(err, message);
            return null;
        }
    }

    async function renameActiveSession(nextName: string): Promise<boolean> {
        const trimmed = nextName.trim();
        if (!sessionId || !trimmed) return false;
        setError("");
        try {
            await updateCustomerName({
                tableSessionId: sessionId,
                customerName: trimmed,
                expectedVersion: sessionVersion,
            }).unwrap();
            toast.success(tExtra("customerRenamedToast", { name: trimmed }));
            return true;
        } catch (err) {
            const message = tExtra("couldNotRenameCustomer");
            setError(message);
            toast.fromUnknown(err, message);
            return false;
        }
    }

    async function releaseTable() {
        if (!sessionId) return;
        setError("");
        try {
            await closeSession({
                tableSessionId: sessionId,
                expectedVersion: sessionVersion,
            }).unwrap();
            setSelectedSessionId(null);
            toast.success(tWaiter("tableClosedToast"));
            router.push("/waiter/tables");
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
        if (!sessionId) return;
        setError("");
        const runMutation = (version: number) =>
            waiterCanGenerateBill
                ? generateTableBill({
                      tableSessionId: sessionId,
                      expectedTableSessionVersion: version,
                  }).unwrap()
                : requestBill({
                      tableSessionId: sessionId,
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
        if (!sessionId || !pendingRequest) return;
        setError("");
        try {
            await cancelBillRequest({
                billRequestId: pendingRequest.billRequestId,
                tableSessionId: sessionId,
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
        allowMultipleSessionsPerTable,
        isLoading,
        isError,
        starting,
        renaming,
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
        openSessions,
        sessionId,
        activeCustomerName,
        setSelectedSessionId,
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
        renameActiveSession,
        releaseTable,
        onRequestOrGenerateBill,
        onResumeOrdering,
    };
}
export type TableSessionState = ReturnType<typeof useTableSession>;
