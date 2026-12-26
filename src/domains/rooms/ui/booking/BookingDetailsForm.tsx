"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import DualCalendarDateField from "@/components/custom/molecules/DualCalendarDateField";
import { addHoursHmClamped, bumpYmd } from "../bookingDates";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { formatRoomType, RoomPaymentFields } from "../RoomPaymentFields";
import IdImageField from "./IdImageField";
import { StayModeToggle } from "./StayModeToggle";
import { type BookingSheetState } from "./useBookingSheet";

/** Step 2 of BookingSheet: guest details, schedule window, rates, and optional deposit/payment. */
export default function BookingDetailsForm({
    state,
    breakfastEnabled,
    onClose,
}: {
    state: BookingSheetState;
    breakfastEnabled: boolean;
    onClose: () => void;
}) {
    const t = useTranslations("rooms");
    const {
        isReserve,
        busy,
        isDayUse,
        hourlyBilling,
        setStayMode,
        setHourlyBilling,
        dayUseDate,
        setDayUseDate,
        startTime,
        setStartTime,
        endTime,
        setEndTime,
        checkInDate,
        setCheckInDate,
        checkOutDate,
        setCheckOutDate,
        hotelRoomId,
        selectedRoom,
        setStep,
        guestName,
        setGuestName,
        guestPhone,
        setGuestPhone,
        adults,
        setAdults,
        kids,
        setKids,
        mealPlan,
        setMealPlan,
        customRate,
        setCustomRate,
        discount,
        setDiscount,
        notes,
        setNotes,
        idImageUrl,
        setIdImageUrl,
        collectNow,
        setCollectNow,
        payDraft,
        setPayDraft,
        datesValid,
        nights,
        hours,
        defaultRate,
        effectiveRate,
        breakfastExtra,
        discountNum,
        estimatedTotal,
        handleSubmit,
    } = state;

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-muted/30 px-3 py-2.5">
                    <div>
                        <p className="text-[11px] text-muted-foreground">
                            {t("booking.selectedRoom")}
                        </p>
                        <p className="text-sm font-bold text-foreground">
                            {t("roomNumber", {
                                number: selectedRoom?.roomNumber ?? "—",
                            })}{" "}
                            ·{" "}
                            {selectedRoom
                                ? formatRoomType(selectedRoom.roomType, t)
                                : ""}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setStep("rooms")}
                        className="h-8 shrink-0 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-secondary"
                    >
                        {t("booking.changeRoom")}
                    </button>
                </div>

                {/* Single 3-way stay & billing selector: Overnight / Day-Use / Hourly */}
                <StayModeToggle
                    isDayUse={isDayUse}
                    hourlyBilling={hourlyBilling}
                    onChange={(mode, hourly) => {
                        setStayMode(mode);
                        setHourlyBilling(hourly);
                        setCustomRate("");
                    }}
                />

                {/* Dates or Time Window first so room availability updates live */}
                {isDayUse ? (
                    <div className="space-y-2.5 rounded-2xl border border-hairline bg-secondary/20 p-3">
                        <div className="grid grid-cols-3 gap-2.5">
                            <div className="space-y-1">
                                <Label className="text-[11px]">
                                    {t("booking.date")}
                                </Label>
                                <DualCalendarDateField
                                    value={dayUseDate}
                                    disabled={!isReserve}
                                    onChange={ymd => {
                                        if (ymd) setDayUseDate(ymd);
                                    }}
                                    className="[&_button]:h-9 [&_button]:rounded-xl [&_button]:bg-background [&_button]:text-[12px]"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[11px]">
                                    {t("booking.from")}
                                </Label>
                                <Input
                                    type="time"
                                    value={startTime}
                                    onChange={e => {
                                        const next = e.target.value;
                                        setStartTime(next);
                                        if (next && endTime <= next) {
                                            setEndTime(
                                                addHoursHmClamped(next, 2),
                                            );
                                        }
                                    }}
                                    className="h-9 rounded-xl bg-background text-[12px]"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[11px]">
                                    {t("booking.until")}
                                </Label>
                                <Input
                                    type="time"
                                    value={endTime}
                                    onChange={e => setEndTime(e.target.value)}
                                    className="h-9 rounded-xl bg-background text-[12px]"
                                />
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {[2, 4, 6, 8].map(h => (
                                    <button
                                        key={h}
                                        type="button"
                                        onClick={() =>
                                            setEndTime(
                                                addHoursHmClamped(startTime, h),
                                            )
                                        }
                                        className={cn(
                                            "rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors",
                                            hours === h
                                                ? "border-foreground bg-foreground text-background"
                                                : "border-hairline bg-background text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {t("booking.hrsBtn", { h })}
                                    </button>
                                ))}
                            </div>
                            <span className="text-[11px] font-semibold text-brand tabular-nums">
                                {datesValid
                                    ? t("duration.hoursCount", { count: hours })
                                    : t("booking.endAfterStartError")}
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                {isReserve
                                    ? t("booking.arrivalDate")
                                    : t("booking.checkInDate")}
                            </Label>
                            <DualCalendarDateField
                                value={checkInDate}
                                disabled={!isReserve}
                                onChange={ymd => {
                                    if (!ymd) return;
                                    setCheckInDate(ymd);
                                    if (checkOutDate <= ymd) {
                                        setCheckOutDate(bumpYmd(ymd, 1));
                                    }
                                }}
                                className="[&_button]:h-9 [&_button]:rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                {t("booking.checkOutDate")}
                            </Label>
                            <DualCalendarDateField
                                value={checkOutDate}
                                onChange={ymd => {
                                    if (ymd) setCheckOutDate(ymd);
                                }}
                                className="[&_button]:h-9 [&_button]:rounded-xl"
                            />
                        </div>
                    </div>
                )}

                {/* Guest info */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                        <Label className="text-[12px]">
                            {t("booking.guestName")}
                        </Label>
                        <Input
                            value={guestName}
                            onChange={e => setGuestName(e.target.value)}
                            placeholder={t("booking.guestNamePlaceholder")}
                            className="h-9 rounded-xl"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[12px]">
                            {t("booking.phone")}
                        </Label>
                        <Input
                            value={guestPhone}
                            onChange={e => setGuestPhone(e.target.value)}
                            placeholder="09..."
                            className="h-9 rounded-xl"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                        <Label className="text-[12px]">
                            {t("adultsLabel")}
                        </Label>
                        <Input
                            type="number"
                            min={1}
                            value={adults}
                            onChange={e => setAdults(e.target.value)}
                            className="h-9 rounded-xl"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[12px]">{t("kidsLabel")}</Label>
                        <Input
                            type="number"
                            min={0}
                            value={kids}
                            onChange={e => setKids(e.target.value)}
                            className="h-9 rounded-xl"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[12px]">
                            {t("mealPlanLabel")}
                        </Label>
                        <Select
                            value={isDayUse ? "NONE" : mealPlan}
                            disabled={!breakfastEnabled || isDayUse}
                            onValueChange={v =>
                                setMealPlan(v as "NONE" | "BREAKFAST")
                            }
                        >
                            <SelectTrigger className="h-9 w-full rounded-xl border-hairline bg-background text-[12px] shadow-none disabled:opacity-60">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl z-[200]">
                                <SelectItem value="NONE">
                                    {t("roomOnly")}
                                </SelectItem>
                                {breakfastEnabled ? (
                                    <SelectItem value="BREAKFAST">
                                        {t("breakfast")}
                                    </SelectItem>
                                ) : null}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Rate override + discount + estimate */}
                <div className="space-y-2.5 rounded-2xl border border-hairline bg-secondary/30 p-3.5">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[11px]">
                                {isDayUse
                                    ? hourlyBilling
                                        ? t("booking.hourlyRateLabel")
                                        : t("booking.dayUseFlatRateLabel")
                                    : t("booking.ratePerNightLabel")}
                            </Label>
                            <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={customRate}
                                onChange={e => setCustomRate(e.target.value)}
                                placeholder={String(defaultRate)}
                                className="h-8 rounded-xl bg-background text-[12px] tabular-nums"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[11px]">
                                {t("booking.discountEtb")}
                            </Label>
                            <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={discount}
                                onChange={e => setDiscount(e.target.value)}
                                placeholder="0"
                                className="h-8 rounded-xl bg-background text-[12px] tabular-nums"
                            />
                        </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-hairline pt-2 text-[13px]">
                        <span className="text-slate-gray">
                            {isDayUse
                                ? hourlyBilling
                                    ? t("booking.rateHourlyLine", {
                                          hoursText: t("duration.hoursCount", {
                                              count: hours,
                                          }),
                                          rate: formatEtb(effectiveRate),
                                      })
                                    : discountNum > 0
                                      ? t("booking.rateDayUseLineWithRate", {
                                            hoursText: t(
                                                "duration.hoursCount",
                                                { count: hours },
                                            ),
                                            rate: formatEtb(effectiveRate),
                                        })
                                      : t("booking.rateDayUseLine", {
                                            hoursText: t(
                                                "duration.hoursCount",
                                                { count: hours },
                                            ),
                                        })
                                : t("booking.rateOvernightLine", {
                                      nightsText: t("duration.nightsCount", {
                                          count: nights,
                                      }),
                                      rate: formatEtb(
                                          effectiveRate + breakfastExtra,
                                      ),
                                  })}
                            {discountNum > 0
                                ? ` − ${formatEtb(discountNum)}`
                                : ""}
                        </span>
                        <span className="text-[15px] font-bold tabular-nums">
                            {formatEtb(estimatedTotal)}
                        </span>
                    </div>
                </div>

                {/* Optional Payment / Deposit Now */}
                <div className="space-y-3 rounded-2xl border border-hairline bg-card p-3.5">
                    <label className="flex cursor-pointer items-center justify-between gap-3">
                        <div>
                            <p className="text-[13px] font-semibold">
                                {isReserve
                                    ? t("booking.collectDepositNow")
                                    : t("booking.collectPaymentNow")}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {t("booking.payAtCheckoutHint")}
                            </p>
                        </div>
                        <input
                            type="checkbox"
                            checked={collectNow}
                            onChange={e => {
                                const next = e.target.checked;
                                setCollectNow(next);
                                if (
                                    next &&
                                    !payDraft.amount &&
                                    estimatedTotal > 0
                                ) {
                                    setPayDraft(prev => ({
                                        ...prev,
                                        amount: String(
                                            isReserve
                                                ? Math.round(
                                                      effectiveRate ||
                                                          estimatedTotal,
                                                  )
                                                : estimatedTotal,
                                        ),
                                    }));
                                }
                            }}
                            className="size-4 accent-brand"
                        />
                    </label>
                    {collectNow && (
                        <RoomPaymentFields
                            compact
                            value={payDraft}
                            onChange={setPayDraft}
                            suggestedFull={estimatedTotal}
                            suggestedOneNight={effectiveRate + breakfastExtra}
                            amountLabel={
                                isReserve
                                    ? t("booking.depositAmountLabel")
                                    : t("booking.amountPaidNowLabel")
                            }
                        />
                    )}
                </div>

                <div className="space-y-1">
                    <Label className="text-[12px]">
                        {t("notesLabel")}{" "}
                        <span className="text-[11px] text-slate-gray">
                            ({t("optional")})
                        </span>
                    </Label>
                    <Input
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder={t("booking.notesPlaceholder")}
                        className="h-9 rounded-xl"
                    />
                </div>

                <IdImageField value={idImageUrl} onChange={setIdImageUrl} />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3.5">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                >
                    {t("cancel")}
                </button>
                <button
                    type="submit"
                    disabled={busy || !hotelRoomId || !datesValid}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-5 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                >
                    {busy && <RestorchSpinner className="size-3.5" />}
                    {isReserve
                        ? t("booking.confirmReservationBtn")
                        : t("booking.checkInGuestBtn")}
                </button>
            </div>
        </form>
    );
}
