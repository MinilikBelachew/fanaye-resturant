"use client";

import { Printer, Receipt, X } from "lucide-react";
import { type RoomStayFolio } from "@/context/services/roomsApi";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { formatRoomType } from "../RoomPaymentFields";
import {
    escapeHtml,
    fmtDate,
    fmtDateTime,
    fmtShortTime,
    formatStayDurationShort,
    formatStayUnitLine,
} from "./folioFormat";

/** Printable Folio Receipt Modal and thermal/browser print output. */
export default function FolioReceiptModal({
    folio,
    onClose,
}: {
    folio: RoomStayFolio;
    onClose: () => void;
}) {
    const { stay, totals } = folio;
    const activeCharges = folio.charges.filter(c => !c.voidedAt);
    const activePayments = folio.payments.filter(p => !p.voidedAt);

    function handlePrint() {
        const win = window.open("", "_blank", "width=800,height=900");
        if (!win) {
            window.print();
            return;
        }
        const chargeRows = [
            `<tr>
                <td>Room ${stay.roomNumber} (${formatRoomType(stay.roomType)}) · ${escapeHtml(formatStayUnitLine(stay))}</td>
                <td style="text-align:right">${formatEtb(totals.roomChargesTotal)}</td>
            </tr>`,
            ...(totals.breakfastChargesTotal > 0
                ? [
                      `<tr>
                        <td>Breakfast plan · ${stay.nights} night(s) × ${formatEtb(stay.breakfastRatePerNight)}</td>
                        <td style="text-align:right">${formatEtb(totals.breakfastChargesTotal)}</td>
                    </tr>`,
                  ]
                : []),
            ...activeCharges.map(
                c => `<tr>
                    <td>${escapeHtml(c.description)}${c.quantity !== 1 ? ` (${c.quantity} × ${formatEtb(c.unitAmount)})` : ""}</td>
                    <td style="text-align:right">${formatEtb(c.totalAmount)}</td>
                </tr>`,
            ),
        ].join("");

        const paymentRows =
            activePayments.length === 0
                ? `<tr><td colspan="3" style="color:#666">No payments recorded yet</td></tr>`
                : activePayments
                      .map(p => {
                          const signed =
                              p.paymentStage === "REFUND"
                                  ? -Math.abs(p.amount)
                                  : p.amount;
                          const label =
                              p.method === "TRANSFER"
                                  ? `Transfer (${p.bankProvider ? paymentBankLabel(p.bankProvider) : "Bank"})${p.referenceNumber ? ` · Ref: ${escapeHtml(p.referenceNumber)}` : ""}`
                                  : p.method;
                          return `<tr>
                            <td>${fmtDateTime(p.paidAt)}</td>
                            <td>${escapeHtml(p.paymentStage)} · ${label}</td>
                            <td style="text-align:right">${formatEtb(signed)}</td>
                        </tr>`;
                      })
                      .join("");

        win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Guest Folio · Room ${escapeHtml(stay.roomNumber)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 32px; color: #111; font-size: 13px; }
  h1 { margin: 0; font-size: 20px; }
  .muted { color: #555; font-size: 12px; }
  .row { display: flex; justify-content: space-between; margin-top: 16px; padding-bottom: 12px; border-bottom: 1px solid #ddd; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; }
  th, td { padding: 7px 4px; border-bottom: 1px solid #eee; text-align: left; }
  th { font-size: 11px; text-transform: uppercase; color: #555; border-bottom: 1px solid #ccc; }
  .totals { margin-top: 16px; width: 280px; margin-left: auto; }
  .totals td { border: none; padding: 4px; }
  .grand { font-size: 15px; font-weight: 700; border-top: 2px solid #111 !important; padding-top: 8px !important; }
  .footer { margin-top: 32px; text-align: center; font-size: 11px; color: #666; }
  @media print { body { margin: 16px; } }
</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <h1>${escapeHtml(folio.restaurantName)}</h1>
      <div class="muted">${escapeHtml(folio.branchName)} · Hotel Guest Folio</div>
    </div>
    <div style="text-align:right;">
      <div style="font-weight:700;">Room ${escapeHtml(stay.roomNumber)} (${escapeHtml(formatRoomType(stay.roomType))})</div>
      <div class="muted">${stay.reservationCode ? escapeHtml(stay.reservationCode) : ""}</div>
      <div class="muted">Printed ${fmtDateTime(new Date().toISOString())}</div>
    </div>
  </div>

  <div class="row">
    <div>
      <div class="muted">Guest</div>
      <div style="font-weight:600">${escapeHtml(stay.guestName)}</div>
      ${stay.guestPhone ? `<div class="muted">${escapeHtml(stay.guestPhone)}</div>` : ""}
      <div class="muted">${stay.adults} adult(s)${stay.kids ? `, ${stay.kids} child(ren)` : ""}</div>
    </div>
    <div style="text-align:right;">
      <div class="muted">${stay.stayMode === "DAY_USE" ? "Day-Use Window" : "Stay Dates"}</div>
      <div>In: ${stay.stayMode === "DAY_USE" ? fmtDateTime(stay.checkInAt) : fmtDate(stay.checkInAt)}</div>
      <div>Out: ${stay.stayMode === "DAY_USE" ? fmtDateTime(stay.checkedOutAt || stay.plannedCheckOutAt) : fmtDate(stay.checkedOutAt || stay.plannedCheckOutAt)} (${escapeHtml(formatStayDurationShort(stay))})</div>
      <div class="muted">Status: ${escapeHtml(stay.status)}</div>
    </div>
  </div>

  <h3 style="margin:18px 0 4px;font-size:13px;">Charges</h3>
  <table>
    <thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${chargeRows}</tbody>
  </table>

  <h3 style="margin:18px 0 4px;font-size:13px;">Payments Received</h3>
  <table>
    <thead><tr><th>Date</th><th>Method</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${paymentRows}</tbody>
  </table>

  <table class="totals">
    <tr><td>Subtotal</td><td style="text-align:right">${formatEtb(totals.subtotal)}</td></tr>
    ${totals.discountTotal > 0 ? `<tr><td>Discount</td><td style="text-align:right">-${formatEtb(totals.discountTotal)}</td></tr>` : ""}
    <tr><td><strong>Total Due</strong></td><td style="text-align:right"><strong>${formatEtb(totals.totalDue)}</strong></td></tr>
    <tr><td>Total Paid</td><td style="text-align:right">${formatEtb(totals.amountPaid)}</td></tr>
    <tr><td class="grand">${totals.balanceRemaining < 0 ? "Credit / Change" : "Balance Due"}</td><td class="grand" style="text-align:right">${formatEtb(Math.abs(totals.balanceRemaining))}</td></tr>
  </table>

  <div class="footer">Thank you for staying with ${escapeHtml(folio.restaurantName)}!</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
        win.document.close();
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <div className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl">
                <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
                    <div className="flex items-center gap-2">
                        <Receipt className="size-4 text-brand" />
                        <h3 className="text-[15px] font-semibold">
                            Guest Folio Receipt · Room {stay.roomNumber}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90"
                        >
                            <Printer className="size-3.5" />
                            Print
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-full p-1.5 text-slate-gray hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>
                <div className="space-y-4 overflow-y-auto p-5 text-[13px]">
                    <div className="flex items-start justify-between border-b border-hairline pb-3">
                        <div>
                            <p className="text-[16px] font-bold">
                                {folio.restaurantName}
                            </p>
                            <p className="text-[12px] text-slate-gray">
                                {folio.branchName}
                            </p>
                        </div>
                        <div className="text-right text-[12px]">
                            <p className="font-semibold">
                                Room {stay.roomNumber} ·{" "}
                                {formatRoomType(stay.roomType)}
                            </p>
                            {stay.reservationCode && (
                                <p className="text-slate-gray">
                                    {stay.reservationCode}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[12px]">
                        <div>
                            <p className="text-slate-gray">Guest</p>
                            <p className="font-semibold">{stay.guestName}</p>
                            {stay.guestPhone && (
                                <p className="text-slate-gray">
                                    {stay.guestPhone}
                                </p>
                            )}
                        </div>
                        <div className="text-right">
                            <p className="text-slate-gray">
                                {stay.stayMode === "DAY_USE"
                                    ? "Day-Use"
                                    : "Stay"}
                            </p>
                            <p>
                                {stay.stayMode === "DAY_USE"
                                    ? `${fmtDate(stay.checkInAt)} · ${fmtShortTime(stay.checkInAt)} → ${fmtShortTime(stay.checkedOutAt || stay.plannedCheckOutAt)}`
                                    : `${fmtDate(stay.checkInAt)} → ${fmtDate(stay.checkedOutAt || stay.plannedCheckOutAt)}`}
                            </p>
                            <p className="text-slate-gray">
                                {formatStayDurationShort(stay)}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-1.5 border-t border-hairline pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-gray">
                            Charges
                        </p>
                        <div className="flex justify-between py-1">
                            <span>
                                Room {stay.roomNumber} (
                                {formatStayUnitLine(stay)})
                            </span>
                            <span className="tabular-nums font-medium">
                                {formatEtb(totals.roomChargesTotal)}
                            </span>
                        </div>
                        {totals.breakfastChargesTotal > 0 && (
                            <div className="flex justify-between py-1">
                                <span>
                                    Breakfast ({stay.nights} ×{" "}
                                    {formatEtb(stay.breakfastRatePerNight)})
                                </span>
                                <span className="tabular-nums font-medium">
                                    {formatEtb(totals.breakfastChargesTotal)}
                                </span>
                            </div>
                        )}
                        {activeCharges.map(c => (
                            <div
                                key={c.id}
                                className="flex justify-between gap-2 py-1"
                            >
                                <span className="text-foreground">
                                    {c.description}
                                </span>
                                <span className="shrink-0 tabular-nums font-medium">
                                    {formatEtb(c.totalAmount)}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-1.5 border-t border-hairline pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-gray">
                            Payments
                        </p>
                        {activePayments.length === 0 ? (
                            <p className="text-[12px] text-slate-gray">
                                No payments recorded.
                            </p>
                        ) : (
                            activePayments.map(p => (
                                <div
                                    key={p.id}
                                    className="flex justify-between gap-2 py-1 text-[12px]"
                                >
                                    <span>
                                        {fmtDateTime(p.paidAt)} ·{" "}
                                        {p.paymentStage} · {p.method}
                                        {p.bankProvider
                                            ? ` (${paymentBankLabel(p.bankProvider)})`
                                            : ""}
                                        {p.referenceNumber
                                            ? ` · ${p.referenceNumber}`
                                            : ""}
                                    </span>
                                    <span className="shrink-0 tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                                        {p.paymentStage === "REFUND" ? "-" : ""}
                                        {formatEtb(Math.abs(p.amount))}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="space-y-1 rounded-xl border border-hairline bg-secondary/40 p-3 text-[13px]">
                        <div className="flex justify-between">
                            <span className="text-slate-gray">Subtotal</span>
                            <span className="tabular-nums">
                                {formatEtb(totals.subtotal)}
                            </span>
                        </div>
                        {totals.discountTotal > 0 && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span>Discount</span>
                                <span className="tabular-nums">
                                    -{formatEtb(totals.discountTotal)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between font-semibold">
                            <span>Total Due</span>
                            <span className="tabular-nums">
                                {formatEtb(totals.totalDue)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-gray">Total Paid</span>
                            <span className="tabular-nums">
                                {formatEtb(totals.amountPaid)}
                            </span>
                        </div>
                        <div className="mt-1 flex justify-between border-t border-hairline pt-2 text-[15px] font-bold">
                            <span>
                                {totals.balanceRemaining < 0
                                    ? "Credit / Overpaid"
                                    : "Balance Due"}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(Math.abs(totals.balanceRemaining))}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
