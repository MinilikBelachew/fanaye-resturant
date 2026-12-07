"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    ArrowRight,
    Boxes,
    ChefHat,
    PackageCheck,
    Send,
    Truck,
    UtensilsCrossed,
    Warehouse,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useGetInventoryNetworkStatusQuery,
    useGetStoreStationQueueQuery,
    useListInventoryBalancesQuery,
    useListInventoryLocationsQuery,
    useListInventoryUnitConversionsQuery,
    useListPurchaseHandoversQuery,
    useListSupplyRequestsQuery,
} from "@/context/services/inventoryApi";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { formatEtb, formatQty } from "@/lib/money";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default function StoreHomePage() {
    const t = useTranslations("inventory");

    const { data: networkRes, isLoading: loadingNetwork } =
        useGetInventoryNetworkStatusQuery();
    const { data: locationsRes, isLoading: loadingLocations } =
        useListInventoryLocationsQuery();

    const network = networkRes?.data;
    const locations = useMemo(
        () => locationsRes?.data ?? [],
        [locationsRes?.data],
    );

    const isNetwork = network?.mode === "NETWORK";
    const canOperateCentral = Boolean(network?.canOperateCentral);
    const isMainWarehouseStorekeeper = isNetwork && canOperateCentral;

    const mainLocation =
        locations.find(l => l.type === "MAIN_WAREHOUSE") ??
        network?.mainLocation ??
        null;
    const branchStore = locations.find(l => l.type === "BRANCH_STORE") ?? null;
    const activeLocation = isMainWarehouseStorekeeper
        ? (mainLocation ?? branchStore ?? locations[0] ?? null)
        : (branchStore ?? locations[0] ?? null);
    const locationId = activeLocation?.id;

    const stationInventoryEnabled = Boolean(
        locationsRes?.meta?.stationInventoryEnabled,
    );

    const balancesRes = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 6,
            lowStock: "true",
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId },
    );

    const summaryRes = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 1,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId },
    );

    const pendingHandoversRes = useListPurchaseHandoversQuery(
        {
            status: "PENDING",
            limit: 1,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId, pollingInterval: 15000 },
    );

    const stationQueueRes = useGetStoreStationQueueQuery(
        locationId ? { locationId } : undefined,
        {
            skip:
                isMainWarehouseStorekeeper ||
                !stationInventoryEnabled ||
                !locationId,
            pollingInterval: 15000,
        },
    );

    const branchSupplyRes = useListSupplyRequestsQuery(
        { page: 1, limit: 1, direction: "pending" },
        { skip: !isNetwork },
    );
    const conversionsRes = useListInventoryUnitConversionsQuery();
    const conversions = useMemo(
        () => conversionsRes.data?.data ?? [],
        [conversionsRes.data?.data],
    );

    const summary = summaryRes.data?.summary;
    const lowStockItems = balancesRes.data?.data ?? [];
    const pendingHandoversCount =
        pendingHandoversRes.data?.meta?.pendingCount ?? 0;
    const pendingStationRequestsCount =
        stationQueueRes.data?.data?.pendingRequests?.length ?? 0;
    const pendingBranchRequestsCount = branchSupplyRes.data?.meta?.total ?? 0;

    const headerTitle = isMainWarehouseStorekeeper
        ? activeLocation?.name || t("storeHomeTitle")
        : activeLocation?.branch?.name ||
          activeLocation?.name ||
          t("branchStoreHomeTitle");

    const headerDesc = isMainWarehouseStorekeeper
        ? t("storeHomeDescription")
        : t("branchStoreHomeDesc");

    const storeBadge = isMainWarehouseStorekeeper
        ? t("storeCardMainBadge")
        : t("storeCardBranchBadge");

    if (loadingNetwork || loadingLocations) {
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
                        <div className="flex flex-wrap items-center gap-2">
                            <PageHeader
                                title={headerTitle}
                                description={headerDesc}
                            />
                        </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-hairline bg-card px-3 py-1.5 text-[12px] font-semibold text-foreground shadow-2xs">
                        <span className="size-2 rounded-full bg-emerald-500" />
                        <Warehouse className="size-3.5 text-slate-gray" />
                        <span>{storeBadge}</span>
                    </span>
                </div>

                {/* Live KPI Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Link
                        href="/store/inventory"
                        className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-medium text-slate-gray">
                                {t("storeDashStockSkus")}
                            </span>
                            <Boxes className="size-4 text-primary" />
                        </div>
                        <p className="mt-2 text-[22px] font-bold tabular-nums text-foreground">
                            {summary?.skuCount ?? 0}
                        </p>
                        <p className="mt-1 text-[12px] text-slate-gray">
                            {t("storeDashItemValue", {
                                value: formatEtb(summary?.totalStockValue ?? 0),
                            })}
                        </p>
                    </Link>

                    <Link
                        href="/store/inventory/receiving?tab=handovers"
                        className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-medium text-slate-gray">
                                {t("tabs.handovers")}
                            </span>
                            <PackageCheck className="size-4 text-emerald-600" />
                        </div>
                        <p
                            className={cn(
                                "mt-2 text-[22px] font-bold tabular-nums",
                                pendingHandoversCount > 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-foreground",
                            )}
                        >
                            {pendingHandoversCount}
                        </p>
                        <p className="mt-1 text-[12px] text-slate-gray">
                            {t("storeDashHandoversCard")}
                        </p>
                    </Link>

                    {isMainWarehouseStorekeeper ? (
                        <Link
                            href="/store/inventory/transfers"
                            className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[12px] font-medium text-slate-gray">
                                    {t("categories.branchSupply")}
                                </span>
                                <Truck className="size-4 text-sky-600" />
                            </div>
                            <p
                                className={cn(
                                    "mt-2 text-[22px] font-bold tabular-nums",
                                    pendingBranchRequestsCount > 0
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-foreground",
                                )}
                            >
                                {pendingBranchRequestsCount}
                            </p>
                            <p className="mt-1 text-[12px] text-slate-gray">
                                {t("storeDashBranchSupplyCard")}
                            </p>
                        </Link>
                    ) : stationInventoryEnabled ? (
                        <Link
                            href="/store/inventory/receiving?tab=station-issue"
                            className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[12px] font-medium text-slate-gray">
                                    {t("tabs.stationIssue")}
                                </span>
                                <Send className="size-4 text-emerald-600" />
                            </div>
                            <p
                                className={cn(
                                    "mt-2 text-[22px] font-bold tabular-nums",
                                    pendingStationRequestsCount > 0
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-foreground",
                                )}
                            >
                                {pendingStationRequestsCount}
                            </p>
                            <p className="mt-1 text-[12px] text-slate-gray">
                                {t("storeDashStationAsksCard")}
                            </p>
                        </Link>
                    ) : (
                        <Link
                            href="/store/inventory/receiving"
                            className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[12px] font-medium text-slate-gray">
                                    {t("tabs.receive")}
                                </span>
                                <Warehouse className="size-4 text-primary" />
                            </div>
                            <p className="mt-2 text-[15px] font-semibold text-foreground">
                                {t("categories.receivingAudit")}
                            </p>
                            <p className="mt-1 text-[12px] text-slate-gray">
                                {t("storeDashReceiveCard")}
                            </p>
                        </Link>
                    )}

                    <Link
                        href="/store/inventory?lowStock=1"
                        className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-medium text-slate-gray">
                                {t("storeDashLowStock")}
                            </span>
                            <AlertTriangle
                                className={cn(
                                    "size-4",
                                    (summary?.lowStockCount ?? 0) > 0
                                        ? "text-rose-500"
                                        : "text-emerald-600",
                                )}
                            />
                        </div>
                        <p
                            className={cn(
                                "mt-2 text-[22px] font-bold tabular-nums",
                                (summary?.lowStockCount ?? 0) > 0
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-foreground",
                            )}
                        >
                            {summary?.lowStockCount ?? 0}
                        </p>
                        <p className="mt-1 text-[12px] text-slate-gray">
                            {(summary?.lowStockCount ?? 0) > 0
                                ? t("storeDashLowStockAlert")
                                : t("storeDashAllHealthy")}
                        </p>
                    </Link>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Quick Actions */}
                    <div className="space-y-3 lg:col-span-5">
                        <h2 className="text-[14px] font-semibold text-foreground">
                            {t("storeDashQuickActions")}
                        </h2>
                        <div className="space-y-2">
                            <Link
                                href="/store/inventory"
                                className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
                            >
                                <div className="flex items-center gap-3">
                                    <Boxes className="size-5 text-primary" />
                                    <div>
                                        <p className="text-[13px] font-semibold text-foreground">
                                            {t("categories.stockItems")}
                                        </p>
                                        <p className="text-[12px] text-slate-gray">
                                            {t("categoryHints.stockItems")}
                                        </p>
                                    </div>
                                </div>
                                <ArrowRight className="size-4 text-slate-gray" />
                            </Link>

                            <Link
                                href="/store/inventory/receiving"
                                className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
                            >
                                <div className="flex items-center gap-3">
                                    <PackageCheck className="size-5 text-emerald-600" />
                                    <div>
                                        <p className="text-[13px] font-semibold text-foreground">
                                            {t("categories.receivingAudit")}
                                        </p>
                                        <p className="text-[12px] text-slate-gray">
                                            {t("storeDashReceiveCard")}
                                        </p>
                                    </div>
                                </div>
                                <ArrowRight className="size-4 text-slate-gray" />
                            </Link>

                            <Link
                                href="/store/inventory/materials"
                                className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
                            >
                                <div className="flex items-center gap-3">
                                    <UtensilsCrossed className="size-5 text-amber-600" />
                                    <div>
                                        <p className="text-[13px] font-semibold text-foreground">
                                            {t("storeDashMaterialsCard")}
                                        </p>
                                        <p className="text-[12px] text-slate-gray">
                                            {t("storeCardBranchHint")}
                                        </p>
                                    </div>
                                </div>
                                <ArrowRight className="size-4 text-slate-gray" />
                            </Link>

                            {isMainWarehouseStorekeeper ? (
                                <Link
                                    href="/store/inventory/prep"
                                    className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
                                >
                                    <div className="flex items-center gap-3">
                                        <ChefHat className="size-5 text-emerald-600" />
                                        <div>
                                            <p className="text-[13px] font-semibold text-foreground">
                                                {t("categories.centralPrep")}
                                            </p>
                                            <p className="text-[12px] text-slate-gray">
                                                {t("storeDashCentralPrepCard")}
                                            </p>
                                        </div>
                                    </div>
                                    <ArrowRight className="size-4 text-slate-gray" />
                                </Link>
                            ) : isNetwork ? (
                                <Link
                                    href="/store/inventory/transfers"
                                    className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
                                >
                                    <div className="flex items-center gap-3">
                                        <Truck className="size-5 text-sky-600" />
                                        <div>
                                            <p className="text-[13px] font-semibold text-foreground">
                                                {t("categories.branchSupply")}
                                            </p>
                                            <p className="text-[12px] text-slate-gray">
                                                {t("requestSupplyHint")}
                                            </p>
                                        </div>
                                    </div>
                                    <ArrowRight className="size-4 text-slate-gray" />
                                </Link>
                            ) : null}
                        </div>
                    </div>

                    {/* Low Stock Watchlist */}
                    <div className="space-y-3 lg:col-span-7">
                        <div className="flex items-center justify-between">
                            <h2 className="text-[14px] font-semibold text-foreground">
                                {t("storeDashLowStockList")}
                            </h2>
                            <Link
                                href="/store/inventory"
                                className="text-[12px] font-medium text-primary hover:underline"
                            >
                                {t("tabs.stock")}
                            </Link>
                        </div>

                        {lowStockItems.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-[13px] text-slate-gray">
                                {t("storeDashNoLowStock")}
                            </div>
                        ) : (
                            <div className="divide-y divide-hairline rounded-2xl border border-hairline bg-card">
                                {lowStockItems.map(item => (
                                    <div
                                        key={item.ingredientId}
                                        className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-foreground">
                                                {item.name}
                                            </p>
                                            <p className="text-[11px] text-slate-gray">
                                                {t("colPar")}:{" "}
                                                {formatQty(item.parLevel)}{" "}
                                                {item.unit}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[12px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                                            {formatStockWithConversion(
                                                item.onHandQty,
                                                item.unit,
                                                conversions,
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </DashboardFrame>
    );
}
