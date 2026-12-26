import { useMemo } from "react";
import { BedDouble, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { type HotelRoom } from "@/context/services/roomsApi";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { formatRoomType } from "../RoomPaymentFields";
import { fmtShortDate } from "./formatStay";
import { roomBoardStatus, type RoomBoardFilter } from "./roomStatus";

interface Props {
    rooms: HotelRoom[];
    roomFilter: RoomBoardFilter;
    setRoomFilter: (filter: RoomBoardFilter) => void;
    roomsHref: string;
    handleRoomCardClick: (room: HotelRoom) => void;
}

export default function RoomBoard({
    rooms,
    roomFilter,
    setRoomFilter,
    roomsHref,
    handleRoomCardClick,
}: Props) {
    const t = useTranslations("rooms");
    const boardRooms = useMemo(() => {
        const sorted = [...rooms].sort(
            (a, b) =>
                a.sortOrder - b.sortOrder ||
                a.roomNumber.localeCompare(b.roomNumber, undefined, {
                    numeric: true,
                }),
        );
        if (roomFilter === "all") return sorted;
        return sorted.filter(r => roomBoardStatus(r, t).key === roomFilter);
    }, [rooms, roomFilter, t]);

    const roomFilterCounts = useMemo(() => {
        const counts: Record<RoomBoardFilter, number> = {
            all: rooms.length,
            available: 0,
            occupied: 0,
            cleaning: 0,
            reserved: 0,
            ooo: 0,
        };
        for (const r of rooms) {
            counts[roomBoardStatus(r, t).key] += 1;
        }
        return counts;
    }, [rooms, t]);

    return (
        <div className="space-y-3">
            <div className="-mx-0.5 flex items-center gap-1.5 overflow-x-auto px-0.5 pb-0.5 [scrollbar-width:thin]">
                {(
                    [
                        { id: "all", label: t("frontDesk.filterAll") },
                        {
                            id: "available",
                            label: t("frontDesk.filterAvailable"),
                        },
                        {
                            id: "occupied",
                            label: t("frontDesk.filterInHouse"),
                        },
                        {
                            id: "reserved",
                            label: t("frontDesk.filterReserved"),
                        },
                        {
                            id: "cleaning",
                            label: t("frontDesk.filterCleaning"),
                        },
                        { id: "ooo", label: t("frontDesk.filterOoo") },
                    ] as const
                ).map(f => {
                    const active = roomFilter === f.id;
                    const count = roomFilterCounts[f.id];
                    if (f.id !== "all" && count === 0) return null;
                    return (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setRoomFilter(f.id)}
                            className={cn(
                                "inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors",
                                active
                                    ? "bg-secondary text-foreground"
                                    : "text-slate-gray hover:bg-secondary/70 hover:text-foreground",
                            )}
                        >
                            {f.label}
                            <span className="tabular-nums opacity-70">
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {rooms.length === 0 ? (
                <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
                    <BedDouble className="size-8 text-slate-gray/40" />
                    <p className="mt-3 text-[14px] font-semibold">
                        {t("frontDesk.noRoomsSetUp")}
                    </p>
                    <p className="mt-1 max-w-sm text-[13px] text-slate-gray">
                        {t("frontDesk.noRoomsSetUpDesc")}
                    </p>
                    <Link
                        href={roomsHref as never}
                        className="mt-4 inline-flex h-9 items-center rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background"
                    >
                        {t("frontDesk.openRoomsRatesBtn")}
                    </Link>
                </div>
            ) : boardRooms.length === 0 ? (
                <div className="flex min-h-[140px] items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-[13px] text-slate-gray">
                    {t("frontDesk.noRoomsMatchFilter")}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {boardRooms.map(room => {
                        const board = roomBoardStatus(room, t);
                        const rate =
                            room.pricePerNight > 0
                                ? t("frontDesk.ratePerNightShort", {
                                      rate: formatEtb(room.pricePerNight),
                                  })
                                : room.dayUseRate > 0
                                  ? t("frontDesk.rateDaySuffix", {
                                        rate: formatEtb(room.dayUseRate),
                                    })
                                  : null;
                        return (
                            <button
                                key={room.id}
                                type="button"
                                onClick={() => handleRoomCardClick(room)}
                                className={cn(
                                    "group flex flex-col rounded-2xl border border-hairline bg-card p-3.5 text-left transition hover:border-foreground/30 hover:shadow-sm",
                                    board.key === "ooo" && "opacity-70",
                                )}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-[15px] font-bold tracking-tight">
                                            {room.roomNumber}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-slate-gray">
                                            {formatRoomType(room.roomType, t)}
                                            {room.floor
                                                ? ` · ${t(
                                                      "frontDesk.floorShort",
                                                      {
                                                          floor: room.floor,
                                                      },
                                                  )}`
                                                : ""}
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                                            board.tone,
                                        )}
                                    >
                                        {board.label}
                                    </span>
                                </div>

                                <div className="mt-3 min-h-[2.5rem] flex-1">
                                    {board.key === "occupied" &&
                                    room.guestName ? (
                                        <p className="line-clamp-2 text-[12px] font-medium text-foreground">
                                            {room.guestName}
                                        </p>
                                    ) : board.key === "reserved" &&
                                      room.nextReservation ? (
                                        <p className="line-clamp-2 text-[12px] text-slate-gray">
                                            <span className="font-medium text-foreground">
                                                {room.nextReservation.guestName}
                                            </span>
                                            <br />
                                            {fmtShortDate(
                                                room.nextReservation
                                                    .plannedCheckInAt,
                                            )}
                                        </p>
                                    ) : board.key === "cleaning" ? (
                                        <p className="text-[12px] text-amber-700 dark:text-amber-400">
                                            {t("frontDesk.tapToMarkClean")}
                                        </p>
                                    ) : board.key === "available" ? (
                                        <p className="text-[12px] text-slate-gray">
                                            {t("frontDesk.tapToCheckIn")}
                                        </p>
                                    ) : (
                                        <p className="text-[12px] text-slate-gray">
                                            {t("frontDesk.notBookable")}
                                        </p>
                                    )}
                                </div>

                                <div className="mt-2 flex items-center justify-between gap-2 border-t border-hairline/70 pt-2">
                                    <span className="text-[11px] tabular-nums text-slate-gray">
                                        {rate ?? "—"}
                                    </span>
                                    {board.key === "available" ? (
                                        <span className="text-[10px] font-semibold text-foreground opacity-0 transition group-hover:opacity-100">
                                            {t("frontDesk.checkInArrow")}
                                        </span>
                                    ) : board.key === "occupied" ? (
                                        <span className="text-[10px] font-semibold text-foreground opacity-0 transition group-hover:opacity-100">
                                            {t("frontDesk.folioArrow")}
                                        </span>
                                    ) : board.key === "reserved" ? (
                                        <span className="text-[10px] font-semibold text-foreground opacity-0 transition group-hover:opacity-100">
                                            {t("frontDesk.arriveArrow")}
                                        </span>
                                    ) : board.key === "cleaning" ? (
                                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                            <Sparkles className="size-3" />
                                            {t("frontDesk.cleanShort")}
                                        </span>
                                    ) : null}
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
