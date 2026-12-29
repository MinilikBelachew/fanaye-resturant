"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FileDown, Radio, RefreshCw } from "lucide-react";
import DashboardReportPdfModal from "./dashboard-export/DashboardReportPdfModal";
import {
    HourlySalesChart,
    PaymentChannelsBreakdown,
    PaymentMixTrendChart,
    PrepDurationBucketsChart,
    RevenueVsCollectionsChart,
    StationThroughputChart,
    TopDishesLeaderboard,
    WeeklyCashMovementChart,
} from "@/components/custom/organisms/Charts";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import {
    FloorSnapshotTable,
    RecentAuditTable,
    WaiterPerformanceTable,
} from "@/domains/reporting/ui/ManagerDashboardTables";
import { cn } from "@/lib/utils";
import { ManagerActNowPanel } from "./manager-dashboard/ManagerActNowPanel";
import {
    ManagerHoverTooltip,
    ManagerInspectModal,
} from "./manager-dashboard/ManagerDashboardOverlays";
import {
    ManagerKpiSections,
    ManagerPeriodControls,
} from "./manager-dashboard/ManagerKpiSections";
import { useManagerDashboard } from "./manager-dashboard/useManagerDashboard";

export default function ManagerDashboardView() {
    const d = useManagerDashboard();
    const tExport = useTranslations("dashboardExport");
    const [exportOpen, setExportOpen] = useState(false);

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={d.tNav("house")}
                    title={`${d.tRoles("manager")} ${d.tTopBar("dashboard")}`}
                    description={
                        d.dash
                            ? d.tManager("periodRange", {
                                  branch: d.dash.branchName,
                                  label:
                                      d.dash.periodLabel ?? d.dash.businessDate,
                              })
                            : d.tManager("liveDescription")
                    }
                />
                <div className="flex items-center gap-2 self-start">
                    <button
                        type="button"
                        onClick={() => setExportOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-card px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand"
                    >
                        <FileDown className="size-3.5" />
                        {tExport("exportBtn")}
                    </button>
                    <div
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border border-hairline px-2.5 py-1 text-[11px] font-medium text-slate-gray",
                            d.isFetching && "opacity-80",
                        )}
                    >
                        <Radio
                            className={cn(
                                "size-3",
                                d.error ? "text-red-500" : "text-emerald-500",
                            )}
                        />
                        {d.error
                            ? d.tManager("offline")
                            : d.tManager("autoUpdating")}
                        {d.isFetching ? (
                            <RefreshCw className="size-3 animate-spin" />
                        ) : null}
                    </div>
                </div>
            </div>

            <ManagerPeriodControls
                period={d.period}
                fromDate={d.fromDate}
                toDate={d.toDate}
                customPickerOpen={d.customPickerOpen}
                periodLabel={d.periodLabel}
                applyLabel={d.tManager("applyRange")}
                onSelectPeriod={d.handleSelectPeriod}
                onDismissPicker={() => d.setCustomPickerOpen(false)}
                onApplyCustomRange={d.handleApplyCustomRange}
                onClearCustomRange={d.handleClearCustomRange}
            />

            {d.error && (
                <div className="rounded-[16px] border border-destructive-border bg-destructive-soft p-4 text-xs text-destructive">
                    {d.tManager("loadError")}
                </div>
            )}

            <ManagerKpiSections
                isLoading={d.dataLoading}
                isToday={d.isToday}
                kpis={d.kpis}
                collectionsTrend={d.collectionsTrend}
                collectionsTrendLabel={d.collectionsTrendLabel}
                tManager={d.translateManager}
            />

            <div className="grid gap-4 lg:grid-cols-12">
                <div className="min-w-0 lg:col-span-8">
                    <RevenueVsCollectionsChart data={d.dash?.salesTrend} />
                </div>
                <ManagerActNowPanel
                    branchName={d.dash?.branchName}
                    hasLivePressure={d.hasLivePressure}
                    statusItems={d.statusItems}
                    actNow={d.dash?.actNow}
                    tManager={d.translateManager}
                    onInspect={d.setInspectItem}
                    onShowTooltip={d.showTooltipAtElement}
                    onClearTooltip={d.clearTooltip}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                {d.isToday ? (
                    <HourlySalesChart
                        data={d.dash?.hourlySales ?? []}
                        timezone={d.dash?.timezone}
                    />
                ) : (
                    <PaymentMixTrendChart
                        data={d.dash?.paymentMixTrend ?? []}
                    />
                )}
                <StationThroughputChart
                    data={d.dash?.stationThroughput ?? []}
                />
            </div>

            {d.isToday ? (
                <PaymentMixTrendChart data={d.dash?.paymentMixTrend ?? []} />
            ) : null}

            <div className="grid gap-4 lg:grid-cols-2">
                <PrepDurationBucketsChart
                    stations={d.dash?.stationPrepAvg ?? []}
                    avgSpeed={d.kpis?.avgPrepTimeFormatted}
                />
                <WeeklyCashMovementChart
                    movement={d.dash?.weeklyCashMovement}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <PaymentChannelsBreakdown channels={d.dash?.paymentChannels} />
                <TopDishesLeaderboard dishes={d.dash?.topDishes} />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                <WaiterPerformanceTable
                    rows={d.dash?.waiterPerformance ?? []}
                />
                <FloorSnapshotTable tables={d.floor?.data ?? []} />
            </div>

            <RecentAuditTable events={d.audit?.data ?? []} />

            {/* Unified Floating Detail Tooltip */}
            <ManagerHoverTooltip hoverTooltip={d.hoverTooltip} />

            {/* Unified Act Now Inspection Modal — above period filters (z-55) + calendar popover (z-70) */}
            <ManagerInspectModal
                inspectItem={d.inspectItem}
                tManager={d.translateManager}
                onClose={() => d.setInspectItem(null)}
            />

            <DashboardReportPdfModal
                open={exportOpen}
                onClose={() => setExportOpen(false)}
                audience="manager"
                period={d.period}
                fromDate={d.fromDate || undefined}
                toDate={d.toDate || undefined}
                scope="branch"
            />
        </DashboardFrame>
    );
}
