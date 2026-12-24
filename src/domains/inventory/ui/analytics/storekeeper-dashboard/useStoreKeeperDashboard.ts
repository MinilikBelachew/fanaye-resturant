"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useGetBranchAnalyticsQuery,
    useGetCentralAnalyticsQuery,
    useGetInventoryNetworkStatusQuery,
    useGetStoreStationQueueQuery,
    useListInventoryBalancesQuery,
    useListInventoryLocationsQuery,
    useListInventoryUnitConversionsQuery,
    useListPurchaseHandoversQuery,
    useListSupplyRequestsQuery,
} from "@/context/services/inventoryApi";
import { useCanSeeInventoryMoney } from "@/domains/inventory/application/inventoryMoneyVisibility";
import {
    toAnalyticsQuery,
    type AnalyticsRangeState,
} from "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import type { ActivityRow, MovementRow } from "./storeKeeperTypes";

export function useStoreKeeperDashboard() {
    const t = useTranslations("inventory");
    const showMoney = useCanSeeInventoryMoney();
    const [rangeState, setRangeState] = useState<AnalyticsRangeState>({
        preset: "week",
    });
    const analyticsQuery = useMemo(
        () => toAnalyticsQuery(rangeState),
        [rangeState],
    );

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

    const polling = usePollingOptions("inventory");
    const livePolling = usePollingOptions("live");
    const balancesRes = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 8,
            lowStock: "true",
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId, ...polling },
    );

    const healthBalancesRes = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 300,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId, ...polling },
    );

    const pendingHandoversRes = useListPurchaseHandoversQuery(
        {
            status: "PENDING",
            limit: 6,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId, ...livePolling },
    );

    const stationQueueRes = useGetStoreStationQueueQuery(
        locationId ? { locationId } : undefined,
        {
            skip:
                isMainWarehouseStorekeeper ||
                !stationInventoryEnabled ||
                !locationId,
            ...livePolling,
        },
    );

    const branchSupplyRes = useListSupplyRequestsQuery(
        { page: 1, limit: 6, direction: "pending" },
        { skip: !isNetwork || !isMainWarehouseStorekeeper, ...livePolling },
    );

    const branchAnalyticsRes = useGetBranchAnalyticsQuery(analyticsQuery, {
        skip: isMainWarehouseStorekeeper,
    });
    const centralAnalyticsRes = useGetCentralAnalyticsQuery(analyticsQuery, {
        skip: !isMainWarehouseStorekeeper,
    });

    const conversionsRes = useListInventoryUnitConversionsQuery();
    const conversions = useMemo(
        () => conversionsRes.data?.data ?? [],
        [conversionsRes.data?.data],
    );

    const summary = healthBalancesRes.data?.summary;
    const lowStockItems = balancesRes.data?.data ?? [];
    const pendingHandovers = useMemo(
        () => pendingHandoversRes.data?.data ?? [],
        [pendingHandoversRes.data?.data],
    );
    const pendingHandoversCount =
        pendingHandoversRes.data?.meta?.pendingCount ?? pendingHandovers.length;
    const pendingStationRequests = useMemo(
        () => stationQueueRes.data?.data?.pendingRequests ?? [],
        [stationQueueRes.data?.data?.pendingRequests],
    );
    const pendingStationRequestsCount = pendingStationRequests.length;
    const pendingBranchRequests = useMemo(
        () => branchSupplyRes.data?.data ?? [],
        [branchSupplyRes.data?.data],
    );
    const pendingBranchRequestsCount =
        branchSupplyRes.data?.meta?.total ?? pendingBranchRequests.length;

    const health = useMemo(() => {
        const rows = healthBalancesRes.data?.data ?? [];
        let ok = 0;
        let low = 0;
        let out = 0;
        for (const row of rows) {
            if (row.onHandQty <= 0) out += 1;
            else if (row.isLowStock) low += 1;
            else ok += 1;
        }
        const skuCount = summary?.skuCount ?? rows.length;
        const lowStockCount = summary?.lowStockCount ?? low + out;
        if (rows.length === 0 && skuCount > 0) {
            return {
                ok: Math.max(0, skuCount - lowStockCount),
                low: lowStockCount,
                out: 0,
                total: skuCount,
            };
        }
        return { ok, low, out, total: ok + low + out };
    }, [
        healthBalancesRes.data?.data,
        summary?.skuCount,
        summary?.lowStockCount,
    ]);

    const healthChartData = useMemo(
        () =>
            [
                { key: "ok", name: t("storeDashHealthOk"), value: health.ok },
                {
                    key: "low",
                    name: t("storeDashHealthLow"),
                    value: health.low,
                },
                {
                    key: "out",
                    name: t("storeDashHealthOut"),
                    value: health.out,
                },
            ].filter(d => d.value > 0),
        [health.ok, health.low, health.out, t],
    );

    const branchTrend = useMemo(
        () => branchAnalyticsRes.data?.data?.trend ?? [],
        [branchAnalyticsRes.data?.data?.trend],
    );
    const centralTrend = useMemo(
        () => centralAnalyticsRes.data?.data?.trend ?? [],
        [centralAnalyticsRes.data?.data?.trend],
    );
    const analyticsSummary = isMainWarehouseStorekeeper
        ? centralAnalyticsRes.data?.data?.summary
        : branchAnalyticsRes.data?.data?.summary;
    const analyticsLoading = isMainWarehouseStorekeeper
        ? centralAnalyticsRes.isLoading
        : branchAnalyticsRes.isLoading;

    const movementChartData = useMemo((): MovementRow[] => {
        if (isMainWarehouseStorekeeper) {
            return centralTrend.map(d => {
                const date = new Date(`${d.date}T12:00:00`);
                return {
                    label: date.toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                    }),
                    received: d.received,
                    sent: d.sent,
                };
            });
        }
        return branchTrend.map(d => {
            const date = new Date(`${d.date}T12:00:00`);
            return {
                label: date.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                }),
                received: d.received,
                used: d.used,
                waste: d.waste,
            };
        });
    }, [branchTrend, centralTrend, isMainWarehouseStorekeeper]);

    const hasMovement = movementChartData.some(row =>
        Object.entries(row).some(
            ([k, v]) => k !== "label" && typeof v === "number" && v > 0,
        ),
    );

    const activityRows = useMemo<ActivityRow[]>(() => {
        const rows: ActivityRow[] = [];

        if (isMainWarehouseStorekeeper) {
            for (const req of pendingBranchRequests.slice(0, 6)) {
                const from =
                    req.fromLocation?.branch?.name ??
                    req.fromLocation?.name ??
                    "—";
                const lines = req.lines?.length ?? 0;
                rows.push({
                    id: `supply-${req.id}`,
                    kind: "branch",
                    title: from,
                    meta: t("storeDashLinesCount", { count: lines }),
                    status: req.status,
                    when: req.submittedAt ?? req.createdAt,
                    href: "/store/inventory/transfers",
                });
            }
        } else {
            for (const h of pendingHandovers.slice(0, 4)) {
                rows.push({
                    id: `ho-${h.id}`,
                    kind: "handover",
                    title:
                        h.vendor?.name ||
                        h.purchasedBy?.name ||
                        t("tabs.handovers"),
                    meta: t("storeDashLinesCount", {
                        count: h.lines?.length ?? 0,
                    }),
                    status: h.status,
                    when: h.createdAt,
                    href: "/store/inventory/receiving?tab=handovers",
                });
            }
            for (const req of pendingStationRequests.slice(0, 4)) {
                const from =
                    req.fromLocation?.name ??
                    req.toLocation?.name ??
                    t("tabs.stationIssue");
                rows.push({
                    id: `st-${req.id}`,
                    kind: "station",
                    title: from,
                    meta: t("storeDashLinesCount", {
                        count: req.lines?.length ?? 0,
                    }),
                    status: req.status,
                    when: req.submittedAt ?? req.createdAt,
                    href: "/store/inventory/receiving?tab=station-issue",
                });
            }
        }

        return rows.sort(
            (a, b) => new Date(b.when).getTime() - new Date(a.when).getTime(),
        );
    }, [
        isMainWarehouseStorekeeper,
        pendingBranchRequests,
        pendingHandovers,
        pendingStationRequests,
        t,
    ]);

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

    const periodReceived =
        isMainWarehouseStorekeeper && analyticsSummary
            ? (analyticsSummary as { receivedQty?: number }).receivedQty
            : (analyticsSummary as { incomingCount?: number } | undefined)
                  ?.incomingCount;
    const periodUsedOrSent = isMainWarehouseStorekeeper
        ? (analyticsSummary as { sentQty?: number } | undefined)?.sentQty
        : (analyticsSummary as { usedQty?: number } | undefined)?.usedQty;
    const periodWaste =
        (analyticsSummary as { wasteQty?: number } | undefined)?.wasteQty ?? 0;

    return {
        t,
        showMoney,
        rangeState,
        setRangeState,
        loadingNetwork,
        loadingLocations,
        isNetwork,
        isMainWarehouseStorekeeper,
        stationInventoryEnabled,
        headerTitle,
        headerDesc,
        storeBadge,
        summary,
        pendingHandoversCount,
        pendingStationRequestsCount,
        pendingBranchRequestsCount,
        periodReceived,
        periodUsedOrSent,
        periodWaste,
        analyticsLoading,
        movementChartData,
        hasMovement,
        health,
        healthChartData,
        healthBalancesLoading: healthBalancesRes.isLoading,
        activityRows,
        lowStockItems,
        conversions,
    };
}
