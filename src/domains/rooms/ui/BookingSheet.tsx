"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    BedDouble,
    CalendarPlus,
    Clock,
    LogIn,
    Sun,
    Upload,
    X,
} from "lucide-react";
import {
    useCheckInStayMutation,
    useCreateReservationMutation,
    useRoomAvailabilityQuery,
    type HotelRoom,
    type StayMode,
} from "@/context/services/roomsApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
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
import { compressImageFile } from "@/lib/compressImage";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    draftToPaymentInput,
    emptyPaymentDraft,
    formatRoomType,
    RoomPaymentFields,
} from "./RoomPaymentFields";

function todayYmd(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function bumpYmd(ymd: string, days: number) {
    const d = new Date(`${ymd}T00:00:00`);
    if (Number.isNaN(d.getTime())) return todayYmd(days > 0 ? days : 1);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
}

function calcNights(fromYmd: string, toYmd: string) {
    if (!fromYmd || !toYmd) return 1;
    const a = new Date(`${fromYmd}T00:00:00`).getTime();
    const b = new Date(`${toYmd}T00:00:00`).getTime();
    if (isNaN(a) || isNaN(b) || b <= a) return 1;
    return Math.max(1, Math.round((b - a) / (24 * 60 * 60 * 1000)));
}

function currentHm() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, "0");
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
}

function addHoursHmClamped(hm: string, addHours: number) {
    const [hh, mm] = hm.split(":").map(Number);
    const totalMins =
        (Number.isFinite(hh) ? hh : 12) * 60 +
        (Number.isFinite(mm) ? mm : 0) +
        addHours * 60;
    const clamped = Math.min(23 * 60 + 59, Math.max(0, totalMins));
    const outH = String(Math.floor(clamped / 60)).padStart(2, "0");
    const outM = String(clamped % 60).padStart(2, "0");
    return `${outH}:${outM}`;
}

function calcHoursFromHm(startHm: string, endHm: string) {
    if (!startHm || !endHm) return 1;
    const a = new Date(`2000-01-01T${startHm}:00`).getTime();
    const b = new Date(`2000-01-01T${endHm}:00`).getTime();
    if (isNaN(a) || isNaN(b) || b <= a) return 1;
    return Math.max(1, Math.ceil((b - a) / (60 * 60 * 1000)));
}

function IdImageField({
    value,
    onChange,
}: {
    value: string;
    onChange: (url: string) => void;
}) {
    const [upload, { isLoading }] = useUploadMenuImageMutation();
    const fileRef = useRef<HTMLInputElement>(null);

    async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
        const raw = e.target.files?.[0];
        if (!raw) return;
        try {
            const { file } = await compressImageFile(raw, {
                fileName: "guest-id.jpg",
            });
            const res = await upload(file).unwrap();
            onChange(res.file.path);
            toast.success("ID photo uploaded");
        } catch (err) {
            toast.fromUnknown(err, "Upload failed");
        }
        e.target.value = "";
    }

    const preview = value ? filePublicUrl(value) || value : "";

    return (
        <div className="space-y-1.5">
            <Label className="text-[12px]">
                Guest ID / passport photo{" "}
                <span className="text-[11px] text-slate-gray">(optional)</span>
            </Label>
            {preview ? (
                <div className="relative overflow-hidden rounded-xl border border-hairline">
                    <img
                        src={preview}
                        alt="Guest ID"
                        className="h-24 w-full object-cover"
                    />
                    <button
                        type="button"
                        onClick={() => onChange("")}
                        className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-black/50 text-white"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={isLoading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-hairline bg-secondary/40 text-[12px] text-slate-gray hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                >
                    {isLoading ? (
                        <RestorchSpinner className="size-4" />
                    ) : (
                        <Upload className="size-4" />
                    )}
                    Upload guest ID / passport photo
                </button>
            )}
            <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFile}
            />
        </div>
    );
}

