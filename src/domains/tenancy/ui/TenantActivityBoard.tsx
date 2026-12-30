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
    const dailyColumns = useDailyActivityColumns(a.effectiveTenantId, a.t);

    return (
        <div className="space-y-5">
            <TenantActivityFilterAndKpis a={a} fixedTenantId={fixedTenantId} />

            {a.activeSection === "daily" ? (
                <DataTable
                    columns={dailyColumns}
                    data={a.dailyRows}
                    rowKey={row => `${row.date}-${row.branchId}`}
                    loading={a.isLoading}
                    serverSide
                    searchPlaceholder={a.t("searchDaily")}
                    searchQuery={a.dailySearch}
                    onSearchChange={q => {
                        a.setDailySearch(q);
                        a.setDailyPage(1);
                    }}
                    serverSort={a.dailySort}
                    onServerSort={next => {
                        a.setDailySort(next);
                        a.setDailyPage(1);
                    }}
                    empty={
                        a.isLoading
                            ? a.t("loadingDaily")
                            : a.t("noDailyActivity")
                    }
                    pagination={{
                        page: a.dailyPage,
                        limit: a.dailyPageSize,
                        total: a.totalDailyRows,
                        totalPages: a.totalDailyPages,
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
