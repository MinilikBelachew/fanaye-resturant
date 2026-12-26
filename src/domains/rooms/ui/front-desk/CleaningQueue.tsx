import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { type HotelRoom } from "@/context/services/roomsApi";
import { formatRoomType } from "../RoomPaymentFields";

interface Props {
    cleaningRooms: HotelRoom[];
    markingClean: boolean;
    handleMarkClean: (room: HotelRoom) => Promise<void>;
}

export default function CleaningQueue({
    cleaningRooms,
    markingClean,
    handleMarkClean,
}: Props) {
    const t = useTranslations("rooms");
    return cleaningRooms.length === 0 ? (
        <div className="flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
            <Sparkles className="size-8 text-emerald-500/60" />
            <p className="mt-3 text-[14px] font-semibold">
                {t("frontDesk.noRoomsCleanTitle")}
            </p>
            <p className="mt-1 text-[13px] text-slate-gray">
                {t("frontDesk.noRoomsCleanDesc")}
            </p>
        </div>
    ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cleaningRooms.map(room => (
                <div
                    key={room.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-card p-4 dark:border-amber-700/40"
                >
                    <div>
                        <p className="text-[15px] font-semibold">
                            {t("roomNumber", { number: room.roomNumber })}
                        </p>
                        <p className="text-[12px] text-slate-gray">
                            {formatRoomType(room.roomType, t)}
                            {room.floor
                                ? ` · ${t("frontDesk.roomFloorLine", {
                                      floor: room.floor,
                                  })}`
                                : ""}
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={markingClean}
                        onClick={() => void handleMarkClean(room)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[12px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                        <Sparkles className="size-3.5" />
                        {t("frontDesk.markCleanBtn")}
                    </button>
                </div>
            ))}
        </div>
    );
}
