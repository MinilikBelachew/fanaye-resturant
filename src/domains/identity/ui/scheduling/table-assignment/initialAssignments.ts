import type {
    AdminShiftDefinition,
    AdminStaffMember,
} from "@/domains/identity/domain/staffApi";
import { tablesForRosterDay } from "@/domains/identity/domain/rosterCoverage";
import { normalizeDayCode } from "./assignmentSchedule";
import {
    WEEKDAYS as DAY_ORDER,
    localWeekdayCode,
} from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";

export function initialAssignments(
    waiter: Pick<
        AdminStaffMember,
        "dayShifts" | "workingDays" | "shiftCoverages"
    >,
    shifts: readonly Pick<AdminShiftDefinition, "id">[],
    rosterMode: boolean,
) {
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
    let tablesByShiftDay = nextTables;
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
            if (tables.length > 0 || nextDayShift[day])
                nextDayShift[day] = primary;
        }
        tablesByShiftDay = collapsed;
    }
    // Land on today; manager can tap another day anytime.
    const todayCode = localWeekdayCode();
    const fallbackDay = DAY_ORDER.find(d => Boolean(nextDayShift[d])) ?? "Mon";
    const shiftId = rosterMode
        ? shifts[0]?.id || ""
        : nextDayShift[todayCode] ||
          nextDayShift[fallbackDay] ||
          shifts[0]?.id ||
          "";
    return {
        dayShiftByDay: nextDayShift,
        tablesByShiftDay,
        todayCode,
        shiftId,
    };
}
