"use client";

import type { WaiterTableDetailProps } from "./table-detail/useTableSession";
import { useTranslations } from "next-intl";
import {
    ArrowLeft,
    ArrowLeftRight,
    Check,
    ChefHat,
    MapPin,
    Pencil,
    Plus,
    QrCode,
    Receipt,
    User,
    UserRoundCog,
    Users,
    X,
} from "lucide-react";
import { useState } from "react";
import { customerTabTone } from "@/domains/floor/application/customerTabColors";
import { tableNumber } from "@/domains/floor/application/groupFloor";
import AddOrderMenu from "@/domains/floor/ui/AddOrderMenu";
import ClaimMeatOrderButton from "@/domains/butchery/ui/ClaimMeatOrderButton";
import WaiterSessionActionsSheet from "@/domains/floor/ui/WaiterSessionActionsSheet";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import WaiterCreditPanel from "@/domains/payments/ui/WaiterCreditPanel";
import { CashierReceiptModal } from "@/domains/payments/ui/CashierReceiptModal";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { TableDetailSkeleton } from "@/components/custom/molecules/Skeletons";
import { useTableSession } from "./table-detail/useTableSession";
import TableTickets from "./table-detail/TableTickets";

const ORDERABLE = new Set(["OPEN", "ACTIVE_ORDER", "ATTENTION_REQUIRED"]);
const REQUESTABLE = new Set(["OPEN", "ACTIVE_ORDER", "ATTENTION_REQUIRED"]);
function sessionLabel(status: string | null | undefined) {
    if (!status) return "OPEN";
    return status.replaceAll("_", " ");
}
export default function WaiterTableDetail(props: WaiterTableDetailProps) {
    const tExtra = useTranslations("waiterExtra");
    const session = useTableSession(props);
    const {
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
    } = session;
    const [editingCustomer, setEditingCustomer] = useState(false);
    const [customerDraft, setCustomerDraft] = useState("");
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

    const occupied = Boolean(sessionId);
    const multiCustomer = openSessions.length > 1;
    const activeCustomerIndex = Math.max(
        0,
        openSessions.findIndex(sess => sess.tableSessionId === sessionId),
    );
    const activeCustomerTone = multiCustomer
        ? customerTabTone(activeCustomerName, activeCustomerIndex)
        : null;
    const displayTableTitle = activeCustomerName
        ? `${tableNumber(table)} · ${activeCustomerName}`
        : tableNumber(table);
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
    const canClosePaid =
        occupied &&
        table.mine &&
        (sessionStatus === "PAID" || sessionStatus === "CREDIT");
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
    const canRenameCustomer =
        occupied &&
        table.mine &&
        canWorkFloor &&
        sessionStatus !== "CLOSED" &&
        (allowMultipleSessionsPerTable || Boolean(activeCustomerName));

    async function handleSaveCustomerName() {
        if (!customerDraft.trim()) return;
        const ok = await renameActiveSession(customerDraft);
        if (ok) {
            setEditingCustomer(false);
        }
    }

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
                    <span>{tExtra("liveFloorTerminal")}</span>
                </div>
            </div>

            {/* 2. TABLE HEADER — compact on phone */}
            <div
                className={cn(
                    "relative overflow-hidden rounded-[16px] border p-3 shadow-xs sm:rounded-[24px] sm:p-5",
                    activeCustomerTone
                        ? cn(activeCustomerTone.page, activeCustomerTone.card)
                        : "border-hairline bg-card",
                )}
            >
                <div
                    className={cn(
                        "pointer-events-none absolute -top-12 -right-12 hidden size-56 rounded-full blur-3xl sm:block",
                        activeCustomerTone?.glow ?? "bg-primary-soft",
                    )}
                />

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
                                    {occupied && activeCustomerName ? (
                                        <span
                                            className={cn(
                                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                                                activeCustomerTone?.badge ??
                                                    "border-brand-border bg-brand-soft text-brand",
                                            )}
                                        >
                                            {activeCustomerTone ? (
                                                <span
                                                    className={cn(
                                                        "size-1.5 rounded-full",
                                                        activeCustomerTone.dot,
                                                    )}
                                                />
                                            ) : null}
                                            <span>{activeCustomerName}</span>
                                            {canRenameCustomer &&
                                            !editingCustomer ? (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCustomerDraft(
                                                            activeCustomerName,
                                                        );
                                                        setEditingCustomer(
                                                            true,
                                                        );
                                                    }}
                                                    aria-label={tExtra(
                                                        "editCustomerNameBtn",
                                                    )}
                                                    className={cn(
                                                        "ml-0.5 rounded-full p-0.5",
                                                        activeCustomerTone
                                                            ? "hover:bg-black/10 dark:hover:bg-white/10"
                                                            : "hover:bg-brand/15",
                                                    )}
                                                >
                                                    <Pencil className="size-3" />
                                                </button>
                                            ) : null}
                                        </span>
                                    ) : null}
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

                    {editingCustomer ? (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-secondary/40 p-2">
                            <input
                                type="text"
                                value={customerDraft}
                                maxLength={120}
                                autoFocus
                                placeholder={tExtra("customerNamePlaceholder")}
                                onChange={e => setCustomerDraft(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        void handleSaveCustomerName();
                                    } else if (e.key === "Escape") {
                                        setEditingCustomer(false);
                                    }
                                }}
                                className="h-8 min-w-[160px] flex-1 rounded-lg border border-hairline bg-background px-2.5 text-[12.5px] text-foreground focus:border-brand focus:outline-none"
                            />
                            <Button
                                type="button"
                                size="sm"
                                disabled={renaming || !customerDraft.trim()}
                                onClick={() => void handleSaveCustomerName()}
                                className="h-8 gap-1 rounded-lg px-3 text-xs"
                            >
                                <Check className="size-3.5" />
                                <span>{tCommon("save")}</span>
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={renaming}
                                onClick={() => setEditingCustomer(false)}
                                className="h-8 gap-1 rounded-lg px-2 text-xs"
                            >
                                <X className="size-3.5" />
                                <span>{tCommon("cancel")}</span>
                            </Button>
                        </div>
                    ) : null}

                    {occupied &&
                    (allowMultipleSessionsPerTable ||
                        openSessions.length > 1) ? (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                            {openSessions.map((sess, idx) => {
                                const isSelected =
                                    sess.tableSessionId === sessionId;
                                const tabLabel =
                                    sess.customerName?.trim() ||
                                    tExtra("customerTabFallback", {
                                        index: idx + 1,
                                    });
                                const tone = multiCustomer
                                    ? customerTabTone(tabLabel, idx)
                                    : null;
                                return (
                                    <button
                                        key={sess.tableSessionId}
                                        type="button"
                                        onClick={() => {
                                            setEditingCustomer(false);
                                            setSelectedSessionId(
                                                sess.tableSessionId,
                                            );
                                        }}
                                        className={cn(
                                            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all sm:text-[12px]",
                                            tone
                                                ? isSelected
                                                    ? tone.selected
                                                    : tone.idle
                                                : isSelected
                                                  ? "border-foreground bg-foreground text-background shadow-2xs"
                                                  : "border-hairline bg-secondary/50 text-foreground hover:bg-secondary",
                                        )}
                                    >
                                        {tone ? (
                                            <span
                                                className={cn(
                                                    "size-1.5 rounded-full",
                                                    isSelected
                                                        ? "bg-white"
                                                        : tone.dot,
                                                )}
                                            />
                                        ) : null}
                                        <span>{tabLabel}</span>
                                        {sess.readyItemCount > 0 ? (
                                            <span className="size-1.5 rounded-full bg-emerald-500" />
                                        ) : sess.cookingItemCount > 0 ? (
                                            <span className="size-1.5 rounded-full bg-amber-500" />
                                        ) : null}
                                        {!sess.mine ? (
                                            <span className="text-[10px] opacity-75">
                                                · {sess.waiterName}
                                            </span>
                                        ) : null}
                                    </button>
                                );
                            })}
                            {allowMultipleSessionsPerTable && canWorkFloor ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={starting}
                                    onClick={() => void takeTable()}
                                    className="h-7 shrink-0 gap-1 rounded-full border-dashed border-brand/50 px-2.5 text-[11px] font-semibold text-brand hover:bg-brand-soft"
                                >
                                    <Plus className="size-3" />
                                    <span>{tExtra("newCustomerTabBtn")}</span>
                                </Button>
                            ) : null}
                        </div>
                    ) : null}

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

                        {canOrder && sessionId ? (
                            <ClaimMeatOrderButton tableSessionId={sessionId} />
                        ) : null}

                        {!occupied && canWorkFloor ? (
                            <Button
                                className="h-8 rounded-xl bg-primary px-4 text-[12px] font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary-deep active:scale-95 sm:h-10 sm:px-5 sm:text-[13px]"
                                disabled={starting}
                                onClick={() => void takeTable()}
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
            sessionId &&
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
                                    {tExtra("billReadyDeliver")}
                                </span>
                                <span className="text-xs text-slate-gray font-mono">
                                    {tExtra("billNumberPrefix")}
                                    {bill.billNumber}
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
                            <span>{tExtra("showQrReceipt")}</span>
                        </Button>
                    </div>
                </div>
            ) : null}

            {/* 3. SPLIT WORKSPACE: ACTIVE ORDERS (LEFT) & TABLE SUMMARY (RIGHT) */}
            {occupied && table.mine ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-6">
                    {/* LEFT COLUMN: LIVE TICKETS (7 or 8 cols on desktop) */}
                    <TableTickets
                        session={session}
                        table={table}
                        canOrder={canOrder}
                        accentClassName={activeCustomerTone?.tickets}
                    />

                    {/* RIGHT COLUMN: TABLE TAB & ACTIONS (5 or 4 cols on desktop) */}
                    <div className="space-y-2.5 sm:space-y-4 md:col-span-5 lg:col-span-5 xl:col-span-4">
                        {/* Tab & Bill Summary Card */}
                        <div
                            className={cn(
                                "space-y-2 rounded-[14px] border p-2.5 shadow-xs sm:space-y-3 sm:rounded-[18px] sm:p-4",
                                activeCustomerTone
                                    ? cn(
                                          activeCustomerTone.tickets,
                                          activeCustomerTone.card,
                                      )
                                    : "border-hairline bg-card",
                            )}
                        >
                            <div className="flex items-center justify-between border-b border-hairline pb-1.5 sm:pb-2">
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    <Receipt className="size-3.5 text-primary" />
                                    <h3 className="text-[12.5px] font-bold text-foreground sm:text-[13.5px]">
                                        {tWaiter("tabSummary")}
                                    </h3>
                                </div>
                                <span className="rounded-full border border-hairline/60 bg-secondary/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                    {tCommon("table")} {displayTableTitle}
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
                            {bill && sessionId ? (
                                <div className="space-y-3 border-t border-hairline pt-3">
                                    <div className="rounded-[14px] bg-secondary/40 p-3 space-y-2">
                                        <div className="flex justify-between text-[12px] font-semibold text-slate-gray">
                                            <span className="inline-flex items-center gap-1.5">
                                                {tExtra(
                                                    "billNumberUpperPrefix",
                                                )}
                                                {bill.billNumber}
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
                                            <span>
                                                {tExtra("viewShowQrReceipt")}
                                            </span>
                                        </Button>
                                    </div>
                                    <WaiterCreditPanel bill={bill} />
                                    {["ON_CREDIT"].includes(bill.status) ||
                                    [
                                        "UNASSIGNED",
                                        "PENDING_APPROVAL",
                                        "ON_CREDIT",
                                    ].includes(
                                        bill.creditStatus ?? "NONE",
                                    ) ? null : (
                                        <WaiterPaymentPanel
                                            bill={bill}
                                            tableSessionId={sessionId}
                                        />
                                    )}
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
                                            {tExtra("moveTableBtn")}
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
                                            {tExtra("changeWaiterBtn")}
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
                                              ? sessionStatus === "CREDIT"
                                                  ? tWaiter("closeCreditTable")
                                                  : tWaiter("closePaidTable")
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

            {sessionAction && sessionId ? (
                <WaiterSessionActionsSheet
                    open={Boolean(sessionAction)}
                    mode={sessionAction}
                    onClose={() => setSessionAction(null)}
                    table={table}
                    sessionVersion={sessionVersion}
                />
            ) : null}

            {/* FULL SCREEN POS ORDERING SCREEN */}
            {menuOpen && sessionId ? (
                <AddOrderMenu
                    tableSessionId={sessionId}
                    expectedVersion={sessionVersion}
                    tableLabel={`${tCommon("table")} ${displayTableTitle}`}
                    onClose={() => setMenuOpen(false)}
                />
            ) : null}

            {/* Waiter QR E-Receipt & Bill Modal */}
            {bill ? (
                <CashierReceiptModal
                    open={receiptModalOpen}
                    onOpenChange={setReceiptModalOpen}
                    bill={bill}
                    tableDisplayName={displayTableTitle}
                    waiterName={table.waiterName || staff?.name || "Server"}
                    cashierName={bill.cashierName ?? undefined}
                    showSendToWaiter={false}
                    showPrintActions={false}
                />
            ) : null}
        </div>
    );
}
