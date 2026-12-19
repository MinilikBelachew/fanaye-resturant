"use client";

import { useMemo, useState } from "react";
import {
    AlertTriangle,
    ArrowLeft,
    ArrowLeftRight,
    BellRing,
    CheckCircle2,
    ChefHat,
    Clock,
    MapPin,
    Plus,
    QrCode,
    Receipt,
    Tag,
    User,
    UserRoundCog,
    Users,
    UtensilsCrossed,
} from "lucide-react";
import { useAppSelector } from "@/context/hooks";
import {
    useCancelBillRequestMutation,
    useGenerateTableBillMutation,
    useRequestBillMutation,
    useSessionBillQuery,
} from "@/context/services/billingApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
import {
    useCloseTableSessionMutation,
    useStartTableSessionMutation,
    useWaiterTablesQuery,
} from "@/context/services/floorApi";
import {
    useTableSessionOrdersQuery,
    useSendToKitchenMutation,
} from "@/context/services/ordersApi";
import { tableNumber } from "@/domains/floor/application/groupFloor";
import AddOrderMenu from "@/domains/floor/ui/AddOrderMenu";
import ClaimMeatOrderButton from "@/domains/butchery/ui/ClaimMeatOrderButton";
import WaiterMarkServedButton from "@/domains/floor/ui/WaiterMarkServedButton";
import WaiterOrderItemActions from "@/domains/floor/ui/WaiterOrderItemActions";
import WaiterSessionActionsSheet from "@/domains/floor/ui/WaiterSessionActionsSheet";
import { parseServingGroup } from "@/domains/fulfillment/application/servingGroup";
import { lineTotal } from "@/domains/ordering/application/mapWaiterMenu";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { CashierReceiptModal } from "@/domains/payments/ui/CashierReceiptModal";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { TableDetailSkeleton } from "@/components/custom/molecules/Skeletons";

const ORDERABLE = new Set(["OPEN", "ACTIVE_ORDER", "ATTENTION_REQUIRED"]);
const REQUESTABLE = new Set(["OPEN", "ACTIVE_ORDER", "ATTENTION_REQUIRED"]);

