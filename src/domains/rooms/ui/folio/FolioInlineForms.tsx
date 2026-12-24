"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { RoomPaymentFields } from "../RoomPaymentFields";
import { type StayFolioState } from "./useStayFolio";

/** Inline payment/refund and extra-charge/discount forms inside StayFolioSheet. */
export default function FolioInlineForms({ state }: { state: StayFolioState }) {
    const {
        stay,
        totals,
        activeForm,
        setActiveForm,
        paying,
        addingCharge,
        payDraft,
        setPayDraft,
        chargeType,
        setChargeType,
        chargeDesc,
        setChargeDesc,
        chargeQty,
        setChargeQty,
        chargeUnit,
        setChargeUnit,
        handleRecordPayment,
        handleAddCharge,
    } = state;

    if (!stay || !totals) return null;

    return (
        <>
            {(activeForm === "payment" || activeForm === "refund") && (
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
                            onClick={() => setActiveForm("none")}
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
                                      ? Math.abs(totals.balanceRemaining)
                                      : totals.amountPaid
                                  : undefined
                        }
                        suggestedOneNight={
                            activeForm === "payment" && stay.ratePerNight > 0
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
                            {paying && <RestorchSpinner className="size-3.5" />}
                            {activeForm === "refund"
                                ? "Save refund"
                                : "Save payment"}
                        </button>
                    </div>
                </form>
            )}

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
                            onClick={() => setActiveForm("none")}
                            className="text-[12px] text-slate-gray hover:text-foreground"
                        >
                            Cancel
                        </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {(
                            [
                                { id: "EXTRA", label: "Extra / Service" },
                                {
                                    id: "LATE_CHECKOUT",
                                    label: "Late Check-Out",
                                },
                                { id: "DISCOUNT", label: "Discount / Credit" },
                            ] as const
                        ).map(t => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setChargeType(t.id)}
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
                        <Label className="text-[11px]">Description</Label>
                        <Input
                            value={chargeDesc}
                            onChange={e => setChargeDesc(e.target.value)}
                            placeholder="e.g. Laundry, Extra bed, Airport pickup, Water..."
                            className="h-9 rounded-xl text-[13px]"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[11px]">Qty</Label>
                            <Input
                                type="number"
                                min={0.01}
                                step="0.01"
                                value={chargeQty}
                                onChange={e => setChargeQty(e.target.value)}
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
                                onChange={e => setChargeUnit(e.target.value)}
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
        </>
    );
}
