"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useMemo, useState } from "react";
import { BedDouble } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useMyRoomsQuery,
    useOpenRoomSessionMutation,
} from "@/context/services/roomsApi";
import { useAppSelector } from "@/context/hooks";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "@/lib/toast";

const KNOWN_STATES = new Set([
    "OPEN",
    "BILL_REQUESTED",
    "BILL_GENERATED",
    "PAYMENT_PENDING",
    "PAID",
    "CLOSED",
    "AVAILABLE",
    "OCCUPIED",
    "CLEANING",
    "OOO",
    "RESERVED",
]);

export default function WaiterRoomsBoard() {
    const t = useTranslations("waiter.rooms");
    const session = useAppSelector(state => state.identity.session);
    const rosterMode = session?.waiterFloorMode === "ROSTER";
    const clockedIn = Boolean(session?.shiftSessionId);
    const canWorkFloor = rosterMode || clockedIn;
    const polling = usePollingOptions("live");
    const { data, isLoading, isError } = useMyRoomsQuery(undefined, polling);
    const [openSession, { isLoading: opening }] = useOpenRoomSessionMutation();
    const [busyId, setBusyId] = useState<string | null>(null);
    const router = useRouter();

    const rooms = useMemo(() => data?.data ?? [], [data?.data]);
    const mine = rooms.filter(r => r.mine);

    async function enterRoom(room: (typeof rooms)[number]) {
        if (room.roomSessionId) {
            router.push(`/waiter/rooms/${room.hotelRoomId}`);
            return;
        }
        if (!room.stayId) {
            toast.error(t("noGuestToast"));
            return;
        }
        if (!canWorkFloor) {
            toast.error(t("clockInBeforeServiceToast"));
            return;
        }
        setBusyId(room.hotelRoomId);
        try {
            await openSession({ roomStayId: room.stayId }).unwrap();
            toast.success(t("roomOpenedToast", { room: room.roomNumber }));
            router.push(`/waiter/rooms/${room.hotelRoomId}`);
        } catch (err) {
            toast.fromUnknown(err, t("openSessionFailed"));
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div className="space-y-6 pb-12">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h1 className="text-[20px] font-semibold tracking-tight md:text-[22px]">
                        {t("myRoomsTitle")}
                    </h1>
                    <p className="mt-0.5 text-[14px] text-slate-gray">
                        {t("myRoomsSubtitle")}
                    </p>
                </div>
                <Link
                    href="/waiter/tables"
                    className="text-[13px] font-medium text-slate-gray underline-offset-4 hover:underline"
                >
                    {t("tablesLink")}
                </Link>
            </div>

            {!rosterMode && !clockedIn ? (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                    {t("clockInBanner")}
                </p>
            ) : null}

            {isLoading ? (
                <p className="text-[13px] text-slate-gray">{t("loading")}</p>
            ) : isError ? (
                <p className="text-[13px] text-slate-gray">
                    {t("disabledHint")}
                </p>
            ) : mine.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-16 text-center">
                    <BedDouble className="h-8 w-8 text-slate-gray" />
                    <p className="text-[14px] text-slate-gray">
                        {t("emptyMine")}
                    </p>
                </div>
            ) : (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {mine.map(room => {
                        const rawStatus = room.sessionStatus ?? room.status;
                        const statusLabel =
                            rawStatus && KNOWN_STATES.has(rawStatus)
                                ? t(`sessionStates.${rawStatus}`)
                                : rawStatus;
                        return (
                            <li
                                key={room.hotelRoomId}
                                className="flex flex-col gap-3 border border-hairline p-4"
                            >
                                <div>
                                    <p className="text-[18px] font-semibold">
                                        {room.roomNumber}
                                    </p>
                                    <p className="text-[12px] text-slate-gray">
                                        {[
                                            room.floor
                                                ? t("floorLabel", {
                                                      floor: room.floor,
                                                  })
                                                : null,
                                            room.guestName,
                                            statusLabel,
                                        ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    disabled={
                                        busyId === room.hotelRoomId || opening
                                    }
                                    onClick={() => enterRoom(room)}
                                >
                                    {room.roomSessionId
                                        ? t("btnOpen")
                                        : room.stayId
                                          ? t("btnStartService")
                                          : t("btnVacant")}
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
