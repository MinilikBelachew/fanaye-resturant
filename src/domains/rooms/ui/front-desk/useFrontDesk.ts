import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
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
    const t = useTranslations("rooms");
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
                t("frontDesk.breakfastRedeemedToast", {
                    remaining: res.data.qtyRemaining,
                }),
            );
        } catch (err) {
            toast.fromUnknown(err, t("frontDesk.redeemFailed"));
        }
    }

    async function handleCancelReservation(
        stay: RoomStay,
        status: "CANCELLED" | "NO_SHOW",
    ) {
        const label =
            status === "NO_SHOW"
                ? t("frontDesk.markNoShowLabel")
                : t("frontDesk.cancelBookingLabel");
        const reason = window.prompt(
            t("frontDesk.cancelConfirmPrompt", {
                action: label,
                guest: stay.guestName,
                room: stay.roomNumber,
            }),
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
                    ? t("frontDesk.reservationNoShowToast")
                    : t("frontDesk.reservationCancelledToast"),
            );
        } catch (err) {
            toast.fromUnknown(err, t("frontDesk.actionFailed"));
        }
    }

    async function handleMarkClean(room: HotelRoom) {
        try {
            await markClean(room.id).unwrap();
            toast.success(
                t("frontDesk.roomNowAvailableToast", { room: room.roomNumber }),
            );
        } catch (err) {
            toast.fromUnknown(err, t("frontDesk.markCleanFailed"));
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
