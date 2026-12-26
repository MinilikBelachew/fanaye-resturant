"use client";

import { useState } from "react";
import { BedDouble, Sun, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useHotelRoomsQuery,
    useUpdateRoomStayMutation,
    type RoomStayFolio,
    type StayMode,
} from "@/context/services/roomsApi";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { formatRoomType } from "../RoomPaymentFields";
import { addHoursToHm, toHm, toYmd } from "./folioFormat";

/** Edit / Extend Stay modal opened from StayFolioSheet. */
export default function EditStayModal({
    folio,
    onClose,
}: {
    folio: RoomStayFolio;
    onClose: () => void;
}) {
    const t = useTranslations("rooms");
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
            toast.error(t("editStay.requiredError"));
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
            toast.success(t("editStay.updatedToast"));
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("editStay.updateFailed"));
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label={t("closeAria")}
            />
            <form
                onSubmit={handleSave}
                className="relative z-10 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
                    <h3 className="text-[15px] font-semibold">
                        {t("editStay.titleWithRoom", { room: stay.roomNumber })}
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
                            {t("stayModes.overnight")}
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
                            {t("stayModes.dayUseHours")}
                        </button>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[12px]">
                            {t("editStay.roomLabel")}
                        </Label>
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
                                    {t("roomNumber", {
                                        number: r.roomNumber,
                                    })}{" "}
                                    ({formatRoomType(r.roomType, t)}) ·{" "}
                                    {formatEtb(r.pricePerNight)}
                                    {t("editStay.perNightSuffix")}
                                    {r.id === stay.hotelRoomId
                                        ? t("editStay.currentSuffix")
                                        : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                {t("editStay.guestName")}
                            </Label>
                            <Input
                                value={guestName}
                                onChange={e => setGuestName(e.target.value)}
                                className="h-9 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                {t("editStay.phone")}
                            </Label>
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
                                            {t("editStay.checkInDate")}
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
                                            {t("editStay.checkInTime")}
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
                                        {t("editStay.checkOutDate")}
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
                                        {t("editStay.checkOutTimeExtend")}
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
                                        {t("editStay.quickExtend")}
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
                                            {t("editStay.hoursShortBtn", {
                                                h,
                                            })}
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
                                        ? t("editStay.billedPerHour")
                                        : t("editStay.flatDayUse")}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            {stay.status === "RESERVED" && (
                                <div className="space-y-1">
                                    <Label className="text-[12px]">
                                        {t("editStay.plannedCheckIn")}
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
                                    {t("editStay.plannedCheckOutExtend")}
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
                            <Label className="text-[12px]">
                                {t("kidsLabel")}
                            </Label>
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
                                <option value="NONE">{t("roomOnly")}</option>
                                <option value="BREAKFAST">
                                    {t("breakfast")}
                                </option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-[12px]">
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
                                value={ratePerNight}
                                onChange={e => setRatePerNight(e.target.value)}
                                className="h-9 rounded-xl tabular-nums"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[12px]">
                                {t("editStay.stayDiscountEtb")}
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
                        <Label className="text-[12px]">{t("notesLabel")}</Label>
                        <Input
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder={t("editStay.notesPlaceholder")}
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
                        {t("cancel")}
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading && <RestorchSpinner className="size-3.5" />}
                        {t("editStay.saveChanges")}
                    </button>
                </div>
            </form>
        </div>
    );
}
