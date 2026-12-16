"use client";

import { useMemo, useState, type ReactNode } from "react";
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
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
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
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import InventoryAnalyticsRangePicker, {
    toAnalyticsQuery,
    type AnalyticsRangeState,
} from "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker";
import { formatEtb, formatQty } from "@/lib/money";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const HEALTH_COLORS = {
    ok: "#10b981",
    low: "#f59e0b",
    out: "#f43f5e",
};

function KpiCard({
    href,
    label,
    value,
    sub,
    icon,
    valueClassName,
}: {
    href: string;
    label: string;
    value: string | number;
    sub: string;
    icon: ReactNode;
    valueClassName?: string;
}) {
    return (
        <Link
            href={href}
            className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
        >
            <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-slate-gray">
                    {label}
                </span>
                {icon}
            </div>
            <p
                className={cn(
                    "mt-2 text-[26px] font-bold tabular-nums tracking-tight text-foreground",
                    valueClassName,
                )}
            >
                {value}
            </p>
            <p className="mt-1 text-[12px] text-slate-gray">{sub}</p>
        </Link>
    );
}

function ActionRow({
    href,
    icon,
    title,
    hint,
}: {
    href: string;
    icon: ReactNode;
    title: string;
    hint: string;
}) {
    return (
        <Link
            href={href}
            className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
        >
            <div className="flex items-center gap-3">
                {icon}
                <div>
                    <p className="text-[13px] font-semibold text-foreground">
                        {title}
                    </p>
                    <p className="text-[12px] text-slate-gray">{hint}</p>
                </div>
            </div>
            <ArrowRight className="size-4 text-slate-gray" />
        </Link>
    );
}

function statusTone(status: string) {
    const s = status.toUpperCase();
    if (s === "PENDING" || s === "SUBMITTED") {
        return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    }
    if (s === "REJECTED") {
        return "bg-rose-500/10 text-rose-700 dark:text-rose-400";
    }
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
}

