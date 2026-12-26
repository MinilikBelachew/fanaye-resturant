import { HandCoins } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    type HotelRoom,
    type RoomStay,
    type RoomSummaryReport,
} from "@/context/services/roomsApi";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";

interface Props {
    inHouse: RoomStay[];
    rooms: HotelRoom[];
    availableRooms: HotelRoom[];
    cleaningRooms: HotelRoom[];
    reserved: RoomStay[];
    summary: RoomSummaryReport | undefined;
    canUnpaidOverride: boolean;
    reportsHref: string;
}

export default function FrontDeskStats({
    inHouse,
    rooms,
    availableRooms,
    cleaningRooms,
    reserved,
    summary,
    canUnpaidOverride,
    reportsHref,
}: Props) {
    const t = useTranslations("rooms");
    return (
        <>
            {" "}
            {/* KPI Strip — compact on phones, full grid from sm */}
            <div className="hidden overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid sm:grid-cols-2 sm:gap-px lg:grid-cols-5">
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("frontDesk.statInHouse")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold tabular-nums">
                        {inHouse.length}
                        <span className="ml-1 text-[12px] font-normal text-slate-gray">
                            / {rooms.length}
                        </span>
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("frontDesk.statAvailableCleaning")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold tabular-nums">
                        <span className="text-emerald-700 dark:text-emerald-400">
                            {availableRooms.length}
                        </span>
                        <span className="mx-1 text-[13px] font-normal text-slate-gray">
                            /
                        </span>
                        <span className="text-amber-600 dark:text-amber-400">
                            {cleaningRooms.length}
                        </span>
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("frontDesk.statReservations")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold tabular-nums text-sky-700 dark:text-sky-300">
                        {reserved.length}
                        {summary && summary.occupancy.arrivalsToday > 0 && (
                            <span className="ml-1.5 text-[11px] font-medium text-slate-gray">
                                {t("frontDesk.statTodaySuffix", {
                                    count: summary.occupancy.arrivalsToday,
                                })}
                            </span>
                        )}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("frontDesk.statCollectedToday")}
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatEtb(summary?.revenue.totalCollected ?? 0)}
                    </p>
                </div>
                <div className="col-span-2 bg-card px-4 py-3 lg:col-span-1">
                    <p className="text-[11px] text-slate-gray">
                        {t("frontDesk.statInHouseBalanceDue")}
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatEtb(
                            summary?.revenue.outstandingInHouseBalance ?? 0,
                        )}
                    </p>
                </div>
            </div>
            {/* Mobile KPI strip — single scroll row */}
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:thin] sm:hidden">
                <div className="min-w-[7.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">
                        {t("frontDesk.statInHouse")}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                        {inHouse.length}
                        <span className="ml-0.5 text-[11px] font-normal text-slate-gray">
                            / {rooms.length}
                        </span>
                    </p>
                </div>
                <div className="min-w-[7.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">
                        {t("frontDesk.statAvailable")}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {availableRooms.length}
                        <span className="mx-0.5 text-[11px] font-normal text-slate-gray">
                            /
                        </span>
                        <span className="text-amber-600 dark:text-amber-400">
                            {cleaningRooms.length}
                        </span>
                    </p>
                </div>
                <div className="min-w-[7.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">
                        {t("frontDesk.statReservations")}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-sky-700 dark:text-sky-300">
                        {reserved.length}
                    </p>
                </div>
                <div className="min-w-[8.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">
                        {t("frontDesk.statCollected")}
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatEtb(summary?.revenue.totalCollected ?? 0)}
                    </p>
                </div>
                <div className="min-w-[8.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">
                        {t("frontDesk.statBalanceDue")}
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatEtb(
                            summary?.revenue.outstandingInHouseBalance ?? 0,
                        )}
                    </p>
                </div>
            </div>
            {canUnpaidOverride &&
                summary &&
                summary.drawer.pendingHandoverTotal > 0.01 && (
                    <Link
                        href={reportsHref as never}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 px-4 py-2.5 text-[12px] text-amber-950 transition-colors hover:bg-amber-50 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-100"
                    >
                        <span className="inline-flex items-center gap-2 font-medium">
                            <HandCoins className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>
                                {t("frontDesk.pendingCashDropPrefix")}{" "}
                                <strong className="tabular-nums">
                                    {formatEtb(
                                        summary.drawer.pendingHandoverTotal,
                                    )}
                                </strong>{" "}
                                {t("frontDesk.pendingCashDropSuffix")}
                            </span>
                        </span>
                        <span className="shrink-0 font-semibold underline">
                            {t("frontDesk.reviewConfirmArrow")}
                        </span>
                    </Link>
                )}
        </>
    );
}
