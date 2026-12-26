"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import DualCalendarDateField from "@/components/custom/molecules/DualCalendarDateField";
import { bumpYmd } from "../bookingDates";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { formatRoomType } from "../RoomPaymentFields";
import { StayModeToggle } from "./StayModeToggle";
import { type BookingSheetState } from "./useBookingSheet";

/** Step 1 of BookingSheet: select stay mode, date/time window, and an available room. */
export default function BookingRoomPicker({
    state,
    onClose,
}: {
    state: BookingSheetState;
    onClose: () => void;
}) {
    const t = useTranslations("rooms");
    const {
        isReserve,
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
        checkingAvail,
        availableCount,
        selectableRooms,
        setHotelRoomId,
        setStep,
    } = state;

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-hairline px-5 py-3 space-y-3">
                <StayModeToggle
                    isDayUse={isDayUse}
                    hourlyBilling={hourlyBilling}
                    onChange={(mode, hourly) => {
                        setStayMode(mode);
                        setHourlyBilling(hourly);
                    }}
                />
                {isDayUse ? (
                    <div className="grid grid-cols-3 gap-2">
                        <DualCalendarDateField
                            value={dayUseDate}
                            disabled={!isReserve}
                            onChange={ymd => {
                                if (ymd) setDayUseDate(ymd);
                            }}
                            className="[&_button]:h-9 [&_button]:rounded-xl [&_button]:text-[12px]"
                        />
                        <Input
                            type="time"
                            value={startTime}
                            onChange={e => setStartTime(e.target.value)}
                            className="h-9 rounded-xl text-[12px]"
                        />
                        <Input
                            type="time"
                            value={endTime}
                            onChange={e => setEndTime(e.target.value)}
                            className="h-9 rounded-xl text-[12px]"
                        />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-2">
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
                            className="[&_button]:h-9 [&_button]:rounded-xl [&_button]:text-[12px]"
                        />
                        <DualCalendarDateField
                            value={checkOutDate}
                            onChange={ymd => {
                                if (ymd) setCheckOutDate(ymd);
                            }}
                            className="[&_button]:h-9 [&_button]:rounded-xl [&_button]:text-[12px]"
                        />
                    </div>
                )}
                {checkingAvail ? (
                    <p className="text-[11px] text-slate-gray inline-flex items-center gap-1">
                        <RestorchSpinner className="size-3" />
                        {t("booking.updatingFreeRooms")}
                    </p>
                ) : null}
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
                {availableCount === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                        {t("booking.noFreeRooms")}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {selectableRooms.map(r => {
                            const rateLabel = isDayUse
                                ? hourlyBilling
                                    ? r.hourlyRate > 0
                                        ? t("managerRooms.hrSuffix", {
                                              rate: formatEtb(r.hourlyRate),
                                          })
                                        : `${formatEtb(r.dayUseRate || r.pricePerNight)}`
                                    : r.dayUseRate > 0
                                      ? `${formatEtb(r.dayUseRate)}`
                                      : `${formatEtb(r.pricePerNight)}`
                                : t("booking.rateNightSuffix", {
                                      rate: formatEtb(r.pricePerNight),
                                  });
                            return (
                                <button
                                    key={r.id}
                                    type="button"
                                    disabled={!r.selectable}
                                    onClick={() => {
                                        setHotelRoomId(r.id);
                                        setStep("details");
                                    }}
                                    className={cn(
                                        "rounded-2xl border p-3 text-left transition",
                                        r.selectable
                                            ? "border-hairline bg-card hover:border-foreground/40 hover:shadow-sm"
                                            : "border-border/40 bg-muted/30 opacity-50 cursor-not-allowed",
                                    )}
                                >
                                    <div className="text-sm font-bold text-foreground">
                                        {t("roomNumber", {
                                            number: r.roomNumber,
                                        })}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                                        {formatRoomType(r.roomType, t)}
                                    </div>
                                    <div className="mt-2 text-[12px] font-semibold text-foreground">
                                        {rateLabel}
                                    </div>
                                    {!r.selectable ? (
                                        <div className="mt-1 text-[10px] text-rose-600">
                                            {r.status === "CLEANING"
                                                ? t("booking.needsCleaning")
                                                : r.status === "OOO"
                                                  ? t("booking.outOfOrder")
                                                  : t("booking.notAvailable")}
                                        </div>
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
            <div className="border-t border-hairline px-5 py-3">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                >
                    {t("cancel")}
                </button>
            </div>
        </div>
    );
}
