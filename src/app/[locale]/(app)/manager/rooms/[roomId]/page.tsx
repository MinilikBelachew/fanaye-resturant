"use client";

import { use, useMemo, useState } from "react";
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
                    Loading room…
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
                    Back to Rooms
                </Link>
                <p className="mt-4 text-[14px] text-slate-gray">
                    Room not found.
                </p>
            </DashboardFrame>
        );
    }

    async function handleMarkClean() {
        if (!room) return;
        try {
            await markClean(room.id).unwrap();
            toast.success(`Room ${room.roomNumber} is now Available`);
        } catch (err) {
            toast.fromUnknown(err, "Could not mark room clean");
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
                Back to Rooms & Rates
            </Link>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={formatRoomType(room.roomType)}
                    title={`Room ${room.roomNumber}`}
                    description={
                        [
                            room.floor ? `Floor ${room.floor}` : null,
                            room.wing ? `Wing ${room.wing}` : null,
                            `Max ${room.maxGuests || 2} guests`,
                            room.defaultWaiterName
                                ? `Waiter: ${room.defaultWaiterName}`
                                : "Floor waiter rule",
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
                            Mark clean
                        </button>
                    )}
                    <Link
                        href={frontDeskHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90"
                    >
                        Manage on Front Desk
                    </Link>
                </div>
            </div>

            {/* Room pricing strip */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-4">
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">Nightly rate</p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums">
                        {formatEtb(room.pricePerNight)}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        Day-Use / Hourly
                    </p>
                    <p className="mt-1 text-[16px] font-semibold tabular-nums">
                        {room.hourlyRate > 0
                            ? `${formatEtb(room.hourlyRate)}/hr`
                            : room.dayUseRate > 0
                              ? formatEtb(room.dayUseRate)
                              : "Uses nightly"}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        Breakfast extra / night
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums">
                        {room.breakfastRatePerNight > 0
                            ? formatEtb(room.breakfastRatePerNight)
                            : "Included"}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        Upcoming bookings
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums">
                        {reservations.length}
                    </p>
                </div>
            </div>

            {room.notes && (
                <p className="rounded-xl border border-hairline bg-card px-4 py-2.5 text-[12px] text-slate-gray">
                    <strong className="text-foreground">Room notes:</strong>{" "}
                    {room.notes}
                </p>
            )}

            {/* Current In-House Stay */}
            <section className="space-y-2">
                <h2 className="text-[14px] font-semibold">Current Guest</h2>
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
                                        Breakfast
                                    </span>
                                )}
                            </div>
                            <p className="text-[12px] text-slate-gray">
                                {fmtDate(currentStay.checkInAt)} →{" "}
                                {fmtDate(currentStay.plannedCheckOutAt)} (
                                {currentStay.stayMode === "DAY_USE"
                                    ? `${Math.max(1, currentStay.hours || 1)} hrs Day-Use`
                                    : `${currentStay.nights} nights`}
                                )
                                {currentStay.guestPhone
                                    ? ` · ${currentStay.guestPhone}`
                                    : ""}
                            </p>
                            <div className="flex flex-wrap gap-x-4 text-[12px] tabular-nums">
                                <span>
                                    Total:{" "}
                                    <strong>
                                        {formatEtb(currentStay.totalDue)}
                                    </strong>
                                </span>
                                <span className="text-emerald-700 dark:text-emerald-400">
                                    Paid:{" "}
                                    <strong>
                                        {formatEtb(currentStay.amountPaid)}
                                    </strong>
                                </span>
                                {currentStay.balanceRemaining > 0.01 && (
                                    <span className="text-rose-600 dark:text-rose-400">
                                        Due:{" "}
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
                                                `Breakfast redeemed · ${r.data.qtyRemaining} left`,
                                            );
                                        } catch (err) {
                                            toast.fromUnknown(
                                                err,
                                                "Redeem failed",
                                            );
                                        }
                                    }}
                                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline px-3 text-[12px] font-medium hover:bg-secondary"
                                >
                                    <CheckCircle2 className="size-3.5 text-brand" />
                                    Redeem breakfast
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setFolioStayId(currentStay.id)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[12px] font-semibold text-white hover:bg-brand/90"
                            >
                                <Receipt className="size-3.5" />
                                Open Folio & Pay
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-hairline bg-card p-5 text-[13px] text-slate-gray">
                        <BedDouble className="size-5 opacity-50" />
                        No guest currently checked in. Use Front Desk to check
                        in or reserve.
                    </div>
                )}
            </section>

            {/* Upcoming Reservations */}
            <section className="space-y-2">
                <h2 className="text-[14px] font-semibold">
                    Upcoming Reservations ({reservations.length})
                </h2>
                {loadingStays ? (
                    <p className="text-[12px] text-slate-gray">Loading…</p>
                ) : reservations.length === 0 ? (
                    <p className="text-[12px] text-slate-gray">
                        No upcoming reservations for Room {room.roomNumber}.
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
                                            ? `${Math.max(1, res.hours || 1)}h Day-Use`
                                            : `${res.nights}n`}
                                        ) · Deposit {formatEtb(res.amountPaid)}{" "}
                                        / {formatEtb(res.totalDue)}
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
                                        Folio / Deposit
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
                                                            `${res.guestName} checked in`,
                                                        );
                                                    } catch (err) {
                                                        toast.fromUnknown(
                                                            err,
                                                            "Check-in failed",
                                                        );
                                                    }
                                                }}
                                                className="h-8 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                            >
                                                Check in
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
                        Stay History ({pastStays.length})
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
                                            ? `${Math.max(1, s.hours || 1)}h Day-Use`
                                            : `${s.nights}n`}
                                        ) · Paid {formatEtb(s.amountPaid)} /{" "}
                                        {formatEtb(s.totalDue)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFolioStayId(s.id)}
                                    className="h-7 rounded-lg border border-hairline px-2.5 text-[11px] font-medium hover:bg-secondary"
                                >
                                    View folio
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </DashboardFrame>
    );
}