// ── Unified Walk-In Check-In & Advance Reservation Sheet ─────────────────────
export default function BookingSheet({
    mode,
    open,
    rooms,
    breakfastEnabled,
    preselectedRoomId,
    onClose,
    onCreated,
}: {
    mode: "checkin" | "reserve";
    open: boolean;
    rooms: HotelRoom[];
    breakfastEnabled: boolean;
    /** When set (e.g. from room board click), skip room picker and open details. */
    preselectedRoomId?: string | null;
    onClose: () => void;
    onCreated?: (stayId: string) => void;
}) {
    const isReserve = mode === "reserve";
    const [checkIn, { isLoading: checkingIn }] = useCheckInStayMutation();
    const [createReservation, { isLoading: reserving }] =
        useCreateReservationMutation();
    const busy = checkingIn || reserving;

    const [stayMode, setStayMode] = useState<StayMode>("OVERNIGHT");
    const [checkInDate, setCheckInDate] = useState(() =>
        todayYmd(isReserve ? 1 : 0),
    );
    const [checkOutDate, setCheckOutDate] = useState(() =>
        todayYmd(isReserve ? 2 : 1),
    );
    const [dayUseDate, setDayUseDate] = useState(() =>
        todayYmd(isReserve ? 1 : 0),
    );
    const [startTime, setStartTime] = useState(() =>
        isReserve ? "10:00" : currentHm(),
    );
    const [endTime, setEndTime] = useState(() =>
        isReserve ? "16:00" : addHoursHmClamped(currentHm(), 4),
    );
    const [hourlyBilling, setHourlyBilling] = useState(false);
    const [step, setStep] = useState<"rooms" | "details">("rooms");
    const [hotelRoomId, setHotelRoomId] = useState("");
    const [guestName, setGuestName] = useState("");
    const [guestPhone, setGuestPhone] = useState("");
    const [adults, setAdults] = useState("1");
    const [kids, setKids] = useState("0");
    const [mealPlan, setMealPlan] = useState<"NONE" | "BREAKFAST">("NONE");
    const [customRate, setCustomRate] = useState("");
    const [discount, setDiscount] = useState("");
    const [notes, setNotes] = useState("");
    const [idImageUrl, setIdImageUrl] = useState("");
    const [collectNow, setCollectNow] = useState(false);
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());

    useEffect(() => {
        if (!open) return;
        const start = todayYmd(isReserve ? 1 : 0);
        const end = todayYmd(isReserve ? 2 : 1);
        const hmNow = currentHm();
        setStayMode("OVERNIGHT");
        setCheckInDate(start);
        setCheckOutDate(end);
        setDayUseDate(todayYmd(isReserve ? 1 : 0));
        setStartTime(isReserve ? "10:00" : hmNow);
        setEndTime(isReserve ? "16:00" : addHoursHmClamped(hmNow, 4));
        setHourlyBilling(false);
        setGuestName("");
        setGuestPhone("");
        setAdults("1");
        setKids("0");
        setMealPlan("NONE");
        setCustomRate("");
        setDiscount("");
        setNotes("");
        setIdImageUrl("");
        setCollectNow(false);
        setPayDraft(emptyPaymentDraft());
        const locked = Boolean(preselectedRoomId);
        setHotelRoomId(preselectedRoomId || "");
        setStep(locked ? "details" : "rooms");
    }, [open, isReserve, preselectedRoomId]);

    const isDayUse = stayMode === "DAY_USE";
    const datesValid = isDayUse
        ? Boolean(dayUseDate && startTime && endTime && endTime > startTime)
        : Boolean(checkInDate && checkOutDate && checkOutDate > checkInDate);
    const availFrom = isDayUse ? `${dayUseDate}T${startTime}:00` : checkInDate;
    const availTo = isDayUse ? `${dayUseDate}T${endTime}:00` : checkOutDate;
    const { data: availRes, isFetching: checkingAvail } =
        useRoomAvailabilityQuery(
            { from: availFrom, to: availTo },
            { skip: !open || !datesValid },
        );

    const selectableRooms = useMemo(() => {
        if (availRes?.data) {
            return availRes.data.map(r => ({
                ...r,
                selectable: isReserve
                    ? r.availableForDates
                    : r.availableForDates && r.status === "AVAILABLE",
            }));
        }
        return rooms.map(r => ({
            ...r,
            availableForDates: r.status !== "OOO",
            conflicts: [] as Array<{ guestName: string; status: string }>,
            selectable: isReserve
                ? r.status !== "OOO"
                : r.status === "AVAILABLE",
        }));
    }, [availRes?.data, rooms, isReserve]);

    useEffect(() => {
        if (!open || !hotelRoomId) return;
        const currentOk = selectableRooms.some(
            r => r.id === hotelRoomId && r.selectable,
        );
        if (!currentOk) {
            setHotelRoomId("");
            if (step === "details") setStep("rooms");
        }
    }, [open, selectableRooms, hotelRoomId, step]);

    const selectedRoom = selectableRooms.find(r => r.id === hotelRoomId);
    const nights = isDayUse ? 0 : calcNights(checkInDate, checkOutDate);
    const hours = isDayUse ? calcHoursFromHm(startTime, endTime) : 0;
    const defaultRate = isDayUse
        ? hourlyBilling
            ? selectedRoom?.hourlyRate ||
              selectedRoom?.dayUseRate ||
              selectedRoom?.pricePerNight ||
              0
            : selectedRoom?.dayUseRate || selectedRoom?.pricePerNight || 0
        : (selectedRoom?.pricePerNight ?? 0);
    const effectiveRate =
        customRate.trim() !== ""
            ? Math.max(0, Number(customRate) || 0)
            : defaultRate;
    const breakfastExtra =
        !isDayUse && mealPlan === "BREAKFAST"
            ? (selectedRoom?.breakfastRatePerNight ?? 0)
            : 0;
    const discountNum = Math.max(0, Number(discount) || 0);
    const baseEstimated = isDayUse
        ? hourlyBilling
            ? hours * effectiveRate
            : effectiveRate
        : nights * (effectiveRate + breakfastExtra);
    const estimatedTotal = Math.max(
        0,
        Math.round((baseEstimated - discountNum) * 100) / 100,
    );

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        // Only the room is hard-required. Name/dates use defaults when left blank.
        if (!hotelRoomId) {
            toast.error("Select a room first");
            return;
        }
        if (!datesValid) {
            toast.error(
                isDayUse
                    ? "End time must be after start time"
                    : "Check-out must be after check-in",
            );
            return;
        }
        const resolvedGuestName =
            guestName.trim() || (isReserve ? "Reserved guest" : "Guest");
        const payment = collectNow
            ? draftToPaymentInput(payDraft, isReserve ? "DEPOSIT" : "CHECK_IN")
            : undefined;
        if (collectNow && !payment) {
            toast.error(
                "Enter a payment amount or switch off 'Collect payment now'",
            );
            return;
        }
        const plannedIn = isDayUse
            ? `${dayUseDate}T${startTime}:00`
            : `${checkInDate}T14:00:00`;
        const plannedOut = isDayUse
            ? `${dayUseDate}T${endTime}:00`
            : `${checkOutDate}T12:00:00`;
        try {
            if (isReserve) {
                const res = await createReservation({
                    hotelRoomId,
                    guestName: resolvedGuestName,
                    guestPhone: guestPhone.trim() || undefined,
                    adults: Number(adults) || 1,
                    kids: Number(kids) || 0,
                    stayMode,
                    hourlyBilling: isDayUse ? hourlyBilling : false,
                    mealPlan: isDayUse ? "NONE" : mealPlan,
                    plannedCheckInAt: plannedIn,
                    plannedCheckOutAt: plannedOut,
                    guestIdImageUrl: idImageUrl || undefined,
                    ratePerNight: effectiveRate,
                    discountAmount: discountNum,
                    notes: notes.trim() || undefined,
                    depositPayment: payment,
                }).unwrap();
                toast.success(
                    `Reservation ${res.data.reservationCode || ""} created for ${resolvedGuestName}`,
                );
                onClose();
                onCreated?.(res.data.id);
            } else {
                const res = await checkIn({
                    hotelRoomId,
                    guestName: resolvedGuestName,
                    guestPhone: guestPhone.trim() || undefined,
                    adults: Number(adults) || 1,
                    kids: Number(kids) || 0,
                    stayMode,
                    hourlyBilling: isDayUse ? hourlyBilling : false,
                    mealPlan: isDayUse ? "NONE" : mealPlan,
                    plannedCheckInAt: isDayUse ? plannedIn : undefined,
                    plannedCheckOutAt: plannedOut,
                    guestIdImageUrl: idImageUrl || undefined,
                    ratePerNight: effectiveRate,
                    discountAmount: discountNum,
                    notes: notes.trim() || undefined,
                    initialPayment: payment,
                }).unwrap();
                toast.success(`Checked in ${resolvedGuestName}`);
                onClose();
                onCreated?.(res.data.id);
            }
        } catch (err) {
            toast.fromUnknown(
                err,
                isReserve ? "Reservation failed" : "Check-in failed",
            );
        }
    }

    if (!open) return null;

    const availableCount = selectableRooms.filter(r => r.selectable).length;

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <aside
                className={cn(
                    "absolute inset-y-0 right-0 z-10 flex h-full max-w-[calc(100vw-0.5rem)] flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-250",
                    step === "rooms" ? "w-full sm:w-[40rem]" : "w-[34rem]",
                )}
            >
                <div className="flex items-start justify-between border-b border-hairline px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            {isReserve ? (
                                <CalendarPlus className="size-4" />
                            ) : (
                                <LogIn className="size-4" />
                            )}
                        </div>
                        <div>
                            <h2 className="text-[16px] font-semibold">
                                {step === "rooms"
                                    ? "Select a room"
                                    : isReserve
                                      ? "Reservation details"
                                      : "Check-in details"}
                            </h2>
                            <p className="text-[12px] text-slate-gray">
                                {step === "rooms"
                                    ? `${availableCount} room(s) free for these dates — tap one to continue`
                                    : isReserve
                                      ? "All fields optional — defaults are fine"
                                      : "All fields optional — tap Check in when ready"}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {step === "rooms" ? (
                    <div className="flex min-h-0 flex-1 flex-col">
                        <div className="border-b border-hairline px-5 py-3 space-y-3">
                            <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStayMode("OVERNIGHT");
                                        setHourlyBilling(false);
                                    }}
                                    className={cn(
                                        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                                        !isDayUse
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <BedDouble className="size-3.5" />
                                    Overnight
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStayMode("DAY_USE");
                                        setHourlyBilling(false);
                                    }}
                                    className={cn(
                                        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                                        isDayUse && !hourlyBilling
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <Sun className="size-3.5" />
                                    Day-Use
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStayMode("DAY_USE");
                                        setHourlyBilling(true);
                                    }}
                                    className={cn(
                                        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                                        isDayUse && hourlyBilling
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <Clock className="size-3.5" />
                                    Hourly
                                </button>
                            </div>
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
                                        onChange={e =>
                                            setStartTime(e.target.value)
                                        }
                                        className="h-9 rounded-xl text-[12px]"
                                    />
                                    <Input
                                        type="time"
                                        value={endTime}
                                        onChange={e =>
                                            setEndTime(e.target.value)
                                        }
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
                                                setCheckOutDate(
                                                    bumpYmd(ymd, 1),
                                                );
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
                                    Updating free rooms…
                                </p>
                            ) : null}
                        </div>
                        <div className="flex-1 overflow-y-auto px-5 py-4">
                            {availableCount === 0 ? (
                                <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                                    No rooms free for these dates. Change dates
                                    or free a room first.
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                                    {selectableRooms.map(r => {
                                        const rateLabel = isDayUse
                                            ? hourlyBilling
                                                ? r.hourlyRate > 0
                                                    ? `${formatEtb(r.hourlyRate)}/hr`
                                                    : `${formatEtb(r.dayUseRate || r.pricePerNight)}`
                                                : r.dayUseRate > 0
                                                  ? `${formatEtb(r.dayUseRate)}`
                                                  : `${formatEtb(r.pricePerNight)}`
                                            : `${formatEtb(r.pricePerNight)}/night`;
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
                                                    Room {r.roomNumber}
                                                </div>
                                                <div className="mt-0.5 text-[11px] text-muted-foreground">
                                                    {formatRoomType(r.roomType)}
                                                </div>
                                                <div className="mt-2 text-[12px] font-semibold text-foreground">
                                                    {rateLabel}
                                                </div>
                                                {!r.selectable ? (
                                                    <div className="mt-1 text-[10px] text-rose-600">
                                                        {r.status === "CLEANING"
                                                            ? "Needs cleaning"
                                                            : r.status === "OOO"
                                                              ? "Out of order"
                                                              : "Not available"}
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
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-muted/30 px-3 py-2.5">
                                <div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Selected room
                                    </p>
                                    <p className="text-sm font-bold text-foreground">
                                        Room {selectedRoom?.roomNumber ?? "—"} ·{" "}
                                        {selectedRoom
                                            ? formatRoomType(
                                                  selectedRoom.roomType,
                                              )
                                            : ""}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setStep("rooms")}
                                    className="h-8 shrink-0 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-secondary"
                                >
                                    Change room
                                </button>
                            </div>
                            {/* Single 3-way stay & billing selector: Overnight / Day-Use / Hourly */}
                            <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStayMode("OVERNIGHT");
                                        setHourlyBilling(false);
                                        setCustomRate("");
                                    }}
                                    className={cn(
                                        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                                        !isDayUse
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <BedDouble className="size-3.5" />
                                    Overnight
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStayMode("DAY_USE");
                                        setHourlyBilling(false);
                                        setCustomRate("");
                                    }}
                                    className={cn(
                                        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                                        isDayUse && !hourlyBilling
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <Sun className="size-3.5" />
                                    Day-Use
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStayMode("DAY_USE");
                                        setHourlyBilling(true);
                                        setCustomRate("");
                                    }}
                                    className={cn(
                                        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                                        isDayUse && hourlyBilling
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <Clock className="size-3.5" />
                                    Hourly
                                </button>
                            </div>

                            {/* Dates or Time Window first so room availability updates live */}
                            {isDayUse ? (
                                <div className="space-y-2.5 rounded-2xl border border-hairline bg-secondary/20 p-3">
                                    <div className="grid grid-cols-3 gap-2.5">
                                        <div className="space-y-1">
                                            <Label className="text-[11px]">
                                                Date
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
                                                From
                                            </Label>
                                            <Input
                                                type="time"
                                                value={startTime}
                                                onChange={e => {
                                                    const next = e.target.value;
                                                    setStartTime(next);
                                                    if (
                                                        next &&
                                                        endTime <= next
                                                    ) {
                                                        setEndTime(
                                                            addHoursHmClamped(
                                                                next,
                                                                2,
                                                            ),
                                                        );
                                                    }
                                                }}
                                                className="h-9 rounded-xl bg-background text-[12px]"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-[11px]">
                                                Until
                                            </Label>
                                            <Input
                                                type="time"
                                                value={endTime}
                                                onChange={e =>
                                                    setEndTime(e.target.value)
                                                }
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
                                                            addHoursHmClamped(
                                                                startTime,
                                                                h,
                                                            ),
                                                        )
                                                    }
                                                    className={cn(
                                                        "rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors",
                                                        hours === h
                                                            ? "border-foreground bg-foreground text-background"
                                                            : "border-hairline bg-background text-slate-gray hover:text-foreground",
                                                    )}
                                                >
                                                    {h} hrs
                                                </button>
                                            ))}
                                        </div>
                                        <span className="text-[11px] font-semibold text-brand tabular-nums">
                                            {datesValid
                                                ? `${hours} hr${hours === 1 ? "" : "s"}`
                                                : "End must be after start"}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label className="text-[12px]">
                                            {isReserve
                                                ? "Arrival date"
                                                : "Check-in"}
                                        </Label>
                                        <DualCalendarDateField
                                            value={checkInDate}
                                            disabled={!isReserve}
                                            onChange={ymd => {
                                                if (!ymd) return;
                                                setCheckInDate(ymd);
                                                if (checkOutDate <= ymd) {
                                                    setCheckOutDate(
                                                        bumpYmd(ymd, 1),
                                                    );
                                                }
                                            }}
                                            className="[&_button]:h-9 [&_button]:rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-[12px]">
                                            Check-out date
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
                                        Guest name
                                    </Label>
                                    <Input
                                        value={guestName}
                                        onChange={e =>
                                            setGuestName(e.target.value)
                                        }
                                        placeholder="Optional — defaults to Guest"
                                        className="h-9 rounded-xl"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[12px]">Phone</Label>
                                    <Input
                                        value={guestPhone}
                                        onChange={e =>
                                            setGuestPhone(e.target.value)
                                        }
                                        placeholder="09..."
                                        className="h-9 rounded-xl"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5">
                                <div className="space-y-1">
                                    <Label className="text-[12px]">
                                        Adults
                                    </Label>
                                    <Input
                                        type="number"
                                        min={1}
                                        value={adults}
                                        onChange={e =>
                                            setAdults(e.target.value)
                                        }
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
                                    <Label className="text-[12px]">
                                        Meal plan
                                    </Label>
                                    <Select
                                        value={isDayUse ? "NONE" : mealPlan}
                                        disabled={!breakfastEnabled || isDayUse}
                                        onValueChange={v =>
                                            setMealPlan(
                                                v as "NONE" | "BREAKFAST",
                                            )
                                        }
                                    >
                                        <SelectTrigger className="h-9 w-full rounded-xl border-hairline bg-background text-[12px] shadow-none disabled:opacity-60">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl z-[200]">
                                            <SelectItem value="NONE">
                                                Room only
                                            </SelectItem>
                                            {breakfastEnabled ? (
                                                <SelectItem value="BREAKFAST">
                                                    Breakfast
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
                                                    ? "Hourly rate (ETB / hr)"
                                                    : "Day-Use flat rate (ETB)"
                                                : "Rate / night (ETB)"}
                                        </Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={customRate}
                                            onChange={e =>
                                                setCustomRate(e.target.value)
                                            }
                                            placeholder={String(defaultRate)}
                                            className="h-8 rounded-xl bg-background text-[12px] tabular-nums"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-[11px]">
                                            Discount (ETB)
                                        </Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={discount}
                                            onChange={e =>
                                                setDiscount(e.target.value)
                                            }
                                            placeholder="0"
                                            className="h-8 rounded-xl bg-background text-[12px] tabular-nums"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between border-t border-hairline pt-2 text-[13px]">
                                    <span className="text-slate-gray">
                                        {isDayUse
                                            ? hourlyBilling
                                                ? `${hours} hr${hours === 1 ? "" : "s"} × ${formatEtb(effectiveRate)}/hr`
                                                : discountNum > 0
                                                  ? `Flat Day-Use (${hours} hr${hours === 1 ? "" : "s"}) · ${formatEtb(effectiveRate)}`
                                                  : `Flat Day-Use (${hours} hr${hours === 1 ? "" : "s"})`
                                            : `${nights} night${nights === 1 ? "" : "s"} × ${formatEtb(effectiveRate + breakfastExtra)}`}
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
                                                ? "Collect advance deposit now"
                                                : "Collect payment now (full or deposit)"}
                                        </p>
                                        <p className="text-[11px] text-slate-gray">
                                            Leave off if guest will pay at
                                            check-out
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
                                        suggestedOneNight={
                                            effectiveRate + breakfastExtra
                                        }
                                        amountLabel={
                                            isReserve
                                                ? "Deposit amount (ETB)"
                                                : "Amount paid now (ETB)"
                                        }
                                    />
                                )}
                            </div>

                            <div className="space-y-1">
                                <Label className="text-[12px]">
                                    Notes{" "}
                                    <span className="text-[11px] text-slate-gray">
                                        (optional)
                                    </span>
                                </Label>
                                <Input
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder="ETA, special request, company name…"
                                    className="h-9 rounded-xl"
                                />
                            </div>

                            <IdImageField
                                value={idImageUrl}
                                onChange={setIdImageUrl}
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3.5">
                            <button
                                type="button"
                                onClick={onClose}
                                className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={busy || !hotelRoomId || !datesValid}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-5 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                            >
                                {busy && (
                                    <RestorchSpinner className="size-3.5" />
                                )}
                                {isReserve
                                    ? "Confirm reservation"
                                    : "Check in guest"}
                            </button>
                        </div>
                    </form>
                )}
            </aside>
        </div>
    );
}
