"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    Ban,
    CalendarOff,
    ChevronDown,
    ChevronRight,
    Copy,
    MapPin,
    Moon,
    Plus,
    RotateCcw,
    Sunrise,
    UtensilsCrossed,
    X,
} from "lucide-react";
import {
    useAdminStaffQuery,
    useAdminShiftFloorQuery,
    useCreateShiftDefinitionMutation,
    useUpdateAdminStaffMutation,
} from "@/context/services/staffApi";
import type {
    AdminShiftDefinition,
    AdminStaffMember,
} from "@/domains/identity/domain/staffApi";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import {
    DAY_ETHIOPIAN,
    formatEthiopianShiftRange,
} from "@/domains/identity/domain/shift";
import {
    buildRosterDayShifts,
    buildRosterTableCoverages,
    mirrorDayTablesToAllShifts,
    parsePositionRange,
    sliceTablesByPosition,
    tablesForRosterDay,
} from "@/domains/identity/domain/rosterCoverage";
import {
    shiftDefinitionSchema,
    type ShiftDefinitionFormValues,
} from "@/lib/validators/floor";
import { cn } from "@/lib/utils";
import DiningTableVisualCard from "@/domains/identity/ui/scheduling/DiningTableVisualCard";
import { formatEthiopianLocalTime } from "@/lib/ethiopian-calendar";
import { useAppSelector } from "@/context/hooks";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";

const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** Desktop/browser local weekday — also what offline uses (device clock). */
function localWeekdayCode(now = new Date()): (typeof DAY_ORDER)[number] {
    const map = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
    return map[now.getDay()];
}

const DAY_FULL: Record<(typeof DAY_ORDER)[number], string> = {
    Mon: "Monday",
    Tue: "Tuesday",
    Wed: "Wednesday",
    Thu: "Thursday",
    Fri: "Friday",
    Sat: "Saturday",
    Sun: "Sunday",
};

function normalizeDayCode(raw: string): (typeof DAY_ORDER)[number] | null {
    const key = raw.trim().slice(0, 3);
    const match = DAY_ORDER.find(
        day => day.toLowerCase() === key.toLowerCase(),
    );
    return match ?? null;
}

function _formatDays(dayCodes: string[]): string {
    const ordered = DAY_ORDER.filter(day =>
        dayCodes.some(code => normalizeDayCode(code) === day),
    );
    if (ordered.length === 0) return "";
    if (ordered.length === 7) return "Every day";
    if (ordered.length === 6 && !ordered.includes("Sun")) {
        return "Mon–Sat";
    }
    if (
        ordered.length === 5 &&
        !ordered.includes("Sat") &&
        !ordered.includes("Sun")
    ) {
        return "Mon–Fri";
    }
    if (ordered.length === 1) return DAY_FULL[ordered[0]];
    return ordered.join(", ");
}

function format12HourTime(time24: string): string {
    const [hStr, mStr] = time24.split(":");
    const h = parseInt(hStr, 10) || 0;
    const m = parseInt(mStr, 10) || 0;
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const mm = m < 10 ? `0${m}` : `${m}`;
    return `${h12}:${mm} ${period}`;
}

function _formatShiftOptionLabel(shift: {
    shiftName: string;
    startLocalTime: string;
    endLocalTime: string;
    daysLabel?: string;
}): string {
    const s12 = format12HourTime(shift.startLocalTime);
    const e12 = format12HourTime(shift.endLocalTime);
    const ethS = formatEthiopianLocalTime(shift.startLocalTime).formattedAm;
    const ethE = formatEthiopianLocalTime(shift.endLocalTime).formattedAm;
    const timeFormatted = `${s12}–${e12} (${ethS} – ${ethE})`;
    return shift.daysLabel
        ? `${shift.daysLabel} · ${shift.shiftName} · ${timeFormatted}`
        : `${shift.shiftName} · ${timeFormatted}`;
}

interface AssignTablesSheetProps {
    isOpen: boolean;
    waiterMembershipId: string | null;
    waiterName: string | null;
    waiter?: AdminStaffMember | null;
    shifts?: AdminShiftDefinition[];
    onClose: () => void;
}

