import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Calendar, LogIn, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { type RoomStay } from "@/context/services/roomsApi";
import { formatEtb } from "@/lib/money";
import { formatRoomType, PaymentStatusBadge } from "../RoomPaymentFields";
import { fmtShortTime, fmtShortDate, formatRateSummary } from "./formatStay";

interface Props {
    loadingReserved: boolean;
    reserved: RoomStay[];
    today: string;
    cancelling: boolean;
    handleCancelReservation: (
        stay: RoomStay,
        status: "CANCELLED" | "NO_SHOW",
    ) => Promise<void>;
    setFolioStayId: (id: string) => void;
    setCheckInResStay: (stay: RoomStay) => void;
}

export default function Reservations({
    loadingReserved,
    reserved,
    today,
    cancelling,
    handleCancelReservation,
    setFolioStayId,
    setCheckInResStay,
}: Props) {
    const t = useTranslations("rooms");
    return loadingReserved ? (
        <div className="flex min-h-[160px] items-center justify-center gap-2 text-[13px] text-slate-gray">
            <RestorchSpinner className="size-4" />
            {t("frontDesk.loadingReservations")}
        </div>
    ) : reserved.length === 0 ? (
        <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
            <Calendar className="size-8 text-slate-gray/40" />
            <p className="mt-3 text-[14px] font-semibold">
                {t("frontDesk.noUpcomingReservations")}
            </p>
            <p className="mt-1 text-[13px] text-slate-gray">
                {t("frontDesk.noUpcomingReservationsDesc")}
            </p>
        </div>
    ) : (
        <div className="space-y-2.5">
            {reserved.map(stay => {
                const arrivalYmd = stay.plannedCheckInAt.slice(0, 10);
                const isToday = arrivalYmd === today;
                const isOverdue = arrivalYmd < today;
                return (
                    <div
                        key={stay.id}
                        className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                                <Calendar className="size-4" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-[14px] font-semibold">
                                        {t("roomNumber", {
                                            number: stay.roomNumber,
                                        })}{" "}
                                        · {stay.guestName}
                                    </p>
                                    {stay.reservationCode && (
                                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-slate-gray">
                                            {stay.reservationCode}
                                        </span>
                                    )}
                                    {isToday && (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                            {t("frontDesk.arrivingToday")}
                                        </span>
                                    )}
                                    {isOverdue && (
                                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                                            {t("frontDesk.pastArrivalDate")}
                                        </span>
                                    )}
                                    <PaymentStatusBadge
                                        status={stay.paymentStatus}
                                        balanceRemaining={stay.balanceRemaining}
                                    />
                                </div>
                                <div className="flex flex-wrap gap-x-3 text-[12px] text-slate-gray">
                                    <span>
                                        {stay.stayMode === "DAY_USE" ? (
                                            <>
                                                {fmtShortDate(
                                                    stay.plannedCheckInAt,
                                                )}{" "}
                                                {fmtShortTime(
                                                    stay.plannedCheckInAt,
                                                )}{" "}
                                                →{" "}
                                                {fmtShortTime(
                                                    stay.plannedCheckOutAt,
                                                )}{" "}
                                                {t(
                                                    "frontDesk.dayUseWindowShort",
                                                    {
                                                        hours: Math.max(
                                                            1,
                                                            stay.hours || 1,
                                                        ),
                                                    },
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                {fmtShortDate(
                                                    stay.plannedCheckInAt,
                                                )}{" "}
                                                →{" "}
                                                {fmtShortDate(
                                                    stay.plannedCheckOutAt,
                                                )}{" "}
                                                (
                                                {t("duration.nightsCount", {
                                                    count: stay.nights,
                                                })}
                                                )
                                            </>
                                        )}
                                    </span>
                                    {stay.guestPhone && (
                                        <span className="inline-flex items-center gap-1">
                                            <Phone className="size-3" />
                                            {stay.guestPhone}
                                        </span>
                                    )}
                                    <span>
                                        {formatRoomType(stay.roomType, t)} ·{" "}
                                        {formatRateSummary(stay, t)}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-x-4 text-[12px] tabular-nums">
                                    <span>
                                        {t("frontDesk.estTotalPrefix")}{" "}
                                        <strong>
                                            {formatEtb(stay.totalDue)}
                                        </strong>
                                    </span>
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                        {t("frontDesk.depositPaidPrefix")}{" "}
                                        <strong>
                                            {formatEtb(stay.amountPaid)}
                                        </strong>
                                    </span>
                                    {stay.balanceRemaining > 0.01 && (
                                        <span className="text-slate-gray">
                                            {t("frontDesk.remainingPrefix")}{" "}
                                            <strong>
                                                {formatEtb(
                                                    stay.balanceRemaining,
                                                )}
                                            </strong>
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 lg:shrink-0">
                            <button
                                type="button"
                                onClick={() => setFolioStayId(stay.id)}
                                className="h-8 rounded-xl border border-hairline px-2.5 text-[12px] font-medium hover:bg-secondary"
                            >
                                {t("frontDesk.depositEditBtn")}
                            </button>
                            <button
                                type="button"
                                disabled={cancelling}
                                onClick={() =>
                                    void handleCancelReservation(
                                        stay,
                                        "NO_SHOW",
                                    )
                                }
                                className="h-8 rounded-xl px-2.5 text-[12px] font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/30"
                            >
                                {t("frontDesk.noShowBtn")}
                            </button>
                            <button
                                type="button"
                                disabled={cancelling}
                                onClick={() =>
                                    void handleCancelReservation(
                                        stay,
                                        "CANCELLED",
                                    )
                                }
                                className="h-8 rounded-xl px-2.5 text-[12px] font-medium text-destructive hover:bg-destructive-soft-hover"
                            >
                                {t("cancel")}
                            </button>
                            <button
                                type="button"
                                onClick={() => setCheckInResStay(stay)}
                                className="inline-flex h-8 items-center gap-1 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90"
                            >
                                <LogIn className="size-3.5" />
                                {t("frontDesk.checkInBtn")}
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
