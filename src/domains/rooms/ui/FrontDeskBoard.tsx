"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    BarChart3,
    BedDouble,
    Calendar,
    CalendarPlus,
    History,
    LogIn,
    Plus,
    Sparkles,
} from "lucide-react";
import { type HotelRoom, type RoomStay } from "@/context/services/roomsApi";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Link, usePathname } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/context/hooks";
import { type CalendarMode } from "@/lib/ethiopian-calendar";
import BookingSheet from "./BookingSheet";
import StayFolioSheet from "./StayFolioSheet";
import { roomBoardStatus, type RoomBoardFilter } from "./front-desk/roomStatus";
import { useFrontDesk } from "./front-desk/useFrontDesk";
import CheckInReservationModal from "./front-desk/CheckInReservationModal";
import CheckOutModal from "./front-desk/CheckOutModal";
import FrontDeskStats from "./front-desk/FrontDeskStats";
import RoomBoard from "./front-desk/RoomBoard";
import InHouseStays from "./front-desk/InHouseStays";
import Reservations from "./front-desk/Reservations";
import CleaningQueue from "./front-desk/CleaningQueue";
import StayHistoryTable from "./front-desk/StayHistoryTable";

// ── Main Front Desk Board ────────────────────────────────────────────────────
type DeskTab = "rooms" | "in_house" | "reservations" | "cleaning" | "history";

