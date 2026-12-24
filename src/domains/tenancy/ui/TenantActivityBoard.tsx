"use client";

import DataTable from "@/components/custom/organisms/DataTable";
import { useDailyActivityColumns } from "./tenant-activity/TenantActivityDailyColumns";
import { TenantActivityFilterAndKpis } from "./tenant-activity/TenantActivityFilterAndKpis";
import {
    TenantActivityMovementsTab,
    TenantActivityTablesTab,
} from "./tenant-activity/TenantActivityTablesAndMovements";
import { useTenantActivityBoard } from "./tenant-activity/useTenantActivityBoard";

export default function TenantActivityBoard({
    fixedTenantId,
}: {
    fixedTenantId?: string;
}) {
    const a = useTenantActivityBoard(fixedTenantId);
    const dailyColumns = useDailyActivityColumns(
        a.effectiveTenantId,
        a.t,
        a.isAm,
    );

    return (
        <div className="space-y-5">
            <TenantActivityFilterAndKpis a={a} fixedTenantId={fixedTenantId} />

            {a.activeSection === "daily" ? (
                <DataTable
                    columns={dailyColumns}
                    data={a.dailyRows}
                    rowKey={row => `${row.date}-${row.branchId}`}
                    searchPlaceholder={a.t("searchDaily")}
                    searchText={row =>
                        `${row.date} ${row.tenantName} ${row.branchName} ${row.dailyCloseStatus}`
                    }
                    empty={
                        a.isLoading
                            ? a.t("loadingDaily")
                            : a.t("noDailyActivity")
                    }
                    pagination={{
                        page: a.dailyPage,
                        limit: a.dailyPageSize,
                        total: a.dailyRows.length,
                        totalPages: Math.max(
                            1,
                            Math.ceil(a.dailyRows.length / a.dailyPageSize),
                        ),
                        onPageChange: a.setDailyPage,
                    }}
                />
            ) : null}

            {a.activeSection === "tables" ? (
                <TenantActivityTablesTab a={a} />
            ) : null}

            {a.activeSection === "movements" ? (
                <TenantActivityMovementsTab a={a} />
            ) : null}
        </div>
    );
}
