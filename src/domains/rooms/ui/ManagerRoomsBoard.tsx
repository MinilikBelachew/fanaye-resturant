"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    BarChart3,
    BedDouble,
    CalendarCheck,
    Coffee,
    ConciergeBell,
    Pencil,
    Plus,
    Settings2,
    Sparkles,
    Trash2,
    User,
    Users,
    X,
} from "lucide-react";
import {
    useArchiveHotelRoomMutation,
    useCreateHotelRoomMutation,
    useDeleteRoomCoverageMutation,
    useHotelRoomsQuery,
    useMarkRoomCleanMutation,
    useRoomCoveragesQuery,
    useRoomSettingsQuery,
    useRoomWaitersQuery,
    useUpdateHotelRoomMutation,
    useUpdateRoomSettingsMutation,
    useUpsertRoomCoverageMutation,
    type BranchWaiterOption,
    type HotelRoom,
    type RoomStatus,
} from "@/context/services/roomsApi";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
    formatRoomType,
    ROOM_TYPE_OPTIONS,
    RoomStatusBadge,
} from "./RoomPaymentFields";

// ── Toggle row ───────────────────────────────────────────────────────────────
function ToggleRow({
    label,
    description,
    checked,
    disabled,
    onChange,
}: {
    label: string;
    description: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-hairline bg-card p-4 transition-colors hover:border-foreground/20">
            <div>
                <p className="text-[14px] font-medium text-foreground">
                    {label}
                </p>
                <p className="mt-0.5 text-[12px] text-slate-gray">
                    {description}
                </p>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => !disabled && onChange(!checked)}
                className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40",
                    checked ? "bg-brand" : "bg-slate-gray/30",
                )}
            >
                <span
                    className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform",
                        checked ? "translate-x-5" : "translate-x-0.5",
                    )}
                />
            </button>
        </label>
    );
}

