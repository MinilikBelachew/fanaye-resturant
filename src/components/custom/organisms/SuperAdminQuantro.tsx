"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ComposedChart,
    LabelList,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    ArrowUpRight,
    Building2,
    ChartNoAxesCombined,
    CircleDollarSign,
    MapPin,
    MoreVertical,
    Percent,
    ShoppingBag,
    Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
    BranchSalesItem,
    CityDistributionItem,
    DailyNetworkPoint,
    PaymentMixItem,
    PlatformAuditEvent,
    TenantFleetItem,
} from "@/context/services/superAdminApi";

const GOLD = "#f0b429";

function compactAxisValue(value: number, money: boolean) {
    if (!money) return String(Math.round(value));
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) {
        return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
    }
    return String(Math.round(value));
}

function sparklinePath(points: number[]) {
    if (points.length < 2) return "";
    const max = Math.max(...points, 1);
    const min = Math.min(...points, 0);
    const span = Math.max(max - min, 1);
    return points
        .map((value, index) => {
            const x = (index / (points.length - 1)) * 100;
            const y = 28 - ((value - min) / span) * 22;
            return `${index === 0 ? "M" : "L"}${x},${y}`;
        })
        .join(" ");
}

export function seriesTrend(points: number[]) {
    if (points.length < 2) return null;
    const last = points[points.length - 1] ?? 0;
    const prev = points[points.length - 2] ?? 0;
    if (prev === 0) {
        return {
            value: last > 0 ? "+100%" : "0%",
            up: last >= prev,
        };
    }
    const pct = ((last - prev) / prev) * 100;
    return {
        value: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
        up: pct >= 0,
    };
}

