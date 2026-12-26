"use client";

import { useEffect, useState } from "react";
import { BedDouble, Pencil, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useCreateHotelRoomMutation,
    useUpdateHotelRoomMutation,
    type BranchWaiterOption,
    type HotelRoom,
    type RoomStatus,
} from "@/context/services/roomsApi";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { formatRoomType, ROOM_TYPE_OPTIONS } from "../RoomPaymentFields";

/** Reusable switch row for ManagerRoomsBoard settings. */
export function ToggleRow({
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

/** Add / Edit Room slide-over drawer. */
export default function RoomFormSheet({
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
    const t = useTranslations("rooms");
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
            setRoomNumberError(t("managerRooms.roomNumRequired"));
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
                toast.success(t("managerRooms.roomUpdatedToast", { number }));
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
                toast.success(t("managerRooms.roomAddedToast", { number }));
            }
            onClose();
        } catch (err: unknown) {
            const errors = (
                err as { data?: { errors?: Record<string, string> } }
            )?.data?.errors;
            if (errors?.roomNumber === "duplicate") {
                setRoomNumberError(
                    t("managerRooms.duplicateRoomError", { number }),
                );
            } else {
                toast.fromUnknown(
                    err,
                    editing
                        ? t("managerRooms.couldNotUpdateRoom")
                        : t("managerRooms.couldNotCreateRoom"),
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
                aria-label={t("closeAria")}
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
                                    ? t("managerRooms.editRoomTitle", {
                                          room: editing.roomNumber,
                                      })
                                    : t("managerRooms.addRoomTitle")}
                            </h2>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {t("managerRooms.formSubtitle")}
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
                                    {t("managerRooms.roomNumberLabel")}{" "}
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="rn-number"
                                    value={roomNumber}
                                    onChange={e => {
                                        setRoomNumber(e.target.value);
                                        setRoomNumberError(null);
                                    }}
                                    placeholder={t(
                                        "managerRooms.roomNumberPlaceholder",
                                    )}
                                    className={cn(
                                        "h-10 rounded-xl",
                                        roomNumberError &&
                                            "border-destructive focus-visible:ring-destructive/20",
                                    )}
                                    autoFocus
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-type">
                                    {t("managerRooms.roomTypeLabel")}
                                </Label>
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
                                            {formatRoomType(opt.value, t)}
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
                                    {t("managerRooms.priceNightLabel")}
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
                                    placeholder={t(
                                        "managerRooms.pricePlaceholder",
                                    )}
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-bf-price">
                                    {t("managerRooms.bfExtraLabel")}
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
                                    placeholder={t(
                                        "managerRooms.bfPlaceholder",
                                    )}
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-day-price">
                                    {t("managerRooms.dayUseFlatLabel")}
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
                                    placeholder={t(
                                        "managerRooms.dayUsePlaceholder",
                                    )}
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-hr-price">
                                    {t("managerRooms.hourlyRateLabel")}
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
                                    placeholder={t(
                                        "managerRooms.hourlyPlaceholder",
                                    )}
                                    className="h-10 rounded-xl bg-background tabular-nums"
                                />
                            </div>
                        </div>

                        {/* Floor + Wing + Max Guests */}
                        <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-floor">
                                    {t("managerRooms.floorLabel")}
                                </Label>
                                <Input
                                    id="rn-floor"
                                    value={floor}
                                    onChange={e => setFloor(e.target.value)}
                                    placeholder={t(
                                        "managerRooms.floorPlaceholderShort",
                                    )}
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-wing">
                                    {t("managerRooms.wingLabel")}
                                </Label>
                                <Input
                                    id="rn-wing"
                                    value={wing}
                                    onChange={e => setWing(e.target.value)}
                                    placeholder={t(
                                        "managerRooms.wingPlaceholder",
                                    )}
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-guests">
                                    {t("managerRooms.maxGuestsLabel")}
                                </Label>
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
                                {t("managerRooms.defaultWaiterLabel")}{" "}
                                <span className="text-[11px] text-slate-gray">
                                    {t("optional")}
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
                                    {t("managerRooms.unassignedWaiter")}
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
                                <Label htmlFor="rn-status">
                                    {t("managerRooms.roomStatusLabel")}
                                </Label>
                                <select
                                    id="rn-status"
                                    value={status}
                                    onChange={e => setStatus(e.target.value)}
                                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-[13px]"
                                >
                                    <option value="AVAILABLE">
                                        {t("managerRooms.statusAvailable")}
                                    </option>
                                    <option value="CLEANING">
                                        {t("managerRooms.statusCleaning")}
                                    </option>
                                    <option value="OOO">
                                        {t("managerRooms.statusOoo")}
                                    </option>
                                </select>
                            </div>
                        )}

                        <div className="grid grid-cols-3 gap-3">
                            <div className="col-span-2 space-y-1.5">
                                <Label htmlFor="rn-notes">
                                    {t("managerRooms.notesLabel")}
                                </Label>
                                <Input
                                    id="rn-notes"
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder={t(
                                        "managerRooms.notesPlaceholder",
                                    )}
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="rn-sort">
                                    {t("managerRooms.sortOrderLabel")}
                                </Label>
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
                            {t("cancel")}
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
                            {editing
                                ? t("managerRooms.saveChanges")
                                : t("managerRooms.addRoomBtn")}
                        </button>
                    </div>
                </form>
            </aside>
        </div>
    );
}
