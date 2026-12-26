"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useCheckInStayMutation,
    useCreateReservationMutation,
    useRoomAvailabilityQuery,
    type HotelRoom,
    type StayMode,
} from "@/context/services/roomsApi";
import {
    todayYmd,
    calcNights,
    currentHm,
    addHoursHmClamped,
    calcHoursFromHm,
} from "../bookingDates";
import { toast } from "@/lib/toast";
import { draftToPaymentInput, emptyPaymentDraft } from "../RoomPaymentFields";

/** State, live availability, pricing estimates, and submission for BookingSheet. */
export function useBookingSheet({
    mode,
    open,
    rooms,
    preselectedRoomId,
    onClose,
    onCreated,
}: {
    mode: "checkin" | "reserve";
    open: boolean;
    rooms: HotelRoom[];
    preselectedRoomId?: string | null;
    onClose: () => void;
    onCreated?: (stayId: string) => void;
}) {
    const t = useTranslations("rooms");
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
            toast.error(t("booking.selectRoomError"));
            return;
        }
        if (!datesValid) {
            toast.error(
                isDayUse
                    ? t("booking.endTimeAfterStartError")
                    : t("booking.checkOutAfterCheckInError"),
            );
            return;
        }
        const resolvedGuestName =
            guestName.trim() ||
            (isReserve
                ? t("booking.defaultReservedGuest")
                : t("booking.defaultGuest"));
        const payment = collectNow
            ? draftToPaymentInput(payDraft, isReserve ? "DEPOSIT" : "CHECK_IN")
            : undefined;
        if (collectNow && !payment) {
            toast.error(t("booking.enterPaymentAmountError"));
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
                    res.data.reservationCode
                        ? t("booking.reservationCreated", {
                              code: res.data.reservationCode,
                              guest: resolvedGuestName,
                          })
                        : t("booking.reservationCreatedNoCode", {
                              guest: resolvedGuestName,
                          }),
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
                toast.success(
                    t("booking.checkedInSuccess", {
                        guest: resolvedGuestName,
                    }),
                );
                onClose();
                onCreated?.(res.data.id);
            }
        } catch (err) {
            toast.fromUnknown(
                err,
                isReserve
                    ? t("booking.reservationFailed")
                    : t("booking.checkInFailed"),
            );
        }
    }

    const availableCount = selectableRooms.filter(r => r.selectable).length;

    return {
        isReserve,
        busy,
        stayMode,
        setStayMode,
        checkInDate,
        setCheckInDate,
        checkOutDate,
        setCheckOutDate,
        dayUseDate,
        setDayUseDate,
        startTime,
        setStartTime,
        endTime,
        setEndTime,
        hourlyBilling,
        setHourlyBilling,
        step,
        setStep,
        hotelRoomId,
        setHotelRoomId,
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
        isDayUse,
        datesValid,
        checkingAvail,
        selectableRooms,
        selectedRoom,
        nights,
        hours,
        defaultRate,
        effectiveRate,
        breakfastExtra,
        discountNum,
        estimatedTotal,
        availableCount,
        handleSubmit,
    };
}

export type BookingSheetState = ReturnType<typeof useBookingSheet>;
