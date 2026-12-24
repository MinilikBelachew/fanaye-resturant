"use client";

import { useState } from "react";
import { BedDouble, Sun, X } from "lucide-react";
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
