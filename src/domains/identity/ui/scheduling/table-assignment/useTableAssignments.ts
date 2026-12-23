import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { toast } from "@/lib/toast";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import {
    mirrorDayTablesToAllShifts,
    parsePositionRange,
    sliceTablesByPosition,
    tablesForRosterDay,
} from "@/domains/identity/domain/rosterCoverage";
import {
    shiftDefinitionSchema,
    type ShiftDefinitionFormValues,
} from "@/lib/validators/floor";
import { useAppSelector } from "@/context/hooks";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { WEEKDAYS as DAY_ORDER } from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";
import { buildAssignmentSchedule } from "./assignmentSchedule";

import { initialAssignments } from "./initialAssignments";

export interface AssignTablesSheetProps {
    isOpen: boolean;
    waiterMembershipId: string | null;
    waiterName: string | null;
    waiter?: AdminStaffMember | null;
    shifts?: AdminShiftDefinition[];
    onClose: () => void;
}

export function useTableAssignments({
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

        const initial = initialAssignments(waiter, shifts, rosterMode);
        setDayShiftByDay(initial.dayShiftByDay);
        setTablesByShiftDay(initial.tablesByShiftDay);
        setActiveDayCode(initial.todayCode);
        setShiftId(initial.shiftId);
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

            if (rosterMode && !primaryShiftId) {
                toast.error(
                    "No shift templates on this branch. Create at least one shift under settings, then try again.",
                );
                return;
            }
            await updateStaffApi({
                membershipId: waiterMembershipId,
                body: buildAssignmentSchedule({
                    dayShiftByDay,
                    tablesByShiftDay,
                    rosterMode,
                    primaryShiftId,
                    shiftIds,
                }),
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
    return {
        isAmharic,
        rosterMode,
        shifts,
        primaryShiftId,
        waiter,
        dayShiftByDay,
        tablesByShiftDay,
        activeDayCode,
        shiftId,
        showNewShift,
        setShowNewShift,
        rangeLocationId,
        setRangeLocationId,
        rangeFrom,
        setRangeFrom,
        rangeTo,
        setRangeTo,
        expandedPlaceIds,
        setExpandedPlaceIds,
        confirmDialog,
        shiftForm,
        handleSelectDay,
        handleSelectShiftForDay,
        handleEnableRosterDay,
        handleSetDayOff,
        toggleTable,
        applyCurrentDayToAllDays,
        handleClearCurrentDay,
        selectFreeTables,
        clearTablesInLocation,
        selectByPositionRange,
        onCreateShift,
        handleSave,
        floorShiftId,
        shiftFloor,
        locations,
        tables,
        togglePlaceExpanded,
        placeRange,
        setPlaceRange,
        selectedTableIds,
        activeShift,
        dayIsOn,
        scheduledDaysCount,
        assignmentStats,
        creatingShift,
        isSaving,
        waiterMembershipId,
        waiterName,
    };
}
export type TableAssignments = ReturnType<typeof useTableAssignments>;
