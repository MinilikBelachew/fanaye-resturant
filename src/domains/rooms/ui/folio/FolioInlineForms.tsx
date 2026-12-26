"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { RoomPaymentFields } from "../RoomPaymentFields";
import { type StayFolioState } from "./useStayFolio";

/** Inline payment/refund and extra-charge/discount forms inside StayFolioSheet. */
export default function FolioInlineForms({ state }: { state: StayFolioState }) {
    const t = useTranslations("rooms");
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
                                ? t("folio.refundToGuestHeading")
                                : stay.status === "RESERVED"
                                  ? t("folio.recordDepositHeading")
                                  : t("folio.collectPaymentHeading")}
                        </p>
                        <button
                            type="button"
                            onClick={() => setActiveForm("none")}
                            className="text-[12px] text-slate-gray hover:text-foreground"
                        >
                            {t("cancel")}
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
                                ? t("folio.refundAmountLabel")
                                : t("folio.amountReceivedLabel")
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
                                ? t("folio.saveRefund")
                                : t("folio.savePayment")}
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
                            {t("folio.addChargeHeading")}
                        </p>
                        <button
                            type="button"
                            onClick={() => setActiveForm("none")}
                            className="text-[12px] text-slate-gray hover:text-foreground"
                        >
                            {t("cancel")}
                        </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {(
                            [
                                {
                                    id: "EXTRA",
                                    label: t("folio.extraService"),
                                },
                                {
                                    id: "LATE_CHECKOUT",
                                    label: t("folio.lateCheckOut"),
                                },
                                {
                                    id: "DISCOUNT",
                                    label: t("folio.discountCredit"),
                                },
                            ] as const
                        ).map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setChargeType(tab.id)}
                                className={cn(
                                    "h-8 rounded-xl border text-[11px] font-medium",
                                    chargeType === tab.id
                                        ? "border-brand bg-brand-soft text-brand"
                                        : "border-hairline text-slate-gray",
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[11px]">
                            {t("folio.descriptionLabel")}
                        </Label>
                        <Input
                            value={chargeDesc}
                            onChange={e => setChargeDesc(e.target.value)}
                            placeholder={t("folio.descriptionPlaceholder")}
                            className="h-9 rounded-xl text-[13px]"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[11px]">
                                {t("folio.qtyLabel")}
                            </Label>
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
                                {t("folio.unitAmountLabel")}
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
                            {t("folio.addToFolio")}
                        </button>
                    </div>
                </form>
            )}
        </>
    );
}