function itemStateInfo(
    state: string,
    tWaiter?: (key: string) => string,
    delayed?: boolean,
) {
    if (state === "CANNOT_PREPARE") {
        return {
            label: "Cannot prepare",
            icon: <AlertTriangle className="size-3 text-destructive" />,
            badgeClass:
                "bg-destructive-soft text-destructive border-destructive-border font-bold",
        };
    }
    if (
        delayed &&
        state !== "READY" &&
        state !== "SERVED" &&
        state !== "CANCELLED" &&
        state !== "VOIDED"
    ) {
        return {
            label: `Overdue · ${state === "QUEUED" ? (tWaiter ? tWaiter("queued") : "Queued") : tWaiter ? tWaiter("cooking") : "Cooking"}`,
            icon: (
                <AlertTriangle className="size-3 text-destructive animate-pulse" />
            ),
            badgeClass:
                "bg-destructive-soft text-destructive border-destructive-border font-bold",
        };
    }
    if (state === "CONFIRMED") {
        return {
            label: tWaiter
                ? tWaiter("needsSendToKitchen")
                : "Needs send to stations",
            icon: <ChefHat className="size-3 text-amber-500 animate-pulse" />,
            badgeClass:
                "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-bold",
        };
    }
    if (state === "READY") {
        return {
            label: tWaiter ? tWaiter("readyToServe") : "Ready to serve",
            icon: (
                <BellRing className="size-3 animate-bounce text-emerald-500" />
            ),
            badgeClass:
                "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
        };
    }
    if (state === "IN_PREPARATION" || state === "COOKING") {
        return {
            label: tWaiter ? tWaiter("cooking") : "Cooking in station",
            icon: <ChefHat className="size-3 text-amber-500" />,
            badgeClass:
                "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        };
    }
    if (state === "QUEUED") {
        return {
            label: tWaiter ? tWaiter("queued") : "Queued",
            icon: <Clock className="size-3 text-sky-500" />,
            badgeClass:
                "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
        };
    }
    if (state === "SERVED") {
        return {
            label: tWaiter ? tWaiter("served") : "Served",
            icon: <CheckCircle2 className="size-3 text-slate-gray" />,
            badgeClass: "bg-secondary text-slate-gray border-hairline",
        };
    }
    return {
        label: state.replaceAll("_", " "),
        icon: <Clock className="size-3 text-slate-gray" />,
        badgeClass: "bg-secondary text-slate-gray border-hairline",
    };
}

function sessionLabel(status: string | null | undefined) {
    if (!status) return "OPEN";
    return status.replaceAll("_", " ");
}

export default function WaiterTableDetail({ tableId }: { tableId: string }) {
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
    const pollMs = useRealtimePollMs(12_000);
    const { data, isLoading, isError } = useWaiterTablesQuery("all", {
        pollingInterval: pollMs,
    });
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
        pollingInterval: pollMs,
    });
    const { data: billing, refetch: refetchBilling } = useSessionBillQuery(
        sessionId,
        {
            skip: !sessionId,
            pollingInterval: pollMs,
        },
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

    if (isLoading) {
        return <TableDetailSkeleton />;
    }

    if (isError || !table) {
        return (
            <div className="space-y-4">
                <Link
                    href="/waiter/tables"
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand hover:underline"
                >
                    <ArrowLeft className="size-4" />
                    <span>{tWaiter("backToFloor")}</span>
                </Link>
                <div className="rounded-[18px] border border-hairline bg-card p-8 text-center text-slate-gray">
                    <p className="font-semibold text-foreground">
                        {tWaiter("tableNotFound")}
                    </p>
                    <p className="mt-1 text-sm">
                        {tWaiter("tableNotFoundDesc")}
                    </p>
                </div>
            </div>
        );
    }

    const occupied = Boolean(table.tableSessionId);
    const canOrder =
        occupied &&
        table.mine &&
        canWorkFloor &&
        ORDERABLE.has(sessionStatus ?? "");
    const canRequestBill =
        occupied &&
        table.mine &&
        canWorkFloor &&
        itemCount > 0 &&
        !bill &&
        (REQUESTABLE.has(sessionStatus ?? "") ||
            (waiterCanGenerateBill && sessionStatus === "BILL_REQUESTED"));
    const canClosePaid = occupied && table.mine && sessionStatus === "PAID";
    const canCloseEmpty =
        occupied &&
        table.mine &&
        itemCount === 0 &&
        table.readyItemCount === 0 &&
        table.cookingItemCount === 0 &&
        sessionStatus !== "PAID";
    const canTransferSession =
        occupied &&
        table.mine &&
        canWorkFloor &&
        sessionStatus !== "PAID" &&
        sessionStatus !== "CLOSED";

    return (
        <div className="space-y-3 pb-14 animate-in fade-in duration-150 sm:space-y-4 sm:pb-16">
            {/* 1. TOP BREADCRUMB & CONTEXT BAR */}
            <div className="flex items-center justify-between gap-2">
                <Link
                    href="/waiter/tables"
                    className="group inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground transition-all hover:bg-secondary hover:text-foreground shadow-2xs sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-[12.5px]"
                >
                    <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                    <span className="sm:hidden">{tWaiter("backToFloor")}</span>
                    <span className="hidden sm:inline">
                        {tWaiter("backToFloorOverview")}
                    </span>
                </Link>
                <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Live Floor Terminal</span>
                </div>
            </div>

            {/* 2. TABLE HEADER — compact on phone */}
            <div className="relative overflow-hidden rounded-[16px] border border-hairline bg-card p-3 shadow-xs sm:rounded-[24px] sm:p-5">
                <div className="pointer-events-none absolute -top-12 -right-12 hidden size-56 rounded-full bg-primary-soft blur-3xl sm:block" />

                <div className="relative flex flex-col gap-2.5 sm:gap-3">
                    {/* Top row: identity left · running tab right */}
                    <div className="flex min-w-0 items-start justify-between gap-2.5 sm:gap-4">
                        <div className="flex min-w-0 items-start gap-2.5 sm:gap-4">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary-border bg-primary-soft text-[15px] font-bold text-primary shadow-xs sm:size-12 sm:rounded-2xl sm:text-lg">
                                {tableNumber(table)}
                            </div>

                            <div className="min-w-0 space-y-1 sm:space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                                    <h1 className="text-[16px] font-bold tracking-tight text-foreground sm:text-[20px]">
                                        {tCommon("table")} {tableNumber(table)}
                                    </h1>
                                    <span
                                        className={cn(
                                            "inline-flex max-w-full items-center gap-1 truncate rounded-full border px-1.5 py-0.5 text-[10px] font-semibold sm:gap-1.5 sm:px-2.5 sm:text-xs",
                                            occupied
                                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                                : "border-hairline bg-secondary text-muted-foreground",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "size-1.5 shrink-0 rounded-full sm:size-2",
                                                occupied
                                                    ? "bg-emerald-500 animate-pulse"
                                                    : "bg-slate-400",
                                            )}
                                        />
                                        <span className="truncate">
                                            {occupied
                                                ? `${tWaiter("inService")} · ${sessionLabel(sessionStatus)}`
                                                : tWaiter("available")}
                                        </span>
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground sm:gap-2 sm:text-[12.5px]">
                                    {table.locationName ? (
                                        <div className="inline-flex items-center gap-1 rounded-md bg-secondary/60 px-1.5 py-0.5 font-medium sm:gap-1.5 sm:px-2">
                                            <MapPin className="size-3 text-muted-foreground" />
                                            <span>{table.locationName}</span>
                                        </div>
                                    ) : null}

                                    {occupied && table.waiterName ? (
                                        <div className="inline-flex items-center gap-1 rounded-md bg-secondary/60 px-1.5 py-0.5 font-medium text-foreground sm:gap-1.5 sm:px-2">
                                            <User className="size-3 text-primary" />
                                            <span>
                                                {tWaiter("server")}:{" "}
                                                <strong>
                                                    {table.waiterName}
                                                </strong>
                                            </span>
                                        </div>
                                    ) : null}

                                    {table.guestCount ? (
                                        <div className="inline-flex items-center gap-1 rounded-md bg-secondary/60 px-1.5 py-0.5 font-medium sm:gap-1.5 sm:px-2">
                                            <Users className="size-3 text-muted-foreground" />
                                            <span>
                                                {table.guestCount}{" "}
                                                {tWaiter("guests")}
                                            </span>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>

                        {occupied ? (
                            <div className="shrink-0 self-start rounded-xl border border-hairline/60 bg-secondary/40 px-2.5 py-1.5 text-right shadow-2xs sm:px-3.5 sm:py-2">
                                <span className="block text-[9px] font-semibold tracking-wider text-muted-foreground uppercase sm:text-[10px]">
                                    {tWaiter("runningTab")}
                                </span>
                                <p className="text-[13px] font-bold tracking-tight text-foreground sm:text-[16px]">
                                    {formatEtb(runningTotal)}
                                </p>
                            </div>
                        ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-hairline/60 pt-2.5 sm:gap-3">
                        {pendingKitchenCount > 0 && table.mine ? (
                            <Button
                                onClick={() => onSendToKitchen()}
                                disabled={isSendingToKitchen}
                                className="h-8 gap-1.5 rounded-xl bg-amber-600 px-3 text-[12px] font-bold text-white shadow-xs animate-pulse hover:bg-amber-700 sm:h-10 sm:px-4 sm:text-[13px]"
                            >
                                <ChefHat className="size-3.5 sm:size-4" />
                                <span>
                                    {isSendingToKitchen
                                        ? tWaiter("sending")
                                        : `${tWaiter("sendToKitchen")} (${pendingKitchenCount})`}
                                </span>
                            </Button>
                        ) : null}

                        {canOrder ? (
                            <Button
                                onClick={() => setMenuOpen(true)}
                                className="h-8 gap-1.5 rounded-xl bg-primary px-3 text-[12px] font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary-deep active:scale-95 sm:h-10 sm:px-4.5 sm:text-[13px]"
                            >
                                <Plus className="size-3.5 sm:size-4" />
                                <span>{tWaiter("addOrder")}</span>
                            </Button>
                        ) : null}

                        {canOrder && table.tableSessionId ? (
                            <ClaimMeatOrderButton
                                tableSessionId={table.tableSessionId}
                            />
                        ) : null}

                        {!occupied && canWorkFloor ? (
                            <Button
                                className="h-8 rounded-xl bg-primary px-4 text-[12px] font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary-deep active:scale-95 sm:h-10 sm:px-5 sm:text-[13px]"
                                disabled={starting}
                                onClick={takeTable}
                            >
                                {starting
                                    ? tCommon("loading")
                                    : tWaiter("startSession")}
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>

            {error ? (
                <div className="rounded-[14px] border border-destructive-border bg-destructive-soft p-3.5 text-[13px] font-medium text-destructive">
                    {error}
                </div>
            ) : null}

            {occupied && !table.mine ? (
                <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 p-3 text-[12.5px] font-semibold text-amber-900 dark:text-amber-200 sm:rounded-[18px] sm:p-4 sm:text-[14px]">
                    {tWaiter("assignedWarning")}
                </div>
            ) : null}

            {/* 2.5 BILL READY BANNER (Instant Visibility for Waiter) */}
            {bill &&
            table.tableSessionId &&
            bill.status !== "PAID" &&
            bill.status !== "CLOSED" ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[20px] border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-4.5 sm:p-5 shadow-xs">
                    <div className="flex items-center gap-3.5">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                            <Receipt className="size-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                                    Bill Ready to Deliver
                                </span>
                                <span className="text-xs text-slate-gray font-mono">
                                    Bill #{bill.billNumber}
                                </span>
                            </div>
                            <p className="text-[18px] font-bold text-foreground mt-0.5">
                                {formatEtb(Number(bill.total))}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            onClick={() => setReceiptModalOpen(true)}
                            className="h-9 gap-1.5 rounded-full bg-slate-900 hover:bg-black text-white text-xs font-semibold px-4 shadow-xs"
                        >
                            <QrCode className="size-3.5 text-amber-400" />
                            <span>Show QR E-Receipt</span>
                        </Button>
                    </div>
                </div>
            ) : null}

            {/* 3. SPLIT WORKSPACE: ACTIVE ORDERS (LEFT) & TABLE SUMMARY (RIGHT) */}
            {occupied && table.mine ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-6">
                    {/* LEFT COLUMN: LIVE TICKETS (7 or 8 cols on desktop) */}
                    <div className="space-y-2.5 sm:space-y-4 md:col-span-7 lg:col-span-7 xl:col-span-8">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <h2 className="text-[13px] font-bold text-foreground sm:text-[15px]">
                                    {tWaiter("kitchenTickets")}
                                </h2>
                                <p className="text-[11px] text-muted-foreground sm:text-[12px]">
                                    {allItemCount}{" "}
                                    {allItemCount === 1
                                        ? tCommon.has("item")
                                            ? tCommon("item")
                                            : "item"
                                        : tCommon("items")}
                                </p>
                            </div>
                            {canOrder && tickets.length > 0 ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setMenuOpen(true)}
                                    className="h-8 gap-1.5 rounded-full border-hairline text-xs font-semibold hover:border-primary-border hover:text-primary transition-all"
                                >
                                    <Plus className="size-3.5 text-primary" />
                                    <span>{tWaiter("addMore")}</span>
                                </Button>
                            ) : null}
                        </div>

                        {tickets.length > 0 ? (
                            <div className="space-y-2 sm:space-y-3">
                                {tickets.map((order, orderIndex) => (
                                    <div
                                        key={order.orderId}
                                        className="overflow-hidden rounded-[12px] border border-hairline bg-card shadow-subtle sm:rounded-[16px]"
                                    >
                                        {/* Ticket Header */}
                                        <div className="flex items-center justify-between gap-2 border-b border-hairline bg-secondary/30 px-2.5 py-1.5 text-[11px] sm:px-3.5 sm:py-2 sm:text-[12.5px]">
                                            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                                                <Clock className="size-3 shrink-0 text-slate-gray sm:size-3.5" />
                                                <span className="truncate font-medium text-foreground">
                                                    {tWaiter("ticket")} #
                                                    {orderIndex + 1}
                                                </span>
                                                <span className="shrink-0 text-slate-gray">
                                                    ·{" "}
                                                    {new Date(
                                                        order.confirmedAt,
                                                    ).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </span>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                                                {order.items.some(
                                                    i =>
                                                        i.state === "CONFIRMED",
                                                ) && table.mine ? (
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            onSendToKitchen(
                                                                order.orderId,
                                                            )
                                                        }
                                                        disabled={
                                                            isSendingToKitchen
                                                        }
                                                        className="h-6 gap-1 rounded-full bg-amber-600 px-2 text-[10.5px] font-bold text-white shadow-xs hover:bg-amber-700 sm:px-2.5 sm:text-[11px]"
                                                    >
                                                        <ChefHat className="size-3" />
                                                        <span>
                                                            {tWaiter(
                                                                "sendToKitchen",
                                                            )}
                                                        </span>
                                                    </Button>
                                                ) : null}
                                                <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-slate-gray sm:px-2 sm:text-[11px]">
                                                    {order.items.length}{" "}
                                                    {tCommon("items")}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Ticket Line Items */}
                                        <div className="divide-y divide-hairline/60">
                                            {order.items.map(item => {
                                                const stateInfo = itemStateInfo(
                                                    item.state,
                                                    tWaiter,
                                                    (
                                                        item as {
                                                            delayed?: boolean;
                                                        }
                                                    ).delayed,
                                                );
                                                const {
                                                    trayLabel,
                                                    isSharedTray,
                                                    cleanInstruction,
                                                } = parseServingGroup(
                                                    item.specialInstruction,
                                                );
                                                const extras = [
                                                    item.modifiers
                                                        .map(
                                                            entry => entry.name,
                                                        )
                                                        .join(" · "),
                                                    cleanInstruction,
                                                ]
                                                    .filter(Boolean)
                                                    .join(" · ");

                                                return (
                                                    <div
                                                        key={item.orderItemId}
                                                        className="space-y-1.5 px-2.5 py-2 sm:space-y-2 sm:px-3.5 sm:py-2.5"
                                                    >
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                                    <span className="flex size-4 shrink-0 items-center justify-center rounded bg-brand-soft text-[10.5px] font-semibold text-brand sm:size-5 sm:text-[11px]">
                                                                        {
                                                                            item.quantity
                                                                        }
                                                                        ×
                                                                    </span>
                                                                    <span className="text-[13px] font-medium text-foreground sm:text-[14px]">
                                                                        {
                                                                            item.itemName
                                                                        }
                                                                    </span>
                                                                    {isSharedTray ? (
                                                                        <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/20 px-1.5 py-0.2 text-[9.5px] font-bold tracking-wider text-amber-950 uppercase dark:text-amber-200">
                                                                            🍱{" "}
                                                                            {
                                                                                trayLabel
                                                                            }
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center gap-1 rounded border border-hairline bg-secondary px-1.5 py-0.2 text-[9px] font-medium tracking-wider text-slate-gray uppercase">
                                                                            🍽️
                                                                            Separate
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] sm:gap-2 sm:text-[12px]">
                                                                    <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 font-medium text-slate-gray sm:px-2">
                                                                        {
                                                                            item.stationName
                                                                        }
                                                                    </span>

                                                                    <span
                                                                        className={cn(
                                                                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold sm:px-2.5",
                                                                            stateInfo.badgeClass,
                                                                        )}
                                                                    >
                                                                        {
                                                                            stateInfo.icon
                                                                        }
                                                                        <span>
                                                                            {
                                                                                stateInfo.label
                                                                            }
                                                                        </span>
                                                                    </span>

                                                                    {extras ? (
                                                                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-700 dark:text-amber-300 sm:px-2">
                                                                            <Tag className="size-3" />
                                                                            {
                                                                                extras
                                                                            }
                                                                        </span>
                                                                    ) : null}
                                                                </div>
                                                            </div>

                                                            <div className="flex shrink-0 flex-col items-end gap-1">
                                                                <span
                                                                    className={cn(
                                                                        "text-[12.5px] font-semibold sm:text-[14px]",
                                                                        item.state ===
                                                                            "CANNOT_PREPARE" ||
                                                                            item.state ===
                                                                                "CANCELLED" ||
                                                                            item.state ===
                                                                                "VOIDED"
                                                                            ? "text-muted-foreground line-through"
                                                                            : "text-foreground",
                                                                    )}
                                                                >
                                                                    {formatEtb(
                                                                        lineTotal(
                                                                            item.unitPrice,
                                                                            item.quantity,
                                                                            item.modifiers,
                                                                        ),
                                                                    )}
                                                                </span>
                                                                <div className="flex items-center gap-1.5">
                                                                    {item.state ===
                                                                        "CONFIRMED" &&
                                                                    table.mine ? (
                                                                        <Button
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                onSendToKitchen(
                                                                                    order.orderId,
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                isSendingToKitchen
                                                                            }
                                                                            className="h-6 gap-1 rounded-full bg-amber-600 px-2 text-[10.5px] font-bold text-white shadow-xs hover:bg-amber-700"
                                                                        >
                                                                            <ChefHat className="size-3" />
                                                                            <span>
                                                                                {tWaiter(
                                                                                    "sendToKitchen",
                                                                                )}
                                                                            </span>
                                                                        </Button>
                                                                    ) : null}
                                                                    {table.tableSessionId ? (
                                                                        <WaiterMarkServedButton
                                                                            item={
                                                                                item
                                                                            }
                                                                            tableSessionId={
                                                                                table.tableSessionId
                                                                            }
                                                                        />
                                                                    ) : null}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {table.tableSessionId ? (
                                                            <WaiterOrderItemActions
                                                                item={item}
                                                                tableSessionId={
                                                                    table.tableSessionId
                                                                }
                                                                className="pt-0.5"
                                                            />
                                                        ) : null}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-dashed border-hairline bg-card/60 px-3 py-4 text-center text-slate-gray sm:gap-2.5 sm:rounded-[18px] sm:px-5 sm:py-5">
                                <div className="flex size-9 items-center justify-center rounded-xl border border-primary-border bg-primary-soft text-primary shadow-xs sm:size-10">
                                    <UtensilsCrossed className="size-4" />
                                </div>
                                <div className="max-w-sm space-y-0.5">
                                    <p className="text-[13px] font-bold text-foreground sm:text-[14px]">
                                        {tWaiter("noOrders")}
                                    </p>
                                    <p className="text-[11px] leading-snug text-muted-foreground sm:text-[12px]">
                                        {tWaiter("openMenuToOrder")}
                                    </p>
                                </div>
                                {canOrder ? (
                                    <Button
                                        onClick={() => setMenuOpen(true)}
                                        className="h-8 gap-1.5 rounded-xl bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary-deep active:scale-95 sm:h-9 sm:px-4 sm:text-[12.5px]"
                                    >
                                        <Plus className="size-3.5" />
                                        <span>{tWaiter("addFirstOrder")}</span>
                                    </Button>
                                ) : null}
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: TABLE TAB & ACTIONS (5 or 4 cols on desktop) */}
                    <div className="space-y-2.5 sm:space-y-4 md:col-span-5 lg:col-span-5 xl:col-span-4">
                        {/* Tab & Bill Summary Card */}
                        <div className="space-y-2 rounded-[14px] border border-hairline bg-card p-2.5 shadow-xs sm:space-y-3 sm:rounded-[18px] sm:p-4">
                            <div className="flex items-center justify-between border-b border-hairline pb-1.5 sm:pb-2">
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    <Receipt className="size-3.5 text-primary" />
                                    <h3 className="text-[12.5px] font-bold text-foreground sm:text-[13.5px]">
                                        {tWaiter("tabSummary")}
                                    </h3>
                                </div>
                                <span className="rounded-full border border-hairline/60 bg-secondary/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                    {tCommon("table")} {tableNumber(table)}
                                </span>
                            </div>

                            <div className="space-y-1 text-[12px] sm:text-[12.5px]">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>{tWaiter("itemsOrdered")}</span>
                                    <span className="font-semibold text-foreground">
                                        {itemCount}
                                    </span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>{tCommon("subtotal")}</span>
                                    <span className="font-semibold text-foreground">
                                        {formatEtb(runningTotal)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-[10.5px] text-muted-foreground/75 sm:text-[11px]">
                                    <span>Tax & Service</span>
                                    <span>Inclusive 15% VAT</span>
                                </div>
                            </div>

                            {/* Total Tab Highlight Box */}
                            <div className="flex items-center justify-between rounded-lg border border-hairline/60 bg-secondary/40 px-2.5 py-2 sm:rounded-xl sm:p-2.5">
                                <span className="text-[12px] font-bold text-foreground sm:text-[12.5px]">
                                    {tWaiter("totalTab")}
                                </span>
                                <span className="text-[14px] font-bold tracking-tight text-foreground sm:text-[15px]">
                                    {formatEtb(runningTotal)}
                                </span>
                            </div>

                            {/* Pending Bill Request Notice */}
                            {!waiterCanGenerateBill &&
                            sessionStatus === "BILL_REQUESTED" &&
                            pendingRequest ? (
                                <div className="rounded-[12px] border border-purple-500/30 bg-purple-500/10 p-2.5 text-purple-900 dark:text-purple-200 sm:rounded-[14px] sm:p-3">
                                    <p className="text-[12px] font-bold sm:text-[13px]">
                                        {tWaiter("billRequested")}
                                    </p>
                                    <p className="mt-0.5 text-[11px] opacity-80 sm:text-[12px]">
                                        {tWaiter("cancelBill")}
                                    </p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="mt-2 h-8 w-full rounded-full border-hairline text-[12px] font-semibold"
                                        disabled={cancelling}
                                        onClick={onResumeOrdering}
                                    >
                                        {cancelling
                                            ? tCommon("loading")
                                            : tWaiter("cancelBill")}
                                    </Button>
                                </div>
                            ) : null}

                            {/* Bill generated details */}
                            {bill && table.tableSessionId ? (
                                <div className="space-y-3 border-t border-hairline pt-3">
                                    <div className="rounded-[14px] bg-secondary/40 p-3 space-y-2">
                                        <div className="flex justify-between text-[12px] font-semibold text-slate-gray">
                                            <span className="inline-flex items-center gap-1.5">
                                                BILL #{bill.billNumber}
                                                {bill.isVip ||
                                                table.effectiveVip ? (
                                                    <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-amber-700 dark:text-amber-400">
                                                        VIP
                                                    </span>
                                                ) : null}
                                            </span>
                                            <span className="text-foreground font-bold">
                                                {formatEtb(Number(bill.total))}
                                            </span>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                setReceiptModalOpen(true)
                                            }
                                            className="w-full h-8 gap-1.5 rounded-xl border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                                        >
                                            <QrCode className="size-3.5 text-amber-600" />
                                            <span>View & Show QR Receipt</span>
                                        </Button>
                                    </div>
                                    <WaiterPaymentPanel
                                        bill={bill}
                                        tableSessionId={table.tableSessionId}
                                    />
                                </div>
                            ) : null}

                            {/* Action Buttons */}
                            <div className="space-y-1.5 pt-0.5 sm:space-y-2 sm:pt-1">
                                {canRequestBill ? (
                                    <Button
                                        className="h-9 w-full rounded-xl bg-primary text-[12.5px] font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary-deep active:scale-95 sm:h-10 sm:text-[13px]"
                                        disabled={requesting || generatingBill}
                                        onClick={onRequestOrGenerateBill}
                                    >
                                        <Receipt className="mr-1.5 size-3.5 sm:size-4" />
                                        <span>
                                            {requesting || generatingBill
                                                ? tCommon("loading")
                                                : waiterCanGenerateBill
                                                  ? tWaiter("generateBill")
                                                  : tWaiter("requestBill")}
                                        </span>
                                    </Button>
                                ) : null}

                                {canTransferSession ? (
                                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-8 rounded-xl border-hairline text-[11.5px] font-semibold sm:h-9 sm:text-[12px]"
                                            onClick={() =>
                                                setSessionAction("move")
                                            }
                                        >
                                            <ArrowLeftRight className="mr-1 size-3.5" />
                                            Move table
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="h-8 rounded-xl border-hairline text-[11.5px] font-semibold sm:h-9 sm:text-[12px]"
                                            onClick={() =>
                                                setSessionAction(
                                                    "change-waiter",
                                                )
                                            }
                                        >
                                            <UserRoundCog className="mr-1 size-3.5" />
                                            Change waiter
                                        </Button>
                                    </div>
                                ) : null}

                                {canClosePaid || canCloseEmpty ? (
                                    <Button
                                        variant="outline"
                                        className="h-9 w-full rounded-xl border-hairline text-[12.5px] font-semibold text-muted-foreground transition-all hover:bg-secondary/70 hover:text-foreground sm:h-10 sm:text-[13px]"
                                        disabled={closing}
                                        onClick={releaseTable}
                                    >
                                        {closing
                                            ? tCommon("loading")
                                            : canClosePaid
                                              ? tWaiter("closePaidTable")
                                              : tWaiter("closeEmptyTable")}
                                    </Button>
                                ) : itemCount > 0 &&
                                  sessionStatus !== "PAID" ? (
                                    <p className="text-center text-[11px] text-slate-gray sm:text-[12px]">
                                        {tWaiter("closeAfterPayment")}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {sessionAction && table.tableSessionId ? (
                <WaiterSessionActionsSheet
                    open={Boolean(sessionAction)}
                    mode={sessionAction}
                    onClose={() => setSessionAction(null)}
                    table={table}
                    sessionVersion={sessionVersion}
                />
            ) : null}

            {/* FULL SCREEN POS ORDERING SCREEN */}
            {menuOpen && table.tableSessionId ? (
                <AddOrderMenu
                    tableSessionId={table.tableSessionId}
                    expectedVersion={sessionVersion}
                    tableLabel={`${tCommon("table")} ${tableNumber(table)}`}
                    onClose={() => setMenuOpen(false)}
                />
            ) : null}

            {/* Waiter QR E-Receipt & Bill Modal */}
            {bill ? (
                <CashierReceiptModal
                    open={receiptModalOpen}
                    onOpenChange={setReceiptModalOpen}
                    bill={bill}
                    tableDisplayName={tableNumber(table)}
                    waiterName={table.waiterName || staff?.name || "Server"}
                    cashierName={bill.cashierName ?? undefined}
                    showSendToWaiter={false}
                    showPrintActions={false}
                />
            ) : null}
        </div>
    );
}
