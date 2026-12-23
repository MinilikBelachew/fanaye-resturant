import type { AdminStaffMember } from "@/domains/identity/domain/staffApi";

export function formatMemberShiftCoverages(
    shiftCoverages: AdminStaffMember["shiftCoverages"],
    roleCode: string,
    stationName?: string | null,
    labels?: {
        cashRegister?: string;
        noTablesAssigned?: string;
        stationDuty?: string;
        scheduledShift?: string;
    },
) {
    const map = new Map<
        string,
        {
            shiftDefinitionId: string;
            shiftName: string;
            startLocalTime: string;
            endLocalTime: string;
            byDay: Map<string, string[]>;
            allTables: Set<string>;
        }
    >();

    for (const cov of shiftCoverages) {
        if (!map.has(cov.shiftDefinitionId)) {
            map.set(cov.shiftDefinitionId, {
                shiftDefinitionId: cov.shiftDefinitionId,
                shiftName: cov.shiftName,
                startLocalTime: cov.startLocalTime,
                endLocalTime: cov.endLocalTime,
                byDay: new Map(),
                allTables: new Set(),
            });
        }
        const item = map.get(cov.shiftDefinitionId)!;
        const day = cov.dayCode || "Mon";
        const tableNames = cov.tables.map(
            tbl => tbl.displayNumber || tbl.displayName,
        );
        item.byDay.set(day, tableNames);
        tableNames.forEach(t => item.allTables.add(t));
    }

    return Array.from(map.values()).map(item => {
        const days = Array.from(item.byDay.keys());
        const firstTables =
            days.length > 0 ? (item.byDay.get(days[0]) ?? []).join(", ") : "";
        const allSame = days.every(
            d => (item.byDay.get(d) ?? []).join(", ") === firstTables,
        );

        let tablesSummary = "";
        if (item.allTables.size === 0) {
            if (roleCode === "CASHIER") {
                tablesSummary = labels?.cashRegister || "Cash Register";
            } else if (roleCode === "STATION_OPERATOR" || stationName) {
                tablesSummary = stationName
                    ? `${stationName} Station`
                    : labels?.stationDuty || "Station Duty";
            } else if (roleCode === "WAITER") {
                tablesSummary =
                    labels?.noTablesAssigned || "No tables assigned";
            } else {
                tablesSummary = labels?.scheduledShift || "Scheduled shift";
            }
        } else if (allSame) {
            tablesSummary = firstTables;
        } else {
            tablesSummary = days
                .filter(d => (item.byDay.get(d) ?? []).length > 0)
                .map(d => `${d}: ${(item.byDay.get(d) ?? []).join(", ")}`)
                .join(" · ");
        }

        return {
            key: item.shiftDefinitionId,
            shiftName: item.shiftName,
            startLocalTime: item.startLocalTime.slice(0, 5),
            endLocalTime: item.endLocalTime.slice(0, 5),
            tablesSummary,
        };
    });
}
