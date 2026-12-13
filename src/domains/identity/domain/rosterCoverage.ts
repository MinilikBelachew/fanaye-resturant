/**
 * Roster mode still stores coverage as (shiftDefinitionId, dayCode, tables).
 * To keep tables visible all day when the active shift window flips, we mirror
 * the same table set onto every branch shift definition for each working day.
 */

/** 1-based positions in a place’s list order (not displayNumber text). */
export function sliceTablesByPosition<T>(
    orderedTables: T[],
    fromPos: number,
    toPos: number,
): T[] {
    if (orderedTables.length === 0) return [];
    let from = Math.floor(fromPos);
    let to = Math.floor(toPos);
    if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
    if (from > to) [from, to] = [to, from];
    from = Math.max(1, from);
    to = Math.min(orderedTables.length, to);
    if (from > to) return [];
    return orderedTables.slice(from - 1, to);
}

export function parsePositionRange(
    fromRaw: string,
    toRaw: string,
): { from: number; to: number } | null {
    const from = Number.parseInt(fromRaw.trim(), 10);
    const to = Number.parseInt(toRaw.trim(), 10);
    if (!Number.isFinite(from) || !Number.isFinite(to) || from < 1 || to < 1) {
        return null;
    }
    return { from, to };
}

export type RosterTableCoverage = {
    shiftDefinitionId: string;
    dayCode?: string;
    applyToAllDays?: boolean;
    tableIds: string[];
};

export function tablesForRosterDay(
    tablesByShiftDay: Record<string, Record<string, string[]>>,
    dayCode: string,
    preferredShiftId?: string,
): string[] {
    if (preferredShiftId) {
        const preferred = tablesByShiftDay[preferredShiftId]?.[dayCode];
        if (preferred && preferred.length > 0) return [...preferred];
    }
    let best: string[] = [];
    for (const dayMap of Object.values(tablesByShiftDay)) {
        const list = dayMap[dayCode] ?? [];
        if (list.length > best.length) best = list;
    }
    return [...best];
}

export function buildRosterDayShifts(
    dayShiftByDay: Record<string, string | undefined>,
    primaryShiftId: string,
    weekdays: readonly string[],
): Array<{ dayCode: string; shiftDefinitionId: string }> {
    if (!primaryShiftId) return [];
    return weekdays
        .filter(day => Boolean(dayShiftByDay[day]))
        .map(day => ({
            dayCode: day,
            shiftDefinitionId: primaryShiftId,
        }));
}

/** One coverage row per (shift × day) so mid-day shift flips keep the same tables. */
export function buildRosterTableCoverages(
    dayShiftByDay: Record<string, string | undefined>,
    tablesByShiftDay: Record<string, Record<string, string[]>>,
    shiftIds: string[],
    weekdays: readonly string[],
): RosterTableCoverage[] {
    if (shiftIds.length === 0) return [];
    const primaryId = shiftIds[0];
    const coverages: RosterTableCoverage[] = [];

    for (const day of weekdays) {
        const isOn = Boolean(dayShiftByDay[day]);
        const preferred = dayShiftByDay[day] || primaryId;
        const tableIds = isOn
            ? tablesForRosterDay(tablesByShiftDay, day, preferred)
            : [];
        for (const shiftId of shiftIds) {
            coverages.push({
                shiftDefinitionId: shiftId,
                dayCode: day,
                tableIds,
            });
        }
    }

    return coverages;
}

/** Write the same day table list into every shift bucket in local sheet state. */
export function mirrorDayTablesToAllShifts(
    tablesByShiftDay: Record<string, Record<string, string[]>>,
    shiftIds: string[],
    dayCode: string,
    tableIds: string[],
): Record<string, Record<string, string[]>> {
    const next = { ...tablesByShiftDay };
    for (const shiftId of shiftIds) {
        next[shiftId] = {
            ...(next[shiftId] ?? {}),
            [dayCode]: [...tableIds],
        };
    }
    return next;
}
