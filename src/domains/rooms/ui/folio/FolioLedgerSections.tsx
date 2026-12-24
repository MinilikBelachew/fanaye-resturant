"use client";

import {
    CheckCircle2,
    Coffee,
    ExternalLink,
    Trash2,
    UtensilsCrossed,
} from "lucide-react";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { cn } from "@/lib/utils";
import { formatRoomType } from "../RoomPaymentFields";
import { fmtDateTime, formatStayUnitLine } from "./folioFormat";
import { type StayFolioState } from "./useStayFolio";

/** Open food sessions, itemized charges, payment history, and notes/ID photo inside StayFolioSheet. */
export default function FolioLedgerSections({
    state,
}: {
    state: StayFolioState;
}) {
    const {
        folio,
        stay,
        totals,
        isEditable,
        postingFood,
        closingSession,
        handleVoidCharge,
        handleVoidPayment,
        handlePostSession,
        handleCloseSession,
    } = state;

    if (!folio || !stay || !totals) return null;

    return (
        <>
            {/* Open Room Service Sessions (live from Waiter) */}
            {folio.roomSessions.some(s => s.status !== "CLOSED") && (
                <section className="space-y-2 rounded-2xl border border-amber-300/60 bg-amber-50/50 p-3.5 dark:border-amber-700/40 dark:bg-amber-950/20">
                    <div className="flex items-center gap-2 text-[12px] font-semibold text-amber-900 dark:text-amber-200">
                        <UtensilsCrossed className="size-3.5" />
                        Open Room Service Orders (must settle or post to room
                        before check-out)
                    </div>
                    {folio.roomSessions
                        .filter(s => s.status !== "CLOSED")
                        .map(s => (
                            <div
                                key={s.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-background p-3 text-[12px]"
                            >
                                <div>
                                    <p className="font-medium">
                                        {s.items.length > 0
                                            ? s.items
                                                  .map(
                                                      i =>
                                                          `${i.quantity}× ${i.itemName}`,
                                                  )
                                                  .join(", ")
                                            : "Empty session"}
                                    </p>
                                    <p className="text-[11px] text-slate-gray">
                                        Status: {s.status}
                                        {s.waiterName
                                            ? ` · Waiter: ${s.waiterName}`
                                            : ""}
                                        {s.billNumber
                                            ? ` · Bill #${s.billNumber} (${formatEtb(s.billTotal ?? 0)})`
                                            : ""}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    {s.status === "PAID" ||
                                    s.items.length === 0 ? (
                                        <button
                                            type="button"
                                            disabled={closingSession}
                                            onClick={() =>
                                                void handleCloseSession(s.id)
                                            }
                                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                        >
                                            <CheckCircle2 className="size-3" />
                                            Close session
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={postingFood}
                                            onClick={() =>
                                                void handlePostSession(s.id)
                                            }
                                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-brand px-2.5 text-[11px] font-semibold text-white hover:bg-brand/90 disabled:opacity-50"
                                        >
                                            Post to room folio
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                </section>
            )}

            {/* Itemized Charges */}
            <section className="space-y-2">
                <h3 className="text-[12px] font-semibold uppercase tracking-wide text-slate-gray">
                    Charges Breakdown
                </h3>
                <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-card text-[13px]">
                    <div className="flex items-center justify-between px-4 py-2.5">
                        <div>
                            <p className="font-medium">
                                Room {stay.roomNumber} ·{" "}
                                {formatRoomType(stay.roomType)}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {formatStayUnitLine(stay)}
                            </p>
                        </div>
                        <span className="tabular-nums font-semibold">
                            {formatEtb(totals.roomChargesTotal)}
                        </span>
                    </div>
                    {stay.mealPlan === "BREAKFAST" && (
                        <div className="flex items-center justify-between px-4 py-2.5">
                            <div className="flex items-center gap-2">
                                <Coffee className="size-3.5 text-amber-500" />
                                <div>
                                    <p className="font-medium">
                                        Breakfast plan
                                    </p>
                                    <p className="text-[11px] text-slate-gray">
                                        {stay.breakfastRatePerNight > 0
                                            ? `${stay.nights} night(s) × ${formatEtb(stay.breakfastRatePerNight)}`
                                            : "Included in room rate"}
                                    </p>
                                </div>
                            </div>
                            <span className="tabular-nums font-semibold">
                                {formatEtb(totals.breakfastChargesTotal)}
                            </span>
                        </div>
                    )}
                    {stay.discountAmount > 0 && (
                        <div className="flex items-center justify-between px-4 py-2.5 text-emerald-700 dark:text-emerald-400">
                            <p className="text-[12px] font-medium">
                                Stay discount
                            </p>
                            <span className="tabular-nums font-semibold">
                                -{formatEtb(stay.discountAmount)}
                            </span>
                        </div>
                    )}
                    {folio.charges.map(c => (
                        <div
                            key={c.id}
                            className={cn(
                                "flex items-center justify-between gap-3 px-4 py-2.5",
                                c.voidedAt && "bg-secondary/40 opacity-60",
                            )}
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={cn(
                                            "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                                            c.chargeType === "ROOM_SERVICE"
                                                ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
                                                : c.chargeType === "DISCOUNT"
                                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                                  : "bg-secondary text-slate-gray",
                                        )}
                                    >
                                        {c.chargeType.replaceAll("_", " ")}
                                    </span>
                                    <p
                                        className={cn(
                                            "truncate text-[13px] font-medium",
                                            c.voidedAt && "line-through",
                                        )}
                                    >
                                        {c.description}
                                    </p>
                                </div>
                                <p className="mt-0.5 text-[11px] text-slate-gray">
                                    {fmtDateTime(c.createdAt)}
                                    {c.quantity !== 1
                                        ? ` · ${c.quantity} × ${formatEtb(c.unitAmount)}`
                                        : ""}
                                    {c.createdByName
                                        ? ` · ${c.createdByName}`
                                        : ""}
                                    {c.voidedAt
                                        ? ` · Voided: ${c.voidReason}`
                                        : ""}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <span
                                    className={cn(
                                        "tabular-nums font-semibold",
                                        c.totalAmount < 0 &&
                                            "text-emerald-700 dark:text-emerald-400",
                                        c.voidedAt && "line-through",
                                    )}
                                >
                                    {formatEtb(c.totalAmount)}
                                </span>
                                {!c.voidedAt && isEditable && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleVoidCharge(
                                                c.id,
                                                c.description,
                                            )
                                        }
                                        title="Void charge"
                                        className="rounded p-1 text-slate-gray hover:bg-destructive-soft-hover hover:text-destructive"
                                    >
                                        <Trash2 className="size-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Payments History */}
            <section className="space-y-2">
                <h3 className="text-[12px] font-semibold uppercase tracking-wide text-slate-gray">
                    Payments & Deposits
                </h3>
                {folio.payments.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-hairline bg-card px-4 py-6 text-center text-[12px] text-slate-gray">
                        No payments recorded yet.
                    </p>
                ) : (
                    <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-card text-[13px]">
                        {folio.payments.map(p => {
                            const imgUrl = p.receiptImageUrl
                                ? filePublicUrl(p.receiptImageUrl) ||
                                  p.receiptImageUrl
                                : null;
                            const isRefund = p.paymentStage === "REFUND";
                            return (
                                <div
                                    key={p.id}
                                    className={cn(
                                        "flex items-start justify-between gap-3 px-4 py-2.5",
                                        p.voidedAt &&
                                            "bg-secondary/40 opacity-60",
                                    )}
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase text-foreground">
                                                {p.paymentStage.replaceAll(
                                                    "_",
                                                    " ",
                                                )}
                                            </span>
                                            <span
                                                className={cn(
                                                    "font-medium",
                                                    p.voidedAt &&
                                                        "line-through",
                                                )}
                                            >
                                                {p.method}
                                                {p.bankProvider
                                                    ? ` · ${paymentBankLabel(p.bankProvider)}`
                                                    : ""}
                                            </span>
                                            {p.referenceNumber && (
                                                <span className="text-[11px] text-slate-gray">
                                                    Ref: {p.referenceNumber}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {fmtDateTime(p.paidAt)}
                                            {p.collectedByName
                                                ? ` · ${p.collectedByName}`
                                                : ""}
                                            {p.note ? ` · ${p.note}` : ""}
                                            {p.voidedAt
                                                ? ` · Voided: ${p.voidReason}`
                                                : ""}
                                        </p>
                                        {imgUrl && (
                                            <a
                                                href={imgUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-brand hover:underline"
                                            >
                                                View transfer receipt
                                                <ExternalLink className="size-3" />
                                            </a>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <span
                                            className={cn(
                                                "tabular-nums font-semibold",
                                                isRefund
                                                    ? "text-rose-600 dark:text-rose-400"
                                                    : "text-emerald-700 dark:text-emerald-400",
                                                p.voidedAt && "line-through",
                                            )}
                                        >
                                            {isRefund ? "-" : "+"}
                                            {formatEtb(Math.abs(p.amount))}
                                        </span>
                                        {!p.voidedAt && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleVoidPayment(
                                                        p.id,
                                                        p.amount,
                                                    )
                                                }
                                                title="Void payment"
                                                className="rounded p-1 text-slate-gray hover:bg-destructive-soft-hover hover:text-destructive"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Notes & Guest ID photo */}
            {(stay.notes || stay.guestIdImageUrl) && (
                <section className="space-y-2 rounded-2xl border border-hairline bg-card p-3.5 text-[12px]">
                    {stay.notes && (
                        <p className="text-slate-gray">
                            <span className="font-semibold text-foreground">
                                Notes:{" "}
                            </span>
                            {stay.notes}
                        </p>
                    )}
                    {stay.guestIdImageUrl && (
                        <div>
                            <p className="mb-1 text-[11px] font-medium text-slate-gray">
                                Guest ID photo
                            </p>
                            <a
                                href={
                                    filePublicUrl(stay.guestIdImageUrl) ||
                                    stay.guestIdImageUrl
                                }
                                target="_blank"
                                rel="noreferrer"
                            >
                                <img
                                    src={
                                        filePublicUrl(stay.guestIdImageUrl) ||
                                        stay.guestIdImageUrl
                                    }
                                    alt="Guest ID"
                                    className="h-24 rounded-xl border border-hairline object-cover"
                                />
                            </a>
                        </div>
                    )}
                </section>
            )}
        </>
    );
}
