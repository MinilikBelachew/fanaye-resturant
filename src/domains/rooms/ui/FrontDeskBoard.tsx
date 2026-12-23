"use client";

import { useEffect, useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    AlertTriangle,
    BarChart3,
    BedDouble,
    Calendar,
    CalendarPlus,
    CheckCircle2,
    Clock,
    Coffee,
    HandCoins,
    History,
    LogIn,
    LogOut,
    Phone,
    Plus,
    Receipt,
    Sparkles,
    UtensilsCrossed,
    X,
} from "lucide-react";
import {
    useCancelRoomStayMutation,
    useCheckInReservationMutation,
    useCheckOutStayMutation,
    useHotelRoomsQuery,
    useMarkRoomCleanMutation,
    useRedeemBreakfastMutation,
    useRoomSettingsQuery,
    useRoomStaysQuery,
    useRoomSummaryQuery,
    type HotelRoom,
    type RoomStay,
} from "@/context/services/roomsApi";
import { Input } from "@/components/ui/input";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Link, usePathname } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/context/hooks";
import {
    getEthiopianDateDetails,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import {
    draftToPaymentInput,
    emptyPaymentDraft,
    formatRoomType,
    PaymentStatusBadge,
    RoomPaymentFields,
    StayStatusBadge,
} from "./RoomPaymentFields";
import BookingSheet from "./BookingSheet";
import { todayYmd } from "./bookingDates";
import StayFolioSheet from "./StayFolioSheet";

function fmtShortDate(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
    });
}

