import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    BedDouble,
    CheckCircle2,
    Clock,
    Coffee,
    LogOut,
    Phone,
    Receipt,
    UtensilsCrossed,
} from "lucide-react";
import { type RoomStay } from "@/context/services/roomsApi";
import { formatEtb } from "@/lib/money";
import {
    getEthiopianDateDetails,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import { formatRoomType, PaymentStatusBadge } from "../RoomPaymentFields";
import { fmtShortTime, fmtShortDate, formatRateSummary } from "./formatStay";

function EthAlias({
    isoDate,
    mode,
}: {
    isoDate: string | null | undefined;
    mode: CalendarMode;
}) {
    if (!isoDate || mode !== "ETHIOPIAN") return null;
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return null;
    const eth = getEthiopianDateDetails(d);
    return (
        <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400">
            ({eth.formattedEn})
        </span>
    );
}

interface Props {
    loadingInHouse: boolean;
    inHouse: RoomStay[];
    calendarMode: CalendarMode;
    redeeming: boolean;
    handleRedeemBreakfast: (stay: RoomStay) => Promise<void>;
    setFolioStayId: (id: string) => void;
    setCheckOutStayObj: (stay: RoomStay) => void;
}

export default function InHouseStays({
    loadingInHouse,
    inHouse,
    calendarMode,
    redeeming,
    handleRedeemBreakfast,
    setFolioStayId,
    setCheckOutStayObj,
}: Props) {
    const t = useTranslations("rooms");
    return loadingInHouse ? (
        <div className="flex min-h-[160px] items-center justify-center gap-2 text-[13px] text-slate-gray">
            <RestorchSpinner className="size-4" />
            {t("frontDesk.loadingInHouse")}
        </div>
    ) : inHouse.length === 0 ? (
        <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
            <BedDouble className="size-8 text-slate-gray/40" />
            <p className="mt-3 text-[14px] font-semibold">
                {t("frontDesk.noGuestsInHouse")}
            </p>
            <p className="mt-1 text-[13px] text-slate-gray">
                {t("frontDesk.noGuestsInHouseDesc")}
            </p>
        </div>
    ) : (
        <div className="space-y-2.5">
            {inHouse.map(stay => {
                const isDayUseStay = stay.stayMode === "DAY_USE";
                const isTimeOverdue =
                    isDayUseStay &&
                    Boolean(stay.plannedCheckOutAt) &&
                    new Date(stay.plannedCheckOutAt).getTime() < Date.now();
                return (
                    <div
                        key={stay.id}
                        className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-4 transition-colors hover:border-foreground/20 lg:flex-row lg:items-center lg:justify-between"
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                                {isDayUseStay ? (
                                    <Clock className="size-4" />
                                ) : (
                                    <BedDouble className="size-4" />
                                )}
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-[14px] font-semibold">
                                        {t("roomNumber", {
                                            number: stay.roomNumber,
                                        })}
                                    </p>
                                    <span className="text-[13px] font-medium">
                                        {stay.guestName}
                                    </span>
                                    {isDayUseStay && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                                            <Clock className="size-3" />
                                            {t("frontDesk.untilTime", {
                                                time: fmtShortTime(
                                                    stay.plannedCheckOutAt,
                                                ),
                                                hours: Math.max(
                                                    1,
                                                    stay.hours || 1,
                                                ),
                                            })}
                                        </span>
                                    )}
                                    {isTimeOverdue && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                                            <AlertTriangle className="size-3" />
                                            {t("frontDesk.overdue")}
                                        </span>
                                    )}
                                    <PaymentStatusBadge
                                        status={stay.paymentStatus}
                                        balanceRemaining={stay.balanceRemaining}
                                    />
                                    {stay.mealPlan === "BREAKFAST" && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                            <Coffee className="size-3" />
                                            {t("breakfast")}
                                        </span>
                                    )}
                                    {stay.openSessionId && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
                                            <UtensilsCrossed className="size-3" />
                                            {t("frontDesk.foodOrderPrefix", {
                                                status:
                                                    stay.openSessionStatus ??
                                                    "",
                                            })}
                                        </span>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-slate-gray">
                                    <span>
                                        {formatRoomType(stay.roomType, t)} ·{" "}
                                        {formatRateSummary(stay, t)}
                                    </span>
                                    {stay.guestPhone && (
                                        <span className="inline-flex items-center gap-1">
                                            <Phone className="size-3" />
                                            {stay.guestPhone}
                                        </span>
                                    )}
                                    <span>
                                        {t("frontDesk.adultsCount", {
                                            count: stay.adults,
                                        })}
                                        {stay.kids
                                            ? `, ${t("frontDesk.kidsCount", {
                                                  count: stay.kids,
                                              })}`
                                            : ""}
                                    </span>
                                    <span>
                                        {isDayUseStay ? (
                                            <>
                                                {fmtShortDate(stay.checkInAt)}{" "}
                                                <EthAlias
                                                    isoDate={stay.checkInAt}
                                                    mode={calendarMode}
                                                />{" "}
                                                {fmtShortTime(stay.checkInAt)} →{" "}
                                                {fmtShortTime(
                                                    stay.plannedCheckOutAt,
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                {fmtShortDate(stay.checkInAt)}
                                                <EthAlias
                                                    isoDate={stay.checkInAt}
                                                    mode={calendarMode}
                                                />{" "}
                                                →{" "}
                                                {fmtShortDate(
                                                    stay.plannedCheckOutAt,
                                                )}
                                                <EthAlias
                                                    isoDate={
                                                        stay.plannedCheckOutAt
                                                    }
                                                    mode={calendarMode}
                                                />
                                            </>
                                        )}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-x-4 text-[12px] tabular-nums">
                                    <span>
                                        {t("frontDesk.totalPrefix")}{" "}
                                        <strong className="text-foreground">
                                            {formatEtb(stay.totalDue)}
                                        </strong>
                                    </span>
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                        {t("frontDesk.paidPrefix")}{" "}
                                        <strong>
                                            {formatEtb(stay.amountPaid)}
                                        </strong>
                                    </span>
                                    {stay.balanceRemaining > 0.01 && (
                                        <span className="text-rose-600 dark:text-rose-400">
                                            {t("frontDesk.balancePrefix")}{" "}
                                            <strong>
                                                {formatEtb(
                                                    stay.balanceRemaining,
                                                )}
                                            </strong>
                                        </span>
                                    )}
                                    {stay.foodChargesTotal > 0 && (
                                        <span className="text-slate-gray">
                                            {t("frontDesk.inclFood", {
                                                amount: formatEtb(
                                                    stay.foodChargesTotal,
                                                ),
                                            })}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                            {stay.mealPlan === "BREAKFAST" && (
                                <button
                                    type="button"
                                    disabled={redeeming}
                                    onClick={() =>
                                        void handleRedeemBreakfast(stay)
                                    }
                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline bg-card px-2.5 text-[12px] font-medium hover:bg-secondary disabled:opacity-50"
                                >
                                    <CheckCircle2 className="size-3.5 text-brand" />
                                    {t("breakfast")}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setFolioStayId(stay.id)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-semibold hover:bg-secondary"
                            >
                                <Receipt className="size-3.5 text-brand" />
                                {t("frontDesk.folioPayBtn")}
                            </button>
                            <button
                                type="button"
                                onClick={() => setCheckOutStayObj(stay)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90"
                            >
                                <LogOut className="size-3.5" />
                                {t("frontDesk.checkOutBtn")}
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
