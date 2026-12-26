"use client";

import { Printer, Receipt, X } from "lucide-react";
import { useTranslations } from "next-intl";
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

const KNOWN_STAGES = new Set([
    "DEPOSIT",
    "CHECK_IN",
    "PARTIAL",
    "CHECK_OUT",
    "REFUND",
]);
const KNOWN_METHODS = new Set(["CASH", "TRANSFER", "CARD"]);
const KNOWN_STAY_STATUSES = new Set([
    "RESERVED",
    "IN_HOUSE",
    "CHECKED_OUT",
    "CANCELLED",
    "NO_SHOW",
]);

/** Printable Folio Receipt Modal and thermal/browser print output. */
export default function FolioReceiptModal({
    folio,
    onClose,
}: {
    folio: RoomStayFolio;
    onClose: () => void;
}) {
    const t = useTranslations("rooms");
    const tBanks = useTranslations("paymentBanks");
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
                <td>${escapeHtml(t("roomNumber", { number: stay.roomNumber }))} (${escapeHtml(formatRoomType(stay.roomType, t))}) · ${escapeHtml(formatStayUnitLine(stay, t))}</td>
                <td style="text-align:right">${formatEtb(totals.roomChargesTotal)}</td>
            </tr>`,
            ...(totals.breakfastChargesTotal > 0
                ? [
                      `<tr>
                        <td>${escapeHtml(t("receiptPrint.breakfastLine", { nights: stay.nights, rate: formatEtb(stay.breakfastRatePerNight) }))}</td>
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
                ? `<tr><td colspan="3" style="color:#666">${escapeHtml(t("receiptPrint.noPaymentsRow"))}</td></tr>`
                : activePayments
                      .map(p => {
                          const signed =
                              p.paymentStage === "REFUND"
                                  ? -Math.abs(p.amount)
                                  : p.amount;
                          const stageLabel = KNOWN_STAGES.has(p.paymentStage)
                              ? t(`paymentStages.${p.paymentStage}`)
                              : p.paymentStage;
                          const methodLabel = KNOWN_METHODS.has(p.method)
                              ? t(`paymentMethods.${p.method}`)
                              : p.method;
                          const label =
                              p.method === "TRANSFER"
                                  ? `${t("receiptPrint.transferChannel", {
                                        bank: p.bankProvider
                                            ? paymentBankLabel(
                                                  p.bankProvider,
                                                  undefined,
                                                  tBanks,
                                              )
                                            : t("receiptPrint.bankFallback"),
                                    })}${p.referenceNumber ? ` · ${escapeHtml(t("folio.refPrefix", { ref: p.referenceNumber }))}` : ""}`
                                  : escapeHtml(methodLabel);
                          return `<tr>
                            <td>${fmtDateTime(p.paidAt)}</td>
                            <td>${escapeHtml(stageLabel)} · ${label}</td>
                            <td style="text-align:right">${formatEtb(signed)}</td>
                        </tr>`;
                      })
                      .join("");

        const statusLabel = KNOWN_STAY_STATUSES.has(stay.status)
            ? t(`stayStatuses.${stay.status}`)
            : stay.status;

        win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(t("receiptPrint.docTitle", { room: stay.roomNumber }))}</title>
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
      <div class="muted">${escapeHtml(folio.branchName)} · ${escapeHtml(t("receiptPrint.hotelGuestFolio"))}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-weight:700;">${escapeHtml(t("receiptPrint.roomSummary", { room: stay.roomNumber, roomType: formatRoomType(stay.roomType, t) }))}</div>
      <div class="muted">${stay.reservationCode ? escapeHtml(stay.reservationCode) : ""}</div>
      <div class="muted">${escapeHtml(t("receiptPrint.printedAt", { date: fmtDateTime(new Date().toISOString()) }))}</div>
    </div>
  </div>

  <div class="row">
    <div>
      <div class="muted">${escapeHtml(t("receiptPrint.guestLabel"))}</div>
      <div style="font-weight:600">${escapeHtml(stay.guestName)}</div>
      ${stay.guestPhone ? `<div class="muted">${escapeHtml(stay.guestPhone)}</div>` : ""}
      <div class="muted">${escapeHtml(t("receiptPrint.adultsPart", { count: stay.adults }))}${stay.kids ? escapeHtml(t("receiptPrint.childrenPart", { count: stay.kids })) : ""}</div>
    </div>
    <div style="text-align:right;">
      <div class="muted">${escapeHtml(stay.stayMode === "DAY_USE" ? t("receiptPrint.dayUseWindow") : t("receiptPrint.stayDates"))}</div>
      <div>${escapeHtml(t("receiptPrint.inLabel"))} ${stay.stayMode === "DAY_USE" ? fmtDateTime(stay.checkInAt) : fmtDate(stay.checkInAt)}</div>
      <div>${escapeHtml(t("receiptPrint.outLabel"))} ${stay.stayMode === "DAY_USE" ? fmtDateTime(stay.checkedOutAt || stay.plannedCheckOutAt) : fmtDate(stay.checkedOutAt || stay.plannedCheckOutAt)} (${escapeHtml(formatStayDurationShort(stay, t))})</div>
      <div class="muted">${escapeHtml(t("receiptPrint.statusLabel", { status: statusLabel }))}</div>
    </div>
  </div>

  <h3 style="margin:18px 0 4px;font-size:13px;">${escapeHtml(t("receiptPrint.chargesHeading"))}</h3>
  <table>
    <thead><tr><th>${escapeHtml(t("receiptPrint.colDescription"))}</th><th style="text-align:right">${escapeHtml(t("receiptPrint.colAmount"))}</th></tr></thead>
    <tbody>${chargeRows}</tbody>
  </table>

  <h3 style="margin:18px 0 4px;font-size:13px;">${escapeHtml(t("receiptPrint.paymentsReceivedHeading"))}</h3>
  <table>
    <thead><tr><th>${escapeHtml(t("receiptPrint.colDate"))}</th><th>${escapeHtml(t("receiptPrint.colMethod"))}</th><th style="text-align:right">${escapeHtml(t("receiptPrint.colAmount"))}</th></tr></thead>
    <tbody>${paymentRows}</tbody>
  </table>

  <table class="totals">
    <tr><td>${escapeHtml(t("receiptPrint.colSubtotal"))}</td><td style="text-align:right">${formatEtb(totals.subtotal)}</td></tr>
    ${totals.discountTotal > 0 ? `<tr><td>${escapeHtml(t("receiptPrint.colDiscount"))}</td><td style="text-align:right">-${formatEtb(totals.discountTotal)}</td></tr>` : ""}
    <tr><td><strong>${escapeHtml(t("receiptPrint.colTotalDue"))}</strong></td><td style="text-align:right"><strong>${formatEtb(totals.totalDue)}</strong></td></tr>
    <tr><td>${escapeHtml(t("receiptPrint.colTotalPaid"))}</td><td style="text-align:right">${formatEtb(totals.amountPaid)}</td></tr>
    <tr><td class="grand">${escapeHtml(totals.balanceRemaining < 0 ? t("receiptPrint.colCreditChange") : t("receiptPrint.colBalanceDue"))}</td><td class="grand" style="text-align:right">${formatEtb(Math.abs(totals.balanceRemaining))}</td></tr>
  </table>

  <div class="footer">${escapeHtml(t("receiptPrint.thankYouFooter", { name: folio.restaurantName }))}</div>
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
                aria-label={t("closeAria")}
            />
            <div className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl">
                <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
                    <div className="flex items-center gap-2">
                        <Receipt className="size-4 text-brand" />
                        <h3 className="text-[15px] font-semibold">
                            {t("receiptPrint.modalTitle", {
                                room: stay.roomNumber,
                            })}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90"
                        >
                            <Printer className="size-3.5" />
                            {t("receiptPrint.printBtn")}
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
                                {t("roomNumber", { number: stay.roomNumber })} ·{" "}
                                {formatRoomType(stay.roomType, t)}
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
                            <p className="text-slate-gray">
                                {t("receiptPrint.guestLabel")}
                            </p>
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
                                    ? t("receiptPrint.dayUseHeading")
                                    : t("receiptPrint.stayHeading")}
                            </p>
                            <p>
                                {stay.stayMode === "DAY_USE"
                                    ? `${fmtDate(stay.checkInAt)} · ${fmtShortTime(stay.checkInAt)} → ${fmtShortTime(stay.checkedOutAt || stay.plannedCheckOutAt)}`
                                    : `${fmtDate(stay.checkInAt)} → ${fmtDate(stay.checkedOutAt || stay.plannedCheckOutAt)}`}
                            </p>
                            <p className="text-slate-gray">
                                {formatStayDurationShort(stay, t)}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-1.5 border-t border-hairline pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-gray">
                            {t("receiptPrint.chargesHeading")}
                        </p>
                        <div className="flex justify-between py-1">
                            <span>
                                {t("roomNumber", { number: stay.roomNumber })} (
                                {formatStayUnitLine(stay, t)})
                            </span>
                            <span className="tabular-nums font-medium">
                                {formatEtb(totals.roomChargesTotal)}
                            </span>
                        </div>
                        {totals.breakfastChargesTotal > 0 && (
                            <div className="flex justify-between py-1">
                                <span>
                                    {t("receiptPrint.breakfastRow", {
                                        nights: stay.nights,
                                        rate: formatEtb(
                                            stay.breakfastRatePerNight,
                                        ),
                                    })}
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
                            {t("receiptPrint.paymentsHeading")}
                        </p>
                        {activePayments.length === 0 ? (
                            <p className="text-[12px] text-slate-gray">
                                {t("receiptPrint.noPaymentsRecorded")}
                            </p>
                        ) : (
                            activePayments.map(p => (
                                <div
                                    key={p.id}
                                    className="flex justify-between gap-2 py-1 text-[12px]"
                                >
                                    <span>
                                        {fmtDateTime(p.paidAt)} ·{" "}
                                        {KNOWN_STAGES.has(p.paymentStage)
                                            ? t(
                                                  `paymentStages.${p.paymentStage}`,
                                              )
                                            : p.paymentStage}{" "}
                                        ·{" "}
                                        {KNOWN_METHODS.has(p.method)
                                            ? t(`paymentMethods.${p.method}`)
                                            : p.method}
                                        {p.bankProvider
                                            ? ` (${paymentBankLabel(p.bankProvider, undefined, tBanks)})`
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
                            <span className="text-slate-gray">
                                {t("receiptPrint.colSubtotal")}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(totals.subtotal)}
                            </span>
                        </div>
                        {totals.discountTotal > 0 && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span>{t("receiptPrint.colDiscount")}</span>
                                <span className="tabular-nums">
                                    -{formatEtb(totals.discountTotal)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between font-semibold">
                            <span>{t("receiptPrint.colTotalDue")}</span>
                            <span className="tabular-nums">
                                {formatEtb(totals.totalDue)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-gray">
                                {t("receiptPrint.colTotalPaid")}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(totals.amountPaid)}
                            </span>
                        </div>
                        <div className="mt-1 flex justify-between border-t border-hairline pt-2 text-[15px] font-bold">
                            <span>
                                {totals.balanceRemaining < 0
                                    ? t("receiptPrint.colCreditOverpaid")
                                    : t("receiptPrint.colBalanceDue")}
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
