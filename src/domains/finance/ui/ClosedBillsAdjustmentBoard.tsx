"use client";

import { useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    ArrowLeftRight,
    Calendar,
    CheckCircle2,
    History,
    Lock,
    Receipt,
    RefreshCw,
    RotateCcw,
    Search,
    SlidersHorizontal,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useBillAdjustmentDetailQuery,
    useSettledBillsHistoryQuery,
    useVoidBillPaymentsMutation,
} from "@/context/services/billingApi";
import type {
    BillAdjustmentOrderItem,
    SettledBillSummary,
} from "@/domains/billing/domain/billingApi";
import AdjustOrderItemModal, {
    type AdjustableOrderItem,
} from "@/domains/orders/ui/AdjustOrderItemModal";
import CorrectPaymentChannelModal, {
    type CorrectablePayment,
} from "@/domains/payments/ui/CorrectPaymentChannelModal";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function localIsoOffset(daysDelta = 0) {
    const d = new Date();
    d.setDate(d.getDate() + daysDelta);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function billStatusBadgeVariant(
    status: string,
): "success" | "warning" | "secondary" | "danger" {
    const s = status.toUpperCase();
    if (s === "PAID" || s === "CLOSED") return "success";
    if (s === "GENERATED" || s === "PAYMENT_PENDING") return "warning";
    if (s === "CANCELLED" || s === "VOID") return "danger";
    return "secondary";
}

function formatPaymentChannelLabel(p: {
    method: string;
    bankProvider?: string | null;
    transferChannel?: string | null;
}) {
    if (p.method === "CASH") return "Cash";
    if (p.bankProvider) return paymentBankLabel(p.bankProvider);
    if (p.transferChannel) return p.transferChannel;
    return "Transfer";
}

export default function ClosedBillsAdjustmentBoard() {
    const today = useMemo(() => localIsoOffset(0), []);
    const [fromDate, setFromDate] = useState(today);
    const [toDate, setToDate] = useState(today);
    const [tableFilter, setTableFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("SETTLED");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [selectedBillId, setSelectedBillId] = useState<string | null>(null);
    const [adjustItem, setAdjustItem] = useState<AdjustableOrderItem | null>(
        null,
    );
    const [correctingPayment, setCorrectingPayment] =
        useState<CorrectablePayment | null>(null);
    const [voidPanelOpen, setVoidPanelOpen] = useState(false);
    const [voidReason, setVoidReason] = useState("");
    const [voidMethod, setVoidMethod] = useState<"CASH" | "TRANSFER">("CASH");

    const {
        data: listData,
        isLoading: listLoading,
        isFetching: listFetching,
        isError: listError,
        refetch: refetchList,
    } = useSettledBillsHistoryQuery({
        from: fromDate,
        to: toDate,
        tableId: tableFilter,
        status: statusFilter,
        q: search.trim() || undefined,
        page,
        limit: 20,
    });

    const bills = useMemo(() => listData?.data ?? [], [listData?.data]);
    const tableOptions = listData?.tables ?? [];
    const totalPages = listData?.meta?.totalPages ?? 1;

    useEffect(() => {
        if (bills.length === 0) {
            setSelectedBillId(null);
            return;
        }
        if (!selectedBillId || !bills.some(b => b.billId === selectedBillId)) {
            setSelectedBillId(bills[0].billId);
        }
    }, [bills, selectedBillId]);

    const {
        data: detail,
        isLoading: detailLoading,
        isFetching: detailFetching,
        refetch: refetchDetail,
    } = useBillAdjustmentDetailQuery(selectedBillId ?? "", {
        skip: !selectedBillId,
    });

    const [voidBillPayments, { isLoading: isVoiding }] =
        useVoidBillPaymentsMutation();

    useEffect(() => {
        setVoidPanelOpen(false);
        setVoidReason("");
    }, [selectedBillId]);

    function applyDatePreset(preset: "TODAY" | "YESTERDAY" | "WEEK") {
        setPage(1);
        if (preset === "TODAY") {
            const t = localIsoOffset(0);
            setFromDate(t);
            setToDate(t);
        } else if (preset === "YESTERDAY") {
            const y = localIsoOffset(-1);
            setFromDate(y);
            setToDate(y);
        } else {
            setFromDate(localIsoOffset(-6));
            setToDate(localIsoOffset(0));
        }
    }

    function openItemAdjust(item: BillAdjustmentOrderItem) {
        setAdjustItem({
            orderItemId: item.orderItemId,
            itemName: item.itemName,
            quantity: item.quantity,
            unitPrice: item.unitWithModifiers,
            version: item.version,
        });
    }

    async function handleVoidAllPayments() {
        if (!detail) return;
        if (!voidReason.trim()) {
            toast.error("Reason required", "Explain why payments are voided.");
            return;
        }
        try {
            const res = await voidBillPayments({
                billId: detail.bill.billId,
                reason: voidReason.trim(),
                refundMethod: voidMethod,
            }).unwrap();
            toast.success(
                `Payments voided · Bill ${detail.bill.billNumber}`,
                `ETB ${res.data.refundedAmount} voided · status is now ${res.data.status}`,
            );
            setVoidPanelOpen(false);
            setVoidReason("");
            await Promise.all([refetchList(), refetchDetail()]);
        } catch (err) {
            toast.fromUnknown(err, "Could not void settled payments.");
        }
    }

    const activePayments = (detail?.payments ?? []).filter(
        p => p.status === "SETTLED" || p.status === "VERIFIED",
    );
    const activeItems = (detail?.orderItems ?? []).filter(
        i =>
            !i.cancelledAt &&
            !["CANCELLED", "VOIDED", "CANNOT_PREPARE"].includes(i.state),
    );
    const cancelledItems = (detail?.orderItems ?? []).filter(
        i => i.cancelledAt || i.state === "CANCELLED",
    );
    const canModifySelectedBill = Boolean(
        detail && !detail.dailyCloseLocked && !detail.roomFolioPosted,
    );

    return (
        <div className="space-y-4">
            {/* Filters Bar */}
            <section className="rounded-2xl border border-hairline bg-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(
                            [
                                { id: "TODAY", label: "Today" },
                                { id: "YESTERDAY", label: "Yesterday" },
                                { id: "WEEK", label: "Last 7 days" },
                            ] as const
                        ).map(p => (
                            <Button
                                key={p.id}
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-full text-xs"
                                onClick={() => applyDatePreset(p.id)}
                            >
                                <Calendar className="mr-1.5 size-3.5 text-slate-gray" />
                                {p.label}
                            </Button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="date"
                            value={fromDate}
                            onChange={e => {
                                setFromDate(e.target.value);
                                setPage(1);
                            }}
                            aria-label="From date"
                            className="h-8 rounded-lg border border-hairline bg-background px-2.5 text-xs text-foreground"
                        />
                        <span className="text-xs text-slate-gray">to</span>
                        <input
                            type="date"
                            value={toDate}
                            onChange={e => {
                                setToDate(e.target.value);
                                setPage(1);
                            }}
                            aria-label="To date"
                            className="h-8 rounded-lg border border-hairline bg-background px-2.5 text-xs text-foreground"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 text-xs"
                            disabled={listFetching}
                            onClick={() => {
                                void refetchList();
                                if (selectedBillId) void refetchDetail();
                            }}
                        >
                            <RefreshCw
                                className={cn(
                                    "size-3.5",
                                    listFetching && "animate-spin",
                                )}
                            />
                            Refresh
                        </Button>
                    </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                    {/* Table Filter */}
                    <div className="space-y-1">
                        <label
                            htmlFor="closed-bills-table-filter"
                            className="text-[11px] font-medium uppercase tracking-wider text-slate-gray"
                        >
                            Table / Channel
                        </label>
                        <select
                            id="closed-bills-table-filter"
                            value={tableFilter}
                            onChange={e => {
                                setTableFilter(e.target.value);
                                setPage(1);
                            }}
                            className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground"
                        >
                            <option value="ALL">
                                All tables &amp; channels
                            </option>
                            {tableOptions.map(tbl => (
                                <option key={tbl.tableId} value={tbl.tableId}>
                                    {tbl.displayName ||
                                        `Table ${tbl.displayNumber ?? ""}`}{" "}
                                    · {tbl.locationName}
                                </option>
                            ))}
                            <option value="COUNTER">
                                Counter / Outside Orders
                            </option>
                            <option value="ROOM">Hotel Rooms</option>
                        </select>
                    </div>

                    {/* Status Filter */}
                    <div className="space-y-1">
                        <label
                            htmlFor="closed-bills-status-filter"
                            className="text-[11px] font-medium uppercase tracking-wider text-slate-gray"
                        >
                            Bill Status
                        </label>
                        <select
                            id="closed-bills-status-filter"
                            value={statusFilter}
                            onChange={e => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground"
                        >
                            <option value="SETTLED">
                                Settled (Paid, Closed &amp; Reopened)
                            </option>
                            <option value="PAID">Paid</option>
                            <option value="CLOSED">Closed</option>
                            <option value="REOPENED">Reopened / Voided</option>
                            <option value="ALL">All bills in range</option>
                        </select>
                    </div>

                    {/* Search */}
                    <div className="space-y-1">
                        <label
                            htmlFor="closed-bills-search"
                            className="text-[11px] font-medium uppercase tracking-wider text-slate-gray"
                        >
                            Search Bill / Waiter / Item
                        </label>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                            <Input
                                id="closed-bills-search"
                                value={search}
                                onChange={e => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Bill #, table, waiter, dish..."
                                className="h-9 pl-8 text-xs"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Master-Detail Workspace */}
            <div className="grid gap-4 lg:grid-cols-12">
                {/* Left Column: Bills List */}
                <section className="lg:col-span-5 rounded-2xl border border-hairline bg-card overflow-hidden flex flex-col">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                        <div className="flex items-center gap-2">
                            <Receipt className="size-4 text-primary" />
                            <h2 className="text-sm font-semibold text-foreground">
                                Matching Bills
                            </h2>
                        </div>
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-slate-gray">
                            {listData?.meta?.total ?? bills.length} found
                        </span>
                    </div>

                    {listLoading ? (
                        <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-gray">
                            <RestorchSpinner className="size-4" />
                            Loading settled bills...
                        </div>
                    ) : listError ? (
                        <div className="p-6 text-xs text-destructive">
                            Could not load settled bills for this range.
                        </div>
                    ) : bills.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-gray">
                            No closed or paid bills match the selected table and
                            date filters.
                        </div>
                    ) : (
                        <div className="divide-y divide-hairline max-h-[620px] overflow-y-auto">
                            {bills.map(row => (
                                <BillListRow
                                    key={row.billId}
                                    row={row}
                                    selected={row.billId === selectedBillId}
                                    onSelect={() =>
                                        setSelectedBillId(row.billId)
                                    }
                                />
                            ))}
                        </div>
                    )}

                    {totalPages > 1 ? (
                        <div className="flex items-center justify-between border-t border-hairline px-4 py-2.5 text-xs text-slate-gray">
                            <span>
                                Page {page} of {totalPages}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                    disabled={page <= 1}
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                >
                                    Prev
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage(p => p + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </section>

                {/* Right Column: Selected Bill Items, Payments & Audit */}
                <section className="lg:col-span-7 space-y-4">
                    {!selectedBillId ? (
                        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-xs text-slate-gray">
                            Select a bill on the left to reduce an item, refund
                            excess payment, or void &amp; reopen it.
                        </div>
                    ) : detailLoading || !detail ? (
                        <div className="flex min-h-[260px] items-center justify-center gap-2 rounded-2xl border border-hairline bg-card p-8 text-xs text-slate-gray">
                            <RestorchSpinner className="size-4" />
                            Loading bill details...
                        </div>
                    ) : (
                        <>
                            {/* Bill Summary Header */}
                            <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5 space-y-3">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-base font-bold text-foreground">
                                                {detail.tableDisplayName}
                                            </h3>
                                            <Badge
                                                variant={billStatusBadgeVariant(
                                                    detail.bill.status,
                                                )}
                                            >
                                                Bill: {detail.bill.status}
                                            </Badge>
                                            <Badge variant="secondary">
                                                Session: {detail.sessionStatus}
                                            </Badge>
                                            {detail.reopenedAt ? (
                                                <Badge variant="warning">
                                                    Reopened / Voided
                                                </Badge>
                                            ) : null}
                                        </div>
                                        <p className="mt-1 text-xs text-slate-gray">
                                            Bill #{detail.bill.billNumber} ·
                                            Date {detail.businessDate} · Waiter{" "}
                                            {detail.waiterName}
                                        </p>
                                    </div>
                                    {detailFetching ? (
                                        <RestorchSpinner className="size-4 text-slate-gray" />
                                    ) : null}
                                </div>

                                {detail.dailyCloseLocked ? (
                                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground">
                                        <Lock className="size-4 shrink-0 text-amber-600 mt-0.5" />
                                        <div>
                                            <p className="font-semibold">
                                                Daily Close Locked (
                                                {detail.businessDate})
                                            </p>
                                            <p className="text-muted-foreground">
                                                Once a business day is locked in
                                                Daily Close, order reductions,
                                                refunds, and payment voids are
                                                blocked.
                                            </p>
                                        </div>
                                    </div>
                                ) : detail.roomFolioPosted ? (
                                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground">
                                        <AlertTriangle className="size-4 shrink-0 text-amber-600 mt-0.5" />
                                        <div>
                                            <p className="font-semibold">
                                                Posted to Hotel Room Folio
                                            </p>
                                            <p className="text-muted-foreground">
                                                Void the guest folio charge
                                                before adjusting this room bill.
                                            </p>
                                        </div>
                                    </div>
                                ) : null}

                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
                                    <SummaryMetric
                                        label="Subtotal"
                                        value={formatEtb(
                                            Number(detail.bill.subtotal),
                                        )}
                                    />
                                    <SummaryMetric
                                        label="Cancelled / Mistake"
                                        value={formatEtb(
                                            Number(detail.cancelledAmount),
                                        )}
                                    />
                                    <SummaryMetric
                                        label="Net Bill Total"
                                        value={formatEtb(
                                            Number(detail.bill.total),
                                        )}
                                        accent
                                    />
                                    <SummaryMetric
                                        label="Paid"
                                        value={formatEtb(
                                            Number(detail.bill.amountPaid),
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Order Items List */}
                            <div className="rounded-2xl border border-hairline bg-card overflow-hidden">
                                <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                                    <h4 className="text-sm font-semibold text-foreground">
                                        Order Items ({activeItems.length} active
                                        {cancelledItems.length > 0
                                            ? `, ${cancelledItems.length} cancelled/waste`
                                            : ""}
                                        )
                                    </h4>
                                </div>

                                <div className="divide-y divide-hairline">
                                    {activeItems.map(item => {
                                        const pending =
                                            item.state ===
                                                "CANCELLATION_REQUESTED" ||
                                            item.state === "CHANGE_REQUESTED";
                                        return (
                                            <div
                                                key={item.orderItemId}
                                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-foreground">
                                                            {item.quantity}×{" "}
                                                            {item.itemName}
                                                        </span>
                                                        <Badge variant="secondary">
                                                            {item.state.replaceAll(
                                                                "_",
                                                                " ",
                                                            )}
                                                        </Badge>
                                                    </div>
                                                    {item.modifiers.length >
                                                    0 ? (
                                                        <p className="mt-0.5 text-[11px] text-slate-gray">
                                                            {item.modifiers
                                                                .map(
                                                                    m =>
                                                                        m.optionName,
                                                                )
                                                                .join(", ")}
                                                        </p>
                                                    ) : null}
                                                    <p className="mt-0.5 text-xs text-slate-gray tabular-nums">
                                                        @
                                                        {formatEtb(
                                                            Number(
                                                                item.unitWithModifiers,
                                                            ),
                                                        )}{" "}
                                                        · Line{" "}
                                                        {formatEtb(
                                                            Number(
                                                                item.lineTotal,
                                                            ),
                                                        )}
                                                    </p>
                                                </div>

                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 gap-1.5 text-xs"
                                                    disabled={
                                                        !canModifySelectedBill ||
                                                        pending
                                                    }
                                                    onClick={() =>
                                                        openItemAdjust(item)
                                                    }
                                                >
                                                    <SlidersHorizontal className="size-3.5" />
                                                    Adjust / Refund
                                                </Button>
                                            </div>
                                        );
                                    })}

                                    {cancelledItems.map(item => (
                                        <div
                                            key={item.orderItemId}
                                            className="flex flex-wrap items-center justify-between gap-3 bg-secondary/25 px-4 py-2.5 text-xs text-slate-gray"
                                        >
                                            <div>
                                                <span className="line-through font-medium">
                                                    {item.quantity}×{" "}
                                                    {item.itemName}
                                                </span>{" "}
                                                <Badge
                                                    variant="secondary"
                                                    className="ml-1"
                                                >
                                                    {item.cancellationReason?.startsWith(
                                                        "[COOKED_WASTE]",
                                                    )
                                                        ? "Cooked Mistake (Waste)"
                                                        : "Cancelled"}
                                                </Badge>
                                                {item.cancellationReason ? (
                                                    <p className="mt-0.5 text-[11px]">
                                                        {
                                                            item.cancellationReason
                                                        }
                                                    </p>
                                                ) : null}
                                            </div>
                                            <span className="tabular-nums">
                                                {formatEtb(
                                                    Number(item.lineTotal),
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Payments + Void & Reopen */}
                            <div className="rounded-2xl border border-hairline bg-card p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="text-sm font-semibold text-foreground">
                                        Payments on This Bill (
                                        {detail.payments.length})
                                    </h4>
                                    {activePayments.length > 0 &&
                                    canModifySelectedBill ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1.5 border-rose-500/40 text-rose-600 hover:bg-rose-500/10 text-xs"
                                            onClick={() =>
                                                setVoidPanelOpen(v => !v)
                                            }
                                        >
                                            <RotateCcw className="size-3.5" />
                                            Void Payments &amp; Reopen
                                        </Button>
                                    ) : null}
                                </div>

                                {detail.payments.length === 0 ? (
                                    <p className="text-xs text-slate-gray">
                                        No payments recorded for this bill.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-hairline rounded-xl border border-hairline">
                                        {detail.payments.map(p => (
                                            <div
                                                key={p.paymentId}
                                                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <CheckCircle2
                                                        className={cn(
                                                            "size-3.5",
                                                            p.status ===
                                                                "CANCELLED"
                                                                ? "text-rose-500"
                                                                : "text-emerald-600",
                                                        )}
                                                    />
                                                    <span className="font-medium text-foreground">
                                                        {formatPaymentChannelLabel(
                                                            p,
                                                        )}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            p.status ===
                                                            "CANCELLED"
                                                                ? "danger"
                                                                : "success"
                                                        }
                                                    >
                                                        {p.status}
                                                    </Badge>
                                                    {p.collectorName ? (
                                                        <span className="text-slate-gray">
                                                            · {p.collectorName}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            "font-semibold tabular-nums",
                                                            p.status ===
                                                                "CANCELLED" &&
                                                                "line-through text-slate-gray",
                                                        )}
                                                    >
                                                        {formatEtb(
                                                            Number(p.amount),
                                                        )}
                                                    </span>
                                                    {!detail.dailyCloseLocked &&
                                                    [
                                                        "SETTLED",
                                                        "VERIFIED",
                                                        "COLLECTED",
                                                    ].includes(p.status) ? (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-6 gap-1 px-2 text-[11px]"
                                                            onClick={() =>
                                                                setCorrectingPayment(
                                                                    {
                                                                        paymentId:
                                                                            p.paymentId,
                                                                        billNumber:
                                                                            detail
                                                                                .bill
                                                                                .billNumber,
                                                                        waiterName:
                                                                            p.collectorName ??
                                                                            detail.waiterName,
                                                                        tableName:
                                                                            detail.tableDisplayName,
                                                                        amount: p.amount,
                                                                        method: p.method,
                                                                        bankProvider:
                                                                            p.bankProvider ??
                                                                            null,
                                                                        transferChannel:
                                                                            p.transferChannel ??
                                                                            null,
                                                                        channelLabel:
                                                                            formatPaymentChannelLabel(
                                                                                p,
                                                                            ),
                                                                        receiptImagePath:
                                                                            p.receiptImagePath ??
                                                                            null,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            <ArrowLeftRight className="size-3" />
                                                            Change
                                                        </Button>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {voidPanelOpen ? (
                                    <div className="rounded-xl border border-rose-500/35 bg-rose-500/5 p-3.5 space-y-3">
                                        <div>
                                            <p className="text-xs font-semibold text-foreground">
                                                Confirm Void All Payments &amp;
                                                Reopen Bill
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                Cancels active cash/transfer
                                                payments on this bill, sets paid
                                                amount to ETB 0.00, and returns
                                                the bill to Cashier Active Bills
                                                as GENERATED.
                                            </p>
                                        </div>

                                        <Input
                                            value={voidReason}
                                            onChange={e =>
                                                setVoidReason(e.target.value)
                                            }
                                            placeholder="Reason (e.g. Wrong payment method or closed before correcting bill)"
                                            disabled={isVoiding}
                                            className="text-xs"
                                        />

                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5 text-[11px]">
                                                <span className="text-slate-gray">
                                                    Channel:
                                                </span>
                                                {(
                                                    [
                                                        "CASH",
                                                        "TRANSFER",
                                                    ] as const
                                                ).map(m => (
                                                    <button
                                                        key={m}
                                                        type="button"
                                                        onClick={() =>
                                                            setVoidMethod(m)
                                                        }
                                                        className={cn(
                                                            "rounded-full border px-2.5 py-0.5 font-medium",
                                                            voidMethod === m
                                                                ? "border-foreground bg-foreground text-background"
                                                                : "border-hairline bg-background text-slate-gray",
                                                        )}
                                                    >
                                                        {m === "CASH"
                                                            ? "Cash"
                                                            : "Transfer"}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 text-xs"
                                                    disabled={isVoiding}
                                                    onClick={() =>
                                                        setVoidPanelOpen(false)
                                                    }
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={isVoiding}
                                                    onClick={() =>
                                                        void handleVoidAllPayments()
                                                    }
                                                    className="h-8 bg-rose-600 text-white hover:bg-rose-700 text-xs gap-1.5"
                                                >
                                                    {isVoiding ? (
                                                        <RestorchSpinner className="size-3.5" />
                                                    ) : null}
                                                    Void &amp; Reopen Bill
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            {/* Adjustment & Refund Audit Log */}
                            {detail.auditEvents.length > 0 ? (
                                <div className="rounded-2xl border border-hairline bg-card p-4 space-y-2.5">
                                    <div className="flex items-center gap-2">
                                        <History className="size-4 text-slate-gray" />
                                        <h4 className="text-sm font-semibold text-foreground">
                                            Adjustment &amp; Refund Audit Log
                                        </h4>
                                    </div>
                                    <div className="divide-y divide-hairline">
                                        {detail.auditEvents.map(ev => (
                                            <div
                                                key={ev.id}
                                                className="py-2 text-xs flex flex-wrap items-start justify-between gap-2"
                                            >
                                                <div>
                                                    <p className="font-semibold text-foreground">
                                                        {ev.action.replaceAll(
                                                            "_",
                                                            " ",
                                                        )}{" "}
                                                        · {ev.actorName}
                                                    </p>
                                                    {ev.reason ? (
                                                        <p className="text-slate-gray">
                                                            {ev.reason}
                                                        </p>
                                                    ) : null}
                                                </div>
                                                <span className="text-[11px] text-slate-gray">
                                                    {new Date(
                                                        ev.occurredAt,
                                                    ).toLocaleString()}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                        </>
                    )}
                </section>
            </div>

            <AdjustOrderItemModal
                item={adjustItem}
                billContext={
                    detail
                        ? {
                              status: detail.bill.status,
                              total: detail.bill.total,
                              amountPaid: detail.bill.amountPaid,
                              canRefundOrVoid: true,
                              payments: detail.payments,
                          }
                        : null
                }
                onClose={() => setAdjustItem(null)}
                onAdjusted={() => {
                    void refetchList();
                    if (selectedBillId) void refetchDetail();
                }}
            />

            <CorrectPaymentChannelModal
                payment={correctingPayment}
                onClose={() => setCorrectingPayment(null)}
                onCorrected={() => {
                    void refetchList();
                    if (selectedBillId) void refetchDetail();
                }}
            />
        </div>
    );
}

function BillListRow({
    row,
    selected,
    onSelect,
}: {
    row: SettledBillSummary;
    selected: boolean;
    onSelect: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onSelect}
            className={cn(
                "w-full px-4 py-3 text-left transition-colors hover:bg-secondary/35",
                selected && "bg-primary/[0.06] border-l-2 border-l-primary",
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                        {row.tableDisplayName}
                    </p>
                    <p className="text-[11px] text-slate-gray">
                        #{row.billNumber} · {row.businessDate} ·{" "}
                        {row.waiterName}
                    </p>
                </div>
                <div className="text-right shrink-0">
                    <p className="text-sm font-bold tabular-nums text-foreground">
                        {formatEtb(Number(row.total))}
                    </p>
                    <p className="text-[11px] text-slate-gray tabular-nums">
                        Paid {formatEtb(Number(row.amountPaid))}
                    </p>
                </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge variant={billStatusBadgeVariant(row.status)}>
                    {row.status}
                </Badge>
                <Badge variant="secondary">{row.sessionStatus}</Badge>
                {row.dailyCloseLocked ? (
                    <Badge variant="warning">Locked</Badge>
                ) : null}
                {row.reopenedAt ? (
                    <Badge variant="warning">Reopened</Badge>
                ) : null}
                {Number(row.cancelledAmount) > 0 ? (
                    <Badge variant="secondary">
                        Waste {formatEtb(Number(row.cancelledAmount))}
                    </Badge>
                ) : null}
            </div>
        </button>
    );
}

function SummaryMetric({
    label,
    value,
    accent,
}: {
    label: string;
    value: string;
    accent?: boolean;
}) {
    return (
        <div className="rounded-xl border border-hairline bg-background px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-slate-gray">
                {label}
            </p>
            <p
                className={cn(
                    "mt-1 text-sm font-bold tabular-nums",
                    accent ? "text-primary" : "text-foreground",
                )}
            >
                {value}
            </p>
        </div>
    );
}
