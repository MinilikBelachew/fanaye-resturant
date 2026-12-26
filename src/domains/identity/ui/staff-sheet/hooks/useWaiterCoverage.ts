import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import {
    mirrorDayTablesToAllShifts,
    parsePositionRange,
    sliceTablesByPosition,
    tablesForRosterDay,
} from "@/domains/identity/domain/rosterCoverage";
import { toast } from "@/lib/toast";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import { WEEKDAYS } from "../helpers";
import type { useStaffForm } from "./useStaffForm";

export function useWaiterCoverage({
    shiftIds,
    primaryShiftId,
    rosterMode,
    form,
    dayShiftByDay,
    coverageShiftId,
    nameValue,
    coverageDayCode,
    tablesByShiftDay,
    setTablesByShiftDay,
    assignedTableIds,
    shiftFloor,
    editingMembershipId,
    syncAssignedTablesForm,
}: ReturnType<typeof useStaffForm>) {
    const t = useTranslations("managerStaff");
    const tCommon = useTranslations("common");
    const [rangeLocationId, setRangeLocationId] = useState("");
    const [rangeFrom, setRangeFrom] = useState("1");
    const [rangeTo, setRangeTo] = useState("9");
    const [expandedPlaceIds, setExpandedPlaceIds] = useState<string[]>([]);
    const [placeRangeById, setPlaceRangeById] = useState<
        Record<string, { from: string; to: string }>
    >({});
    const assignmentStats = useMemo(() => {
        const tables = shiftFloor?.locations.flatMap(loc => loc.tables) ?? [];
        const assigned = tables.filter(
            table => table.assignedWaiterMembershipId,
        );
        const free = tables.length - assigned.length;
        const mine = assignedTableIds.length;
        return {
            total: tables.length,
            assigned: assigned.length,
            free,
            mine,
        };
    }, [shiftFloor, assignedTableIds]);

    // Default range place when floor loads / changes (must stay above early return).
    useEffect(() => {
        if (!shiftFloor?.locations?.length) return;
        const stillThere = shiftFloor.locations.some(
            l => l.id === rangeLocationId,
        );
        if (!stillThere) {
            setRangeLocationId(shiftFloor.locations[0].id);
        }
    }, [shiftFloor, rangeLocationId]);

    // Expand all places by default; keep user collapses; expand newly added places.
    useEffect(() => {
        const locs = shiftFloor?.locations ?? [];
        if (!locs.length) return;
        const ids = locs.map(l => l.id);
        setExpandedPlaceIds(prev => {
            const valid = prev.filter(id => ids.includes(id));
            if (valid.length === 0) return ids;
            const missing = ids.filter(id => !valid.includes(id));
            return missing.length ? [...valid, ...missing] : valid;
        });
    }, [shiftFloor?.locations]);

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

    const { confirm: askConfirm, dialog: confirmDialog } = useConfirmModal();

    async function handleToggleTable(
        tableId: string,
        ownerId?: string | null,
        ownerName?: string | null,
    ) {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;

        if (rosterMode && !dayShiftByDay?.[coverageDayCode]) {
            const nextMap = {
                ...(form.getValues("dayShiftByDay") || {}),
                [coverageDayCode]: effectiveShiftId,
            };
            form.setValue("dayShiftByDay", nextMap, {
                shouldDirty: true,
                shouldValidate: true,
            });
            form.setValue("coverageShiftId", effectiveShiftId, {
                shouldDirty: true,
            });
        }

        const current = rosterMode
            ? tablesForRosterDay(
                  tablesByShiftDay,
                  coverageDayCode,
                  effectiveShiftId,
              )
            : (tablesByShiftDay[effectiveShiftId]?.[coverageDayCode] ?? []);
        const ownedByOther =
            ownerId &&
            ownerId !== editingMembershipId &&
            !current.includes(tableId);
        if (ownedByOther) {
            const ok = await askConfirm({
                title: t("reassignTableTitle"),
                body: t("reassignTableBody", {
                    owner: ownerName || t("anotherWaiter"),
                    day: coverageDayCode,
                    waiter: nameValue?.trim() || t("thisWaiter"),
                }),
                confirmLabel: t("takeTableBtn"),
                cancelLabel: tCommon("cancel"),
            });
            if (!ok) return;
        }
        const next = current.includes(tableId)
            ? current.filter(id => id !== tableId)
            : [...current, tableId];

        if (rosterMode) {
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                next,
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            return;
        }

        const nextShiftMap = {
            ...(tablesByShiftDay[effectiveShiftId] ?? {}),
            [coverageDayCode]: next,
        };
        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: nextShiftMap,
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);
    }

    function handleCopyDayToAllDays() {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;
        const current = rosterMode
            ? tablesForRosterDay(
                  tablesByShiftDay,
                  coverageDayCode,
                  effectiveShiftId,
              )
            : (tablesByShiftDay[effectiveShiftId]?.[coverageDayCode] ?? []);

        if (rosterMode) {
            const nextMap: Record<string, string> = {
                Mon: "",
                Tue: "",
                Wed: "",
                Thu: "",
                Fri: "",
                Sat: "",
                Sun: "",
            };
            for (const day of WEEKDAYS) {
                nextMap[day] = effectiveShiftId;
            }
            form.setValue("dayShiftByDay", nextMap, {
                shouldDirty: true,
                shouldValidate: true,
            });
            form.setValue("coverageShiftId", effectiveShiftId, {
                shouldDirty: true,
            });
            let nextState = tablesByShiftDay;
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            for (const day of WEEKDAYS) {
                nextState = mirrorDayTablesToAllShifts(
                    nextState,
                    ids,
                    day,
                    current,
                );
            }
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            toast.success(
                t("copiedToAllTitle"),
                t("copiedToAllBody", {
                    count: current.length,
                    day: coverageDayCode,
                }),
            );
            return;
        }

        const nextShiftMap = { ...(tablesByShiftDay[effectiveShiftId] ?? {}) };
        for (const day of WEEKDAYS) {
            nextShiftMap[day] = [...current];
        }
        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: nextShiftMap,
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);

        toast.success(
            t("copiedToAllTitle"),
            t("copiedToAllShiftBody", {
                count: current.length,
                day: coverageDayCode,
            }),
        );
    }

    function handleClearDayTables() {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;
        if (rosterMode) {
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                [],
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            return;
        }
        const nextShiftMap = {
            ...(tablesByShiftDay[effectiveShiftId] ?? {}),
            [coverageDayCode]: [],
        };
        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: nextShiftMap,
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);
    }

    /** Replace today's selection in one shot (bulk select / clear place). */
    function setDayTableIds(nextIds: string[]) {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;

        if (rosterMode && !dayShiftByDay?.[coverageDayCode]) {
            const nextMap = {
                ...(form.getValues("dayShiftByDay") || {}),
                [coverageDayCode]: effectiveShiftId,
            };
            form.setValue("dayShiftByDay", nextMap, {
                shouldDirty: true,
                shouldValidate: true,
            });
            form.setValue("coverageShiftId", effectiveShiftId, {
                shouldDirty: true,
            });
        }

        if (rosterMode) {
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                nextIds,
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            return;
        }

        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: {
                ...(tablesByShiftDay[effectiveShiftId] ?? {}),
                [coverageDayCode]: nextIds,
            },
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);
    }

    async function selectFreeTables(
        scope: "all" | { locationId: string },
        takeOthers: boolean,
    ) {
        if (!shiftFloor) return;
        const locs =
            scope === "all"
                ? shiftFloor.locations
                : shiftFloor.locations.filter(l => l.id === scope.locationId);
        const scopedIds = new Set(
            locs.flatMap(l => l.tables.map(t => t.tableId)),
        );
        const candidates = locs.flatMap(l => l.tables);
        const taken = candidates.filter(t => {
            const ownerId = t.assignedWaiterMembershipId;
            const selected = assignedTableIds.includes(t.tableId);
            return ownerId && ownerId !== editingMembershipId && !selected;
        });
        if (taken.length > 0 && !takeOthers) {
            const ok = await askConfirm({
                title: t("takeAssignedTitle"),
                body: t("takeAssignedRangeBody", {
                    count: taken.length,
                    waiter: nameValue?.trim() || t("thisWaiter"),
                }),
                confirmLabel: t("takeThemBtn"),
                cancelLabel: t("skipTakenBtn"),
            });
            if (!ok) {
                const freeIds = candidates
                    .filter(t => {
                        const ownerId = t.assignedWaiterMembershipId;
                        const selected = assignedTableIds.includes(t.tableId);
                        return (
                            !ownerId ||
                            ownerId === editingMembershipId ||
                            selected
                        );
                    })
                    .map(t => t.tableId);
                const kept = assignedTableIds.filter(id => !scopedIds.has(id));
                setDayTableIds([...new Set([...kept, ...freeIds])]);
                return;
            }
        }
        const addIds = candidates.map(t => t.tableId);
        const kept = assignedTableIds.filter(id => !scopedIds.has(id));
        setDayTableIds([...new Set([...kept, ...addIds])]);
    }

    function clearTablesInLocation(locationId: string) {
        if (!shiftFloor) return;
        const loc = shiftFloor.locations.find(l => l.id === locationId);
        if (!loc) return;
        const remove = new Set(loc.tables.map(t => t.tableId));
        setDayTableIds(assignedTableIds.filter(id => !remove.has(id)));
    }

    async function selectByPositionRange(opts?: {
        locationId?: string;
        from?: string;
        to?: string;
    }) {
        if (!shiftFloor) return;
        const fromRaw = opts?.from ?? rangeFrom;
        const toRaw = opts?.to ?? rangeTo;
        const parsed = parsePositionRange(fromRaw, toRaw);
        if (!parsed) {
            toast.error(t("invalidPositionRange"));
            return;
        }
        const locId = opts?.locationId ?? rangeLocationId;
        const loc =
            shiftFloor.locations.find(l => l.id === locId) ??
            shiftFloor.locations[0];
        if (!loc || loc.tables.length === 0) {
            toast.error(t("noTablesInPlace"));
            return;
        }
        const slice = sliceTablesByPosition(loc.tables, parsed.from, parsed.to);
        if (slice.length === 0) {
            toast.error(t("smallerRangeError", { count: loc.tables.length }));
            return;
        }
        const scopedIds = new Set(loc.tables.map(t => t.tableId));
        const taken = slice.filter(t => {
            const ownerId = t.assignedWaiterMembershipId;
            const selected = assignedTableIds.includes(t.tableId);
            return ownerId && ownerId !== editingMembershipId && !selected;
        });
        let addIds = slice.map(t => t.tableId);
        if (taken.length > 0) {
            const ok = await askConfirm({
                title: t("takeAssignedTitle"),
                body: t("takeAssignedRangeBody", {
                    count: taken.length,
                    waiter: nameValue?.trim() || t("thisWaiter"),
                }),
                confirmLabel: t("takeThemBtn"),
                cancelLabel: t("skipTakenBtn"),
            });
            if (!ok) {
                addIds = slice
                    .filter(t => {
                        const ownerId = t.assignedWaiterMembershipId;
                        const selected = assignedTableIds.includes(t.tableId);
                        return (
                            !ownerId ||
                            ownerId === editingMembershipId ||
                            selected
                        );
                    })
                    .map(t => t.tableId);
            }
        }
        // Replace this place’s selection with exactly the range (other places unchanged).
        const keptOtherPlaces = assignedTableIds.filter(
            id => !scopedIds.has(id),
        );
        setDayTableIds([...new Set([...keptOtherPlaces, ...addIds])]);
        toast.success(
            t("rangeSelectedTitle"),
            t("rangeSelectedBody", {
                count: addIds.length,
                place: loc.name,
                from: Math.min(parsed.from, parsed.to),
                to: Math.min(
                    Math.max(parsed.from, parsed.to),
                    loc.tables.length,
                ),
            }),
        );
    }

    return {
        assignmentStats,
        confirmDialog,
        handleCopyDayToAllDays,
        selectFreeTables,
        handleClearDayTables,
        setExpandedPlaceIds,
        rangeLocationId,
        setRangeLocationId,
        rangeFrom,
        setRangeFrom,
        rangeTo,
        setRangeTo,
        selectByPositionRange,
        expandedPlaceIds,
        togglePlaceExpanded,
        clearTablesInLocation,
        placeRange,
        setPlaceRange,
        handleToggleTable,
    };
}