function fmtShortTime(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatRateSummary(stay: RoomStay) {
    if (stay.stayMode === "DAY_USE") {
        const hrs = Math.max(1, stay.hours || 1);
        return stay.hourlyBilling
            ? `Day-Use · ${hrs}h × ${formatEtb(stay.ratePerNight)}/hr`
            : `Day-Use (${hrs}h) · ${formatEtb(stay.ratePerNight)}`;
    }
    return `${stay.nights}n × ${formatEtb(stay.ratePerNight)}`;
}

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

// ── Reservation Arrival Check-In Modal ───────────────────────────────────────
function CheckInReservationModal({
    stay,
    onClose,
}: {
    stay: RoomStay | null;
    onClose: () => void;
}) {
    const [checkInRes, { isLoading }] = useCheckInReservationMutation();
    const [collectNow, setCollectNow] = useState(false);
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());

    useEffect(() => {
        if (!stay) return;
        setCollectNow(false);
        setPayDraft(
            emptyPaymentDraft(
                stay.balanceRemaining > 0 ? String(stay.balanceRemaining) : "",
            ),
        );
    }, [stay]);

    if (!stay) return null;

    async function handleConfirm(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const payment = collectNow
            ? draftToPaymentInput(payDraft, "CHECK_IN")
            : undefined;
        if (collectNow && !payment) {
            toast.error("Enter a valid payment amount");
            return;
        }
        try {
            await checkInRes({
                stayId: stay.id,
                body: { initialPayment: payment },
            }).unwrap();
            toast.success(
                `${stay.guestName} checked into Room ${stay.roomNumber}`,
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Check-in failed");
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <form
                onSubmit={handleConfirm}
                className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-background p-5 shadow-2xl"
            >
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-[16px] font-semibold">
                            Check In Reservation · Room {stay.roomNumber}
                        </h3>
                        <p className="text-[12px] text-slate-gray">
                            {stay.guestName} ·{" "}
                            {stay.stayMode === "DAY_USE"
                                ? `Day-Use (${Math.max(1, stay.hours || 1)} hr)`
                                : `${stay.nights} night(s)`}{" "}
                            · Out {fmtShortDate(stay.plannedCheckOutAt)}
                            {stay.stayMode === "DAY_USE"
                                ? ` ${fmtShortTime(stay.plannedCheckOutAt)}`
                                : ""}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-secondary/40 p-3 text-center text-[12px]">
                    <div>
                        <p className="text-[10px] text-slate-gray">Total</p>
                        <p className="font-semibold tabular-nums">
                            {formatEtb(stay.totalDue)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-gray">Deposit</p>
                        <p className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatEtb(stay.amountPaid)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-gray">Remaining</p>
                        <p className="font-semibold tabular-nums">
                            {formatEtb(Math.max(0, stay.balanceRemaining))}
                        </p>
                    </div>
                </div>

                {stay.balanceRemaining > 0.01 && (
                    <div className="space-y-3 rounded-xl border border-hairline p-3">
                        <label className="flex cursor-pointer items-center justify-between text-[13px] font-medium">
                            <span>Collect payment on arrival</span>
                            <input
                                type="checkbox"
                                checked={collectNow}
                                onChange={e => setCollectNow(e.target.checked)}
                                className="size-4 accent-brand"
                            />
                        </label>
                        {collectNow && (
                            <RoomPaymentFields
                                compact
                                value={payDraft}
                                onChange={setPayDraft}
                                suggestedFull={stay.balanceRemaining}
                                suggestedOneNight={stay.ratePerNight}
                            />
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading && <RestorchSpinner className="size-3.5" />}
                        Confirm check in
                    </button>
                </div>
            </form>
        </div>
    );
}

// ── Check-Out Modal (with inline final payment + cleaning option) ────────────
function CheckOutModal({
    stay,
    canUnpaidOverride,
    onClose,
    onOpenFolio,
}: {
    stay: RoomStay | null;
    canUnpaidOverride: boolean;
    onClose: () => void;
    onOpenFolio: (stayId: string) => void;
}) {
    const [checkOut, { isLoading }] = useCheckOutStayMutation();
    const [collectFinal, setCollectFinal] = useState(true);
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());
    const [markCleanImmediately, setMarkCleanImmediately] = useState(false);
    const [allowOverride, setAllowOverride] = useState(false);
    const [overrideReason, setOverrideReason] = useState("");

    useEffect(() => {
        if (!stay) return;
        const owes = stay.balanceRemaining > 0.01;
        setCollectFinal(owes);
        setPayDraft(
            emptyPaymentDraft(owes ? String(stay.balanceRemaining) : ""),
        );
        setMarkCleanImmediately(false);
        setAllowOverride(false);
        setOverrideReason("");
    }, [stay]);

    if (!stay) return null;

    const hasOpenFoodSession = Boolean(stay.openSessionId);
    const owes = stay.balanceRemaining > 0.01;

    async function handleConfirm(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const finalPayment =
            owes && collectFinal
                ? draftToPaymentInput(payDraft, "CHECK_OUT")
                : undefined;
        try {
            await checkOut({
                stayId: stay.id,
                finalPayment,
                markCleanImmediately,
                allowUnpaidOverride: allowOverride || undefined,
                overrideReason: overrideReason.trim() || undefined,
            }).unwrap();
            toast.success(
                `${stay.guestName} checked out · Room ${stay.roomNumber} marked ${markCleanImmediately ? "Available" : "Cleaning"}`,
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Check-out failed");
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <form
                onSubmit={handleConfirm}
                className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl"
            >
                <div className="flex items-start justify-between border-b border-hairline px-5 py-4">
                    <div>
                        <h3 className="text-[16px] font-semibold">
                            Check Out · Room {stay.roomNumber}
                        </h3>
                        <p className="text-[12px] text-slate-gray">
                            {stay.guestName} ·{" "}
                            {stay.stayMode === "DAY_USE"
                                ? `Day-Use (${Math.max(1, stay.hours || 1)} hr)`
                                : `${stay.nights} night(s)`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="space-y-4 overflow-y-auto px-5 py-4">
                    {hasOpenFoodSession && (
                        <div className="rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-[12px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                            <div className="flex items-center gap-1.5 font-semibold">
                                <AlertTriangle className="size-4" />
                                Open room service order (
                                {stay.openSessionStatus})
                            </div>
                            <p className="mt-1">
                                Post the food order to the room folio or close
                                the paid session before checking out.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onOpenFolio(stay.id);
                                }}
                                className="mt-2 text-[12px] font-semibold underline"
                            >
                                Open Folio to resolve →
                            </button>
                        </div>
                    )}

                    <div className="space-y-1.5 rounded-xl bg-secondary/40 p-3 text-[12px]">
                        <div className="flex justify-between">
                            <span className="text-slate-gray">
                                {stay.stayMode === "DAY_USE"
                                    ? stay.hourlyBilling
                                        ? `Day-Use (${Math.max(1, stay.hours || 1)} hr × ${formatEtb(stay.ratePerNight)}/hr)`
                                        : `Day-Use (${Math.max(1, stay.hours || 1)} hr)`
                                    : "Room nights"}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(stay.roomChargesTotal)}
                            </span>
                        </div>
                        {stay.breakfastChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    Breakfast
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.breakfastChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.foodChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    Room service food posted
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.foodChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.extraChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">Extras</span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.extraChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.discountTotal > 0 && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span>Discount</span>
                                <span className="tabular-nums">
                                    -{formatEtb(stay.discountTotal)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-hairline pt-1.5 font-semibold">
                            <span>Total due</span>
                            <span className="tabular-nums">
                                {formatEtb(stay.totalDue)}
                            </span>
                        </div>
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                            <span>Already paid</span>
                            <span className="tabular-nums">
                                {formatEtb(stay.amountPaid)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t border-hairline pt-1.5 text-[14px] font-bold">
                            <span>
                                {stay.balanceRemaining < -0.01
                                    ? "Credit owed to guest"
                                    : "Remaining balance"}
                            </span>
                            <span
                                className={cn(
                                    "tabular-nums",
                                    owes
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-emerald-700 dark:text-emerald-400",
                                )}
                            >
                                {formatEtb(Math.abs(stay.balanceRemaining))}
                            </span>
                        </div>
                    </div>

                    {owes && (
                        <div className="space-y-3 rounded-xl border border-hairline p-3">
                            <label className="flex cursor-pointer items-center justify-between text-[13px] font-semibold">
                                <span>Collect final payment now</span>
                                <input
                                    type="checkbox"
                                    checked={collectFinal}
                                    onChange={e =>
                                        setCollectFinal(e.target.checked)
                                    }
                                    className="size-4 accent-brand"
                                />
                            </label>
                            {collectFinal && (
                                <RoomPaymentFields
                                    compact
                                    value={payDraft}
                                    onChange={setPayDraft}
                                    suggestedFull={stay.balanceRemaining}
                                    amountLabel="Final payment (ETB)"
                                />
                            )}
                            {canUnpaidOverride && (
                                <div className="space-y-2 border-t border-hairline pt-2.5">
                                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-amber-700 dark:text-amber-300">
                                        <input
                                            type="checkbox"
                                            checked={allowOverride}
                                            onChange={e =>
                                                setAllowOverride(
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-3.5"
                                        />
                                        Manager override: check out with unpaid
                                        balance
                                    </label>
                                    {allowOverride && (
                                        <Input
                                            value={overrideReason}
                                            onChange={e =>
                                                setOverrideReason(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. Company invoice billing"
                                            className="h-8 rounded-xl text-[12px]"
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-slate-gray">
                        <input
                            type="checkbox"
                            checked={markCleanImmediately}
                            onChange={e =>
                                setMarkCleanImmediately(e.target.checked)
                            }
                            className="size-4 accent-brand"
                        />
                        Mark room Available immediately (skip Cleaning queue)
                    </label>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading || hasOpenFoodSession}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading ? (
                            <RestorchSpinner className="size-3.5" />
                        ) : (
                            <LogOut className="size-3.5" />
                        )}
                        Complete check out
                    </button>
                </div>
            </form>
        </div>
    );
}

// ── Main Front Desk Board ────────────────────────────────────────────────────
type DeskTab = "rooms" | "in_house" | "reservations" | "cleaning" | "history";

type RoomBoardFilter =
    | "all"
    | "available"
    | "occupied"
    | "cleaning"
    | "reserved"
    | "ooo";

function roomBoardStatus(room: HotelRoom): {
    key: RoomBoardFilter;
    label: string;
    tone: string;
} {
    if (room.status === "OOO") {
        return {
            key: "ooo",
            label: "Out of order",
            tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        };
    }
    if (room.status === "CLEANING") {
        return {
            key: "cleaning",
            label: "Cleaning",
            tone: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
        };
    }
    if (room.status === "OCCUPIED" || room.stayId) {
        return {
            key: "occupied",
            label: "In house",
            tone: "bg-brand-soft text-brand",
        };
    }
    if (room.nextReservation) {
        return {
            key: "reserved",
            label: "Reserved",
            tone: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
        };
    }
    return {
        key: "available",
        label: "Available",
        tone: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
    };
}

export default function FrontDeskBoard() {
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

    const boardRooms = useMemo(() => {
        const sorted = [...rooms].sort(
            (a, b) =>
                a.sortOrder - b.sortOrder ||
                a.roomNumber.localeCompare(b.roomNumber, undefined, {
                    numeric: true,
                }),
        );
        if (roomFilter === "all") return sorted;
        return sorted.filter(r => roomBoardStatus(r).key === roomFilter);
    }, [rooms, roomFilter]);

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
            counts[roomBoardStatus(r).key] += 1;
        }
        return counts;
    }, [rooms]);

    async function handleRedeemBreakfast(stay: RoomStay) {
        try {
            const res = await redeem({
                roomStayId: stay.id,
                quantity: 1,
            }).unwrap();
            toast.success(
                `Breakfast redeemed · ${res.data.qtyRemaining} remaining today`,
            );
        } catch (err) {
            toast.fromUnknown(err, "Redeem failed");
        }
    }

    async function handleCancelReservation(
        stay: RoomStay,
        status: "CANCELLED" | "NO_SHOW",
    ) {
        const label = status === "NO_SHOW" ? "Mark No-Show" : "Cancel booking";
        const reason = window.prompt(
            `${label} for ${stay.guestName} (Room ${stay.roomNumber})? Optional reason:`,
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
                    ? "Reservation marked no-show"
                    : "Reservation cancelled",
            );
        } catch (err) {
            toast.fromUnknown(err, "Action failed");
        }
    }

    async function handleMarkClean(room: HotelRoom) {
        try {
            await markClean(room.id).unwrap();
            toast.success(`Room ${room.roomNumber} is now available`);
        } catch (err) {
            toast.fromUnknown(err, "Could not mark room clean");
        }
    }

    function handleRoomCardClick(room: HotelRoom) {
        const board = roomBoardStatus(room);
        if (board.key === "ooo") {
            toast.error(`Room ${room.roomNumber} is out of order`);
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

    const historyColumns = useMemo<DataTableColumn<RoomStay>[]>(
        () => [
            {
                id: "guest",
                header: "Room / Guest",
                sortValue: r => r.roomNumber,
                cell: r => (
                    <div>
                        <p className="text-[13px] font-semibold">
                            Room {r.roomNumber} · {r.guestName}
                        </p>
                        <p className="text-[11px] text-slate-gray">
                            {r.reservationCode || formatRoomType(r.roomType)}
                            {r.guestPhone ? ` · ${r.guestPhone}` : ""}
                        </p>
                    </div>
                ),
            },
            {
                id: "dates",
                header: "Dates",
                sortValue: r => r.checkInAt,
                cell: r => (
                    <span className="text-[12px] text-slate-gray">
                        {fmtShortDate(r.checkInAt)} →{" "}
                        {fmtShortDate(r.checkedOutAt || r.plannedCheckOutAt)} (
                        {r.stayMode === "DAY_USE"
                            ? `${Math.max(1, r.hours || 1)}h Day-Use`
                            : `${r.nights}n`}
                        )
                    </span>
                ),
            },
            {
                id: "status",
                header: "Status",
                sortValue: r => r.status,
                cell: r => <StayStatusBadge status={r.status} />,
            },
            {
                id: "totals",
                header: "Total / Paid",
                sortValue: r => r.totalDue,
                cell: r => (
                    <div className="text-[12px] tabular-nums">
                        <p className="font-semibold">{formatEtb(r.totalDue)}</p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                            Paid {formatEtb(r.amountPaid)}
                        </p>
                    </div>
                ),
            },
            {
                id: "payment",
                header: "Payment",
                cell: r => (
                    <PaymentStatusBadge
                        status={r.paymentStatus}
                        balanceRemaining={r.balanceRemaining}
                    />
                ),
            },
            {
                id: "actions",
                header: "",
                cell: r => (
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                setFolioStayId(r.id);
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-hairline px-2.5 text-[11px] font-medium hover:bg-secondary"
                        >
                            <Receipt className="size-3" />
                            Folio / Receipt
                        </button>
                    </div>
                ),
            },
        ],
        [],
    );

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
                    eyebrow="Hotel · Front Desk"
                    title="Front Desk"
                    description="Tap a room card to check in, open a folio, or mark clean."
                />
                <div className="flex w-full flex-col gap-2 self-start sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="hidden items-center gap-2 sm:flex">
                        <Link
                            href={roomsHref as never}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                        >
                            <BedDouble className="size-3.5" />
                            Rooms & Rates
                        </Link>
                        <Link
                            href={reportsHref as never}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                        >
                            <BarChart3 className="size-3.5" />
                            Revenue & Cash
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
                            Reserve
                        </button>
                        <button
                            type="button"
                            disabled={availableRooms.length === 0}
                            onClick={() => openBooking("checkin")}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50 sm:h-9"
                        >
                            <Plus className="size-3.5" />
                            Check in
                        </button>
                    </div>
                </div>
            </div>

            {/* KPI Strip — compact on phones, full grid from sm */}
            <div className="hidden overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid sm:grid-cols-2 sm:gap-px lg:grid-cols-5">
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">In house</p>
                    <p className="mt-1 text-[22px] font-semibold tabular-nums">
                        {inHouse.length}
                        <span className="ml-1 text-[12px] font-normal text-slate-gray">
                            / {rooms.length}
                        </span>
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        Available / Cleaning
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
                    <p className="text-[11px] text-slate-gray">Reservations</p>
                    <p className="mt-1 text-[22px] font-semibold tabular-nums text-sky-700 dark:text-sky-300">
                        {reserved.length}
                        {summary && summary.occupancy.arrivalsToday > 0 && (
                            <span className="ml-1.5 text-[11px] font-medium text-slate-gray">
                                ({summary.occupancy.arrivalsToday} today)
                            </span>
                        )}
                    </p>
                </div>
                <div className="bg-card px-4 py-3">
                    <p className="text-[11px] text-slate-gray">
                        Collected today
                    </p>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatEtb(summary?.revenue.totalCollected ?? 0)}
                    </p>
                </div>
                <div className="col-span-2 bg-card px-4 py-3 lg:col-span-1">
                    <p className="text-[11px] text-slate-gray">
                        In-house balance due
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
                    <p className="text-[10px] text-slate-gray">In house</p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                        {inHouse.length}
                        <span className="ml-0.5 text-[11px] font-normal text-slate-gray">
                            / {rooms.length}
                        </span>
                    </p>
                </div>
                <div className="min-w-[7.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">Available</p>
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
                    <p className="text-[10px] text-slate-gray">Reservations</p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-sky-700 dark:text-sky-300">
                        {reserved.length}
                    </p>
                </div>
                <div className="min-w-[8.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">Collected</p>
                    <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatEtb(summary?.revenue.totalCollected ?? 0)}
                    </p>
                </div>
                <div className="min-w-[8.5rem] shrink-0 rounded-xl border border-hairline bg-card px-3 py-2">
                    <p className="text-[10px] text-slate-gray">Balance due</p>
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
                                Pending receptionist cash drop:{" "}
                                <strong className="tabular-nums">
                                    {formatEtb(
                                        summary.drawer.pendingHandoverTotal,
                                    )}
                                </strong>{" "}
                                waiting for your confirmation
                            </span>
                        </span>
                        <span className="shrink-0 font-semibold underline">
                            Review &amp; confirm →
                        </span>
                    </Link>
                )}

            {/* Tabs */}
            <div className="-mx-0.5 flex items-center gap-2 overflow-x-auto px-0.5 pb-0.5 [scrollbar-width:thin]">
                {(
                    [
                        {
                            id: "rooms",
                            label: "Rooms",
                            count: rooms.length,
                            icon: BedDouble,
                        },
                        {
                            id: "in_house",
                            label: "In House",
                            count: inHouse.length,
                            icon: LogIn,
                        },
                        {
                            id: "reservations",
                            label: "Reservations",
                            count: reserved.length,
                            icon: Calendar,
                        },
                        {
                            id: "cleaning",
                            label: "Cleaning",
                            count: cleaningRooms.length,
                            icon: Sparkles,
                        },
                        {
                            id: "history",
                            label: "History",
                            count: history.length,
                            icon: History,
                        },
                    ] as const
                ).map(t => {
                    const Icon = t.icon;
                    const active = tab === t.id;
                    return (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setTab(t.id)}
                            className={cn(
                                "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12px] font-medium transition-colors",
                                active
                                    ? "bg-foreground text-background"
                                    : "border border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            <Icon className="size-3.5" />
                            {t.label}
                            <span
                                className={cn(
                                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                                    active
                                        ? "bg-background/20 text-background"
                                        : "bg-secondary text-foreground",
                                )}
                            >
                                {t.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* TAB 0: ROOM BOARD */}
            {tab === "rooms" && (
                <div className="space-y-3">
                    <div className="-mx-0.5 flex items-center gap-1.5 overflow-x-auto px-0.5 pb-0.5 [scrollbar-width:thin]">
                        {(
                            [
                                { id: "all", label: "All" },
                                { id: "available", label: "Available" },
                                { id: "occupied", label: "In house" },
                                { id: "reserved", label: "Reserved" },
                                { id: "cleaning", label: "Cleaning" },
                                { id: "ooo", label: "OOO" },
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
                                No rooms set up
                            </p>
                            <p className="mt-1 max-w-sm text-[13px] text-slate-gray">
                                Add rooms under Rooms &amp; Rates, then check
                                guests in from this board.
                            </p>
                            <Link
                                href={roomsHref as never}
                                className="mt-4 inline-flex h-9 items-center rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background"
                            >
                                Open Rooms &amp; Rates
                            </Link>
                        </div>
                    ) : boardRooms.length === 0 ? (
                        <div className="flex min-h-[140px] items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-[13px] text-slate-gray">
                            No rooms match this filter.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {boardRooms.map(room => {
                                const board = roomBoardStatus(room);
                                const rate =
                                    room.pricePerNight > 0
                                        ? `${formatEtb(room.pricePerNight)}/n`
                                        : room.dayUseRate > 0
                                          ? `${formatEtb(room.dayUseRate)} day`
                                          : null;
                                return (
                                    <button
                                        key={room.id}
                                        type="button"
                                        onClick={() =>
                                            handleRoomCardClick(room)
                                        }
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
                                                    {formatRoomType(
                                                        room.roomType,
                                                    )}
                                                    {room.floor
                                                        ? ` · Fl ${room.floor}`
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
                                                        {
                                                            room.nextReservation
                                                                .guestName
                                                        }
                                                    </span>
                                                    <br />
                                                    {fmtShortDate(
                                                        room.nextReservation
                                                            .plannedCheckInAt,
                                                    )}
                                                </p>
                                            ) : board.key === "cleaning" ? (
                                                <p className="text-[12px] text-amber-700 dark:text-amber-400">
                                                    Tap to mark clean
                                                </p>
                                            ) : board.key === "available" ? (
                                                <p className="text-[12px] text-slate-gray">
                                                    Tap to check in
                                                </p>
                                            ) : (
                                                <p className="text-[12px] text-slate-gray">
                                                    Not bookable
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-hairline/70 pt-2">
                                            <span className="text-[11px] tabular-nums text-slate-gray">
                                                {rate ?? "—"}
                                            </span>
                                            {board.key === "available" ? (
                                                <span className="text-[10px] font-semibold text-foreground opacity-0 transition group-hover:opacity-100">
                                                    Check in →
                                                </span>
                                            ) : board.key === "occupied" ? (
                                                <span className="text-[10px] font-semibold text-foreground opacity-0 transition group-hover:opacity-100">
                                                    Folio →
                                                </span>
                                            ) : board.key === "reserved" ? (
                                                <span className="text-[10px] font-semibold text-foreground opacity-0 transition group-hover:opacity-100">
                                                    Arrive →
                                                </span>
                                            ) : board.key === "cleaning" ? (
                                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                    <Sparkles className="size-3" />
                                                    Clean
                                                </span>
                                            ) : null}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* TAB 1: IN HOUSE */}
            {tab === "in_house" &&
                (loadingInHouse ? (
                    <div className="flex min-h-[160px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                        <RestorchSpinner className="size-4" />
                        Loading in-house guests…
                    </div>
                ) : inHouse.length === 0 ? (
                    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
                        <BedDouble className="size-8 text-slate-gray/40" />
                        <p className="mt-3 text-[14px] font-semibold">
                            No guests in house
                        </p>
                        <p className="mt-1 text-[13px] text-slate-gray">
                            Check in a walk-in guest or convert an upcoming
                            reservation.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {inHouse.map(stay => {
                            const isDayUseStay = stay.stayMode === "DAY_USE";
                            const isTimeOverdue =
                                isDayUseStay &&
                                Boolean(stay.plannedCheckOutAt) &&
                                new Date(stay.plannedCheckOutAt).getTime() <
                                    Date.now();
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
                                                    Room {stay.roomNumber}
                                                </p>
                                                <span className="text-[13px] font-medium">
                                                    {stay.guestName}
                                                </span>
                                                {isDayUseStay && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                                                        <Clock className="size-3" />
                                                        Day-Use · Until{" "}
                                                        {fmtShortTime(
                                                            stay.plannedCheckOutAt,
                                                        )}{" "}
                                                        (
                                                        {Math.max(
                                                            1,
                                                            stay.hours || 1,
                                                        )}
                                                        h)
                                                    </span>
                                                )}
                                                {isTimeOverdue && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                                                        <AlertTriangle className="size-3" />
                                                        Overdue
                                                    </span>
                                                )}
                                                <PaymentStatusBadge
                                                    status={stay.paymentStatus}
                                                    balanceRemaining={
                                                        stay.balanceRemaining
                                                    }
                                                />
                                                {stay.mealPlan ===
                                                    "BREAKFAST" && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                                        <Coffee className="size-3" />
                                                        Breakfast
                                                    </span>
                                                )}
                                                {stay.openSessionId && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">
                                                        <UtensilsCrossed className="size-3" />
                                                        Food order:{" "}
                                                        {stay.openSessionStatus}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-slate-gray">
                                                <span>
                                                    {formatRoomType(
                                                        stay.roomType,
                                                    )}{" "}
                                                    · {formatRateSummary(stay)}
                                                </span>
                                                {stay.guestPhone && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Phone className="size-3" />
                                                        {stay.guestPhone}
                                                    </span>
                                                )}
                                                <span>
                                                    {stay.adults} adult
                                                    {stay.adults === 1
                                                        ? ""
                                                        : "s"}
                                                    {stay.kids
                                                        ? `, ${stay.kids} kid${stay.kids === 1 ? "" : "s"}`
                                                        : ""}
                                                </span>
                                                <span>
                                                    {isDayUseStay ? (
                                                        <>
                                                            {fmtShortDate(
                                                                stay.checkInAt,
                                                            )}{" "}
                                                            <EthAlias
                                                                isoDate={
                                                                    stay.checkInAt
                                                                }
                                                                mode={
                                                                    calendarMode
                                                                }
                                                            />{" "}
                                                            {fmtShortTime(
                                                                stay.checkInAt,
                                                            )}{" "}
                                                            →{" "}
                                                            {fmtShortTime(
                                                                stay.plannedCheckOutAt,
                                                            )}
                                                        </>
                                                    ) : (
                                                        <>
                                                            {fmtShortDate(
                                                                stay.checkInAt,
                                                            )}
                                                            <EthAlias
                                                                isoDate={
                                                                    stay.checkInAt
                                                                }
                                                                mode={
                                                                    calendarMode
                                                                }
                                                            />{" "}
                                                            →{" "}
                                                            {fmtShortDate(
                                                                stay.plannedCheckOutAt,
                                                            )}
                                                            <EthAlias
                                                                isoDate={
                                                                    stay.plannedCheckOutAt
                                                                }
                                                                mode={
                                                                    calendarMode
                                                                }
                                                            />
                                                        </>
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap gap-x-4 text-[12px] tabular-nums">
                                                <span>
                                                    Total:{" "}
                                                    <strong className="text-foreground">
                                                        {formatEtb(
                                                            stay.totalDue,
                                                        )}
                                                    </strong>
                                                </span>
                                                <span className="text-emerald-700 dark:text-emerald-400">
                                                    Paid:{" "}
                                                    <strong>
                                                        {formatEtb(
                                                            stay.amountPaid,
                                                        )}
                                                    </strong>
                                                </span>
                                                {stay.balanceRemaining >
                                                    0.01 && (
                                                    <span className="text-rose-600 dark:text-rose-400">
                                                        Balance:{" "}
                                                        <strong>
                                                            {formatEtb(
                                                                stay.balanceRemaining,
                                                            )}
                                                        </strong>
                                                    </span>
                                                )}
                                                {stay.foodChargesTotal > 0 && (
                                                    <span className="text-slate-gray">
                                                        (incl.{" "}
                                                        {formatEtb(
                                                            stay.foodChargesTotal,
                                                        )}{" "}
                                                        food)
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
                                                    void handleRedeemBreakfast(
                                                        stay,
                                                    )
                                                }
                                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline bg-card px-2.5 text-[12px] font-medium hover:bg-secondary disabled:opacity-50"
                                            >
                                                <CheckCircle2 className="size-3.5 text-brand" />
                                                Breakfast
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setFolioStayId(stay.id)
                                            }
                                            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-semibold hover:bg-secondary"
                                        >
                                            <Receipt className="size-3.5 text-brand" />
                                            Folio & Pay
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCheckOutStayObj(stay)
                                            }
                                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90"
                                        >
                                            <LogOut className="size-3.5" />
                                            Check out
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}

            {/* TAB 2: ADVANCE RESERVATIONS */}
            {tab === "reservations" &&
                (loadingReserved ? (
                    <div className="flex min-h-[160px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                        <RestorchSpinner className="size-4" />
                        Loading reservations…
                    </div>
                ) : reserved.length === 0 ? (
                    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
                        <Calendar className="size-8 text-slate-gray/40" />
                        <p className="mt-3 text-[14px] font-semibold">
                            No upcoming reservations
                        </p>
                        <p className="mt-1 text-[13px] text-slate-gray">
                            Click &ldquo;Reserve&rdquo; to book a room for
                            future dates with optional deposit.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {reserved.map(stay => {
                            const arrivalYmd = stay.plannedCheckInAt.slice(
                                0,
                                10,
                            );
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
                                                    Room {stay.roomNumber} ·{" "}
                                                    {stay.guestName}
                                                </p>
                                                {stay.reservationCode && (
                                                    <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-slate-gray">
                                                        {stay.reservationCode}
                                                    </span>
                                                )}
                                                {isToday && (
                                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                        Arriving today
                                                    </span>
                                                )}
                                                {isOverdue && (
                                                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
                                                        Past arrival date
                                                    </span>
                                                )}
                                                <PaymentStatusBadge
                                                    status={stay.paymentStatus}
                                                    balanceRemaining={
                                                        stay.balanceRemaining
                                                    }
                                                />
                                            </div>
                                            <div className="flex flex-wrap gap-x-3 text-[12px] text-slate-gray">
                                                <span>
                                                    {stay.stayMode ===
                                                    "DAY_USE" ? (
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
                                                            (Day-Use ·{" "}
                                                            {Math.max(
                                                                1,
                                                                stay.hours || 1,
                                                            )}
                                                            h)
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
                                                            ({stay.nights} night
                                                            {stay.nights === 1
                                                                ? ""
                                                                : "s"}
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
                                                    {formatRoomType(
                                                        stay.roomType,
                                                    )}{" "}
                                                    · {formatRateSummary(stay)}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap gap-x-4 text-[12px] tabular-nums">
                                                <span>
                                                    Est. Total:{" "}
                                                    <strong>
                                                        {formatEtb(
                                                            stay.totalDue,
                                                        )}
                                                    </strong>
                                                </span>
                                                <span className="text-emerald-700 dark:text-emerald-400">
                                                    Deposit paid:{" "}
                                                    <strong>
                                                        {formatEtb(
                                                            stay.amountPaid,
                                                        )}
                                                    </strong>
                                                </span>
                                                {stay.balanceRemaining >
                                                    0.01 && (
                                                    <span className="text-slate-gray">
                                                        Remaining:{" "}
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
                                            onClick={() =>
                                                setFolioStayId(stay.id)
                                            }
                                            className="h-8 rounded-xl border border-hairline px-2.5 text-[12px] font-medium hover:bg-secondary"
                                        >
                                            Deposit / Edit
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
                                            No-show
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
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCheckInResStay(stay)
                                            }
                                            className="inline-flex h-8 items-center gap-1 rounded-xl bg-foreground px-3 text-[12px] font-semibold text-background hover:bg-foreground/90"
                                        >
                                            <LogIn className="size-3.5" />
                                            Check in
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}

            {/* TAB 3: CLEANING QUEUE */}
            {tab === "cleaning" &&
                (cleaningRooms.length === 0 ? (
                    <div className="flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
                        <Sparkles className="size-8 text-emerald-500/60" />
                        <p className="mt-3 text-[14px] font-semibold">
                            All checked-out rooms are clean
                        </p>
                        <p className="mt-1 text-[13px] text-slate-gray">
                            Rooms waiting for housekeeping after check-out
                            appear here.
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
                                        Room {room.roomNumber}
                                    </p>
                                    <p className="text-[12px] text-slate-gray">
                                        {formatRoomType(room.roomType)}
                                        {room.floor
                                            ? ` · Floor ${room.floor}`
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
                                    Mark clean
                                </button>
                            </div>
                        ))}
                    </div>
                ))}

            {/* TAB 4: HISTORY */}
            {tab === "history" && (
                <DataTable
                    columns={historyColumns}
                    data={history}
                    rowKey={r => r.id}
                    loading={loadingHistory}
                    empty="No completed stays or past reservations yet."
                    searchPlaceholder="Search past guests, room, reservation code…"
                    searchQuery={historySearch}
                    onSearchChange={value => {
                        setHistorySearch(value);
                        setHistoryPage(1);
                    }}
                    serverSide
                    pagination={{
                        page: historyRes?.pagination?.page ?? historyPage,
                        totalPages: Math.max(
                            historyRes?.pagination?.totalPages ?? 1,
                            1,
                        ),
                        total: historyRes?.pagination?.total ?? history.length,
                        limit: historyRes?.pagination?.limit ?? 20,
                        onPageChange: setHistoryPage,
                    }}
                    showColumnToggle={false}
                    onRowClick={row => setFolioStayId(row.id)}
                />
            )}
        </DashboardFrame>
    );
}
