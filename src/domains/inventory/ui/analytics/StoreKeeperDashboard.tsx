"use client";

import {
    AlertTriangle,
    Boxes,
    PackageCheck,
    Send,
    Truck,
    Warehouse,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import InventoryAnalyticsRangePicker from "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker";
import { formatEtb, formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";
import { StoreKeeperBottomGrid } from "./storekeeper-dashboard/StoreKeeperBottomGrid";
import { StoreKeeperChartsSection } from "./storekeeper-dashboard/StoreKeeperChartsSection";
import { KpiCard } from "./storekeeper-dashboard/storeKeeperTypes";
import { useStoreKeeperDashboard } from "./storekeeper-dashboard/useStoreKeeperDashboard";

export default function StoreKeeperDashboard() {
    const dash = useStoreKeeperDashboard();
    const { t } = dash;

    if (dash.loadingNetwork || dash.loadingLocations) {
        return (
            <DashboardFrame>
                <div className="flex items-center justify-center py-20">
                    <RestorchSpinner className="size-7" />
                </div>
            </DashboardFrame>
        );
    }

    return (
        <DashboardFrame>
            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <PageHeader
                            title={dash.headerTitle}
                            description={dash.headerDesc}
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 self-start">
                        <InventoryAnalyticsRangePicker
                            value={dash.rangeState}
                            onChange={dash.setRangeState}
                            presets={["week", "month"]}
                            accent="ink"
                        />
                        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1.5 text-[12px] font-semibold text-foreground shadow-2xs">
                            <span className="size-2 rounded-full bg-emerald-500" />
                            <Warehouse className="size-3.5 text-slate-gray" />
                            <span>{dash.storeBadge}</span>
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        href="/store/inventory"
                        label={t("storeDashStockSkus")}
                        value={dash.summary?.skuCount ?? 0}
                        sub={
                            dash.showMoney
                                ? t("storeDashItemValue", {
                                      value: formatEtb(
                                          dash.summary?.totalStockValue ?? 0,
                                      ),
                                  })
                                : t("storeDashStockSkus")
                        }
                        icon={<Boxes className="size-4 text-primary" />}
                    />

                    <KpiCard
                        href="/store/inventory/receiving?tab=handovers"
                        label={t("tabs.handovers")}
                        value={dash.pendingHandoversCount}
                        sub={t("storeDashHandoversCard")}
                        icon={
                            <PackageCheck className="size-4 text-emerald-600" />
                        }
                        valueClassName={
                            dash.pendingHandoversCount > 0
                                ? "text-amber-600 dark:text-amber-400"
                                : undefined
                        }
                    />

                    {dash.isMainWarehouseStorekeeper ? (
                        <KpiCard
                            href="/store/inventory/transfers"
                            label={t("categories.branchSupply")}
                            value={dash.pendingBranchRequestsCount}
                            sub={t("storeDashBranchSupplyCard")}
                            icon={<Truck className="size-4 text-sky-600" />}
                            valueClassName={
                                dash.pendingBranchRequestsCount > 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : undefined
                            }
                        />
                    ) : dash.stationInventoryEnabled ? (
                        <KpiCard
                            href="/store/inventory/receiving?tab=station-issue"
                            label={t("tabs.stationIssue")}
                            value={dash.pendingStationRequestsCount}
                            sub={t("storeDashStationAsksCard")}
                            icon={<Send className="size-4 text-emerald-600" />}
                            valueClassName={
                                dash.pendingStationRequestsCount > 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : undefined
                            }
                        />
                    ) : (
                        <KpiCard
                            href="/store/inventory/receiving"
                            label={t("tabs.receive")}
                            value={formatQty(dash.periodReceived ?? 0)}
                            sub={t("storeDashReceiveCard")}
                            icon={<Warehouse className="size-4 text-primary" />}
                        />
                    )}

                    <KpiCard
                        href="/store/inventory?lowStock=1"
                        label={t("storeDashLowStock")}
                        value={dash.summary?.lowStockCount ?? 0}
                        sub={
                            (dash.summary?.lowStockCount ?? 0) > 0
                                ? t("storeDashLowStockAlert")
                                : t("storeDashAllHealthy")
                        }
                        icon={
                            <AlertTriangle
                                className={cn(
                                    "size-4",
                                    (dash.summary?.lowStockCount ?? 0) > 0
                                        ? "text-rose-500"
                                        : "text-emerald-600",
                                )}
                            />
                        }
                        valueClassName={
                            (dash.summary?.lowStockCount ?? 0) > 0
                                ? "text-rose-600 dark:text-rose-400"
                                : undefined
                        }
                    />
                </div>

                <StoreKeeperChartsSection
                    isMainWarehouseStorekeeper={dash.isMainWarehouseStorekeeper}
                    analyticsLoading={dash.analyticsLoading}
                    periodReceived={dash.periodReceived}
                    periodUsedOrSent={dash.periodUsedOrSent}
                    periodWaste={dash.periodWaste}
                    movementChartData={dash.movementChartData}
                    hasMovement={dash.hasMovement}
                    health={dash.health}
                    healthChartData={dash.healthChartData}
                    healthBalancesLoading={dash.healthBalancesLoading}
                />

                <StoreKeeperBottomGrid
                    isMainWarehouseStorekeeper={dash.isMainWarehouseStorekeeper}
                    isNetwork={dash.isNetwork}
                    activityRows={dash.activityRows}
                    lowStockItems={dash.lowStockItems}
                    conversions={dash.conversions}
                />
            </div>
        </DashboardFrame>
    );
}
