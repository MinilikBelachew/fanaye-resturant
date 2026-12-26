"use client";

import { use, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    ArrowLeft,
    BedDouble,
    Calendar,
    CheckCircle2,
    Coffee,
    Phone,
    Receipt,
    Sparkles,
    User,
} from "lucide-react";
import {
    useCheckInReservationMutation,
    useHotelRoomsQuery,
    useMarkRoomCleanMutation,
    useRedeemBreakfastMutation,
    useRoomStaysQuery,
} from "@/context/services/roomsApi";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Link, usePathname } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import {
    formatRoomType,
    PaymentStatusBadge,
    RoomStatusBadge,
    StayStatusBadge,
} from "@/domains/rooms/ui/RoomPaymentFields";
import StayFolioSheet from "@/domains/rooms/ui/StayFolioSheet";

function fmtDate(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export default function ManagerRoomDetailPage({
    params,
}: {
    params: Promise<{ roomId: string }>;
}) {
    const t = useTranslations("rooms");
    const { roomId } = use(params);
    const pathname = usePathname();
    const isReceptionist = pathname.startsWith("/receptionist");
    const basePath = isReceptionist
        ? "/receptionist"
        : pathname.startsWith("/owner/")
          ? "/owner"
          : "/manager";
    const backHref = `${basePath}/rooms`;
    const frontDeskHref = isReceptionist
        ? "/receptionist"
        : `${basePath}/front-desk`;

    const { data: roomsRes, isLoading: loadingRooms } = useHotelRoomsQuery();
    const { data: staysRes, isLoading: loadingStays } = useRoomStaysQuery({
        roomId,
    });
    const [markClean, { isLoading: markingClean }] = useMarkRoomCleanMutation();
    const [redeem, { isLoading: redeeming }] = useRedeemBreakfastMutation();
    const [checkInRes, { isLoading: checkingIn }] =
        useCheckInReservationMutation();

    const [folioStayId, setFolioStayId] = useState<string | null>(null);

    const room = useMemo(
        () => roomsRes?.data?.find(r => r.id === roomId) ?? null,
        [roomsRes?.data, roomId],
    );
    const stays = useMemo(() => staysRes?.data ?? [], [staysRes?.data]);
    const currentStay = stays.find(s => s.status === "IN_HOUSE") ?? null;
    const reservations = stays.filter(s => s.status === "RESERVED");
    const pastStays = stays.filter(
        s => s.status !== "IN_HOUSE" && s.status !== "RESERVED",
    );

    if (loadingRooms) {
        return (
            <DashboardFrame>
                <div className="flex min-h-[200px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                    <RestorchSpinner className="size-4" />
                    {t("roomDetail.loadingRoom")}
                </div>
            </DashboardFrame>
        );
    }

    if (!room) {
        return (
            <DashboardFrame>
                <Link
                    href={backHref as never}
                    className="inline-flex items-center gap-1.5 text-[13px] text-slate-gray hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    {t("roomDetail.backToRooms")}
                </Link>
                <p className="mt-4 text-[14px] text-slate-gray">
                    {t("roomDetail.roomNotFound")}
                </p>
            </DashboardFrame>
        );
    }

    async function handleMarkClean() {
        if (!room) return;
        try {
            await markClean(room.id).unwrap();
            toast.success(
                t("roomDetail.roomNowAvailableToast", {
                    room: room.roomNumber,
                }),
            );
        } catch (err) {
            toast.fromUnknown(err, t("roomDetail.markCleanFailed"));
        }
    }

    return (
        <DashboardFrame>
            <StayFolioSheet
                stayId={folioStayId}
                onClose={() => setFolioStayId(null)}
            />

            <Link
                href={backHref as never}
                className="inline-flex items-center gap-1.5 text-[13px] text-slate-gray hover:text-foreground"
            >
                <ArrowLeft className="size-4" />
                {t("roomDetail.backToRoomsRates")}
            </Link>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={formatRoomType(room.roomType, t)}
                    title={t("roomNumber", { number: room.roomNumber })}
                    description={
                        [
                            room.floor
                                ? t("managerRooms.floorLine", {
                                      floor: room.floor,
                                  })
                                : null,
                            room.wing
                                ? t("managerRooms.wingLine", {
                                      wing: room.wing,
                                  })
                                : null,
                            t("roomDetail.maxGuestsCount", {
                                count: room.maxGuests || 2,
                            }),
                            room.defaultWaiterName
                                ? t("roomDetail.waiterAssigned", {
                                      name: room.defaultWaiterName,
                                  })
                                : t("roomDetail.floorWaiterRule"),
                        ]
                            .filter(Boolean)
                            .join(" · ") || undefined
                    }
                />
                <div className="flex flex-wrap items-center gap-2 self-start">
                    <RoomStatusBadge status={room.status} />
                    {room.status === "CLEANING" && (
                        <button
                            type="button"
                            disabled={markingClean}
                            onClick={() => void handleMarkClean()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-[12px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                            <Sparkles className="size-3.5" />
                            {t("roomDetail.markCleanBtn")}
                        </button>
                    )}
                    <Link
                        href={frontDeskHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90"
                    >
                        {t("roomDetail.manageFrontDesk")}
                    </Link>
                </div>
            </div>

            {/* Room pricing strip */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-4">
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("roomDetail.nightlyRate")}
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums">
                        {formatEtb(room.pricePerNight)}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("roomDetail.dayUseHourly")}
                    </p>
                    <p className="mt-1 text-[16px] font-semibold tabular-nums">
                        {room.hourlyRate > 0
                            ? t("roomDetail.hrSuffix", {
                                  rate: formatEtb(room.hourlyRate),
                              })
                            : room.dayUseRate > 0
                              ? formatEtb(room.dayUseRate)
                              : t("roomDetail.usesNightly")}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("roomDetail.breakfastExtraNight")}
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums">
                        {room.breakfastRatePerNight > 0
                            ? formatEtb(room.breakfastRatePerNight)
                            : t("roomDetail.included")}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        {t("roomDetail.upcomingBookings")}
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums">
                        {reservations.length}
                    </p>
                </div>
            </div>

            {room.notes && (
                <p className="rounded-xl border border-hairline bg-card px-4 py-2.5 text-[12px] text-slate-gray">
                    <strong className="text-foreground">
                        {t("roomDetail.roomNotesPrefix")}
                    </strong>{" "}
                    {room.notes}
                </p>
            )}

            {/* Current In-House Stay */}
            <section className="space-y-2">
                <h2 className="text-[14px] font-semibold">
                    {t("roomDetail.currentGuest")}
                </h2>
                {currentStay ? (
                    <div className="flex flex-col gap-3 rounded-2xl border border-brand/30 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <User className="size-4 text-brand" />
                                <p className="text-[15px] font-semibold">
                                    {currentStay.guestName}
                                </p>
                                <PaymentStatusBadge
                                    status={currentStay.paymentStatus}
                                    balanceRemaining={
                                        currentStay.balanceRemaining
                                    }
                                />
                                {currentStay.mealPlan === "BREAKFAST" && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                        <Coffee className="size-3" />
                                        {t("breakfast")}
                                    </span>
                                )}
                            </div>
                            <p className="text-[12px] text-slate-gray">
                                {fmtDate(currentStay.checkInAt)} →{" "}
                                {fmtDate(currentStay.plannedCheckOutAt)} (
                                {currentStay.stayMode === "DAY_USE"
                                    ? t("roomDetail.hrsDayUse", {
                                          hours: Math.max(
                                              1,
                                              currentStay.hours || 1,
                                          ),
                                      })
                                    : t("roomDetail.nightsCount", {
                                          count: currentStay.nights,
                                      })}
                                )
                                {currentStay.guestPhone
                                    ? ` · ${currentStay.guestPhone}`
                                    : ""}
                            </p>
                            <div className="flex flex-wrap gap-x-4 text-[12px] tabular-nums">
                                <span>
                                    {t("frontDesk.totalPrefix")}{" "}
                                    <strong>
                                        {formatEtb(currentStay.totalDue)}
                                    </strong>
                                </span>
                                <span className="text-emerald-700 dark:text-emerald-400">
                                    {t("frontDesk.paidPrefix")}{" "}
                                    <strong>
                                        {formatEtb(currentStay.amountPaid)}
                                    </strong>
                                </span>
                                {currentStay.balanceRemaining > 0.01 && (
                                    <span className="text-rose-600 dark:text-rose-400">
                                        {t("roomDetail.duePrefix")}{" "}
                                        <strong>
                                            {formatEtb(
                                                currentStay.balanceRemaining,
                                            )}
                                        </strong>
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {currentStay.mealPlan === "BREAKFAST" && (
                                <button
                                    type="button"
                                    disabled={redeeming}
                                    onClick={async () => {
                                        try {
                                            const r = await redeem({
                                                roomStayId: currentStay.id,
                                                quantity: 1,
                                            }).unwrap();
                                            toast.success(
                                                t(
                                                    "roomDetail.breakfastRedeemedLeft",
                                                    {
                                                        remaining:
                                                            r.data.qtyRemaining,
                                                    },
                                                ),
                                            );
                                        } catch (err) {
                                            toast.fromUnknown(
                                                err,
                                                t("roomDetail.redeemFailed"),
                                            );
                                        }
                                    }}
                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline px-3 text-[12px] font-medium hover:bg-secondary"
                                >
                                    <CheckCircle2 className="size-3.5 text-brand" />
                                    {t("roomDetail.redeemBreakfastBtn")}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setFolioStayId(currentStay.id)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[12px] font-semibold text-white hover:bg-brand/90"
                            >
                                <Receipt className="size-3.5" />
                                {t("roomDetail.openFolioPay")}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-hairline bg-card p-5 text-[13px] text-slate-gray">
                        <BedDouble className="size-5 opacity-50" />
                        {t("roomDetail.noGuestInRoom")}
                    </div>
                )}
            </section>

            {/* Upcoming Reservations */}
            <section className="space-y-2">
                <h2 className="text-[14px] font-semibold">
                    {t("roomDetail.upcomingReservationsCount", {
                        count: reservations.length,
                    })}
                </h2>
                {loadingStays ? (
                    <p className="text-[12px] text-slate-gray">
                        {t("loading")}
                    </p>
                ) : reservations.length === 0 ? (
                    <p className="text-[12px] text-slate-gray">
                        {t("roomDetail.noUpcomingForRoom", {
                            room: room.roomNumber,
                        })}
                    </p>
                ) : (
                    <div className="space-y-2">
                        {reservations.map(res => (
                            <div
                                key={res.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-3.5 text-[13px]"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Calendar className="size-3.5 text-sky-600" />
                                        <span className="font-semibold">
                                            {res.guestName}
                                        </span>
                                        {res.reservationCode && (
                                            <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-slate-gray">
                                                {res.reservationCode}
                                            </span>
                                        )}
                                        <PaymentStatusBadge
                                            status={res.paymentStatus}
                                            balanceRemaining={
                                                res.balanceRemaining
                                            }
                                        />
                                    </div>
                                    <p className="mt-0.5 text-[12px] text-slate-gray">
                                        {fmtDate(res.plannedCheckInAt)} →{" "}
                                        {fmtDate(res.plannedCheckOutAt)} (
                                        {res.stayMode === "DAY_USE"
                                            ? t("roomDetail.hrDayUseShort", {
                                                  hours: Math.max(
                                                      1,
                                                      res.hours || 1,
                                                  ),
                                              })
                                            : t("roomDetail.nightsShort", {
                                                  count: res.nights,
                                              })}
                                        )
                                        {t("roomDetail.depositRatio", {
                                            paid: formatEtb(res.amountPaid),
                                            total: formatEtb(res.totalDue),
                                        })}
                                        {res.guestPhone ? (
                                            <span className="ml-2 inline-flex items-center gap-0.5">
                                                <Phone className="size-3" />
                                                {res.guestPhone}
                                            </span>
                                        ) : null}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setFolioStayId(res.id)}
                                        className="h-8 rounded-xl border border-hairline px-3 text-[12px] font-medium hover:bg-secondary"
                                    >
                                        {t("roomDetail.folioDepositBtn")}
                                    </button>
                                    {!currentStay &&
                                        room.status === "AVAILABLE" && (
                                            <button
                                                type="button"
                                                disabled={checkingIn}
                                                onClick={async () => {
                                                    try {
                                                        await checkInRes({
                                                            stayId: res.id,
                                                        }).unwrap();
                                                        toast.success(
                                                            t(
                                                                "roomDetail.checkedInToast",
                                                                {
                                                                    guest: res.guestName,
                                                                },
                                                            ),
                                                        );
                                                    } catch (err) {
                                                        toast.fromUnknown(
                                                            err,
                                                            t(
                                                                "roomDetail.checkInFailed",
                                                            ),
                                                        );
                                                    }
                                                }}
                                                className="h-8 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                            >
                                                {t("roomDetail.checkInBtn")}
                                            </button>
                                        )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Stay History */}
            {pastStays.length > 0 && (
                <section className="space-y-2">
                    <h2 className="text-[14px] font-semibold">
                        {t("roomDetail.stayHistoryCount", {
                            count: pastStays.length,
                        })}
                    </h2>
                    <div className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-card text-[13px]">
                        {pastStays.map(s => (
                            <div
                                key={s.id}
                                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium">
                                            {s.guestName}
                                        </span>
                                        <StayStatusBadge status={s.status} />
                                        <PaymentStatusBadge
                                            status={s.paymentStatus}
                                            balanceRemaining={
                                                s.balanceRemaining
                                            }
                                        />
                                    </div>
                                    <p className="text-[11px] text-slate-gray">
                                        {fmtDate(s.checkInAt)} →{" "}
                                        {fmtDate(
                                            s.checkedOutAt ||
                                                s.plannedCheckOutAt,
                                        )}{" "}
                                        (
                                        {s.stayMode === "DAY_USE"
                                            ? t("roomDetail.hrDayUseShort", {
                                                  hours: Math.max(
                                                      1,
                                                      s.hours || 1,
                                                  ),
                                              })
                                            : t("roomDetail.nightsShort", {
                                                  count: s.nights,
                                              })}
                                        )
                                        {t("roomDetail.paidRatio", {
                                            paid: formatEtb(s.amountPaid),
                                            total: formatEtb(s.totalDue),
                                        })}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFolioStayId(s.id)}
                                    className="h-7 rounded-lg border border-hairline px-2.5 text-[11px] font-medium hover:bg-secondary"
                                >
                                    {t("roomDetail.viewFolioBtn")}
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </DashboardFrame>
    );
}
