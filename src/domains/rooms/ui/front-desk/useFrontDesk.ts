import { useState, useMemo } from "react";
import {
    useCancelRoomStayMutation,
    useHotelRoomsQuery,
    useMarkRoomCleanMutation,
    useRedeemBreakfastMutation,
    useRoomSettingsQuery,
    useRoomStaysQuery,
    useRoomSummaryQuery,
    type HotelRoom,
    type RoomStay,
} from "@/context/services/roomsApi";
import { toast } from "@/lib/toast";
import { todayYmd } from "../bookingDates";

export function useFrontDesk() {
    const [historyPage, setHistoryPage] = useState(1);
    const [historySearch, setHistorySearch] = useState("");
    const { data: settingsRes } = useRoomSettingsQuery();
    const { data: roomsRes } = useHotelRoomsQuery();
    const { data: inHouseRes, isLoading: loadingInHouse } = useRoomStaysQuery({
        status: "IN_HOUSE",
    });
    const { data: reservedRes, isLoading: loadingReserved } = useRoomStaysQuery(
        { status: "RESERVED" },
    );
    const { data: historyRes, isLoading: loadingHistory } = useRoomStaysQuery({
        status: "HISTORY",
        page: historyPage,
        limit: 20,
        search: historySearch.trim() || undefined,
    });
    const today = todayYmd(0);
    const { data: summaryRes } = useRoomSummaryQuery({
        from: today,
        to: today,
    });

    const [redeem, { isLoading: redeeming }] = useRedeemBreakfastMutation();
    const [cancelStay, { isLoading: cancelling }] = useCancelRoomStayMutation();
    const [markClean, { isLoading: markingClean }] = useMarkRoomCleanMutation();
    const rooms = useMemo(() => roomsRes?.data ?? [], [roomsRes?.data]);
    const inHouse = useMemo(() => inHouseRes?.data ?? [], [inHouseRes?.data]);
    const reserved = useMemo(
        () => reservedRes?.data ?? [],
        [reservedRes?.data],
    );
    const history = useMemo(() => historyRes?.data ?? [], [historyRes?.data]);

    const availableRooms = rooms.filter(r => r.status === "AVAILABLE");
    const cleaningRooms = rooms.filter(r => r.status === "CLEANING");
    const summary = summaryRes?.data;
    const breakfastEnabled = Boolean(
        settingsRes?.data.breakfastEntitlementEnabled,
    );
    async function handleRedeemBreakfast(stay: RoomStay) {
        try {
            const res = await redeem({
                roomStayId: stay.id,
                quantity: 1,
            }).unwrap();
            toast.success(
                `Breakfast redeemed · ${res.data.qtyRemaining} remaining today`,
            );
        } catch (err) {
            toast.fromUnknown(err, "Redeem failed");
        }
    }

    async function handleCancelReservation(
        stay: RoomStay,
        status: "CANCELLED" | "NO_SHOW",
    ) {
        const label = status === "NO_SHOW" ? "Mark No-Show" : "Cancel booking";
        const reason = window.prompt(
            `${label} for ${stay.guestName} (Room ${stay.roomNumber})? Optional reason:`,
            "",
        );
        if (reason === null) return;
        try {
            await cancelStay({
                stayId: stay.id,
                status,
                reason: reason.trim() || undefined,
            }).unwrap();
            toast.success(
                status === "NO_SHOW"
                    ? "Reservation marked no-show"
                    : "Reservation cancelled",
            );
        } catch (err) {
            toast.fromUnknown(err, "Action failed");
        }
    }

    async function handleMarkClean(room: HotelRoom) {
        try {
            await markClean(room.id).unwrap();
            toast.success(`Room ${room.roomNumber} is now available`);
        } catch (err) {
            toast.fromUnknown(err, "Could not mark room clean");
        }
    }

    return {
        rooms,
        inHouse,
        reserved,
        history,
        availableRooms,
        cleaningRooms,
        summary,
        breakfastEnabled,
        today,
        historyPage,
        setHistoryPage,
        historySearch,
        setHistorySearch,
        historyRes,
        loadingHistory,
        loadingInHouse,
        loadingReserved,
        redeeming,
        cancelling,
        markingClean,
        handleRedeemBreakfast,
        handleCancelReservation,
        handleMarkClean,
    };
}