export default function AssignTablesSheet({
    isOpen,
    waiterMembershipId,
    waiterName,
    waiter: propWaiter,
    shifts: propShifts,
    onClose,
}: AssignTablesSheetProps) {
    const locale = useLocale();
    const isAmharic = locale === "am";
    const sessionFloorMode = useAppSelector(
        state => state.identity.session?.waiterFloorMode,
    );
    const { data: branchSettings } = useGetChefSettingsQuery(undefined, {
        skip: !isOpen,
    });
    const rosterMode =
        (branchSettings?.waiterFloorMode ?? sessionFloorMode) === "ROSTER";
    const { data: staffData } = useAdminStaffQuery(undefined, {
        skip:
            !isOpen ||
            Boolean(propWaiter && propShifts && propShifts.length > 0),
    });
    const [updateStaffApi] = useUpdateAdminStaffMutation();
    const [createShift, { isLoading: creatingShift }] =
        useCreateShiftDefinitionMutation();
    const [isSaving, setIsSaving] = useState(false);

    const shifts = useMemo(
        () =>
            propShifts && propShifts.length > 0
                ? propShifts
                : (staffData?.shifts ?? []),
        [propShifts, staffData?.shifts],
    );
    const shiftIds = useMemo(() => shifts.map(s => s.id), [shifts]);
    const primaryShiftId = shiftIds[0] ?? "";

    const waiter = useMemo(
        () =>
            propWaiter ??
            staffData?.data.find(member => member.id === waiterMembershipId) ??
            null,
        [propWaiter, staffData, waiterMembershipId],
    );

    const [dayShiftByDay, setDayShiftByDay] = useState<Record<string, string>>({
        Mon: "",
        Tue: "",
        Wed: "",
        Thu: "",
        Fri: "",
        Sat: "",
        Sun: "",
    });
    const [tablesByShiftDay, setTablesByShiftDay] = useState<
        Record<string, Record<string, string[]>>
    >({});
    const [activeDayCode, setActiveDayCode] = useState<string>("Mon");
    const [shiftId, setShiftId] = useState<string>("");
    const [showNewShift, setShowNewShift] = useState(false);
    const [rangeLocationId, setRangeLocationId] = useState("");
    const [rangeFrom, setRangeFrom] = useState("1");
    const [rangeTo, setRangeTo] = useState("9");
    const [expandedPlaceIds, setExpandedPlaceIds] = useState<string[]>([]);
    const [placeRangeById, setPlaceRangeById] = useState<
        Record<string, { from: string; to: string }>
    >({});
    const { confirm: askConfirm, dialog: confirmDialog } = useConfirmModal();

    const shiftForm = useForm<ShiftDefinitionFormValues>({
        resolver: zodResolver(shiftDefinitionSchema),
        defaultValues: {
            name: "",
            startLocalTime: "07:00",
            endLocalTime: "15:00",
        },
    });

    const initializedMembershipRef = useRef<string | null>(null);

    // Synchronize initial state ONCE per modal session for this waiter
    useEffect(() => {
        if (!isOpen || !waiter) {
            initializedMembershipRef.current = null;
            return;
        }

        // Once per waiter + floor mode when the modal opens
        const initKey = `${waiter.id}:${rosterMode ? "roster" : "shift"}`;
        if (initializedMembershipRef.current === initKey) {
            return;
        }
        initializedMembershipRef.current = initKey;

        const nextDayShift: Record<string, string> = {
            Mon: "",
            Tue: "",
            Wed: "",
            Thu: "",
            Fri: "",
            Sat: "",
            Sun: "",
        };
        if (waiter.dayShifts && waiter.dayShifts.length > 0) {
            for (const ds of waiter.dayShifts) {
                const norm = normalizeDayCode(ds.dayCode);
                if (norm) {
                    nextDayShift[norm] = ds.shiftDefinitionId;
                }
            }
        } else if (waiter.workingDays && waiter.workingDays.length > 0) {
            const defaultShiftId = shifts[0]?.id || "";
            for (const wDay of waiter.workingDays) {
                const norm = normalizeDayCode(wDay);
                if (norm) {
                    nextDayShift[norm] = defaultShiftId;
                }
            }
        }
        setDayShiftByDay(nextDayShift);

        const nextTables: Record<string, Record<string, string[]>> = {};
        for (const cov of waiter.shiftCoverages ?? []) {
            if (!nextTables[cov.shiftDefinitionId]) {
                nextTables[cov.shiftDefinitionId] = {
                    Mon: [],
                    Tue: [],
                    Wed: [],
                    Thu: [],
                    Fri: [],
                    Sat: [],
                    Sun: [],
                };
            }
            const tblIds = (cov.tables ?? []).map(t => t.tableId);
            if (cov.dayCode) {
                const norm = normalizeDayCode(cov.dayCode);
                if (norm) {
                    nextTables[cov.shiftDefinitionId][norm] = tblIds;
                }
            } else {
                for (const d of DAY_ORDER) {
                    if (
                        !nextTables[cov.shiftDefinitionId][d] ||
                        nextTables[cov.shiftDefinitionId][d].length === 0
                    ) {
                        nextTables[cov.shiftDefinitionId][d] = [...tblIds];
                    }
                }
            }
        }
        // Roster: collapse per-shift rows into one day view (prefer richest set).
        if (rosterMode && shifts.length > 0) {
            const primary = shifts[0].id;
            const collapsed: Record<string, Record<string, string[]>> = {
                [primary]: {
                    Mon: [],
                    Tue: [],
                    Wed: [],
                    Thu: [],
                    Fri: [],
                    Sat: [],
                    Sun: [],
                },
            };
            for (const day of DAY_ORDER) {
                const tables = tablesForRosterDay(nextTables, day, primary);
                collapsed[primary][day] = tables;
                if (tables.length > 0 && !nextDayShift[day]) {
                    nextDayShift[day] = primary;
                } else if (nextDayShift[day]) {
                    nextDayShift[day] = primary;
                }
            }
            setDayShiftByDay(nextDayShift);
            setTablesByShiftDay(collapsed);
        } else {
            setTablesByShiftDay(nextTables);
        }

        // Land on today; manager can tap another day anytime.
        const todayCode = localWeekdayCode();
        setActiveDayCode(todayCode);
        const fallbackDay =
            DAY_ORDER.find(d => Boolean(nextDayShift[d])) ?? "Mon";
        setShiftId(
            rosterMode
                ? shifts[0]?.id || ""
                : nextDayShift[todayCode] ||
                      nextDayShift[fallbackDay] ||
                      shifts[0]?.id ||
                      "",
        );
    }, [isOpen, waiter, shifts, rosterMode]);

    function handleSelectDay(day: string) {
        setActiveDayCode(day);
        if (rosterMode) {
            setShiftId(primaryShiftId);
            return;
        }
        const assignedShift = dayShiftByDay[day];
        if (assignedShift) {
            setShiftId(assignedShift);
        } else {
            setShiftId("");
        }
    }

    function handleSelectShiftForDay(sId: string) {
        setDayShiftByDay(prev => ({
            ...prev,
            [activeDayCode]: sId,
        }));
        setShiftId(sId);
    }

    function handleEnableRosterDay() {
        if (!primaryShiftId) return;
        setDayShiftByDay(prev => ({
            ...prev,
            [activeDayCode]: primaryShiftId,
        }));
        setShiftId(primaryShiftId);
    }

    function handleSetDayOff() {
        setDayShiftByDay(prev => ({
            ...prev,
            [activeDayCode]: "",
        }));
        if (rosterMode) {
            setTablesByShiftDay(prev =>
                mirrorDayTablesToAllShifts(
                    prev,
                    shiftIds.length > 0
                        ? shiftIds
                        : [primaryShiftId].filter(Boolean),
                    activeDayCode,
                    [],
                ),
            );
            setShiftId(primaryShiftId);
            return;
        }
        setShiftId("");
    }

    async function toggleTable(
        tableId: string,
        ownerId?: string | null,
        ownerName?: string | null,
    ) {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || shiftId
            : shiftId;
        if (!effectiveShiftId) return;

        if (rosterMode && !dayShiftByDay[activeDayCode]) {
            setDayShiftByDay(prev => ({
                ...prev,
                [activeDayCode]: effectiveShiftId,
            }));
        }

        const current = rosterMode
            ? tablesForRosterDay(
                  tablesByShiftDay,
                  activeDayCode,
                  effectiveShiftId,
              )
            : (tablesByShiftDay[effectiveShiftId]?.[activeDayCode] ?? []);
        const ownedByOther =
            ownerId &&
            ownerId !== waiterMembershipId &&
            !current.includes(tableId);

        if (ownedByOther) {
            const ok = await askConfirm({
                title: "Reassign table?",
                body: `Table is currently assigned to ${ownerName || "another waiter"} on ${activeDayCode}. Reassign to ${waiterName || waiter?.name || "this waiter"}?`,
                confirmLabel: "Take table",
                cancelLabel: "Cancel",
            });
            if (!ok) return;
        }

        const next = current.includes(tableId)
            ? current.filter(id => id !== tableId)
            : [...current, tableId];

        if (rosterMode) {
            setTablesByShiftDay(prev =>
                mirrorDayTablesToAllShifts(
                    prev,
                    shiftIds.length > 0 ? shiftIds : [effectiveShiftId],
                    activeDayCode,
                    next,
                ),
            );
            setShiftId(effectiveShiftId);
            return;
        }

        setTablesByShiftDay(prev => ({
            ...prev,
            [effectiveShiftId]: {
                ...(prev[effectiveShiftId] ?? {}),
                [activeDayCode]: next,
            },
        }));
    }

    function applyCurrentDayToAllDays() {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || shiftId
            : shiftId;
        if (!effectiveShiftId) return;
        const current = rosterMode
            ? tablesForRosterDay(
                  tablesByShiftDay,
                  activeDayCode,
                  effectiveShiftId,
              )
            : (tablesByShiftDay[effectiveShiftId]?.[activeDayCode] ?? []);

        if (rosterMode) {
            setDayShiftByDay(prev => {
                const next = { ...prev };
                for (const day of DAY_ORDER) {
                    next[day] = effectiveShiftId;
                }
                return next;
            });
            setTablesByShiftDay(prev => {
                let next = prev;
                for (const day of DAY_ORDER) {
                    next = mirrorDayTablesToAllShifts(
                        next,
                        shiftIds.length > 0 ? shiftIds : [effectiveShiftId],
                        day,
                        current,
                    );
                }
                return next;
            });
            toast.success(
                "Copied to all days",
                `${current.length} table(s) from ${activeDayCode} copied to every day. Click Save to confirm.`,
            );
            return;
        }

        setTablesByShiftDay(prev => {
            const shiftMap = { ...(prev[effectiveShiftId] ?? {}) };
            for (const day of DAY_ORDER) {
                shiftMap[day] = [...current];
            }
            return {
                ...prev,
                [effectiveShiftId]: shiftMap,
            };
        });
        toast.success(
            "Copied to all days",
            `${current.length} table(s) from ${activeDayCode} copied to all days for this shift. Click Save to confirm.`,
        );
    }

    function handleClearCurrentDay() {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || shiftId
            : shiftId;
        if (!effectiveShiftId) return;
        if (rosterMode) {
            setTablesByShiftDay(prev =>
                mirrorDayTablesToAllShifts(
                    prev,
                    shiftIds.length > 0 ? shiftIds : [effectiveShiftId],
                    activeDayCode,
                    [],
                ),
            );
            return;
        }
        setTablesByShiftDay(prev => ({
            ...prev,
            [effectiveShiftId]: {
                ...(prev[effectiveShiftId] ?? {}),
                [activeDayCode]: [],
            },
        }));
    }

    function setDayTableIds(nextIds: string[]) {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || shiftId
            : shiftId;
        if (!effectiveShiftId) return;

        if (rosterMode && !dayShiftByDay[activeDayCode]) {
            setDayShiftByDay(prev => ({
                ...prev,
                [activeDayCode]: effectiveShiftId,
            }));
            setShiftId(effectiveShiftId);
        }

        if (rosterMode) {
            setTablesByShiftDay(prev =>
                mirrorDayTablesToAllShifts(
                    prev,
                    shiftIds.length > 0 ? shiftIds : [effectiveShiftId],
                    activeDayCode,
                    nextIds,
                ),
            );
            return;
        }

        setTablesByShiftDay(prev => ({
            ...prev,
            [effectiveShiftId]: {
                ...(prev[effectiveShiftId] ?? {}),
                [activeDayCode]: nextIds,
            },
        }));
    }

    async function selectFreeTables(scope: "all" | { locationId: string }) {
        const locs =
            scope === "all"
                ? locations
                : locations.filter(l => l.id === scope.locationId);
        if (locs.length === 0) return;
        const scopedIds = new Set(
            locs.flatMap(l => l.tables.map(t => t.tableId)),
        );
        const candidates = locs.flatMap(l => l.tables);
        const taken = candidates.filter(t => {
            const ownerId = t.assignedWaiterMembershipId;
            const selected = selectedTableIds.includes(t.tableId);
            return ownerId && ownerId !== waiterMembershipId && !selected;
        });
        let addIds = candidates.map(t => t.tableId);
        if (taken.length > 0) {
            const ok = await askConfirm({
                title: "Take assigned tables?",
                body: `${taken.length} table(s) are assigned to someone else. Take them for ${waiterName || waiter?.name || "this waiter"}?`,
                confirmLabel: "Take them",
                cancelLabel: "Skip taken",
            });
            if (!ok) {
                addIds = candidates
                    .filter(t => {
                        const ownerId = t.assignedWaiterMembershipId;
                        const selected = selectedTableIds.includes(t.tableId);
                        return (
                            !ownerId ||
                            ownerId === waiterMembershipId ||
                            selected
                        );
                    })
                    .map(t => t.tableId);
            }
        }
        const kept = selectedTableIds.filter(id => !scopedIds.has(id));
        setDayTableIds([...new Set([...kept, ...addIds])]);
    }

    function clearTablesInLocation(locationId: string) {
        const loc = locations.find(l => l.id === locationId);
        if (!loc) return;
        const remove = new Set(loc.tables.map(t => t.tableId));
        setDayTableIds(selectedTableIds.filter(id => !remove.has(id)));
    }

    async function selectByPositionRange(opts?: {
        locationId?: string;
        from?: string;
        to?: string;
    }) {
        const fromRaw = opts?.from ?? rangeFrom;
        const toRaw = opts?.to ?? rangeTo;
        const parsed = parsePositionRange(fromRaw, toRaw);
        if (!parsed) {
            toast.error(
                "Enter positions like 1 and 9 (first to ninth in the place).",
            );
            return;
        }
        const locId = opts?.locationId ?? rangeLocationId;
        const loc = locations.find(l => l.id === locId) ?? locations[0];
        if (!loc || loc.tables.length === 0) {
            toast.error("No tables in that place.");
            return;
        }
        const slice = sliceTablesByPosition(loc.tables, parsed.from, parsed.to);
        if (slice.length === 0) {
            toast.error(
                `This place only has ${loc.tables.length} table(s). Try a smaller range.`,
            );
            return;
        }
        const scopedIds = new Set(loc.tables.map(t => t.tableId));
        const taken = slice.filter(t => {
            const ownerId = t.assignedWaiterMembershipId;
            const selected = selectedTableIds.includes(t.tableId);
            return ownerId && ownerId !== waiterMembershipId && !selected;
        });
        let addIds = slice.map(t => t.tableId);
        if (taken.length > 0) {
            const ok = await askConfirm({
                title: "Take assigned tables?",
                body: `${taken.length} table(s) in this range are assigned to someone else. Take them for ${waiterName || waiter?.name || "this waiter"}?`,
                confirmLabel: "Take them",
                cancelLabel: "Skip taken",
            });
            if (!ok) {
                addIds = slice
                    .filter(t => {
                        const ownerId = t.assignedWaiterMembershipId;
                        const selected = selectedTableIds.includes(t.tableId);
                        return (
                            !ownerId ||
                            ownerId === waiterMembershipId ||
                            selected
                        );
                    })
                    .map(t => t.tableId);
            }
        }
        // Replace this place’s selection with exactly the range (other places unchanged).
        const keptOtherPlaces = selectedTableIds.filter(
            id => !scopedIds.has(id),
        );
        setDayTableIds([...new Set([...keptOtherPlaces, ...addIds])]);
        toast.success(
            "Range selected",
            `${addIds.length} table(s) in ${loc.name} (positions ${Math.min(parsed.from, parsed.to)}–${Math.min(Math.max(parsed.from, parsed.to), loc.tables.length)}).`,
        );
    }

    async function onCreateShift(values: ShiftDefinitionFormValues) {
        try {
            const created = await createShift(values).unwrap();
            const newId = created.data.id;
            setDayShiftByDay(prev => ({
                ...prev,
                [activeDayCode]: newId,
            }));
            setShiftId(newId);
            setShowNewShift(false);
            shiftForm.reset({
                name: "",
                startLocalTime: "07:00",
                endLocalTime: "15:00",
            });
            toast.success(
                "Shift created",
                `${created.data.name} (${created.data.startLocalTime}–${created.data.endLocalTime}) assigned to ${activeDayCode}.`,
            );
        } catch (err) {
            toast.fromUnknown(
                err,
                "Could not create shift. Use times like 07:00.",
            );
        }
    }

    async function handleSave() {
        if (!waiterMembershipId) {
            toast.error("No waiter selected.");
            return;
        }

        try {
            setIsSaving(true);

            let plannedDayShifts: {
                dayCode: string;
                shiftDefinitionId: string;
            }[] = [];
            let tableCoverages: Array<{
                shiftDefinitionId: string;
                dayCode?: string;
                applyToAllDays?: boolean;
                tableIds: string[];
            }> = [];

            if (rosterMode) {
                if (!primaryShiftId) {
                    toast.error(
                        "No shift templates on this branch. Create at least one shift under settings, then try again.",
                    );
                    return;
                }
                plannedDayShifts = buildRosterDayShifts(
                    dayShiftByDay,
                    primaryShiftId,
                    DAY_ORDER,
                );
                tableCoverages = buildRosterTableCoverages(
                    dayShiftByDay,
                    tablesByShiftDay,
                    shiftIds,
                    DAY_ORDER,
                );
            } else {
                for (const day of DAY_ORDER) {
                    const sId = dayShiftByDay[day];
                    if (sId) {
                        plannedDayShifts.push({
                            dayCode: day,
                            shiftDefinitionId: sId,
                        });
                    }
                }

                for (const [sId, dayMap] of Object.entries(tablesByShiftDay)) {
                    const firstDayTables = dayMap[DAY_ORDER[0]] ?? [];
                    const allSame = DAY_ORDER.every(d => {
                        const list = dayMap[d] ?? [];
                        return (
                            list.length === firstDayTables.length &&
                            list.every(id => firstDayTables.includes(id))
                        );
                    });

                    if (allSame) {
                        tableCoverages.push({
                            shiftDefinitionId: sId,
                            applyToAllDays: true,
                            tableIds: firstDayTables,
                        });
                    } else {
                        for (const day of DAY_ORDER) {
                            tableCoverages.push({
                                shiftDefinitionId: sId,
                                dayCode: day,
                                tableIds: dayMap[day] ?? [],
                            });
                        }
                    }
                }
            }

            await updateStaffApi({
                membershipId: waiterMembershipId,
                body: {
                    dayShifts: plannedDayShifts,
                    tableCoverages,
                },
            }).unwrap();

            toast.success(
                rosterMode ? "Tables & days saved" : "Tables & shifts saved",
                `Schedule and table assignments successfully saved for ${waiterName || waiter?.name || "waiter"}.`,
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Could not save table coverage.");
        } finally {
            setIsSaving(false);
        }
    }

    const floorShiftId = rosterMode ? primaryShiftId || shiftId : shiftId;
    const { data: shiftFloor } = useAdminShiftFloorQuery(
        { shiftId: floorShiftId || "", dayCode: activeDayCode },
        {
            skip: !isOpen || !floorShiftId,
        },
    );

    const locations = useMemo(
        () => shiftFloor?.locations ?? [],
        [shiftFloor?.locations],
    );
    const tables = locations.flatMap(location => location.tables);

    useEffect(() => {
        if (!locations.length) return;
        const stillThere = locations.some(l => l.id === rangeLocationId);
        if (!stillThere) {
            setRangeLocationId(locations[0].id);
        }
    }, [locations, rangeLocationId]);

    useEffect(() => {
        if (!locations.length) return;
        const ids = locations.map(l => l.id);
        setExpandedPlaceIds(prev => {
            const valid = prev.filter(id => ids.includes(id));
            if (valid.length === 0) return ids;
            const missing = ids.filter(id => !valid.includes(id));
            return missing.length ? [...valid, ...missing] : valid;
        });
    }, [locations]);

    function togglePlaceExpanded(locationId: string) {
        setExpandedPlaceIds(prev =>
            prev.includes(locationId)
                ? prev.filter(id => id !== locationId)
                : [...prev, locationId],
        );
    }

    function placeRange(locationId: string) {
        return placeRangeById[locationId] ?? { from: "1", to: "9" };
    }

    function setPlaceRange(
        locationId: string,
        patch: Partial<{ from: string; to: string }>,
    ) {
        setPlaceRangeById(prev => ({
            ...prev,
            [locationId]: {
                ...placeRange(locationId),
                ...patch,
            },
        }));
    }

    const selectedTableIds = useMemo(() => {
        if (rosterMode) {
            return tablesForRosterDay(
                tablesByShiftDay,
                activeDayCode,
                primaryShiftId || shiftId,
            );
        }
        if (!shiftId) return [];
        return tablesByShiftDay[shiftId]?.[activeDayCode] ?? [];
    }, [tablesByShiftDay, shiftId, activeDayCode, rosterMode, primaryShiftId]);

    const activeShift = shifts.find(s => s.id === shiftId);
    const dayIsOn = Boolean(dayShiftByDay[activeDayCode]);
    const scheduledDaysCount = useMemo(
        () => DAY_ORDER.filter(d => Boolean(dayShiftByDay[d])).length,
        [dayShiftByDay],
    );

    const assignmentStats = useMemo(() => {
        const assigned = tables.filter(
            table => table.assignedWaiterMembershipId,
        );
        const free = tables.length - assigned.length;
        const mine = selectedTableIds.length;
        return {
            total: tables.length,
            assigned: assigned.length,
            free,
            mine,
        };
    }, [tables, selectedTableIds]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside className="relative z-10 flex h-full w-full max-w-2xl lg:max-w-3xl flex-col border-l border-hairline bg-card shadow-2xl">
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
                            <UtensilsCrossed className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-[17px] font-semibold text-foreground">
                                {rosterMode
                                    ? "Assign tables by day"
                                    : "Assign tables by shift"}
                            </h2>
                            <p className="text-[13px] text-slate-gray">
                                {waiterName || waiter?.name || "Waiter"} —{" "}
                                {rosterMode
                                    ? "select day, then assign tables"
                                    : "select day, pick shift, then assign tables"}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-slate-gray hover:bg-secondary cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    {/* Step 1: 7-Day Weekday Selector */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                1. Select Day
                            </span>
                            <span className="text-[11px] text-slate-gray">
                                {scheduledDaysCount} day
                                {scheduledDaysCount === 1 ? "" : "s"} scheduled
                            </span>
                        </div>

                        <div className="grid grid-cols-7 gap-1.5">
                            {DAY_ORDER.map(day => {
                                const isDaySelected = activeDayCode === day;
                                const assignedShiftId = dayShiftByDay[day];
                                const count = assignedShiftId
                                    ? rosterMode
                                        ? tablesForRosterDay(
                                              tablesByShiftDay,
                                              day,
                                              primaryShiftId || assignedShiftId,
                                          ).length
                                        : (
                                              tablesByShiftDay[
                                                  assignedShiftId
                                              ]?.[day] || []
                                          ).length
                                    : 0;

                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        onClick={() => handleSelectDay(day)}
                                        className={cn(
                                            "flex min-h-14 flex-col items-center justify-center rounded-xl border px-1 py-2 text-center shadow-sm transition-all cursor-pointer active:scale-[0.97]",
                                            isDaySelected
                                                ? "border-zinc-800 bg-zinc-900 text-white shadow-md ring-2 ring-zinc-900/20 dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-950 dark:ring-zinc-100/30 font-bold"
                                                : "border-border bg-background text-foreground hover:border-zinc-400 hover:bg-muted hover:shadow-md",
                                        )}
                                    >
                                        <span className="text-[12px] font-bold leading-tight">
                                            {isAmharic
                                                ? DAY_ETHIOPIAN[day]?.am || day
                                                : day}
                                        </span>
                                        {isAmharic ? (
                                            <span
                                                className={cn(
                                                    "text-[10px] font-ethiopic leading-tight opacity-75 mt-0.5",
                                                    isDaySelected
                                                        ? "text-white/80 dark:text-zinc-950/80"
                                                        : "text-muted-foreground",
                                                )}
                                            >
                                                {DAY_ETHIOPIAN[day]?.shortAm}
                                            </span>
                                        ) : null}
                                        <span
                                            className={cn(
                                                "mt-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                                                isDaySelected
                                                    ? "bg-white/20 text-white dark:bg-zinc-950/15 dark:text-zinc-950"
                                                    : assignedShiftId
                                                      ? "bg-muted text-foreground"
                                                      : "bg-muted/60 text-slate-500",
                                            )}
                                        >
                                            {!assignedShiftId
                                                ? "Off"
                                                : `${count} tbls`}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Step 2: Shift Selector (SHIFT mode only) */}
                    {!rosterMode ? (
                        <div className="space-y-1.5 rounded-xl border border-hairline bg-card/60 p-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                        {isAmharic
                                            ? `2. የ${DAY_ETHIOPIAN[normalizeDayCode(activeDayCode) ?? "Mon"]?.am || activeDayCode} ፈረቃ`
                                            : `2. Shift for ${activeDayCode}`}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowNewShift(v => !v)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 cursor-pointer"
                                >
                                    <Plus className="size-3.5" />
                                    New shift
                                </button>
                            </div>

                            {showNewShift ? (
                                <Form {...shiftForm}>
                                    <form
                                        onSubmit={shiftForm.handleSubmit(
                                            (
                                                values: ShiftDefinitionFormValues,
                                            ) => void onCreateShift(values),
                                        )}
                                        className="my-2 space-y-2.5 rounded-xl border border-dashed border-hairline bg-muted/30 p-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <p className="text-[12px] font-semibold text-foreground">
                                                Create shift with any times
                                            </p>
                                            <span className="text-[11px] text-slate-gray">
                                                24h clock, e.g. 07:00
                                            </span>
                                        </div>
                                        <FormField
                                            control={shiftForm.control}
                                            name="name"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="e.g. Brunch, Late night"
                                                            className="h-9 text-[13px] bg-background"
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <div className="grid grid-cols-2 gap-2">
                                            <FormField
                                                control={shiftForm.control}
                                                name="startLocalTime"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormControl>
                                                            <Input
                                                                type="time"
                                                                className="h-9 text-[13px] bg-background"
                                                                {...field}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={shiftForm.control}
                                                name="endLocalTime"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormControl>
                                                            <Input
                                                                type="time"
                                                                className="h-9 text-[13px] bg-background"
                                                                {...field}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                        {shiftForm.watch("startLocalTime") &&
                                        shiftForm.watch("endLocalTime") ? (
                                            <div
                                                className={cn(
                                                    "text-[11px] font-medium px-1",
                                                    isAmharic
                                                        ? "font-ethiopic text-amber-600 dark:text-amber-400"
                                                        : "text-amber-600 dark:text-amber-400",
                                                )}
                                            >
                                                {isAmharic
                                                    ? `የኢትዮጵያ ሰዓት፡ ${formatEthiopianShiftRange(shiftForm.watch("startLocalTime"), shiftForm.watch("endLocalTime"), true)}`
                                                    : `Ethiopian Time: ${formatEthiopianShiftRange(shiftForm.watch("startLocalTime"), shiftForm.watch("endLocalTime"), false)}`}
                                            </div>
                                        ) : null}
                                        <div className="flex justify-end gap-2 pt-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 text-[12px]"
                                                onClick={() =>
                                                    setShowNewShift(false)
                                                }
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                type="submit"
                                                size="sm"
                                                className="h-8 text-[12px] bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                                                disabled={creatingShift}
                                            >
                                                {creatingShift
                                                    ? "Saving…"
                                                    : "Save shift"}
                                            </Button>
                                        </div>
                                    </form>
                                </Form>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {shifts.map(shift => {
                                    const isCurrentShift =
                                        (dayShiftByDay[activeDayCode] || "") ===
                                        shift.id;
                                    const count = (
                                        tablesByShiftDay[shift.id]?.[
                                            activeDayCode
                                        ] || []
                                    ).length;
                                    const isMorning = shift.startLocalTime
                                        ? parseInt(
                                              shift.startLocalTime.split(
                                                  ":",
                                              )[0],
                                              10,
                                          ) < 14
                                        : false;

                                    return (
                                        <button
                                            key={shift.id}
                                            type="button"
                                            onClick={() =>
                                                handleSelectShiftForDay(
                                                    shift.id,
                                                )
                                            }
                                            className={cn(
                                                "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                                                isCurrentShift
                                                    ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-xs"
                                                    : "border-hairline bg-card hover:bg-muted text-muted-foreground",
                                            )}
                                        >
                                            {isMorning ? (
                                                <Sunrise
                                                    className={cn(
                                                        "size-3.5",
                                                        isCurrentShift
                                                            ? "text-amber-300"
                                                            : "text-amber-500",
                                                    )}
                                                />
                                            ) : (
                                                <Moon
                                                    className={cn(
                                                        "size-3.5",
                                                        isCurrentShift
                                                            ? "text-indigo-200"
                                                            : "text-indigo-400",
                                                    )}
                                                />
                                            )}
                                            <div className="flex flex-col items-start text-left leading-tight">
                                                <span>
                                                    {shift.name}{" "}
                                                    <span className="font-normal opacity-90">
                                                        (
                                                        {format12HourTime(
                                                            shift.startLocalTime,
                                                        )}
                                                        –
                                                        {format12HourTime(
                                                            shift.endLocalTime,
                                                        )}
                                                        )
                                                    </span>
                                                </span>
                                                <span
                                                    className={cn(
                                                        "text-[10px] mt-0.5",
                                                        isAmharic
                                                            ? "font-ethiopic"
                                                            : "",
                                                        isCurrentShift
                                                            ? "text-amber-300 dark:text-amber-600 font-semibold"
                                                            : "text-amber-600 dark:text-amber-500 font-medium",
                                                    )}
                                                >
                                                    {isAmharic
                                                        ? formatEthiopianShiftRange(
                                                              shift.startLocalTime,
                                                              shift.endLocalTime,
                                                              true,
                                                          )
                                                        : `Eth: ${formatEthiopianShiftRange(
                                                              shift.startLocalTime,
                                                              shift.endLocalTime,
                                                              false,
                                                          )}`}
                                                </span>
                                            </div>
                                            {isCurrentShift ? (
                                                <span
                                                    className={cn(
                                                        "rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                                                        isCurrentShift
                                                            ? "bg-white/20 text-white dark:bg-zinc-950/20 dark:text-zinc-950"
                                                            : "bg-muted text-foreground",
                                                    )}
                                                >
                                                    {count} tbls
                                                </span>
                                            ) : null}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    onClick={() => handleSetDayOff()}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                                        !dayShiftByDay[activeDayCode]
                                            ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-xs"
                                            : "border-hairline bg-card hover:bg-muted text-muted-foreground",
                                    )}
                                >
                                    <Ban className="size-3.5 text-slate-gray" />
                                    <span>
                                        {isAmharic ? "የእረፍት ቀን" : "Day Off"}
                                    </span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-card/60 px-3 py-2.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                {activeDayCode}
                            </span>
                            <Button
                                type="button"
                                variant={dayIsOn ? "outline" : "default"}
                                size="sm"
                                className="h-9 gap-1.5 px-3 text-[12px] font-semibold shadow-sm active:scale-[0.98]"
                                onClick={() =>
                                    dayIsOn
                                        ? handleSetDayOff()
                                        : handleEnableRosterDay()
                                }
                            >
                                <Ban className="size-3.5" />
                                {dayIsOn
                                    ? isAmharic
                                        ? "የእረፍት ቀን"
                                        : "Mark day off"
                                    : isAmharic
                                      ? "የስራ ቀን"
                                      : "Work this day"}
                            </Button>
                        </div>
                    )}

                    {/* Step 3: Table Assignment */}
                    {!dayIsOn || !(rosterMode ? floorShiftId : shiftId) ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-hairline/80 bg-card/40 py-10 px-4 text-center">
                            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground mb-2">
                                <CalendarOff className="size-5" />
                            </div>
                            <p className="text-[13px] font-semibold text-foreground">
                                {activeDayCode} is a Scheduled Day Off
                            </p>
                            <p className="text-[11px] text-slate-gray max-w-xs mt-1">
                                {rosterMode
                                    ? `Mark ${activeDayCode} as a work day to assign tables.`
                                    : `Select a shift above (e.g. Morning or Evening) to assign tables for ${activeDayCode}.`}
                            </p>
                            {rosterMode ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    className="mt-3 h-8 text-[12px]"
                                    onClick={handleEnableRosterDay}
                                    disabled={!primaryShiftId}
                                >
                                    Work this day
                                </Button>
                            ) : null}
                        </div>
                    ) : (
                        <div className="space-y-3 rounded-xl border border-hairline bg-card/60 p-3.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                    {rosterMode
                                        ? isAmharic
                                            ? "2. የጠረጴዛ ምደባ"
                                            : "2. Table Assignment"
                                        : isAmharic
                                          ? "3. የጠረጴዛ ምደባ"
                                          : "3. Table Assignment"}{" "}
                                    ·{" "}
                                    {isAmharic
                                        ? DAY_ETHIOPIAN[
                                              normalizeDayCode(activeDayCode) ??
                                                  "Mon"
                                          ]?.am || activeDayCode
                                        : activeDayCode}{" "}
                                    {!rosterMode ? activeShift?.name : null}
                                    {!rosterMode && activeShift ? (
                                        <span className="ml-1.5 normal-case font-normal text-slate-500">
                                            (
                                            {format12HourTime(
                                                activeShift.startLocalTime,
                                            )}
                                            –
                                            {format12HourTime(
                                                activeShift.endLocalTime,
                                            )}{" "}
                                            ·{" "}
                                            <span
                                                className={cn(
                                                    "font-medium",
                                                    isAmharic
                                                        ? "font-ethiopic text-amber-600 dark:text-amber-500"
                                                        : "text-amber-600 dark:text-amber-500",
                                                )}
                                            >
                                                {isAmharic
                                                    ? formatEthiopianShiftRange(
                                                          activeShift.startLocalTime,
                                                          activeShift.endLocalTime,
                                                          true,
                                                      )
                                                    : `Eth: ${formatEthiopianShiftRange(activeShift.startLocalTime, activeShift.endLocalTime, false)}`}
                                            </span>
                                            )
                                        </span>
                                    ) : null}
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={applyCurrentDayToAllDays}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                                        title={`Copy ${activeDayCode} tables to all working days`}
                                    >
                                        <Copy className="size-3" />
                                        Copy {activeDayCode} to all
                                    </button>
                                    <span className="text-slate-300 dark:text-slate-600">
                                        ·
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void selectFreeTables("all")
                                        }
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                                        title="Select every free table for this day"
                                    >
                                        All free
                                    </button>
                                    <span className="text-slate-300 dark:text-slate-600">
                                        ·
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleClearCurrentDay}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                                        title={`Clear tables for ${activeDayCode}`}
                                    >
                                        <RotateCcw className="size-3" />
                                        Clear {activeDayCode}
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-card/70 px-3 py-2.5">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                    <span className="rounded-full border border-hairline bg-background px-2.5 py-0.5 font-semibold text-foreground">
                                        {locations.length} places
                                    </span>
                                    <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                                        {assignmentStats.total} tables total
                                    </span>
                                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
                                        {assignmentStats.free} free
                                    </span>
                                    <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                                        {assignmentStats.assigned} assigned
                                    </span>
                                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                                        {selectedTableIds.length} for{" "}
                                        {waiterName?.split(" ")[0] ||
                                            waiter?.name?.split(" ")[0] ||
                                            "this waiter"}
                                    </span>
                                </div>
                                {locations.length > 0 ? (
                                    <div className="flex items-center gap-2 text-[11px]">
                                        <button
                                            type="button"
                                            className="font-medium text-foreground hover:underline cursor-pointer"
                                            onClick={() =>
                                                setExpandedPlaceIds(
                                                    locations.map(l => l.id),
                                                )
                                            }
                                        >
                                            Expand all
                                        </button>
                                        <span className="text-slate-300">
                                            ·
                                        </span>
                                        <button
                                            type="button"
                                            className="font-medium text-slate-gray hover:underline cursor-pointer"
                                            onClick={() =>
                                                setExpandedPlaceIds([])
                                            }
                                        >
                                            Collapse all
                                        </button>
                                    </div>
                                ) : null}
                            </div>

                            {locations.length > 0 ? (
                                <div className="flex flex-col gap-1.5 rounded-xl border border-hairline bg-card/50 px-3 py-2.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                            By order
                                        </span>
                                        <select
                                            value={rangeLocationId}
                                            onChange={e =>
                                                setRangeLocationId(
                                                    e.target.value,
                                                )
                                            }
                                            className="h-8 max-w-[10rem] rounded-lg border border-hairline bg-background px-2 text-[12px] text-foreground"
                                        >
                                            {locations.map(loc => (
                                                <option
                                                    key={loc.id}
                                                    value={loc.id}
                                                >
                                                    {loc.name} (
                                                    {loc.tables.length})
                                                </option>
                                            ))}
                                        </select>
                                        <span className="text-[12px] text-slate-gray">
                                            from
                                        </span>
                                        <Input
                                            type="number"
                                            min={1}
                                            inputMode="numeric"
                                            value={rangeFrom}
                                            onChange={e =>
                                                setRangeFrom(e.target.value)
                                            }
                                            className="h-8 w-14 px-2 text-[12px] text-center"
                                            aria-label="From position"
                                        />
                                        <span className="text-[12px] text-slate-gray">
                                            to
                                        </span>
                                        <Input
                                            type="number"
                                            min={1}
                                            inputMode="numeric"
                                            value={rangeTo}
                                            onChange={e =>
                                                setRangeTo(e.target.value)
                                            }
                                            className="h-8 w-14 px-2 text-[12px] text-center"
                                            aria-label="To position"
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-8 px-3 text-[12px]"
                                            onClick={() =>
                                                void selectByPositionRange()
                                            }
                                        >
                                            Select
                                        </Button>
                                    </div>
                                    <p className="text-[11px] text-slate-gray">
                                        1 = first table in that place’s list —
                                        works with any name (1, bb, B3…).
                                    </p>
                                </div>
                            ) : null}

                            <div className="space-y-3 pt-1">
                                {locations.map(location => {
                                    const isExpanded =
                                        expandedPlaceIds.includes(location.id);
                                    const selectedInPlace =
                                        location.tables.filter(t =>
                                            selectedTableIds.includes(
                                                t.tableId,
                                            ),
                                        ).length;
                                    return (
                                        <div
                                            key={location.id}
                                            className="overflow-hidden rounded-xl border border-hairline bg-card/80 shadow-sm"
                                        >
                                            <div className="flex items-center gap-2 border-b border-hairline bg-muted/30 px-3 py-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        togglePlaceExpanded(
                                                            location.id,
                                                        )
                                                    }
                                                    className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                                                >
                                                    {isExpanded ? (
                                                        <ChevronDown className="size-4 shrink-0 text-foreground" />
                                                    ) : (
                                                        <ChevronRight className="size-4 shrink-0 text-slate-gray" />
                                                    )}
                                                    <MapPin className="size-3.5 shrink-0 text-slate-gray" />
                                                    <span className="truncate text-[13px] font-semibold text-foreground">
                                                        {location.name}
                                                    </span>
                                                    <span className="shrink-0 rounded-md border border-hairline bg-background px-2 py-0.5 text-[10px] font-semibold text-slate-gray">
                                                        {selectedInPlace}/
                                                        {location.tables.length}{" "}
                                                        selected
                                                    </span>
                                                </button>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            void selectFreeTables(
                                                                {
                                                                    locationId:
                                                                        location.id,
                                                                },
                                                            )
                                                        }
                                                        className="rounded-lg border border-hairline bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                                                    >
                                                        All here
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            clearTablesInLocation(
                                                                location.id,
                                                            )
                                                        }
                                                        className="rounded-lg border border-hairline bg-background px-2 py-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                                                    >
                                                        Clear
                                                    </button>
                                                </div>
                                            </div>
                                            {isExpanded ? (
                                                <div className="space-y-3 p-3">
                                                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-muted/20 px-2.5 py-2">
                                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-gray">
                                                            By order
                                                        </span>
                                                        <span className="text-[12px] text-slate-gray">
                                                            from
                                                        </span>
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            inputMode="numeric"
                                                            value={
                                                                placeRange(
                                                                    location.id,
                                                                ).from
                                                            }
                                                            onChange={e =>
                                                                setPlaceRange(
                                                                    location.id,
                                                                    {
                                                                        from: e
                                                                            .target
                                                                            .value,
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-14 px-2 text-[12px] text-center"
                                                            aria-label={`${location.name} from position`}
                                                        />
                                                        <span className="text-[12px] text-slate-gray">
                                                            to
                                                        </span>
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            inputMode="numeric"
                                                            value={
                                                                placeRange(
                                                                    location.id,
                                                                ).to
                                                            }
                                                            onChange={e =>
                                                                setPlaceRange(
                                                                    location.id,
                                                                    {
                                                                        to: e
                                                                            .target
                                                                            .value,
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-14 px-2 text-[12px] text-center"
                                                            aria-label={`${location.name} to position`}
                                                        />
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            className="h-8 px-3 text-[12px]"
                                                            onClick={() => {
                                                                const r =
                                                                    placeRange(
                                                                        location.id,
                                                                    );
                                                                void selectByPositionRange(
                                                                    {
                                                                        locationId:
                                                                            location.id,
                                                                        from: r.from,
                                                                        to: r.to,
                                                                    },
                                                                );
                                                            }}
                                                        >
                                                            Select
                                                        </Button>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                                        {location.tables.map(
                                                            table => {
                                                                const selected =
                                                                    selectedTableIds.includes(
                                                                        table.tableId,
                                                                    );
                                                                const ownerId =
                                                                    table.assignedWaiterMembershipId;
                                                                const ownerName =
                                                                    table.assignedWaiterName;
                                                                const ownedByOther =
                                                                    Boolean(
                                                                        ownerId &&
                                                                            ownerId !==
                                                                                waiterMembershipId &&
                                                                            !selected,
                                                                    );
                                                                const ownedBySelf =
                                                                    Boolean(
                                                                        ownerId &&
                                                                            waiterMembershipId &&
                                                                            ownerId ===
                                                                                waiterMembershipId,
                                                                    );

                                                                return (
                                                                    <DiningTableVisualCard
                                                                        key={
                                                                            table.tableId
                                                                        }
                                                                        tableId={
                                                                            table.tableId
                                                                        }
                                                                        displayName={
                                                                            table.displayName
                                                                        }
                                                                        displayNumber={
                                                                            table.displayNumber
                                                                        }
                                                                        selected={
                                                                            selected
                                                                        }
                                                                        ownedByOther={
                                                                            ownedByOther
                                                                        }
                                                                        ownedBySelf={
                                                                            ownedBySelf
                                                                        }
                                                                        ownerName={
                                                                            ownerName
                                                                        }
                                                                        currentWaiterName={
                                                                            waiterName ??
                                                                            undefined
                                                                        }
                                                                        onToggle={() =>
                                                                            void toggleTable(
                                                                                table.tableId,
                                                                                ownerId,
                                                                                ownerName,
                                                                            )
                                                                        }
                                                                        labels={{
                                                                            mine: "Mine",
                                                                            free: "Free",
                                                                            assigned:
                                                                                name =>
                                                                                    "Taken by " +
                                                                                    name.split(
                                                                                        " ",
                                                                                    )[0],
                                                                            thisWaiter:
                                                                                waiterName ||
                                                                                waiter?.name ||
                                                                                "Waiter",
                                                                        }}
                                                                    />
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    );
                                })}

                                {tables.length === 0 && shiftFloor ? (
                                    <p className="text-[13px] text-slate-gray py-4 text-center">
                                        No tables configured yet. Create them
                                        under Floor Configuration.
                                    </p>
                                ) : null}

                                {/* Legend */}
                                <div className="flex flex-wrap gap-3 pt-2 text-[11px] text-slate-gray">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="size-2.5 rounded-sm border border-hairline bg-card" />
                                        Free
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="size-2.5 rounded-sm bg-indigo-500" />
                                        Taken (Other Waiter)
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="size-2.5 rounded-sm bg-emerald-500" />
                                        Mine
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex gap-2 border-t border-hairline px-5 py-4">
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        className="flex-1 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold cursor-pointer"
                        disabled={isSaving}
                        onClick={() => void handleSave()}
                    >
                        {isSaving
                            ? "Saving…"
                            : rosterMode
                              ? "Save days & tables"
                              : "Save for this shift"}
                    </Button>
                </div>
            </aside>
            {confirmDialog}
        </div>
    );
}
