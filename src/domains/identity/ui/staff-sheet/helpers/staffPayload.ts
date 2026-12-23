import {
    buildRosterDayShifts,
    buildRosterTableCoverages,
} from "@/domains/identity/domain/rosterCoverage";
import {
    dayShiftsFromForm,
    type StaffFormValues,
} from "@/lib/validators/staff";
import { WEEKDAYS } from "../helpers";
import type { useStaffForm } from "../hooks/useStaffForm";

export function resolveStaffRole(
    values: StaffFormValues,
    activeStations: ReturnType<typeof useStaffForm>["activeStations"],
) {
    let stationCode: string | undefined = undefined;
    let preparationStationId: string | undefined = undefined;
    let apiRole = values.role;

    if (values.role.startsWith("station:")) {
        const rawId = values.role.replace("station:", "");
        const stationMatch = activeStations.find(st => st.id === rawId);
        preparationStationId = stationMatch?.id;
        stationCode = stationMatch?.code || undefined;
        apiRole = "kitchen"; // Backend maps to STATION_OPERATOR
    } else if (
        ["kitchen", "barista", "cakes", "soft_drinks"].includes(values.role)
    ) {
        const stationMatch = activeStations.find(
            st =>
                st.code?.toLowerCase() === values.role.toLowerCase() ||
                st.name.toLowerCase().includes(values.role.toLowerCase()),
        );
        preparationStationId = stationMatch?.id;
        stationCode =
            stationMatch?.code ||
            (values.role === "soft_drinks"
                ? "SOFT_DRINKS"
                : values.role.toUpperCase());
        apiRole = values.role;
    }
    return { apiRole, stationCode, preparationStationId };
}
export function buildStaffSchedule(
    values: StaffFormValues,
    {
        rosterMode,
        primaryShiftId,
        tablesByShiftDay,
        shiftIds,
        usedShiftIds,
    }: Pick<
        ReturnType<typeof useStaffForm>,
        | "rosterMode"
        | "primaryShiftId"
        | "tablesByShiftDay"
        | "shiftIds"
        | "usedShiftIds"
    >,
) {
    let dayShifts = dayShiftsFromForm(values.dayShiftByDay);
    let tableCoverages: Array<{
        shiftDefinitionId: string;
        dayCode?: string;
        applyToAllDays?: boolean;
        tableIds: string[];
    }> = [];

    if (values.role === "waiter" && rosterMode) {
        dayShifts = buildRosterDayShifts(
            values.dayShiftByDay || {},
            primaryShiftId,
            WEEKDAYS,
        );
        tableCoverages = buildRosterTableCoverages(
            values.dayShiftByDay || {},
            tablesByShiftDay,
            shiftIds,
            WEEKDAYS,
        );
    } else if (values.role === "waiter" && usedShiftIds.length > 0) {
        for (const shiftId of usedShiftIds) {
            const shiftDays = WEEKDAYS.filter(
                d => values.dayShiftByDay?.[d] === shiftId,
            );
            const daysToProcess = shiftDays.length > 0 ? shiftDays : WEEKDAYS;
            const firstDayTables =
                tablesByShiftDay[shiftId]?.[daysToProcess[0]] ?? [];
            const allSame = daysToProcess.every(d => {
                const list = tablesByShiftDay[shiftId]?.[d] ?? [];
                return (
                    list.length === firstDayTables.length &&
                    list.every(id => firstDayTables.includes(id))
                );
            });

            if (allSame) {
                tableCoverages.push({
                    shiftDefinitionId: shiftId,
                    applyToAllDays: true,
                    tableIds: firstDayTables,
                });
            } else {
                for (const day of daysToProcess) {
                    tableCoverages.push({
                        shiftDefinitionId: shiftId,
                        dayCode: day,
                        tableIds: tablesByShiftDay[shiftId]?.[day] ?? [],
                    });
                }
            }
        }
    }
    return { dayShifts, tableCoverages };
}