export function QuantroKpiCard({
    label,
    value,
    trend,
    trendLabel,
    points,
    icon,
    dark = false,
}: {
    label: string;
    value: string;
    trend?: string | null;
    trendLabel?: string;
    points: number[];
    icon: ReactNode;
    dark?: boolean;
}) {
    const path = sparklinePath(points);
    const down = Boolean(trend?.startsWith("-"));

    return (
        <div
            className={cn(
                "relative overflow-hidden rounded-[18px] border p-4 sm:p-5",
                dark
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-[#ececec] bg-white text-neutral-950",
            )}
        >
            <div className="flex items-start justify-between">
                <span
                    className={cn(
                        "flex size-8 items-center justify-center rounded-lg",
                        dark
                            ? "bg-white/10 text-[#f0b429]"
                            : "bg-[#f6f6f6] text-neutral-700",
                    )}
                >
                    {icon}
                </span>
                <MoreVertical
                    className={cn(
                        "size-4",
                        dark ? "text-white/40" : "text-neutral-300",
                    )}
                />
            </div>
            <p
                className={cn(
                    "mt-4 text-[12px] font-medium",
                    dark ? "text-white/70" : "text-neutral-500",
                )}
            >
                {label}
            </p>
            <div className="mt-1 flex items-end justify-between gap-3">
                <div className="min-w-0">
                    <p className="truncate text-[26px] font-semibold tracking-tight tabular-nums sm:text-[28px]">
                        {value}
                    </p>
                    {trend ? (
                        <p
                            className={cn(
                                "mt-1.5 text-[11px] font-medium",
                                down
                                    ? dark
                                        ? "text-rose-300"
                                        : "text-rose-500"
                                    : dark
                                      ? "text-emerald-300"
                                      : "text-emerald-600",
                            )}
                        >
                            {down ? "↓" : "↑"} {trend}
                            {trendLabel ? ` ${trendLabel}` : ""}
                        </p>
                    ) : trendLabel ? (
                        <p
                            className={cn(
                                "mt-1.5 text-[11px]",
                                dark ? "text-white/55" : "text-neutral-400",
                            )}
                        >
                            {trendLabel}
                        </p>
                    ) : null}
                </div>
                {path ? (
                    <svg
                        className="h-10 w-[4.75rem] shrink-0 overflow-visible"
                        viewBox="0 0 100 32"
                        fill="none"
                    >
                        <path
                            d={path}
                            stroke={GOLD}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                ) : null}
            </div>
        </div>
    );
}

export function QuantroRevenueOverview({
    data = [],
    subtitle,
    badge,
}: {
    data?: DailyNetworkPoint[];
    subtitle?: string;
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const [mode, setMode] = useState<"revenue" | "orders">("revenue");
    const chartData = useMemo(
        () =>
            data.map(point => ({
                period: point.period,
                value: mode === "revenue" ? point.gmv : point.orders,
            })),
        [data, mode],
    );
    const periodTotal = useMemo(
        () => chartData.reduce((sum, point) => sum + point.value, 0),
        [chartData],
    );
    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <ChartNoAxesCombined className="size-4" />
                    </span>
                    <div>
                        <h3 className="text-[16px] font-semibold text-neutral-950">
                            {t("charts.dailyOverviewTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-neutral-400">
                            {subtitle ?? t("charts.dailyOverviewSubtitle")}
                        </p>
                        <p className="mt-2 text-[22px] font-semibold tracking-tight tabular-nums text-neutral-950">
                            {mode === "revenue"
                                ? formatEtb(periodTotal)
                                : t("charts.ordersCount", {
                                      count: periodTotal,
                                  })}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-full bg-[#f4f4f5] p-0.5">
                        <button
                            type="button"
                            onClick={() => setMode("revenue")}
                            className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-medium",
                                mode === "revenue"
                                    ? "bg-neutral-950 text-white"
                                    : "text-neutral-500",
                            )}
                        >
                            {t("charts.toggleRevenue")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("orders")}
                            className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-medium",
                                mode === "orders"
                                    ? "bg-neutral-950 text-white"
                                    : "text-neutral-500",
                            )}
                        >
                            {t("charts.seriesOrders")}
                        </button>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge ?? t("today")}
                    </span>
                </div>
            </div>

            <div className="mt-3 h-[280px] w-full overflow-visible">
                {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                            data={chartData}
                            margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
                        >
                            <defs>
                                <linearGradient
                                    id="quantroGold"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor={GOLD}
                                        stopOpacity="0.35"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor={GOLD}
                                        stopOpacity="0.02"
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#f1f1f1"
                            />
                            <XAxis
                                dataKey="period"
                                tickLine={false}
                                axisLine={false}
                                minTickGap={18}
                                interval="preserveStartEnd"
                                padding={{ left: 8, right: 8 }}
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                width={42}
                                allowDecimals={mode === "revenue"}
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                                tickFormatter={value =>
                                    compactAxisValue(
                                        Number(value ?? 0),
                                        mode === "revenue",
                                    )
                                }
                            />
                            <Tooltip
                                cursor={{
                                    stroke: GOLD,
                                    strokeDasharray: "4 4",
                                }}
                                content={({ active, payload, label }) => {
                                    if (!active || !payload?.length) {
                                        return null;
                                    }
                                    const value = Number(
                                        payload[0]?.value ?? 0,
                                    );
                                    return (
                                        <div className="rounded-xl bg-neutral-950 px-3 py-2 shadow-lg">
                                            <p className="text-[11px] text-white/55">
                                                {label}
                                            </p>
                                            <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#f0b429]">
                                                {mode === "revenue"
                                                    ? formatEtb(value)
                                                    : t("charts.ordersCount", {
                                                          count: value,
                                                      })}
                                            </p>
                                        </div>
                                    );
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke={GOLD}
                                strokeWidth={2.6}
                                fill="url(#quantroGold)"
                                activeDot={{
                                    r: 5,
                                    fill: GOLD,
                                    stroke: "#ffffff",
                                    strokeWidth: 2,
                                }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
        </section>
    );
}

export function QuantroDonutCard({
    paymentMix = [],
    period = "today",
    badge,
}: {
    paymentMix?: PaymentMixItem[];
    period?: "today" | "week" | "custom";
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const slices = paymentMix.map(item => ({
        id: item.id,
        name: item.name,
        value: item.amountValue,
        share: item.sharePercentage,
        color: item.color,
    }));
    const total = slices.reduce((sum, slice) => sum + slice.value, 0);

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <Percent className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="text-[16px] font-semibold text-neutral-950">
                            {t("charts.paymentMixTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-neutral-400">
                            {t("charts.paymentMixSubtitle")}
                        </p>
                    </div>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                    {badge ??
                        (period === "week"
                            ? t("dashboard.periodWeek")
                            : period === "custom"
                              ? t("dashboard.periodCustom")
                              : t("today"))}
                </span>
            </div>

            {slices.length === 0 ? (
                <p className="mt-16 text-center text-[13px] text-neutral-400">
                    {t("charts.paymentMixEmpty")}
                </p>
            ) : (
                <div className="mt-4 flex flex-1 flex-col items-center gap-4 sm:flex-row sm:items-center">
                    <div className="relative h-[210px] w-full max-w-[220px] shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={slices}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={62}
                                    outerRadius={88}
                                    paddingAngle={2}
                                    stroke="none"
                                >
                                    {slices.map(slice => (
                                        <Cell
                                            key={slice.id}
                                            fill={slice.color}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={value =>
                                        formatEtb(Number(value ?? 0))
                                    }
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <p className="text-[15px] font-semibold tabular-nums text-neutral-950">
                                {formatEtb(total)}
                            </p>
                            <p className="text-[11px] text-neutral-400">
                                {t("charts.totalSales")}
                            </p>
                        </div>
                    </div>
                    <div className="w-full min-w-0 space-y-2.5">
                        {slices.map(slice => (
                            <div
                                key={slice.id}
                                className="flex items-center justify-between gap-3 text-[12px]"
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <span
                                        className="size-2.5 shrink-0 rounded-full"
                                        style={{ backgroundColor: slice.color }}
                                    />
                                    <span className="truncate text-neutral-600">
                                        {slice.name}
                                    </span>
                                </div>
                                <span className="shrink-0 font-semibold tabular-nums text-neutral-950">
                                    {slice.share}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}

export function QuantroTopRestaurants({
    tenants = [],
}: {
    tenants?: TenantFleetItem[];
}) {
    const t = useTranslations("superAdmin");
    const rows = [...tenants]
        .sort((a, b) => b.gmvTodayValue - a.gmvTodayValue)
        .slice(0, 5);

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <Building2 className="size-4" />
                    </span>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.topTenantsTitle")}
                    </h3>
                </div>
                <Link
                    href="/super-admin/tenants"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-500 hover:text-neutral-950"
                >
                    {t("charts.viewAll")}
                    <ArrowUpRight className="size-3.5" />
                </Link>
            </div>
            <div className="mt-4 overflow-x-auto">
                {rows.length === 0 ? (
                    <p className="py-10 text-center text-[13px] text-neutral-400">
                        {t("charts.topTenantsEmpty")}
                    </p>
                ) : (
                    <table className="w-full text-left text-[12px]">
                        <thead className="text-[11px] text-neutral-400">
                            <tr>
                                <th className="pb-2 font-medium">
                                    {t("dashboard.tableRestaurant")}
                                </th>
                                <th className="pb-2 font-medium">
                                    {t("charts.colBranches")}
                                </th>
                                <th className="pb-2 font-medium">
                                    {t("dashboard.tableTodayGmv")}
                                </th>
                                <th className="pb-2 text-right font-medium">
                                    {t("dashboard.tableActiveTables")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(tenant => (
                                <tr
                                    key={tenant.id}
                                    className="border-t border-[#f3f3f3]"
                                >
                                    <td className="py-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="flex size-7 items-center justify-center rounded-full bg-[#f4f4f5] text-[10px] font-semibold text-neutral-600">
                                                {tenant.name
                                                    .slice(0, 2)
                                                    .toUpperCase()}
                                            </span>
                                            <span className="font-medium text-neutral-950">
                                                {tenant.name}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="py-2.5 tabular-nums text-neutral-600">
                                        {tenant.branchCount}
                                    </td>
                                    <td className="py-2.5 font-medium tabular-nums text-neutral-950">
                                        {tenant.gmvTodayFormatted}
                                    </td>
                                    <td className="py-2.5 text-right tabular-nums text-emerald-600">
                                        {tenant.activeTablesCount}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}

export function QuantroRecentActivity({
    events = [],
}: {
    events?: PlatformAuditEvent[];
}) {
    const t = useTranslations("superAdmin");

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <ShoppingBag className="size-4" />
                    </span>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.recentActivityTitle")}
                    </h3>
                </div>
                <Link
                    href="/super-admin/audit"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-500 hover:text-neutral-950"
                >
                    {t("charts.viewAll")}
                    <ArrowUpRight className="size-3.5" />
                </Link>
            </div>
            <div className="mt-4 space-y-3">
                {events.length === 0 ? (
                    <p className="py-10 text-center text-[13px] text-neutral-400">
                        {t("charts.auditStreamEmpty")}
                    </p>
                ) : (
                    events.slice(0, 5).map(event => (
                        <div
                            key={event.id}
                            className="flex items-center justify-between gap-3"
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f4f4f5] text-[10px] font-semibold text-neutral-600">
                                    {event.entityName.slice(0, 2).toUpperCase()}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-medium text-neutral-950">
                                        {event.entityName}
                                    </p>
                                    <p className="truncate text-[11px] text-neutral-400">
                                        {event.action}
                                    </p>
                                </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                {new Date(event.occurredAt).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" },
                                )}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </section>
    );
}

export function QuantroCityCard({
    cities = [],
}: {
    cities?: CityDistributionItem[];
}) {
    const t = useTranslations("superAdmin");
    const top = [...cities].sort((a, b) => b.branchCount - a.branchCount)[0];
    const total = cities.reduce((sum, city) => sum + city.branchCount, 0);

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <MapPin className="size-4" />
                    </span>
                    <div>
                        <h3 className="text-[16px] font-semibold text-neutral-950">
                            {t("charts.cityTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-neutral-400">
                            {t("charts.citySubtitle")}
                        </p>
                    </div>
                </div>
            </div>
            <div className="relative mt-4 flex min-h-[180px] flex-1 items-center justify-center overflow-hidden rounded-[16px] bg-[#f7f7f8]">
                <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:14px_14px]" />
                {top ? (
                    <div className="relative rounded-xl bg-neutral-950 px-3 py-2 text-white shadow-lg">
                        <p className="text-[12px] font-semibold">{top.city}</p>
                        <p className="text-[11px] text-white/70">
                            {t("dashboard.branchCount", {
                                count: top.branchCount,
                            })}
                        </p>
                    </div>
                ) : (
                    <p className="relative text-[13px] text-neutral-400">
                        {t("charts.cityEmpty")}
                    </p>
                )}
            </div>
            <div className="mt-3 space-y-2">
                {cities.map(city => (
                    <div
                        key={city.city}
                        className="flex items-center justify-between text-[12px]"
                    >
                        <span className="text-neutral-600">{city.city}</span>
                        <span className="font-semibold tabular-nums text-neutral-950">
                            {city.branchCount} · {city.percentage}%
                        </span>
                    </div>
                ))}
                {cities.length > 0 ? (
                    <p className="pt-1 text-[11px] text-neutral-400">
                        {t("charts.totalBranches", { count: total })}
                    </p>
                ) : null}
            </div>
        </section>
    );
}

function cashAmount(point: DailyNetworkPoint) {
    if (typeof point.cash === "number") return point.cash;
    return Math.max(0, point.gmv - point.digital);
}

export function QuantroCollectionsTrend({
    data = [],
    badge,
}: {
    data?: DailyNetworkPoint[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const chartData = data.map(point => ({
        period: point.period,
        cash: cashAmount(point),
        digital: point.digital,
    }));
    const cashTotal = chartData.reduce((sum, point) => sum + point.cash, 0);
    const digitalTotal = chartData.reduce(
        (sum, point) => sum + point.digital,
        0,
    );
    const collected = cashTotal + digitalTotal;
    const digitalShare =
        collected > 0 ? ((digitalTotal / collected) * 100).toFixed(1) : "0.0";
    const peak = chartData.reduce(
        (best, point) =>
            point.cash + point.digital > best.cash + best.digital
                ? point
                : best,
        chartData[0] ?? { period: "—", cash: 0, digital: 0 },
    );
    const peakCollected = peak.cash + peak.digital;

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.collectionsTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {t("charts.collectionsSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-[#f0b429]" />
                    {t("charts.seriesCash")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-[#046645]" />
                    {t("charts.seriesDigital")}
                </span>
            </div>
            <div className="mt-3 grid flex-1 gap-4 lg:grid-cols-[1fr_132px]">
                <div className="h-[250px] w-full">
                    {chartData.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-[13px] text-neutral-400">
                            {t("charts.dailyOverviewEmpty")}
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={chartData}
                                margin={{
                                    top: 8,
                                    right: 4,
                                    left: 0,
                                    bottom: 0,
                                }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#f1f1f1"
                                />
                                <XAxis
                                    dataKey="period"
                                    tickLine={false}
                                    axisLine={false}
                                    minTickGap={chartData.length > 10 ? 18 : 12}
                                    interval={
                                        chartData.length > 10
                                            ? "preserveStartEnd"
                                            : 0
                                    }
                                    tick={{ fill: "#a3a3a3", fontSize: 11 }}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    width={40}
                                    tick={{ fill: "#a3a3a3", fontSize: 11 }}
                                    tickFormatter={value =>
                                        compactAxisValue(
                                            Number(value ?? 0),
                                            true,
                                        )
                                    }
                                />
                                <Tooltip
                                    formatter={(value, name) => [
                                        formatEtb(Number(value ?? 0)),
                                        name === "cash"
                                            ? t("charts.seriesCash")
                                            : t("charts.seriesDigital"),
                                    ]}
                                    contentStyle={{
                                        backgroundColor: "#171717",
                                        border: "none",
                                        borderRadius: "10px",
                                        color: "#ffffff",
                                        fontSize: "12px",
                                    }}
                                />
                                <Bar
                                    dataKey="cash"
                                    stackId="collections"
                                    fill="#f0b429"
                                    radius={[0, 0, 0, 0]}
                                />
                                <Bar
                                    dataKey="digital"
                                    stackId="collections"
                                    fill="#046645"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
                <div className="flex flex-col justify-center gap-3 rounded-[14px] bg-[#fafafa] p-3">
                    <div>
                        <p className="text-[11px] text-neutral-400">
                            {t("charts.collectedTotal")}
                        </p>
                        <p className="text-[15px] font-semibold tabular-nums text-neutral-950">
                            {formatEtb(collected)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-neutral-400">
                            {t("charts.digitalShare")}
                        </p>
                        <p className="text-[15px] font-semibold tabular-nums text-neutral-950">
                            {digitalShare}%
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-neutral-400">
                            {t("charts.peakPeriod")}
                        </p>
                        <p className="text-[15px] font-semibold tabular-nums text-neutral-950">
                            {peak.period}
                        </p>
                        <p className="text-[11px] tabular-nums text-neutral-500">
                            {formatEtb(peakCollected)}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function QuantroChannelBars({
    paymentMix = [],
    badge,
}: {
    paymentMix?: PaymentMixItem[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const chartData = paymentMix.map(item => ({
        name: item.name,
        share: item.sharePercentage,
        amount: item.amountValue,
        color: item.color,
    }));

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.channelBarsTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {t("charts.channelBarsSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-4 h-[280px] w-full">
                {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.paymentMixEmpty")}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={chartData}
                            margin={{ top: 24, right: 4, left: 0, bottom: 8 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#f1f1f1"
                            />
                            <XAxis
                                dataKey="name"
                                tickLine={false}
                                axisLine={false}
                                interval={0}
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                width={36}
                                domain={[0, 100]}
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                                tickFormatter={value => `${value}%`}
                            />
                            <Tooltip
                                formatter={(value, _name, item) => [
                                    `${value}% · ${formatEtb(Number(item?.payload?.amount ?? 0))}`,
                                    t("charts.channelShare"),
                                ]}
                                contentStyle={{
                                    backgroundColor: "#171717",
                                    border: "none",
                                    borderRadius: "10px",
                                    color: "#ffffff",
                                    fontSize: "12px",
                                }}
                            />
                            <Bar
                                dataKey="share"
                                radius={[8, 8, 0, 0]}
                                maxBarSize={48}
                            >
                                {chartData.map(item => (
                                    <Cell key={item.name} fill={item.color} />
                                ))}
                                <LabelList
                                    dataKey="share"
                                    position="top"
                                    formatter={value => `${value}%`}
                                    style={{
                                        fill: "#525252",
                                        fontSize: 11,
                                        fontWeight: 600,
                                    }}
                                />
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>
        </section>
    );
}

export function QuantroSalesVolumeCombo({
    data = [],
    badge,
}: {
    data?: DailyNetworkPoint[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const chartData = data.map(point => ({
        period: point.period,
        gmv: point.gmv,
        orders: point.orders,
    }));
    const gmvTotal = chartData.reduce((sum, point) => sum + point.gmv, 0);
    const orderTotal = chartData.reduce((sum, point) => sum + point.orders, 0);

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.comboTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {t("charts.comboSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                <p className="text-[22px] font-semibold tabular-nums text-neutral-950">
                    {formatEtb(gmvTotal)}
                </p>
                <p className="text-[13px] font-medium tabular-nums text-neutral-500">
                    {t("charts.ordersCount", { count: orderTotal })}
                </p>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-neutral-500">
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-[#f0b429]" />
                    {t("charts.seriesGmv")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-4 rounded-full bg-[#7d93a8]" />
                    {t("charts.seriesOrders")}
                </span>
            </div>
            <div className="mt-3 h-[240px] w-full">
                {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                            data={chartData}
                            margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#f1f1f1"
                            />
                            <XAxis
                                dataKey="period"
                                tickLine={false}
                                axisLine={false}
                                minTickGap={chartData.length > 10 ? 18 : 8}
                                interval={
                                    chartData.length > 10
                                        ? "preserveStartEnd"
                                        : 0
                                }
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                            />
                            <YAxis
                                yAxisId="gmv"
                                tickLine={false}
                                axisLine={false}
                                width={40}
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                                tickFormatter={value =>
                                    compactAxisValue(Number(value ?? 0), true)
                                }
                            />
                            <YAxis
                                yAxisId="orders"
                                orientation="right"
                                tickLine={false}
                                axisLine={false}
                                width={28}
                                allowDecimals={false}
                                tick={{ fill: "#a3a3a3", fontSize: 11 }}
                            />
                            <Tooltip
                                formatter={(value, name) =>
                                    name === "orders"
                                        ? [
                                              t("charts.ordersCount", {
                                                  count: Number(value ?? 0),
                                              }),
                                              t("charts.seriesOrders"),
                                          ]
                                        : [
                                              formatEtb(Number(value ?? 0)),
                                              t("charts.seriesGmv"),
                                          ]
                                }
                                contentStyle={{
                                    backgroundColor: "#171717",
                                    border: "none",
                                    borderRadius: "10px",
                                    color: "#ffffff",
                                    fontSize: "12px",
                                }}
                            />
                            <Bar
                                yAxisId="gmv"
                                dataKey="gmv"
                                fill="#f0b429"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={28}
                            />
                            <Line
                                yAxisId="orders"
                                type="monotone"
                                dataKey="orders"
                                stroke="#7d93a8"
                                strokeWidth={2.5}
                                dot={false}
                                activeDot={{
                                    r: 5,
                                    fill: "#7d93a8",
                                    stroke: "#ffffff",
                                    strokeWidth: 2,
                                }}
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                )}
            </div>
        </section>
    );
}

const TOP_SALES_COLORS = [
    "#f0b429",
    "#046645",
    "#42b4e6",
    "#e85d04",
    "#7c6cf0",
    "#ef6f91",
    "#5b8c5a",
];

export function QuantroTopTenantSales({
    tenants = [],
    branchSales = [],
    badge,
}: {
    tenants?: TenantFleetItem[];
    branchSales?: BranchSalesItem[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const useBranches = branchSales.length > 0;
    const source = useBranches
        ? branchSales.map(branch => ({
              id: branch.id,
              name:
                  branch.tenantName && branch.tenantName !== branch.name
                      ? `${branch.tenantName} · ${branch.name}`
                      : branch.name,
              amount: branch.gmvValue,
          }))
        : tenants.map(tenant => ({
              id: tenant.id,
              name: tenant.name,
              amount: tenant.gmvTodayValue,
          }));
    const ranked = [...source]
        .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))
        .slice(0, 7);
    const networkTotal = source.reduce((sum, item) => sum + item.amount, 0);
    const leader = ranked[0]?.amount ?? 0;
    const rows = ranked.map((item, index) => ({
        ...item,
        share:
            networkTotal > 0
                ? Math.round((item.amount / networkTotal) * 100)
                : 0,
        width: leader > 0 ? Math.max((item.amount / leader) * 100, 4) : 4,
        color: TOP_SALES_COLORS[index] ?? "#a3a3a3",
    }));

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.topTenantSalesTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {useBranches
                            ? t("charts.topBranchSalesSubtitle")
                            : t("charts.topTenantSalesSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-4 flex-1">
                {rows.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.topTenantsEmpty")}
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {rows.map((item, index) => (
                            <div key={item.id}>
                                <div className="mb-1 flex items-center justify-between gap-3 text-[12px]">
                                    <span className="truncate text-neutral-600">
                                        {index + 1}. {item.name}
                                    </span>
                                    <span className="shrink-0 font-semibold tabular-nums text-neutral-950">
                                        {formatEtb(item.amount)} · {item.share}%
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-[#f4f4f5]">
                                    <div
                                        className="h-full rounded-full"
                                        style={{
                                            width: `${item.width}%`,
                                            backgroundColor: item.color,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export function QuantroTicketWave({
    data = [],
    badge,
}: {
    data?: DailyNetworkPoint[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const chartData = data.map(point => ({
        period: point.period,
        ticket: point.orders > 0 ? Math.round(point.gmv / point.orders) : 0,
    }));
    const gmvTotal = data.reduce((sum, point) => sum + point.gmv, 0);
    const orderTotal = data.reduce((sum, point) => sum + point.orders, 0);
    const averageTicket =
        orderTotal > 0 ? Math.round(gmvTotal / orderTotal) : 0;
    const series: WaveSeries[] = [
        {
            key: "ticket",
            label: t("charts.seriesTicket"),
            color: "#f0b429",
            money: true,
        },
    ];

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.ticketTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {t("charts.ticketSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-[22px] font-semibold tabular-nums text-neutral-950">
                {formatEtb(averageTicket)}
            </p>
            <div className="mt-3">
                {chartData.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <QuantroWaveChart data={chartData} series={series} money />
                )}
            </div>
        </section>
    );
}

type WaveSeries = {
    key: string;
    label: string;
    color: string;
    money?: boolean;
};

function waveAverage(values: number[], index: number) {
    const start = Math.max(0, index - 1);
    const end = Math.min(values.length - 1, index + 1);
    const slice = values.slice(start, end + 1);
    const total = slice.reduce((sum, value) => sum + value, 0);
    return Math.round((total / slice.length) * 10) / 10;
}

function QuantroWaveTooltip({
    active,
    payload,
    label,
    series,
}: {
    active?: boolean;
    payload?: Array<{ dataKey?: string | number; value?: number | string }>;
    label?: string;
    series: WaveSeries[];
}) {
    if (!active || !payload?.length) return null;
    return (
        <div className="min-w-[180px] rounded-xl border border-[#ececec] bg-white px-3 py-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)]">
            <p className="text-center text-[12px] font-semibold text-neutral-900">
                {label}
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                {series.map(item => {
                    const point = payload.find(
                        entry => String(entry.dataKey) === item.key,
                    );
                    const value = Number(point?.value ?? 0);
                    return (
                        <p
                            key={item.key}
                            className="text-[11px] text-neutral-500"
                        >
                            {item.label}:{" "}
                            <span className="font-semibold tabular-nums text-neutral-900">
                                {item.money
                                    ? formatEtb(value)
                                    : Math.round(value)}
                            </span>
                        </p>
                    );
                })}
            </div>
        </div>
    );
}

function QuantroWaveChart({
    data,
    series,
    money = false,
}: {
    data: Array<Record<string, string | number>>;
    series: WaveSeries[];
    money?: boolean;
}) {
    return (
        <div className="h-[240px] w-full rounded-[16px] bg-[#f6f7f8] px-1 pt-2">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart
                    data={data}
                    margin={{ top: 16, right: 12, left: 0, bottom: 4 }}
                >
                    <CartesianGrid stroke="#e8eaed" vertical={false} />
                    <XAxis
                        dataKey="period"
                        tickLine={false}
                        axisLine={false}
                        minTickGap={data.length > 10 ? 18 : 10}
                        interval={data.length > 10 ? "preserveStartEnd" : 0}
                        tick={{ fill: "#b0b4bb", fontSize: 11 }}
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        width={money ? 40 : 32}
                        allowDecimals={!money}
                        tick={{ fill: "#b0b4bb", fontSize: 11 }}
                        tickFormatter={value =>
                            compactAxisValue(Number(value ?? 0), money)
                        }
                    />
                    <Tooltip
                        cursor={{
                            stroke: "#d4d4d8",
                            strokeDasharray: "4 4",
                        }}
                        content={<QuantroWaveTooltip series={series} />}
                    />
                    {series.map(item => (
                        <Line
                            key={item.key}
                            type="monotone"
                            dataKey={item.key}
                            stroke={item.color}
                            strokeWidth={3}
                            dot={false}
                            activeDot={{
                                r: 6,
                                fill: item.color,
                                stroke: "#ffffff",
                                strokeWidth: 3,
                            }}
                        />
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export function QuantroOrdersWave({
    data = [],
    badge,
}: {
    data?: DailyNetworkPoint[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const orderValues = data.map(point => point.orders);
    const chartData = data.map((point, index) => ({
        period: point.period,
        orders: point.orders,
        average: waveAverage(orderValues, index),
    }));
    const total = orderValues.reduce((sum, value) => sum + value, 0);
    const series: WaveSeries[] = [
        {
            key: "orders",
            label: t("charts.seriesOrders"),
            color: "#f0b429",
        },
        {
            key: "average",
            label: t("charts.seriesAverage"),
            color: "#8ea0b5",
        },
    ];

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.ordersBarsTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {t("charts.ordersWaveSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-[22px] font-semibold tabular-nums text-neutral-950">
                {t("charts.ordersCount", { count: total })}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-neutral-500">
                {series.map(item => (
                    <span
                        key={item.key}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            className="h-1.5 w-4 rounded-full"
                            style={{ backgroundColor: item.color }}
                        />
                        {item.label}
                    </span>
                ))}
            </div>
            <div className="mt-3">
                {chartData.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <QuantroWaveChart data={chartData} series={series} />
                )}
            </div>
        </section>
    );
}

export function QuantroSalesWave({
    data = [],
    badge,
}: {
    data?: DailyNetworkPoint[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const chartData = data.map(point => ({
        period: point.period,
        gmv: point.gmv,
        cash: cashAmount(point),
        digital: point.digital,
    }));
    const total = chartData.reduce((sum, point) => sum + point.gmv, 0);
    const series: WaveSeries[] = [
        {
            key: "gmv",
            label: t("charts.seriesGmv"),
            color: "#f0b429",
            money: true,
        },
        {
            key: "cash",
            label: t("charts.seriesCash"),
            color: "#046645",
            money: true,
        },
        {
            key: "digital",
            label: t("charts.seriesDigital"),
            color: "#7d93a8",
            money: true,
        },
    ];

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.salesWaveTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {t("charts.salesWaveSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-[22px] font-semibold tabular-nums text-neutral-950">
                {formatEtb(total)}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-neutral-500">
                {series.map(item => (
                    <span
                        key={item.key}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            className="h-1.5 w-4 rounded-full"
                            style={{ backgroundColor: item.color }}
                        />
                        {item.label}
                    </span>
                ))}
            </div>
            <div className="mt-3">
                {chartData.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <QuantroWaveChart data={chartData} series={series} money />
                )}
            </div>
        </section>
    );
}

export const quantroKpiIcons = {
    revenue: <CircleDollarSign className="size-4" />,
    orders: <ShoppingBag className="size-4" />,
    tenants: <Users className="size-4" />,
    mix: <Percent className="size-4" />,
};