export default function StoreKeeperDashboard() {
    const t = useTranslations("inventory");
    const pollMs = useRealtimePollMs(15_000);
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

    const balancesRes = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 8,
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

    const healthBalancesRes = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 300,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId },
    );

    const pendingHandoversRes = useListPurchaseHandoversQuery(
        {
            status: "PENDING",
            limit: 6,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !locationId, pollingInterval: pollMs },
    );

    const stationQueueRes = useGetStoreStationQueueQuery(
        locationId ? { locationId } : undefined,
        {
            skip:
                isMainWarehouseStorekeeper ||
                !stationInventoryEnabled ||
                !locationId,
            pollingInterval: pollMs,
        },
    );

    const branchSupplyRes = useListSupplyRequestsQuery(
        { page: 1, limit: 6, direction: "pending" },
        { skip: !isNetwork || !isMainWarehouseStorekeeper },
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

    const summary = summaryRes.data?.summary;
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
        // Prefer summary totals when available so pie matches KPIs.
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

    type MovementRow = {
        label: string;
        received: number;
        sent?: number;
        used?: number;
        waste?: number;
    };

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

    type ActivityRow = {
        id: string;
        kind: "handover" | "station" | "branch";
        title: string;
        meta: string;
        status: string;
        when: string;
        href: string;
    };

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

    if (loadingNetwork || loadingLocations) {
        return (
            <DashboardFrame>
                <div className="flex items-center justify-center py-20">
                    <RestorchSpinner className="size-7" />
                </div>
            </DashboardFrame>
        );
    }

    const periodReceived =
        isMainWarehouseStorekeeper && analyticsSummary
            ? (analyticsSummary as { receivedQty?: number }).receivedQty
            : (analyticsSummary as { incomingCount?: number } | undefined)
                  ?.incomingCount;
    const periodUsedOrSent = isMainWarehouseStorekeeper
        ? (analyticsSummary as { sentQty?: number } | undefined)?.sentQty
        : (analyticsSummary as { usedQty?: number } | undefined)?.usedQty;

    return (
        <DashboardFrame>
            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <PageHeader
                            title={headerTitle}
                            description={headerDesc}
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 self-start">
                        <InventoryAnalyticsRangePicker
                            value={rangeState}
                            onChange={setRangeState}
                            presets={["week", "month"]}
                            accent="ink"
                        />
                        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1.5 text-[12px] font-semibold text-foreground shadow-2xs">
                            <span className="size-2 rounded-full bg-emerald-500" />
                            <Warehouse className="size-3.5 text-slate-gray" />
                            <span>{storeBadge}</span>
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        href="/store/inventory"
                        label={t("storeDashStockSkus")}
                        value={summary?.skuCount ?? 0}
                        sub={
                            showMoney
                                ? t("storeDashItemValue", {
                                      value: formatEtb(
                                          summary?.totalStockValue ?? 0,
                                      ),
                                  })
                                : t("storeDashStockSkus")
                        }
                        icon={<Boxes className="size-4 text-primary" />}
                    />

                    <KpiCard
                        href="/store/inventory/receiving?tab=handovers"
                        label={t("tabs.handovers")}
                        value={pendingHandoversCount}
                        sub={t("storeDashHandoversCard")}
                        icon={
                            <PackageCheck className="size-4 text-emerald-600" />
                        }
                        valueClassName={
                            pendingHandoversCount > 0
                                ? "text-amber-600 dark:text-amber-400"
                                : undefined
                        }
                    />

                    {isMainWarehouseStorekeeper ? (
                        <KpiCard
                            href="/store/inventory/transfers"
                            label={t("categories.branchSupply")}
                            value={pendingBranchRequestsCount}
                            sub={t("storeDashBranchSupplyCard")}
                            icon={<Truck className="size-4 text-sky-600" />}
                            valueClassName={
                                pendingBranchRequestsCount > 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : undefined
                            }
                        />
                    ) : stationInventoryEnabled ? (
                        <KpiCard
                            href="/store/inventory/receiving?tab=station-issue"
                            label={t("tabs.stationIssue")}
                            value={pendingStationRequestsCount}
                            sub={t("storeDashStationAsksCard")}
                            icon={<Send className="size-4 text-emerald-600" />}
                            valueClassName={
                                pendingStationRequestsCount > 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : undefined
                            }
                        />
                    ) : (
                        <KpiCard
                            href="/store/inventory/receiving"
                            label={t("tabs.receive")}
                            value={formatQty(periodReceived ?? 0)}
                            sub={t("storeDashReceiveCard")}
                            icon={<Warehouse className="size-4 text-primary" />}
                        />
                    )}

                    <KpiCard
                        href="/store/inventory?lowStock=1"
                        label={t("storeDashLowStock")}
                        value={summary?.lowStockCount ?? 0}
                        sub={
                            (summary?.lowStockCount ?? 0) > 0
                                ? t("storeDashLowStockAlert")
                                : t("storeDashAllHealthy")
                        }
                        icon={
                            <AlertTriangle
                                className={cn(
                                    "size-4",
                                    (summary?.lowStockCount ?? 0) > 0
                                        ? "text-rose-500"
                                        : "text-emerald-600",
                                )}
                            />
                        }
                        valueClassName={
                            (summary?.lowStockCount ?? 0) > 0
                                ? "text-rose-600 dark:text-rose-400"
                                : undefined
                        }
                    />
                </div>

                {/* Secondary qty KPIs from analytics */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                        <p className="text-[11px] font-medium text-slate-gray">
                            {isMainWarehouseStorekeeper
                                ? t("storeDashReceivedPeriod")
                                : t("storeDashIncomingPeriod")}
                        </p>
                        <p className="mt-1 text-[18px] font-bold tabular-nums text-foreground">
                            {analyticsLoading
                                ? "—"
                                : formatQty(periodReceived ?? 0)}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                        <p className="text-[11px] font-medium text-slate-gray">
                            {isMainWarehouseStorekeeper
                                ? t("storeDashSentPeriod")
                                : t("storeDashUsedPeriod")}
                        </p>
                        <p className="mt-1 text-[18px] font-bold tabular-nums text-foreground">
                            {analyticsLoading
                                ? "—"
                                : formatQty(periodUsedOrSent ?? 0)}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                        <p className="text-[11px] font-medium text-slate-gray">
                            {t("analyticsWaste")}
                        </p>
                        <p className="mt-1 text-[18px] font-bold tabular-nums text-foreground">
                            {analyticsLoading
                                ? "—"
                                : formatQty(
                                      (
                                          analyticsSummary as
                                              | { wasteQty?: number }
                                              | undefined
                                      )?.wasteQty ?? 0,
                                  )}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                        <p className="text-[11px] font-medium text-slate-gray">
                            {t("storeDashHealthOut")}
                        </p>
                        <p
                            className={cn(
                                "mt-1 text-[18px] font-bold tabular-nums",
                                health.out > 0
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-foreground",
                            )}
                        >
                            {health.out}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                    <section className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs sm:p-5 md:col-span-7 lg:col-span-8">
                        <div className="mb-4">
                            <h3 className="text-[15px] font-semibold text-foreground">
                                {t("storeDashMovementTitle")}
                            </h3>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {t("storeDashMovementHint")}
                            </p>
                        </div>
                        <div className="h-[280px] w-full">
                            {analyticsLoading ? (
                                <div className="flex h-full items-center justify-center">
                                    <RestorchSpinner className="size-5" />
                                </div>
                            ) : !hasMovement ? (
                                <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                                    {t("storeDashChartEmpty")}
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={movementChartData}
                                        margin={{
                                            top: 8,
                                            right: 8,
                                            left: -8,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="hsl(var(--border))"
                                            opacity={0.6}
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: "currentColor",
                                                fontSize: 11,
                                                opacity: 0.55,
                                            }}
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: "currentColor",
                                                fontSize: 11,
                                                opacity: 0.55,
                                            }}
                                            tickFormatter={v =>
                                                Number(v) >= 1000
                                                    ? `${Math.round(Number(v) / 1000)}k`
                                                    : String(v)
                                            }
                                        />
                                        <Tooltip
                                            formatter={value =>
                                                formatQty(Number(value ?? 0))
                                            }
                                            contentStyle={{
                                                backgroundColor:
                                                    "hsl(var(--card))",
                                                borderRadius: "12px",
                                                border: "1px solid hsl(var(--border))",
                                                fontSize: "12px",
                                            }}
                                        />
                                        <Legend
                                            wrapperStyle={{
                                                fontSize: 12,
                                                paddingTop: 8,
                                            }}
                                        />
                                        {isMainWarehouseStorekeeper ? (
                                            <>
                                                <Bar
                                                    dataKey="received"
                                                    name={t(
                                                        "analyticsReceived",
                                                    )}
                                                    fill="#0d9488"
                                                    radius={[4, 4, 0, 0]}
                                                    maxBarSize={28}
                                                />
                                                <Bar
                                                    dataKey="sent"
                                                    name={t(
                                                        "storeDashSentPeriod",
                                                    )}
                                                    fill="#0284c7"
                                                    radius={[4, 4, 0, 0]}
                                                    maxBarSize={28}
                                                />
                                            </>
                                        ) : (
                                            <>
                                                <Bar
                                                    dataKey="received"
                                                    name={t(
                                                        "analyticsReceived",
                                                    )}
                                                    fill="#0d9488"
                                                    radius={[4, 4, 0, 0]}
                                                    maxBarSize={22}
                                                />
                                                <Bar
                                                    dataKey="used"
                                                    name={t("analyticsUsed")}
                                                    fill="#e85d04"
                                                    radius={[4, 4, 0, 0]}
                                                    maxBarSize={22}
                                                />
                                                <Bar
                                                    dataKey="waste"
                                                    name={t("analyticsWaste")}
                                                    fill="#e11d48"
                                                    radius={[4, 4, 0, 0]}
                                                    maxBarSize={22}
                                                />
                                            </>
                                        )}
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </section>

                    <section className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs sm:p-5 md:col-span-5 lg:col-span-4">
                        <div className="mb-2">
                            <h3 className="text-[15px] font-semibold text-foreground">
                                {t("storeDashHealthTitle")}
                            </h3>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {t("storeDashHealthHint")}
                            </p>
                        </div>
                        <div className="relative mx-auto h-[200px] w-full max-w-[220px]">
                            {healthBalancesRes.isLoading ? (
                                <div className="flex h-full items-center justify-center">
                                    <RestorchSpinner className="size-5" />
                                </div>
                            ) : health.total === 0 ? (
                                <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                                    {t("emptyStock")}
                                </div>
                            ) : (
                                <>
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
                                        <PieChart>
                                            <Pie
                                                data={healthChartData}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius={58}
                                                outerRadius={78}
                                                paddingAngle={3}
                                                strokeWidth={0}
                                            >
                                                {healthChartData.map(entry => (
                                                    <Cell
                                                        key={entry.key}
                                                        fill={
                                                            HEALTH_COLORS[
                                                                entry.key as keyof typeof HEALTH_COLORS
                                                            ]
                                                        }
                                                    />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                formatter={value =>
                                                    String(value ?? "")
                                                }
                                                contentStyle={{
                                                    backgroundColor:
                                                        "hsl(var(--card))",
                                                    borderRadius: "12px",
                                                    border: "1px solid hsl(var(--border))",
                                                    fontSize: "12px",
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-[22px] font-bold tabular-nums text-foreground">
                                            {health.total}
                                        </span>
                                        <span className="text-[11px] text-slate-gray">
                                            {t("moneySkuCount")}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="mt-2 flex flex-wrap justify-center gap-3 text-[12px]">
                            <span className="inline-flex items-center gap-1.5 text-slate-gray">
                                <span
                                    className="size-2 rounded-full"
                                    style={{
                                        backgroundColor: HEALTH_COLORS.ok,
                                    }}
                                />
                                {t("storeDashHealthOk")} · {health.ok}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-slate-gray">
                                <span
                                    className="size-2 rounded-full"
                                    style={{
                                        backgroundColor: HEALTH_COLORS.low,
                                    }}
                                />
                                {t("storeDashHealthLow")} · {health.low}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-slate-gray">
                                <span
                                    className="size-2 rounded-full"
                                    style={{
                                        backgroundColor: HEALTH_COLORS.out,
                                    }}
                                />
                                {t("storeDashHealthOut")} · {health.out}
                            </span>
                        </div>
                    </section>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-4">
                        <h2 className="text-[14px] font-semibold text-foreground">
                            {t("storeDashQuickActions")}
                        </h2>
                        <div className="space-y-2">
                            <ActionRow
                                href="/store/inventory"
                                icon={<Boxes className="size-5 text-primary" />}
                                title={t("categories.stockItems")}
                                hint={t("categoryHints.stockItems")}
                            />
                            <ActionRow
                                href="/store/inventory/receiving"
                                icon={
                                    <PackageCheck className="size-5 text-emerald-600" />
                                }
                                title={t("categories.receivingAudit")}
                                hint={t("storeDashReceiveCard")}
                            />
                            <ActionRow
                                href="/store/inventory/materials"
                                icon={
                                    <UtensilsCrossed className="size-5 text-amber-600" />
                                }
                                title={t("storeDashMaterialsCard")}
                                hint={t("storeCardBranchHint")}
                            />
                            {isMainWarehouseStorekeeper ? (
                                <ActionRow
                                    href="/store/inventory/prep"
                                    icon={
                                        <ChefHat className="size-5 text-emerald-600" />
                                    }
                                    title={t("categories.centralPrep")}
                                    hint={t("storeDashCentralPrepCard")}
                                />
                            ) : isNetwork ? (
                                <ActionRow
                                    href="/store/inventory/transfers"
                                    icon={
                                        <Truck className="size-5 text-sky-600" />
                                    }
                                    title={t("categories.branchSupply")}
                                    hint={t("requestSupplyHint")}
                                />
                            ) : null}
                        </div>
                    </div>

                    <div className="space-y-3 lg:col-span-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-[14px] font-semibold text-foreground">
                                {t("storeDashActivityTitle")}
                            </h2>
                            <Link
                                href={
                                    isMainWarehouseStorekeeper
                                        ? "/store/inventory/transfers"
                                        : "/store/inventory/receiving"
                                }
                                className="text-[12px] font-medium text-primary hover:underline"
                            >
                                {t("storeDashViewAll")}
                            </Link>
                        </div>
                        {activityRows.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-[13px] text-slate-gray">
                                {t("storeDashActivityEmpty")}
                            </div>
                        ) : (
                            <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
                                <div className="hidden grid-cols-[1.4fr_0.8fr_0.7fr_0.9fr] gap-2 border-b border-hairline px-4 py-2 text-[11px] font-medium uppercase tracking-wide text-slate-gray sm:grid">
                                    <span>{t("colName")}</span>
                                    <span>{t("colType")}</span>
                                    <span>{t("colStatus")}</span>
                                    <span>{t("colWhen")}</span>
                                </div>
                                <ul className="divide-y divide-hairline">
                                    {activityRows.map(row => (
                                        <li key={row.id}>
                                            <Link
                                                href={row.href}
                                                className="grid grid-cols-1 gap-1 px-4 py-3 transition-colors hover:bg-surface-ivory sm:grid-cols-[1.4fr_0.8fr_0.7fr_0.9fr] sm:items-center sm:gap-2"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate text-[13px] font-medium text-foreground">
                                                        {row.title}
                                                    </p>
                                                    <p className="text-[11px] text-slate-gray">
                                                        {row.meta}
                                                    </p>
                                                </div>
                                                <span className="text-[12px] text-slate-gray">
                                                    {row.kind === "handover"
                                                        ? t("tabs.handovers")
                                                        : row.kind === "station"
                                                          ? t(
                                                                "tabs.stationIssue",
                                                            )
                                                          : t(
                                                                "categories.branchSupply",
                                                            )}
                                                </span>
                                                <span
                                                    className={cn(
                                                        "inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                                        statusTone(row.status),
                                                    )}
                                                >
                                                    {row.status}
                                                </span>
                                                <span className="text-[12px] tabular-nums text-slate-gray">
                                                    {new Date(
                                                        row.when,
                                                    ).toLocaleDateString(
                                                        undefined,
                                                        {
                                                            month: "short",
                                                            day: "numeric",
                                                        },
                                                    )}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    <div className="space-y-3 lg:col-span-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-[14px] font-semibold text-foreground">
                                {t("storeDashLowStockList")}
                            </h2>
                            <Link
                                href="/store/inventory?lowStock=1"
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
