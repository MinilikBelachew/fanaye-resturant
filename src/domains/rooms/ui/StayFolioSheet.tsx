"use client";

import { useEffect, useState } from "react";
import {
    BedDouble,
    CheckCircle2,
    Coffee,
    ExternalLink,
    Pencil,
    Plus,
    Printer,
    Receipt,
    Sun,
    Trash2,
    UtensilsCrossed,
    Wallet,
    X,
} from "lucide-react";
import {
    useAddFolioChargeMutation,
    useHotelRoomsQuery,
    useRecordStayPaymentMutation,
    useStayFolioQuery,
    useUpdateRoomStayMutation,
    useVoidFolioChargeMutation,
    useVoidStayPaymentMutation,
    type RoomPaymentStage,
    type RoomStay,
    type RoomStayFolio,
    type StayMode,
} from "@/context/services/roomsApi";
import {
    useCloseRoomSessionMutation,
    usePostRoomSessionToFolioMutation,
} from "@/context/services/billingApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    draftToPaymentInput,
    emptyPaymentDraft,
    formatRoomType,
    PaymentStatusBadge,
    RoomPaymentFields,
    StayStatusBadge,
} from "./RoomPaymentFields";

function fmtDate(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function fmtDateTime(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function toYmd(iso: string | null | undefined) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function toHm(iso: string | null | undefined) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const h = String(d.getHours()).padStart(2, "0");
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
}

function fmtShortTime(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function addHoursToHm(hm: string, addHours: number) {
    const [hh, mm] = hm.split(":").map(Number);
    const total =
        (Number.isFinite(hh) ? hh : 12) * 60 +
        (Number.isFinite(mm) ? mm : 0) +
        addHours * 60;
    const clamped = Math.min(23 * 60 + 59, Math.max(0, total));
    return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
}

function formatStayUnitLine(stay: RoomStay) {
    if (stay.stayMode === "DAY_USE") {
        const hrs = Math.max(1, stay.hours || 1);
        return stay.hourlyBilling
            ? `Day-Use · ${hrs} hr(s) × ${formatEtb(stay.ratePerNight)}/hr`
            : `Day-Use (${hrs} hr(s)) × ${formatEtb(stay.ratePerNight)}`;
    }
    return `${stay.nights} night(s) × ${formatEtb(stay.ratePerNight)}`;
}

function formatStayDurationShort(stay: RoomStay) {
    if (stay.stayMode === "DAY_USE") {
        return `Day-Use · ${Math.max(1, stay.hours || 1)} hr(s)`;
    }
    return `${stay.nights} night${stay.nights === 1 ? "" : "s"}`;
}

// ── Printable Folio Receipt Modal ────────────────────────────────────────────
function FolioReceiptModal({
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

function escapeHtml(raw: string) {
    return String(raw)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// ── Edit / Extend Stay Sub-Modal ─────────────────────────────────────────────
function EditStayModal({
    folio,
    onClose,
}: {
    folio: RoomStayFolio;
    onClose: () => void;
}) {
    const { stay } = folio;
    const { data: roomsRes } = useHotelRoomsQuery();
    const [updateStay, { isLoading }] = useUpdateRoomStayMutation();
    const rooms = roomsRes?.data ?? [];

    const [hotelRoomId, setHotelRoomId] = useState(stay.hotelRoomId);
    const [guestName, setGuestName] = useState(stay.guestName);
    const [guestPhone, setGuestPhone] = useState(stay.guestPhone ?? "");
    const [adults, setAdults] = useState(String(stay.adults));
    const [kids, setKids] = useState(String(stay.kids));
    const [mealPlan, setMealPlan] = useState<"NONE" | "BREAKFAST">(
        stay.mealPlan === "BREAKFAST" ? "BREAKFAST" : "NONE",
    );
    const [stayMode, setStayMode] = useState<StayMode>(
        stay.stayMode === "DAY_USE" ? "DAY_USE" : "OVERNIGHT",
    );
    const [hourlyBilling, setHourlyBilling] = useState(
        Boolean(stay.hourlyBilling),
    );
    const [checkInDate, setCheckInDate] = useState(
        toYmd(stay.plannedCheckInAt),
    );
    const [checkInTime, setCheckInTime] = useState(
        toHm(stay.plannedCheckInAt) || "10:00",
    );
    const [checkOutDate, setCheckOutDate] = useState(
        toYmd(stay.plannedCheckOutAt),
    );
    const [checkOutTime, setCheckOutTime] = useState(
        toHm(stay.plannedCheckOutAt) || "16:00",
    );
    const [ratePerNight, setRatePerNight] = useState(String(stay.ratePerNight));
    const [discountAmount, setDiscountAmount] = useState(
        String(stay.discountAmount || 0),
    );
    const [notes, setNotes] = useState(stay.notes ?? "");

    const isDayUse = stayMode === "DAY_USE";

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        if (!guestName.trim() || !checkOutDate) {
            toast.error("Guest name and check-out date are required");
            return;
        }
        const plannedIn = `${checkInDate}T${isDayUse ? checkInTime || "10:00" : "14:00"}:00`;
        const plannedOut = `${checkOutDate}T${isDayUse ? checkOutTime || "16:00" : "12:00"}:00`;
        try {
            await updateStay({
                stayId: stay.id,
                body: {
                    hotelRoomId,
                    guestName: guestName.trim(),
                    guestPhone: guestPhone.trim() || null,
                    adults: Number(adults) || 1,
                    kids: Number(kids) || 0,
                    stayMode,
                    hourlyBilling: isDayUse ? hourlyBilling : false,
                    mealPlan: isDayUse ? "NONE" : mealPlan,
                    ...(stay.status === "RESERVED" && checkInDate
                        ? { plannedCheckInAt: plannedIn }
                        : {}),
                    plannedCheckOutAt: plannedOut,
                    ratePerNight: Math.max(0, Number(ratePerNight) || 0),
                    discountAmount: Math.max(0, Number(discountAmount) || 0),
                    notes: notes.trim() || null,
                },
            }).unwrap();
            toast.success("Stay updated");
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Could not update stay");
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <form
                onSubmit={handleSave}
                className="relative z-10 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
                    <h3 className="text-[15px] font-semibold">
                        Edit / Extend Stay · Room {stay.roomNumber}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                <div className="space-y-3 overflow-y-auto p-5">
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-secondary p-1">
                        <button
                            type="button"
                            onClick={() => setStayMode("OVERNIGHT")}
                            className={cn(
                                "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold",
                                !isDayUse
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-slate-gray",
                            )}
                        >
                            <BedDouble className="size-3.5" />
                            Overnight
                        </button>
                        <button
                            type="button"
                            onClick={() => setStayMode("DAY_USE")}
                            className={cn(
                                "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold",
                                isDayUse
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-slate-gray",
                            )}
                        >
                            <Sun className="size-3.5" />
                            Day-Use / Hours
                        </button>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[12px]">Room</Label>
                        <select
                            value={hotelRoomId}
                            onChange={e => setHotelRoomId(e.target.value)}
                            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-[13px]"
                        >
                            {rooms.map(r => (
                                <option
                                    key={r.id}
                                    value={r.id}
                                    disabled={
                                        r.id !== stay.hotelRoomId &&
                                        (r.status === "OOO" ||
                                            (stay.status === "IN_HOUSE" &&
                                                r.status === "OCCUPIED"))
                                    }
                                >
                                    Room {r.roomNumber} (
                                    {formatRoomType(r.roomType)}) ·{" "}
                                    {formatEtb(r.pricePerNight)}/night
                                    {r.id === stay.hotelRoomId
                                        ? " (current)"
                                        : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[12px]">Guest name</Label>
                            <Input
                                value={guestName}
                                onChange={e => setGuestName(e.target.value)}
                                className="h-9 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">Phone</Label>
                            <Input
                                value={guestPhone}
                                onChange={e => setGuestPhone(e.target.value)}
                                className="h-9 rounded-xl"
                            />
                        </div>
                    </div>
                    {isDayUse ? (
                        <div className="space-y-2.5 rounded-xl border border-hairline bg-secondary/20 p-3">
                            <div className="grid grid-cols-2 gap-3">
                                {stay.status === "RESERVED" && (
                                    <div className="space-y-1">
                                        <Label className="text-[11px]">
                                            Check-in date
                                        </Label>
                                        <Input
                                            type="date"
                                            value={checkInDate}
                                            onChange={e =>
                                                setCheckInDate(e.target.value)
                                            }
                                            className="h-9 rounded-xl bg-background"
                                        />
                                    </div>
                                )}
                                {stay.status === "RESERVED" && (
                                    <div className="space-y-1">
                                        <Label className="text-[11px]">
                                            Check-in time
                                        </Label>
                                        <Input
                                            type="time"
                                            value={checkInTime}
                                            onChange={e =>
                                                setCheckInTime(e.target.value)
                                            }
                                            className="h-9 rounded-xl bg-background"
                                        />
                                    </div>
                                )}
                                <div className="space-y-1">
                                    <Label className="text-[11px]">
                                        Check-out date
                                    </Label>
                                    <Input
                                        type="date"
                                        value={checkOutDate}
                                        onChange={e =>
                                            setCheckOutDate(e.target.value)
                                        }
                                        className="h-9 rounded-xl bg-background"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[11px]">
                                        Check-out time (extend / shorten)
                                    </Label>
                                    <Input
                                        type="time"
                                        value={checkOutTime}
                                        onChange={e =>
                                            setCheckOutTime(e.target.value)
                                        }
                                        className="h-9 rounded-xl bg-background"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] text-slate-gray">
                                        Quick extend:
                                    </span>
                                    {[1, 2, 4].map(h => (
                                        <button
                                            key={h}
                                            type="button"
                                            onClick={() =>
                                                setCheckOutTime(
                                                    addHoursToHm(
                                                        checkOutTime,
                                                        h,
                                                    ),
                                                )
                                            }
                                            className="rounded-lg border border-hairline bg-background px-2 py-0.5 text-[11px] font-medium hover:bg-secondary"
                                        >
                                            +{h}h
                                        </button>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setHourlyBilling(prev => !prev)
                                    }
                                    className="text-[11px] font-medium text-brand hover:underline"
                                >
                                    {hourlyBilling
                                        ? "Billed per hour"
                                        : "Flat day-use"}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            {stay.status === "RESERVED" && (
                                <div className="space-y-1">
                                    <Label className="text-[12px]">
                                        Planned check-in
                                    </Label>
                                    <Input
                                        type="date"
                                        value={checkInDate}
                                        onChange={e =>
                                            setCheckInDate(e.target.value)
                                        }
                                        className="h-9 rounded-xl"
                                    />
                                </div>
                            )}
                            <div
                                className={cn(
                                    "space-y-1",
                                    stay.status !== "RESERVED" && "col-span-2",
                                )}
                            >
                                <Label className="text-[12px]">
                                    Planned check-out (extend / shorten)
                                </Label>
                                <Input
                                    type="date"
                                    value={checkOutDate}
                                    onChange={e =>
                                        setCheckOutDate(e.target.value)
                                    }
                                    className="h-9 rounded-xl"
                                />
                            </div>
                        </div>
                    )}
                    <div className="grid grid-cols-3 gap-2.5">
                        <div className="space-y-1">
                            <Label className="text-[12px]">Adults</Label>
                            <Input
                                type="number"
                                min={1}
                                value={adults}
                                onChange={e => setAdults(e.target.value)}
                                className="h-9 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">Kids</Label>
                            <Input
                                type="number"
                                min={0}
                                value={kids}
                                onChange={e => setKids(e.target.value)}
                                className="h-9 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">Meal plan</Label>
                            <select
                                value={isDayUse ? "NONE" : mealPlan}
                                disabled={isDayUse}
                                onChange={e =>
                                    setMealPlan(
                                        e.target.value as "NONE" | "BREAKFAST",
                                    )
                                }
                                className="h-9 w-full rounded-xl border border-input bg-background px-2 text-[12px] disabled:opacity-60"
                            >
                                <option value="NONE">Room only</option>
                                <option value="BREAKFAST">Breakfast</option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                {isDayUse
                                    ? hourlyBilling
                                        ? "Hourly rate (ETB / hr)"
                                        : "Day-Use flat rate (ETB)"
                                    : "Rate / night (ETB)"}
                            </Label>
                            <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={ratePerNight}
                                onChange={e => setRatePerNight(e.target.value)}
                                className="h-9 rounded-xl tabular-nums"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                Stay discount (ETB)
                            </Label>
                            <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={discountAmount}
                                onChange={e =>
                                    setDiscountAmount(e.target.value)
                                }
                                className="h-9 rounded-xl tabular-nums"
                            />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[12px]">Notes</Label>
                        <Input
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder="Special requests, late arrival..."
                            className="h-9 rounded-xl"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 border-t border-hairline px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading && <RestorchSpinner className="size-3.5" />}
                        Save changes
                    </button>
                </div>
            </form>
        </div>
    );
}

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
    const { data, isLoading, isFetching, refetch } = useStayFolioQuery(
        stayId ?? "",
        { skip: !stayId },
    );
    const [recordPayment, { isLoading: paying }] =
        useRecordStayPaymentMutation();
    const [voidPayment] = useVoidStayPaymentMutation();
    const [addCharge, { isLoading: addingCharge }] =
        useAddFolioChargeMutation();
    const [voidCharge] = useVoidFolioChargeMutation();
    const [postSessionToFolio, { isLoading: postingFood }] =
        usePostRoomSessionToFolioMutation();
    const [closeRoomSession, { isLoading: closingSession }] =
        useCloseRoomSessionMutation();

    const [activeForm, setActiveForm] = useState<
        "none" | "payment" | "refund" | "charge"
    >("none");
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());
    const [chargeType, setChargeType] = useState<
        "EXTRA" | "LATE_CHECKOUT" | "DISCOUNT"
    >("EXTRA");
    const [chargeDesc, setChargeDesc] = useState("");
    const [chargeQty, setChargeQty] = useState("1");
    const [chargeUnit, setChargeUnit] = useState("");
    const [showReceipt, setShowReceipt] = useState(false);
    const [showEdit, setShowEdit] = useState(false);

    useEffect(() => {
        setActiveForm("none");
        setShowReceipt(false);
        setShowEdit(false);
    }, [stayId]);

    if (!stayId) return null;

    const folio = data?.data;
    const stay = folio?.stay;
    const totals = folio?.totals;
    const isEditable =
        stay?.status === "IN_HOUSE" || stay?.status === "RESERVED";

    function openPayForm(mode: "payment" | "refund") {
        const defaultAmt =
            mode === "payment" && totals && totals.balanceRemaining > 0.01
                ? String(totals.balanceRemaining)
                : mode === "refund" && totals && totals.balanceRemaining < -0.01
                  ? String(Math.abs(totals.balanceRemaining))
                  : "";
        setPayDraft(emptyPaymentDraft(defaultAmt));
        setActiveForm(mode);
    }

    async function handleRecordPayment(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const stage: RoomPaymentStage =
            activeForm === "refund"
                ? "REFUND"
                : stay.status === "RESERVED"
                  ? "DEPOSIT"
                  : "PARTIAL";
        const payload = draftToPaymentInput(payDraft, stage);
        if (!payload) {
            toast.error("Enter a valid payment amount");
            return;
        }
        try {
            await recordPayment({ stayId: stay.id, ...payload }).unwrap();
            toast.success(
                activeForm === "refund"
                    ? "Refund recorded"
                    : "Payment recorded",
            );
            setActiveForm("none");
            setPayDraft(emptyPaymentDraft());
        } catch (err) {
            toast.fromUnknown(err, "Could not record payment");
        }
    }

    async function handleAddCharge(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const unit = Number(chargeUnit);
        const qty = Number(chargeQty) || 1;
        if (!chargeDesc.trim() || !Number.isFinite(unit) || unit <= 0) {
            toast.error("Enter description and positive amount");
            return;
        }
        try {
            await addCharge({
                stayId: stay.id,
                chargeType,
                description: chargeDesc.trim(),
                quantity: qty,
                unitAmount: unit,
            }).unwrap();
            toast.success(
                chargeType === "DISCOUNT"
                    ? "Credit / discount applied"
                    : "Charge added to folio",
            );
            setChargeDesc("");
            setChargeQty("1");
            setChargeUnit("");
            setActiveForm("none");
        } catch (err) {
            toast.fromUnknown(err, "Could not add charge");
        }
    }

    async function handleVoidCharge(chargeId: string, desc: string) {
        if (!stay) return;
        const reason = window.prompt(`Reason to void "${desc}":`);
        if (!reason || reason.trim().length < 2) return;
        try {
            await voidCharge({
                stayId: stay.id,
                chargeId,
                reason: reason.trim(),
            }).unwrap();
            toast.success("Charge voided");
        } catch (err) {
            toast.fromUnknown(err, "Could not void charge");
        }
    }

    async function handleVoidPayment(paymentId: string, amount: number) {
        if (!stay) return;
        const reason = window.prompt(
            `Reason to void payment of ${formatEtb(amount)}:`,
        );
        if (!reason || reason.trim().length < 2) return;
        try {
            await voidPayment({
                stayId: stay.id,
                paymentId,
                reason: reason.trim(),
            }).unwrap();
            toast.success("Payment voided");
        } catch (err) {
            toast.fromUnknown(err, "Could not void payment");
        }
    }

    async function handlePostSession(sessionId: string) {
        try {
            const res = await postSessionToFolio(sessionId).unwrap();
            toast.success(
                `Posted ${formatEtb(Number(res.data.amountPosted))} to Room ${res.data.roomNumber} folio`,
            );
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, "Could not post room service to folio");
        }
    }

    async function handleCloseSession(sessionId: string) {
        try {
            await closeRoomSession(sessionId).unwrap();
            toast.success("Room service session closed");
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, "Could not close room session");
        }
    }

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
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
                                        ? `Room ${stay.roomNumber} · ${stay.guestName}`
                                        : "Guest Folio"}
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
                                        formatRoomType(stay.roomType),
                                        stay.stayMode === "DAY_USE"
                                            ? `${fmtDate(stay.checkInAt)} · ${fmtShortTime(stay.checkInAt)} → ${fmtShortTime(stay.checkedOutAt || stay.plannedCheckOutAt)}`
                                            : `${fmtDate(stay.checkInAt)} → ${fmtDate(stay.checkedOutAt || stay.plannedCheckOutAt)}`,
                                        formatStayDurationShort(stay),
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
                                title="Print Folio Receipt"
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline px-2.5 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Printer className="size-3.5" />
                                <span className="hidden sm:inline">
                                    Receipt
                                </span>
                            </button>
                        )}
                        {folio && isEditable && (
                            <button
                                type="button"
                                onClick={() => setShowEdit(true)}
                                title="Edit / Extend Stay"
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline px-2.5 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Pencil className="size-3.5" />
                                <span className="hidden sm:inline">Edit</span>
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
                            Loading folio…
                        </div>
                    ) : (
                        <>
                            {/* Totals KPI strip */}
                            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline">
                                <div className="bg-card px-3.5 py-3">
                                    <p className="text-[11px] text-slate-gray">
                                        Total charges
                                    </p>
                                    <p className="mt-1 text-[17px] font-semibold tabular-nums">
                                        {formatEtb(totals.totalDue)}
                                    </p>
                                </div>
                                <div className="bg-card px-3.5 py-3">
                                    <p className="text-[11px] text-slate-gray">
                                        Total paid
                                    </p>
                                    <p className="mt-1 text-[17px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                        {formatEtb(totals.amountPaid)}
                                    </p>
                                </div>
                                <div className="bg-card px-3.5 py-3">
                                    <p className="text-[11px] text-slate-gray">
                                        {totals.balanceRemaining < -0.01
                                            ? "Credit owed"
                                            : "Balance due"}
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
                                                ? "Record deposit"
                                                : "Collect payment"}
                                        </button>
                                    )}
                                {isEditable && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveForm("charge")}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                                    >
                                        <Plus className="size-3.5" />
                                        Add charge / discount
                                    </button>
                                )}
                                {totals.amountPaid > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => openPayForm("refund")}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground"
                                    >
                                        Refund
                                    </button>
                                )}
                                {isFetching && (
                                    <RestorchSpinner className="ml-auto size-3.5 text-slate-gray" />
                                )}
                            </div>

                            {/* Inline Payment / Refund Form */}
                            {(activeForm === "payment" ||
                                activeForm === "refund") && (
                                <form
                                    onSubmit={handleRecordPayment}
                                    className="space-y-3 rounded-2xl border border-brand/30 bg-card p-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-[13px] font-semibold">
                                            {activeForm === "refund"
                                                ? "Record Refund to Guest"
                                                : stay.status === "RESERVED"
                                                  ? "Record Reservation Deposit"
                                                  : "Collect Payment"}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveForm("none")
                                            }
                                            className="text-[12px] text-slate-gray hover:text-foreground"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                    <RoomPaymentFields
                                        value={payDraft}
                                        onChange={setPayDraft}
                                        suggestedFull={
                                            activeForm === "payment" &&
                                            totals.balanceRemaining > 0
                                                ? totals.balanceRemaining
                                                : activeForm === "refund" &&
                                                    totals.amountPaid > 0
                                                  ? totals.balanceRemaining < 0
                                                      ? Math.abs(
                                                            totals.balanceRemaining,
                                                        )
                                                      : totals.amountPaid
                                                  : undefined
                                        }
                                        suggestedOneNight={
                                            activeForm === "payment" &&
                                            stay.ratePerNight > 0
                                                ? stay.ratePerNight
                                                : undefined
                                        }
                                        amountLabel={
                                            activeForm === "refund"
                                                ? "Refund amount (ETB)"
                                                : "Amount received (ETB)"
                                        }
                                    />
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={paying}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                        >
                                            {paying && (
                                                <RestorchSpinner className="size-3.5" />
                                            )}
                                            {activeForm === "refund"
                                                ? "Save refund"
                                                : "Save payment"}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* Inline Add Charge Form */}
                            {activeForm === "charge" && (
                                <form
                                    onSubmit={handleAddCharge}
                                    className="space-y-3 rounded-2xl border border-hairline bg-card p-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <p className="text-[13px] font-semibold">
                                            Add Extra Charge or Discount
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveForm("none")
                                            }
                                            className="text-[12px] text-slate-gray hover:text-foreground"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {(
                                            [
                                                {
                                                    id: "EXTRA",
                                                    label: "Extra / Service",
                                                },
                                                {
                                                    id: "LATE_CHECKOUT",
                                                    label: "Late Check-Out",
                                                },
                                                {
                                                    id: "DISCOUNT",
                                                    label: "Discount / Credit",
                                                },
                                            ] as const
                                        ).map(t => (
                                            <button
                                                key={t.id}
                                                type="button"
                                                onClick={() =>
                                                    setChargeType(t.id)
                                                }
                                                className={cn(
                                                    "h-8 rounded-xl border text-[11px] font-medium",
                                                    chargeType === t.id
                                                        ? "border-brand bg-brand-soft text-brand"
                                                        : "border-hairline text-slate-gray",
                                                )}
                                            >
                                                {t.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-[11px]">
                                            Description
                                        </Label>
                                        <Input
                                            value={chargeDesc}
                                            onChange={e =>
                                                setChargeDesc(e.target.value)
                                            }
                                            placeholder="e.g. Laundry, Extra bed, Airport pickup, Water..."
                                            className="h-9 rounded-xl text-[13px]"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <Label className="text-[11px]">
                                                Qty
                                            </Label>
                                            <Input
                                                type="number"
                                                min={0.01}
                                                step="0.01"
                                                value={chargeQty}
                                                onChange={e =>
                                                    setChargeQty(e.target.value)
                                                }
                                                className="h-9 rounded-xl tabular-nums"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[11px]">
                                                Unit amount (ETB)
                                            </Label>
                                            <Input
                                                type="number"
                                                min={0.01}
                                                step="0.01"
                                                value={chargeUnit}
                                                onChange={e =>
                                                    setChargeUnit(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="250.00"
                                                className="h-9 rounded-xl tabular-nums"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={addingCharge}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                        >
                                            {addingCharge && (
                                                <RestorchSpinner className="size-3.5" />
                                            )}
                                            Add to folio
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* Open Room Service Sessions (live from Waiter) */}
                            {folio.roomSessions.some(
                                s => s.status !== "CLOSED",
                            ) && (
                                <section className="space-y-2 rounded-2xl border border-amber-300/60 bg-amber-50/50 p-3.5 dark:border-amber-700/40 dark:bg-amber-950/20">
                                    <div className="flex items-center gap-2 text-[12px] font-semibold text-amber-900 dark:text-amber-200">
                                        <UtensilsCrossed className="size-3.5" />
                                        Open Room Service Orders (must settle or
                                        post to room before check-out)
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
                                                            disabled={
                                                                closingSession
                                                            }
                                                            onClick={() =>
                                                                void handleCloseSession(
                                                                    s.id,
                                                                )
                                                            }
                                                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                        >
                                                            <CheckCircle2 className="size-3" />
                                                            Close session
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                postingFood
                                                            }
                                                            onClick={() =>
                                                                void handlePostSession(
                                                                    s.id,
                                                                )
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
                                                        {stay.breakfastRatePerNight >
                                                        0
                                                            ? `${stay.nights} night(s) × ${formatEtb(stay.breakfastRatePerNight)}`
                                                            : "Included in room rate"}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="tabular-nums font-semibold">
                                                {formatEtb(
                                                    totals.breakfastChargesTotal,
                                                )}
                                            </span>
                                        </div>
                                    )}
                                    {stay.discountAmount > 0 && (
                                        <div className="flex items-center justify-between px-4 py-2.5 text-emerald-700 dark:text-emerald-400">
                                            <p className="text-[12px] font-medium">
                                                Stay discount
                                            </p>
                                            <span className="tabular-nums font-semibold">
                                                -
                                                {formatEtb(stay.discountAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {folio.charges.map(c => (
                                        <div
                                            key={c.id}
                                            className={cn(
                                                "flex items-center justify-between gap-3 px-4 py-2.5",
                                                c.voidedAt &&
                                                    "bg-secondary/40 opacity-60",
                                            )}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span
                                                        className={cn(
                                                            "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                                                            c.chargeType ===
                                                                "ROOM_SERVICE"
                                                                ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
                                                                : c.chargeType ===
                                                                    "DISCOUNT"
                                                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                                                  : "bg-secondary text-slate-gray",
                                                        )}
                                                    >
                                                        {c.chargeType.replaceAll(
                                                            "_",
                                                            " ",
                                                        )}
                                                    </span>
                                                    <p
                                                        className={cn(
                                                            "truncate text-[13px] font-medium",
                                                            c.voidedAt &&
                                                                "line-through",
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
                                                        c.voidedAt &&
                                                            "line-through",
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
                                                ? filePublicUrl(
                                                      p.receiptImageUrl,
                                                  ) || p.receiptImageUrl
                                                : null;
                                            const isRefund =
                                                p.paymentStage === "REFUND";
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
                                                                    Ref:{" "}
                                                                    {
                                                                        p.referenceNumber
                                                                    }
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-gray">
                                                            {fmtDateTime(
                                                                p.paidAt,
                                                            )}
                                                            {p.collectedByName
                                                                ? ` · ${p.collectedByName}`
                                                                : ""}
                                                            {p.note
                                                                ? ` · ${p.note}`
                                                                : ""}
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
                                                                View transfer
                                                                receipt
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
                                                                p.voidedAt &&
                                                                    "line-through",
                                                            )}
                                                        >
                                                            {isRefund
                                                                ? "-"
                                                                : "+"}
                                                            {formatEtb(
                                                                Math.abs(
                                                                    p.amount,
                                                                ),
                                                            )}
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
                                                    filePublicUrl(
                                                        stay.guestIdImageUrl,
                                                    ) || stay.guestIdImageUrl
                                                }
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <img
                                                    src={
                                                        filePublicUrl(
                                                            stay.guestIdImageUrl,
                                                        ) ||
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
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-hairline px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        Close
                    </button>
                    {stay?.status === "IN_HOUSE" && onRequestCheckOut && (
                        <button
                            type="button"
                            onClick={() => onRequestCheckOut(stay.id)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90"
                        >
                            Proceed to Check Out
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
