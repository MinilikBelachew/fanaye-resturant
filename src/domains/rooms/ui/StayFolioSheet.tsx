"use client";

import { BedDouble, Pencil, Plus, Printer, Wallet, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
    formatRoomType,
    PaymentStatusBadge,
    StayStatusBadge,
} from "./RoomPaymentFields";
import EditStayModal from "./folio/EditStayModal";
import FolioInlineForms from "./folio/FolioInlineForms";
import FolioLedgerSections from "./folio/FolioLedgerSections";
import FolioReceiptModal from "./folio/FolioReceiptModal";
import {
    fmtDate,
    fmtShortTime,
    formatStayDurationShort,
} from "./folio/folioFormat";
import { useStayFolio } from "./folio/useStayFolio";

// ── Main Slide-Over Folio Drawer ─────────────────────────────────────────────
export default function StayFolioSheet({
    stayId,
    onClose,
    onRequestCheckOut,
}: {
    stayId: string | null;
    onClose: () => void;
    onRequestCheckOut?: (stayId: string) => void;
}) {
    const t = useTranslations("rooms");
    const state = useStayFolio(stayId);

    if (!stayId) return null;

    const {
        folio,
        stay,
        totals,
        isEditable,
        isLoading,
        isFetching,
        setActiveForm,
        showReceipt,
        setShowReceipt,
        showEdit,
        setShowEdit,
        openPayForm,
    } = state;

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label={t("closeAria")}
            />
            <aside className="absolute inset-y-0 right-0 z-10 flex h-full w-[40rem] max-w-[calc(100vw-0.5rem)] flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-250">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            <BedDouble className="size-4" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-[16px] font-semibold">
                                    {stay
                                        ? `${t("roomNumber", { number: stay.roomNumber })} · ${stay.guestName}`
                                        : t("folio.guestFolioTitle")}
                                </h2>
                                {stay && (
                                    <StayStatusBadge status={stay.status} />
                                )}
                                {totals && (
                                    <PaymentStatusBadge
                                        status={totals.paymentStatus}
                                        balanceRemaining={
                                            totals.balanceRemaining
                                        }
                                    />
                                )}
                            </div>
                            {stay && (
                                <p className="mt-0.5 text-[12px] text-slate-gray">
                                    {[
                                        stay.reservationCode,
                                        formatRoomType(stay.roomType, t),
                                        stay.stayMode === "DAY_USE"
                                            ? `${fmtDate(stay.checkInAt)} · ${fmtShortTime(stay.checkInAt)} → ${fmtShortTime(stay.checkedOutAt || stay.plannedCheckOutAt)}`
                                            : `${fmtDate(stay.checkInAt)} → ${fmtDate(stay.checkedOutAt || stay.plannedCheckOutAt)}`,
                                        formatStayDurationShort(stay, t),
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                        {folio && (
                            <button
                                type="button"
                                onClick={() => setShowReceipt(true)}
                                title={t("folio.receiptPrintTitle")}
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline px-2.5 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Printer className="size-3.5" />
                                <span className="hidden sm:inline">
                                    {t("folio.receiptBtn")}
                                </span>
                            </button>
                        )}
                        {folio && isEditable && (
                            <button
                                type="button"
                                onClick={() => setShowEdit(true)}
                                title={t("folio.editTitle")}
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline px-2.5 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Pencil className="size-3.5" />
                                <span className="hidden sm:inline">
                                    {t("folio.editBtn")}
                                </span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-full p-1.5 text-slate-gray hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
                    {isLoading || !folio || !stay || !totals ? (
                        <div className="flex min-h-[240px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                            <RestorchSpinner className="size-4" />
                            {t("folio.loadingFolio")}
                        </div>
                    ) : (
                        <>
                            {/* Totals KPI strip */}
                            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline">
                                <div className="bg-card px-3.5 py-3">
                                    <p className="text-[11px] text-slate-gray">
                                        {t("folio.totalCharges")}
                                    </p>
                                    <p className="mt-1 text-[17px] font-semibold tabular-nums">
                                        {formatEtb(totals.totalDue)}
                                    </p>
                                </div>
                                <div className="bg-card px-3.5 py-3">
                                    <p className="text-[11px] text-slate-gray">
                                        {t("folio.totalPaid")}
                                    </p>
                                    <p className="mt-1 text-[17px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                        {formatEtb(totals.amountPaid)}
                                    </p>
                                </div>
                                <div className="bg-card px-3.5 py-3">
                                    <p className="text-[11px] text-slate-gray">
                                        {totals.balanceRemaining < -0.01
                                            ? t("folio.creditOwed")
                                            : t("folio.balanceDue")}
                                    </p>
                                    <p
                                        className={cn(
                                            "mt-1 text-[17px] font-semibold tabular-nums",
                                            totals.balanceRemaining > 0.01
                                                ? "text-rose-600 dark:text-rose-400"
                                                : "text-emerald-700 dark:text-emerald-400",
                                        )}
                                    >
                                        {formatEtb(
                                            Math.abs(totals.balanceRemaining),
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Quick Action Bar */}
                            <div className="flex flex-wrap items-center gap-2">
                                {stay.status !== "CANCELLED" &&
                                    stay.status !== "NO_SHOW" && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openPayForm("payment")
                                            }
                                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[12px] font-semibold text-white hover:bg-brand/90"
                                        >
                                            <Wallet className="size-3.5" />
                                            {stay.status === "RESERVED"
                                                ? t("folio.recordDeposit")
                                                : t("folio.collectPayment")}
                                        </button>
                                    )}
                                {isEditable && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveForm("charge")}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                                    >
                                        <Plus className="size-3.5" />
                                        {t("folio.addChargeDiscount")}
                                    </button>
                                )}
                                {totals.amountPaid > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => openPayForm("refund")}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground"
                                    >
                                        {t("folio.refundBtn")}
                                    </button>
                                )}
                                {isFetching && (
                                    <RestorchSpinner className="ml-auto size-3.5 text-slate-gray" />
                                )}
                            </div>

                            <FolioInlineForms state={state} />
                            <FolioLedgerSections state={state} />
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-hairline px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        {t("closeAria")}
                    </button>
                    {stay?.status === "IN_HOUSE" && onRequestCheckOut && (
                        <button
                            type="button"
                            onClick={() => onRequestCheckOut(stay.id)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90"
                        >
                            {t("folio.proceedToCheckOut")}
                        </button>
                    )}
                </div>
            </aside>

            {showReceipt && folio && (
                <FolioReceiptModal
                    folio={folio}
                    onClose={() => setShowReceipt(false)}
                />
            )}
            {showEdit && folio && (
                <EditStayModal
                    folio={folio}
                    onClose={() => setShowEdit(false)}
                />
            )}
        </div>
    );
}