export default function FrontDeskBoard() {
    const t = useTranslations("rooms");
    const pathname = usePathname();
    const isReceptionist = pathname.startsWith("/receptionist");
    const roomsHref = isReceptionist
        ? "/receptionist/rooms"
        : pathname.startsWith("/owner/")
          ? "/owner/rooms"
          : "/manager/rooms";
    const reportsHref = isReceptionist
        ? "/receptionist/reports"
        : pathname.startsWith("/owner/")
          ? "/owner/rooms/reports"
          : "/manager/rooms/reports";

    const session = useAppSelector(state => state.identity.session);
    const roleCode = session?.roleCode ?? "";
    const canUnpaidOverride =
        roleCode === "OWNER_ADMIN" || roleCode === "MANAGER";
    const calendarMode =
        ((session as Record<string, unknown> | null)
            ?.calendarPreference as CalendarMode) ?? "ETHIOPIAN";

    const {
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
    } = useFrontDesk();

    const [tab, setTab] = useState<DeskTab>("rooms");
    const [roomFilter, setRoomFilter] = useState<RoomBoardFilter>("all");
    const [bookingSheet, setBookingSheet] = useState<
        "none" | "checkin" | "reserve"
    >("none");
    const [bookingRoomId, setBookingRoomId] = useState<string | null>(null);
    const [folioStayId, setFolioStayId] = useState<string | null>(null);
    const [checkInResStay, setCheckInResStay] = useState<RoomStay | null>(null);
    const [checkOutStayObj, setCheckOutStayObj] = useState<RoomStay | null>(
        null,
    );

    function openBooking(mode: "checkin" | "reserve", roomId?: string | null) {
        setBookingRoomId(roomId ?? null);
        setBookingSheet(mode);
    }

    function closeBooking() {
        setBookingSheet("none");
        setBookingRoomId(null);
    }

    function handleRoomCardClick(room: HotelRoom) {
        const board = roomBoardStatus(room, t);
        if (board.key === "ooo") {
            toast.error(t("frontDesk.roomOooError", { room: room.roomNumber }));
            return;
        }
        if (board.key === "occupied" && room.stayId) {
            setFolioStayId(room.stayId);
            return;
        }
        if (board.key === "cleaning") {
            void handleMarkClean(room);
            return;
        }
        if (board.key === "reserved" && room.nextReservation) {
            const stay =
                reserved.find(s => s.id === room.nextReservation!.id) ?? null;
            if (stay) {
                setCheckInResStay(stay);
            } else {
                setFolioStayId(room.nextReservation.id);
            }
            return;
        }
        openBooking("checkin", room.id);
    }

    const requestCheckOutById = (stayId: string) => {
        const found = inHouse.find(s => s.id === stayId);
        if (found) setCheckOutStayObj(found);
    };

    return (
        <DashboardFrame>
            <BookingSheet
                mode={bookingSheet === "reserve" ? "reserve" : "checkin"}
                open={bookingSheet !== "none"}
                rooms={rooms}
                breakfastEnabled={breakfastEnabled}
                preselectedRoomId={bookingRoomId}
                onClose={closeBooking}
            />
            <CheckInReservationModal
                stay={checkInResStay}
                onClose={() => setCheckInResStay(null)}
            />
            <CheckOutModal
                stay={checkOutStayObj}
                canUnpaidOverride={canUnpaidOverride}
                onClose={() => setCheckOutStayObj(null)}
                onOpenFolio={id => setFolioStayId(id)}
            />
            <StayFolioSheet
                stayId={folioStayId}
                onClose={() => setFolioStayId(null)}
                onRequestCheckOut={id => {
                    setFolioStayId(null);
                    requestCheckOutById(id);
                }}
            />

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={t("frontDesk.eyebrow")}
                    title={t("frontDesk.title")}
                    description={t("frontDesk.description")}
                />
                <div className="flex w-full flex-col gap-2 self-start sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="hidden items-center gap-2 sm:flex">
                        <Link
                            href={roomsHref as never}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                        >
                            <BedDouble className="size-3.5" />
                            {t("frontDesk.roomsRatesLink")}
                        </Link>
                        <Link
                            href={reportsHref as never}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                        >
                            <BarChart3 className="size-3.5" />
                            {t("frontDesk.revenueCashLink")}
                        </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                        <button
                            type="button"
                            disabled={rooms.length === 0}
                            onClick={() => openBooking("reserve")}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-brand/40 bg-brand-soft px-3.5 text-[12px] font-semibold text-brand hover:bg-brand/15 disabled:opacity-50 sm:h-9"
                        >
                            <CalendarPlus className="size-3.5" />
                            {t("frontDesk.reserveBtn")}
                        </button>
                        <button
                            type="button"
                            disabled={availableRooms.length === 0}
                            onClick={() => openBooking("checkin")}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50 sm:h-9"
                        >
                            <Plus className="size-3.5" />
                            {t("frontDesk.checkInBtn")}
                        </button>
                    </div>
                </div>
            </div>

            <FrontDeskStats
                inHouse={inHouse}
                rooms={rooms}
                availableRooms={availableRooms}
                cleaningRooms={cleaningRooms}
                reserved={reserved}
                summary={summary}
                canUnpaidOverride={canUnpaidOverride}
                reportsHref={reportsHref}
            />

            {/* Tabs */}
            <div className="-mx-0.5 flex items-center gap-2 overflow-x-auto px-0.5 pb-0.5 [scrollbar-width:thin]">
                {(
                    [
                        {
                            id: "rooms",
                            label: t("frontDesk.tabRooms"),
                            count: rooms.length,
                            icon: BedDouble,
                        },
                        {
                            id: "in_house",
                            label: t("frontDesk.tabInHouse"),
                            count: inHouse.length,
                            icon: LogIn,
                        },
                        {
                            id: "reservations",
                            label: t("frontDesk.tabReservations"),
                            count: reserved.length,
                            icon: Calendar,
                        },
                        {
                            id: "cleaning",
                            label: t("frontDesk.tabCleaning"),
                            count: cleaningRooms.length,
                            icon: Sparkles,
                        },
                        {
                            id: "history",
                            label: t("frontDesk.tabHistory"),
                            count: history.length,
                            icon: History,
                        },
                    ] as const
                ).map(tabItem => {
                    const Icon = tabItem.icon;
                    const active = tab === tabItem.id;
                    return (
                        <button
                            key={tabItem.id}
                            type="button"
                            onClick={() => setTab(tabItem.id)}
                            className={cn(
                                "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12px] font-medium transition-colors",
                                active
                                    ? "bg-foreground text-background"
                                    : "border border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            <Icon className="size-3.5" />
                            {tabItem.label}
                            <span
                                className={cn(
                                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                                    active
                                        ? "bg-background/20 text-background"
                                        : "bg-secondary text-foreground",
                                )}
                            >
                                {tabItem.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {tab === "rooms" && (
                <RoomBoard
                    rooms={rooms}
                    roomFilter={roomFilter}
                    setRoomFilter={setRoomFilter}
                    roomsHref={roomsHref}
                    handleRoomCardClick={handleRoomCardClick}
                />
            )}

            {tab === "in_house" && (
                <InHouseStays
                    loadingInHouse={loadingInHouse}
                    inHouse={inHouse}
                    calendarMode={calendarMode}
                    redeeming={redeeming}
                    handleRedeemBreakfast={handleRedeemBreakfast}
                    setFolioStayId={setFolioStayId}
                    setCheckOutStayObj={setCheckOutStayObj}
                />
            )}

            {tab === "reservations" && (
                <Reservations
                    loadingReserved={loadingReserved}
                    reserved={reserved}
                    today={today}
                    cancelling={cancelling}
                    handleCancelReservation={handleCancelReservation}
                    setFolioStayId={setFolioStayId}
                    setCheckInResStay={setCheckInResStay}
                />
            )}

            {tab === "cleaning" && (
                <CleaningQueue
                    cleaningRooms={cleaningRooms}
                    markingClean={markingClean}
                    handleMarkClean={handleMarkClean}
                />
            )}

            {tab === "history" && (
                <StayHistoryTable
                    history={history}
                    pagination={historyRes?.pagination}
                    loadingHistory={loadingHistory}
                    historyPage={historyPage}
                    historySearch={historySearch}
                    setHistoryPage={setHistoryPage}
                    setHistorySearch={setHistorySearch}
                    setFolioStayId={setFolioStayId}
                />
            )}
        </DashboardFrame>
    );
}