// ── Add / Edit Room Sheet ────────────────────────────────────────────────────
function RoomFormSheet({
    open,
    editing,
    waiters,
    onClose,
}: {
    open: boolean;
    editing: HotelRoom | null;
    waiters: BranchWaiterOption[];
    onClose: () => void;
}) {
    const [createRoom, { isLoading: creating }] = useCreateHotelRoomMutation();
    const [updateRoom, { isLoading: updating }] = useUpdateHotelRoomMutation();
    const saving = creating || updating;

    const [roomNumber, setRoomNumber] = useState("");
    const [roomType, setRoomType] = useState("STANDARD");
    const [floor, setFloor] = useState("");
    const [wing, setWing] = useState("");
    const [pricePerNight, setPricePerNight] = useState("");
    const [dayUseRate, setDayUseRate] = useState("");
    const [hourlyRate, setHourlyRate] = useState("");
    const [breakfastRatePerNight, setBreakfastRatePerNight] = useState("");
    const [maxGuests, setMaxGuests] = useState("2");
    const [defaultWaiterId, setDefaultWaiterId] = useState("");
    const [status, setStatus] = useState<RoomStatus>("AVAILABLE");
    const [sortOrder, setSortOrder] = useState("");
    const [notes, setNotes] = useState("");
    const [roomNumberError, setRoomNumberError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        if (editing) {
            setRoomNumber(editing.roomNumber);
            setRoomType(editing.roomType || "STANDARD");
            setFloor(editing.floor ?? "");
            setWing(editing.wing ?? "");
            setPricePerNight(
                editing.pricePerNight ? String(editing.pricePerNight) : "",
            );
            setDayUseRate(editing.dayUseRate ? String(editing.dayUseRate) : "");
            setHourlyRate(editing.hourlyRate ? String(editing.hourlyRate) : "");
            setBreakfastRatePerNight(
                editing.breakfastRatePerNight
                    ? String(editing.breakfastRatePerNight)
                    : "",
            );
            setMaxGuests(String(editing.maxGuests || 2));
            setDefaultWaiterId(editing.defaultWaiterMembershipId ?? "");
            setStatus(editing.status);
            setSortOrder(editing.sortOrder ? String(editing.sortOrder) : "");
            setNotes(editing.notes ?? "");
        } else {
            setRoomNumber("");
            setRoomType("STANDARD");
            setFloor("");
            setWing("");
            setPricePerNight("");
            setDayUseRate("");
            setHourlyRate("");
            setBreakfastRatePerNight("");
            setMaxGuests("2");
            setDefaultWaiterId("");
            setStatus("AVAILABLE");
            setSortOrder("");
            setNotes("");
        }
        setRoomNumberError(null);
    }, [open, editing]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        const number = roomNumber.trim();
        if (!number) {
            setRoomNumberError("Room number is required");
            return;
        }
        setRoomNumberError(null);
        const rate = Math.max(0, Number(pricePerNight) || 0);
        const dayRate = Math.max(0, Number(dayUseRate) || 0);
        const hrRate = Math.max(0, Number(hourlyRate) || 0);
        const bfRate = Math.max(0, Number(breakfastRatePerNight) || 0);
        const guests = Math.max(1, Number(maxGuests) || 2);

        try {
            if (editing) {
                await updateRoom({
                    id: editing.id,
                    body: {
                        roomNumber: number,
                        roomType,
                        floor: floor.trim() || null,
                        wing: wing.trim() || null,
                        pricePerNight: rate,
                        dayUseRate: dayRate,
                        hourlyRate: hrRate,
                        breakfastRatePerNight: bfRate,
                        maxGuests: guests,
                        defaultWaiterMembershipId: defaultWaiterId || null,
                        ...(editing.status !== "OCCUPIED" ? { status } : {}),
                        sortOrder: sortOrder ? Number(sortOrder) : 0,
                        notes: notes.trim() || null,
                    },
                }).unwrap();
                toast.success(`Room ${number} updated`);
            } else {
                await createRoom({
                    roomNumber: number,
                    roomType,
                    floor: floor.trim() || undefined,
                    wing: wing.trim() || undefined,
                    pricePerNight: rate,
                    dayUseRate: dayRate,
                    hourlyRate: hrRate,
                    breakfastRatePerNight: bfRate,
                    maxGuests: guests,
                    defaultWaiterMembershipId: defaultWaiterId || null,
                    sortOrder: sortOrder ? Number(sortOrder) : undefined,
                    notes: notes.trim() || undefined,
                }).unwrap();
                toast.success(`Room ${number} added`);
            }
            onClose();
        } catch (err: unknown) {
            const errors = (
                err as { data?: { errors?: Record<string, string> } }
            )?.data?.errors;
            if (errors?.roomNumber === "duplicate") {
                setRoomNumberError(
                    `Room ${number} already exists in this branch. Use a different number.`,
                );
            } else {
                toast.fromUnknown(
                    err,
                    editing ? "Could not update room" : "Could not create room",
                );
            }
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <aside className="absolute inset-y-0 right-0 z-10 flex h-full w-[30rem] max-w-[calc(100vw-1rem)] flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                <div className="flex items-start justify-between border-b border-hairline px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-brand-soft">
                            <BedDouble className="size-4 text-brand" />
                        </div>
                        <div>
                            <h2 className="text-[16px] font-semibold">
                                {editing
                                    ? `Edit Room ${editing.roomNumber}`
                                    : "Add room"}
                            </h2>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                Configure room type, nightly rate, and waiter
                                assignment
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-number">
                                    Room number{" "}
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="rn-number"
                                    value={roomNumber}
                                    onChange={e => {
                                        setRoomNumber(e.target.value);
                                        setRoomNumberError(null);
                                    }}
                                    placeholder="e.g. 101, 305"
                                    className={cn(
                                        "h-10 rounded-xl",
                                        roomNumberError &&
                                            "border-destructive focus-visible:ring-destructive/20",
                                    )}
                                    autoFocus
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-type">Room type</Label>
                                <select
                                    id="rn-type"
                                    value={roomType}
                                    onChange={e => setRoomType(e.target.value)}
                                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px]"
                                >
                                    {ROOM_TYPE_OPTIONS.map(opt => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        {roomNumberError && (
                            <p className="text-[12px] text-destructive">
                                {roomNumberError}
                            </p>
                        )}

                        {/* Pricing */}
                        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-hairline bg-secondary/30 p-3.5">
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-price">
                                    Price / night (ETB)
                                </Label>
                                <Input
                                    id="rn-price"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={pricePerNight}
                                    onChange={e =>
                                        setPricePerNight(e.target.value)
                                    }
                                    placeholder="2500"
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-bf-price">
                                    Breakfast extra / night
                                </Label>
                                <Input
                                    id="rn-bf-price"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={breakfastRatePerNight}
                                    onChange={e =>
                                        setBreakfastRatePerNight(e.target.value)
                                    }
                                    placeholder="0 (if included)"
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-day-price">
                                    Day-Use flat rate (ETB)
                                </Label>
                                <Input
                                    id="rn-day-price"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={dayUseRate}
                                    onChange={e =>
                                        setDayUseRate(e.target.value)
                                    }
                                    placeholder="e.g. 1000"
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-hr-price">
                                    Hourly rate (ETB / hr)
                                </Label>
                                <Input
                                    id="rn-hr-price"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={hourlyRate}
                                    onChange={e =>
                                        setHourlyRate(e.target.value)
                                    }
                                    placeholder="0 (use flat Day-Use)"
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                        </div>

                        {/* Floor + Wing + Max Guests */}
                        <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-floor">Floor</Label>
                                <Input
                                    id="rn-floor"
                                    value={floor}
                                    onChange={e => setFloor(e.target.value)}
                                    placeholder="1"
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-wing">Wing</Label>
                                <Input
                                    id="rn-wing"
                                    value={wing}
                                    onChange={e => setWing(e.target.value)}
                                    placeholder="North"
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-guests">Max guests</Label>
                                <Input
                                    id="rn-guests"
                                    type="number"
                                    min={1}
                                    value={maxGuests}
                                    onChange={e => setMaxGuests(e.target.value)}
                                    className="h-10 rounded-xl tabular-nums"
                                />
                            </div>
                        </div>

                        {/* Default room-service waiter */}
                        <div className="space-y-1.5">
                            <Label htmlFor="rn-waiter">
                                Default room-service waiter{" "}
                                <span className="text-[11px] text-slate-gray">
                                    optional
                                </span>
                            </Label>
                            <select
                                id="rn-waiter"
                                value={defaultWaiterId}
                                onChange={e =>
                                    setDefaultWaiterId(e.target.value)
                                }
                                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px]"
                            >
                                <option value="">
                                    Unassigned (use floor coverage)
                                </option>
                                {waiters.map(w => (
                                    <option key={w.id} value={w.id}>
                                        {w.displayName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Status (only on edit when not occupied) */}
                        {editing && editing.status !== "OCCUPIED" && (
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-status">Room status</Label>
                                <select
                                    id="rn-status"
                                    value={status}
                                    onChange={e => setStatus(e.target.value)}
                                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px]"
                                >
                                    <option value="AVAILABLE">Available</option>
                                    <option value="CLEANING">
                                        Cleaning (needs housekeeping)
                                    </option>
                                    <option value="OOO">
                                        Out of order (maintenance)
                                    </option>
                                </select>
                            </div>
                        )}

                        <div className="grid grid-cols-3 gap-3">
                            <div className="col-span-2 space-y-1.5">
                                <Label htmlFor="rn-notes">Notes</Label>
                                <Input
                                    id="rn-notes"
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder="e.g. Balcony, king bed, AC"
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-sort">Sort order</Label>
                                <Input
                                    id="rn-sort"
                                    type="number"
                                    min={0}
                                    value={sortOrder}
                                    onChange={e => setSortOrder(e.target.value)}
                                    placeholder="0"
                                    className="h-10 rounded-xl"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-hairline px-6 py-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !roomNumber.trim()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-5 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                        >
                            {saving ? (
                                <RestorchSpinner className="size-4" />
                            ) : editing ? (
                                <Pencil className="size-3.5" />
                            ) : (
                                <Plus className="size-4" />
                            )}
                            {editing ? "Save changes" : "Add room"}
                        </button>
                    </div>
                </form>
            </aside>
        </div>
    );
}

// ── Board ─────────────────────────────────────────────────────────────────────
export default function ManagerRoomsBoard() {
    const router = useRouter();
    const pathname = usePathname();
    const isReceptionist = pathname.startsWith("/receptionist");
    const basePath = isReceptionist
        ? "/receptionist"
        : pathname.startsWith("/owner/")
          ? "/owner"
          : "/manager";
    const frontDeskHref = isReceptionist
        ? "/receptionist"
        : `${basePath}/front-desk`;
    const reportsHref = isReceptionist
        ? "/receptionist/reports"
        : `${basePath}/rooms/reports`;

    const { data: settingsRes, isLoading: settingsLoading } =
        useRoomSettingsQuery();
    const enabled = Boolean(settingsRes?.data.roomServiceEnabled);
    const { data: roomsRes, isLoading: roomsLoading } = useHotelRoomsQuery(
        undefined,
        { skip: !enabled },
    );
    const { data: waitersRes } = useRoomWaitersQuery();
    const { data: coveragesRes } = useRoomCoveragesQuery(undefined, {
        skip: !enabled,
    });
    const [updateSettings, { isLoading: savingSettings }] =
        useUpdateRoomSettingsMutation();
    const [markClean, { isLoading: markingClean }] = useMarkRoomCleanMutation();
    const [archiveRoom] = useArchiveHotelRoomMutation();
    const [upsertCoverage, { isLoading: savingCov }] =
        useUpsertRoomCoverageMutation();
    const [deleteCoverage] = useDeleteRoomCoverageMutation();

    const settings = settingsRes?.data;
    const rooms = useMemo(() => roomsRes?.data ?? [], [roomsRes?.data]);
    const waiters = useMemo(() => waitersRes?.data ?? [], [waitersRes?.data]);
    const coverages = useMemo(
        () => coveragesRes?.data ?? [],
        [coveragesRes?.data],
    );

    const [sheetOpen, setSheetOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<HotelRoom | null>(null);
    const [showSettings, setShowSettings] = useState(false);
    const [covFloor, setCovFloor] = useState("");
    const [covWaiterId, setCovWaiterId] = useState("");

    const available = rooms.filter(r => r.status === "AVAILABLE").length;
    const occupied = rooms.filter(r => r.status === "OCCUPIED").length;
    const cleaning = rooms.filter(r => r.status === "CLEANING").length;

    const distinctFloors = useMemo(
        () =>
            [
                ...new Set(
                    rooms
                        .map(r => r.floor)
                        .filter((f): f is string => Boolean(f)),
                ),
            ].sort(),
        [rooms],
    );

    async function toggleFeature(
        key: "roomServiceEnabled" | "breakfastEntitlementEnabled",
        value: boolean,
    ) {
        try {
            await updateSettings({ [key]: value }).unwrap();
            toast.success("Settings saved");
        } catch (err) {
            toast.fromUnknown(err, "Could not save settings");
        }
    }

    const handleMarkClean = useCallback(
        async (room: HotelRoom) => {
            try {
                await markClean(room.id).unwrap();
                toast.success(`Room ${room.roomNumber} is now available`);
            } catch (err) {
                toast.fromUnknown(err, "Could not update room status");
            }
        },
        [markClean],
    );

    const onArchive = useCallback(
        async (id: string, label: string) => {
            if (!confirm(`Archive Room ${label}? This cannot be undone.`))
                return;
            try {
                await archiveRoom(id).unwrap();
                toast.success(`Room ${label} archived`);
            } catch (err) {
                toast.fromUnknown(err, "Could not archive room");
            }
        },
        [archiveRoom],
    );

    async function handleAddCoverage(e: React.FormEvent) {
        e.preventDefault();
        if (!covFloor.trim() || !covWaiterId) {
            toast.error("Select a floor and waiter");
            return;
        }
        try {
            await upsertCoverage({
                floor: covFloor.trim(),
                waiterMembershipId: covWaiterId,
            }).unwrap();
            toast.success("Floor waiter coverage saved");
            setCovFloor("");
            setCovWaiterId("");
        } catch (err) {
            toast.fromUnknown(err, "Could not save floor coverage");
        }
    }

    const columns = useMemo<DataTableColumn<HotelRoom>[]>(
        () => [
            {
                id: "room",
                header: "Room",
                sortValue: row => row.roomNumber,
                cell: row => (
                    <div className="flex items-center gap-3">
                        <div
                            className={cn(
                                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                                row.status === "OCCUPIED"
                                    ? "bg-brand-soft text-brand"
                                    : row.status === "CLEANING"
                                      ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                                      : "bg-secondary text-slate-gray",
                            )}
                        >
                            <BedDouble className="size-4" />
                        </div>
                        <div>
                            <p className="text-[13px] font-semibold text-foreground">
                                Room {row.roomNumber}
                                <span className="ml-1.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-slate-gray">
                                    {formatRoomType(row.roomType)}
                                </span>
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {[
                                    row.floor ? `Floor ${row.floor}` : null,
                                    row.wing ? `Wing ${row.wing}` : null,
                                    `Max ${row.maxGuests || 2}`,
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                id: "rate",
                header: "Rate / night",
                sortValue: row => row.pricePerNight,
                cell: row => (
                    <div className="tabular-nums">
                        <p className="text-[13px] font-semibold text-foreground">
                            {formatEtb(row.pricePerNight)}
                        </p>
                        {(row.dayUseRate > 0 || row.hourlyRate > 0) && (
                            <p className="text-[10px] text-slate-gray">
                                {row.hourlyRate > 0
                                    ? `${formatEtb(row.hourlyRate)}/hr`
                                    : ""}
                                {row.hourlyRate > 0 && row.dayUseRate > 0
                                    ? " · "
                                    : ""}
                                {row.dayUseRate > 0
                                    ? `Day ${formatEtb(row.dayUseRate)}`
                                    : ""}
                            </p>
                        )}
                        {row.breakfastRatePerNight > 0 && (
                            <p className="text-[10px] text-slate-gray">
                                +{formatEtb(row.breakfastRatePerNight)}{" "}
                                breakfast
                            </p>
                        )}
                    </div>
                ),
            },
            {
                id: "status",
                header: "Status",
                sortValue: row => row.status,
                cell: row => <RoomStatusBadge status={row.status} />,
            },
            {
                id: "guest",
                header: "Guest / Booking",
                cell: row => (
                    <div className="space-y-0.5">
                        {row.guestName ? (
                            <div className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                                <User className="size-3.5 text-brand" />
                                {row.guestName}
                                {row.mealPlan === "BREAKFAST" ? (
                                    <Coffee className="size-3.5 text-amber-500" />
                                ) : null}
                            </div>
                        ) : null}
                        {row.nextReservation ? (
                            <div className="flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-300">
                                <CalendarCheck className="size-3" />
                                <span>
                                    {row.nextReservation.guestName} (
                                    {new Date(
                                        row.nextReservation.plannedCheckInAt,
                                    ).toLocaleDateString("en-GB", {
                                        day: "numeric",
                                        month: "short",
                                    })}
                                    )
                                    {row.upcomingReservationsCount > 1
                                        ? ` +${row.upcomingReservationsCount - 1}`
                                        : ""}
                                </span>
                            </div>
                        ) : !row.guestName ? (
                            <span className="text-[12px] text-slate-gray">
                                —
                            </span>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "waiter",
                header: "Room waiter",
                cell: row =>
                    row.defaultWaiterName ? (
                        <span className="text-[12px] text-foreground">
                            {row.defaultWaiterName}
                        </span>
                    ) : (
                        <span className="text-[12px] text-slate-gray">
                            Floor rule
                        </span>
                    ),
            },
            {
                id: "actions",
                header: "",
                cell: row => (
                    <div className="flex items-center justify-end gap-1.5">
                        {row.status === "CLEANING" && (
                            <button
                                type="button"
                                disabled={markingClean}
                                onClick={e => {
                                    e.stopPropagation();
                                    void handleMarkClean(row);
                                }}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                                <Sparkles className="size-3" />
                                Mark clean
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                setEditingRoom(row);
                                setSheetOpen(true);
                            }}
                            className="h-7 rounded-lg border border-hairline px-2 text-[12px] font-medium hover:border-foreground/20"
                        >
                            Edit
                        </button>
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                router.push(
                                    `${basePath}/rooms/${row.id}` as never,
                                );
                            }}
                            className="h-7 rounded-lg border border-hairline px-2.5 text-[12px] font-medium hover:border-foreground/20"
                        >
                            Open
                        </button>
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                void onArchive(row.id, row.roomNumber);
                            }}
                            className="h-7 rounded-lg px-2 text-[12px] font-medium text-destructive hover:bg-destructive-soft-hover"
                        >
                            Archive
                        </button>
                    </div>
                ),
            },
        ],
        [basePath, handleMarkClean, markingClean, onArchive, router],
    );

    return (
        <DashboardFrame>
            <RoomFormSheet
                open={sheetOpen}
                editing={editingRoom}
                waiters={waiters}
                onClose={() => {
                    setSheetOpen(false);
                    setEditingRoom(null);
                }}
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow="Hotel"
                    title="Rooms & Rates"
                    description="Manage hotel rooms, room types, nightly pricing, cleaning status, and waiter coverage."
                />
                <div className="flex flex-wrap items-center gap-2 self-start">
                    <Link
                        href={frontDeskHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <ConciergeBell className="size-3.5" />
                        Front desk
                    </Link>
                    <Link
                        href={reportsHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <BarChart3 className="size-3.5" />
                        Revenue & Cash
                    </Link>
                    <button
                        type="button"
                        onClick={() => setShowSettings(s => !s)}
                        className={cn(
                            "inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline px-3 text-[12px] font-medium transition-colors",
                            showSettings
                                ? "bg-secondary text-foreground"
                                : "bg-card text-slate-gray hover:text-foreground",
                        )}
                    >
                        <Settings2 className="size-3.5" />
                        Settings & Coverage
                    </button>
                    {enabled && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingRoom(null);
                                setSheetOpen(true);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90"
                        >
                            <Plus className="size-3.5" />
                            Add room
                        </button>
                    )}
                </div>
            </div>

            {settingsLoading ? (
                <div className="flex min-h-[180px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                    <RestorchSpinner className="size-4" />
                    Loading…
                </div>
            ) : (
                <div className="space-y-5">
                    {showSettings && (
                        <section className="space-y-3">
                            <ToggleRow
                                label="Hotel & Room Service"
                                description="Enable hotel rooms, reservations, folios, and room service ordering"
                                checked={settings?.roomServiceEnabled ?? false}
                                disabled={savingSettings}
                                onChange={v =>
                                    void toggleFeature("roomServiceEnabled", v)
                                }
                            />
                            <ToggleRow
                                label="Breakfast entitlement"
                                description={
                                    settings?.breakfastEntitlementEnabled
                                        ? `Window ${settings.breakfastValidFromLocal}–${settings.breakfastValidToLocal}`
                                        : "Track daily included breakfast redemption per stay"
                                }
                                checked={
                                    settings?.breakfastEntitlementEnabled ??
                                    false
                                }
                                disabled={savingSettings || !enabled}
                                onChange={v =>
                                    void toggleFeature(
                                        "breakfastEntitlementEnabled",
                                        v,
                                    )
                                }
                            />

                            {enabled && (
                                <div className="space-y-3 rounded-2xl border border-hairline bg-card p-4">
                                    <div className="flex items-center gap-2">
                                        <Users className="size-4 text-brand" />
                                        <div>
                                            <p className="text-[13px] font-semibold">
                                                Floor Waiter Coverage (Room
                                                Service)
                                            </p>
                                            <p className="text-[11px] text-slate-gray">
                                                Assign waiters to entire floors
                                                so they see in-house rooms under
                                                Waiter → Rooms.
                                            </p>
                                        </div>
                                    </div>
                                    <form
                                        onSubmit={handleAddCoverage}
                                        className="flex flex-col gap-2 sm:flex-row"
                                    >
                                        <Input
                                            list="hotel-floors-list"
                                            value={covFloor}
                                            onChange={e =>
                                                setCovFloor(e.target.value)
                                            }
                                            placeholder="Floor (e.g. 1, 2, 3)"
                                            className="h-9 rounded-xl sm:w-40"
                                        />
                                        <datalist id="hotel-floors-list">
                                            {distinctFloors.map(f => (
                                                <option key={f} value={f} />
                                            ))}
                                        </datalist>
                                        <select
                                            value={covWaiterId}
                                            onChange={e =>
                                                setCovWaiterId(e.target.value)
                                            }
                                            className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-[12px]"
                                        >
                                            <option value="">
                                                Select waiter…
                                            </option>
                                            {waiters.map(w => (
                                                <option key={w.id} value={w.id}>
                                                    {w.displayName}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="submit"
                                            disabled={savingCov}
                                            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-foreground px-3.5 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                        >
                                            <Plus className="size-3.5" />
                                            Assign
                                        </button>
                                    </form>
                                    {coverages.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {coverages.map(c => (
                                                <span
                                                    key={c.id}
                                                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-secondary/50 px-3 py-1 text-[12px]"
                                                >
                                                    <span className="font-semibold">
                                                        Floor {c.floor}
                                                    </span>
                                                    <span className="text-slate-gray">
                                                        → {c.waiterName}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void deleteCoverage(
                                                                c.id,
                                                            )
                                                        }
                                                        className="ml-0.5 text-slate-gray hover:text-destructive"
                                                    >
                                                        <Trash2 className="size-3" />
                                                    </button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    )}

                    {enabled ? (
                        <>
                            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-4">
                                {[
                                    {
                                        label: "Total rooms",
                                        value: rooms.length,
                                    },
                                    { label: "Available", value: available },
                                    { label: "Occupied", value: occupied },
                                    { label: "Cleaning", value: cleaning },
                                ].map(s => (
                                    <div
                                        key={s.label}
                                        className="bg-card px-4 py-3"
                                    >
                                        <p className="text-[11px] text-slate-gray">
                                            {s.label}
                                        </p>
                                        <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
                                            {s.value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <DataTable
                                columns={columns}
                                data={rooms}
                                rowKey={r => r.id}
                                loading={roomsLoading}
                                empty="No rooms configured yet. Click Add room to get started."
                                searchPlaceholder="Search rooms, types, floors, guests…"
                                searchText={r =>
                                    [
                                        r.roomNumber,
                                        r.roomType,
                                        r.floor,
                                        r.wing,
                                        r.guestName,
                                        r.defaultWaiterName,
                                        r.status,
                                        r.nextReservation?.guestName,
                                    ]
                                        .filter(Boolean)
                                        .join(" ")
                                }
                                showColumnToggle={false}
                                onRowClick={row =>
                                    router.push(
                                        `${basePath}/rooms/${row.id}` as never,
                                    )
                                }
                            />
                        </>
                    ) : (
                        <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
                            <BedDouble className="size-8 text-slate-gray/40" />
                            <p className="mt-3 text-[14px] font-semibold text-foreground">
                                Hotel & Room Service is off
                            </p>
                            <p className="mt-1 max-w-xs text-[13px] text-slate-gray">
                                Enable it in Settings to configure rooms, rates,
                                reservations, and guest folios.
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowSettings(true)}
                                className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Settings2 className="size-3.5" />
                                Open settings
                            </button>
                        </div>
                    )}
                </div>
            )}
        </DashboardFrame>
    );
}
