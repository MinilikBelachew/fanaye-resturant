import {
    buildRosterDayShifts,
    buildRosterTableCoverages,
} from "@/domains/identity/domain/rosterCoverage";
import { WEEKDAYS as DAY_ORDER } from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";

export function normalizeDayCode(
    raw: string,
): (typeof DAY_ORDER)[number] | null {
    const key = raw.trim().slice(0, 3);
    const match = DAY_ORDER.find(
        day => day.toLowerCase() === key.toLowerCase(),
    );
    return match ?? null;
}

export function buildAssignmentSchedule({
    dayShiftByDay,
    tablesByShiftDay,
    rosterMode,
    primaryShiftId,
    shiftIds,
}: {
    dayShiftByDay: Record<string, string>;
    tablesByShiftDay: Record<string, Record<string, string[]>>;
    rosterMode: boolean;
    primaryShiftId: string;
    shiftIds: string[];
}) {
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
    return { dayShifts: plannedDayShifts, tableCoverages };
}
