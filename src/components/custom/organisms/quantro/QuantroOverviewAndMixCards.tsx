"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    ChartNoAxesCombined,
    CircleDollarSign,
    MoreVertical,
    Percent,
    ShoppingBag,
    Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type {
    DailyNetworkPoint,
    PaymentMixItem,
} from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
    compactAxisValue,
    QUANTRO_GOLD,
    sparklinePath,
} from "./quantroHelpers";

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
                    ? "border-neutral-950 bg-neutral-950 text-white dark:border-hairline dark:bg-[#0e0e11]"
                    : "border-hairline bg-card text-foreground",
            )}
        >
            <div className="flex items-start justify-between">
                <span
                    className={cn(
                        "flex size-8 items-center justify-center rounded-lg",
                        dark
                            ? "bg-white/10 text-[#f0b429]"
                            : "bg-secondary text-foreground/80",
                    )}
                >
                    {icon}
                </span>
                <MoreVertical
                    className={cn(
                        "size-4",
                        dark ? "text-white/40" : "text-muted-foreground/50",
                    )}
                />
            </div>
            <p
                className={cn(
                    "mt-4 text-[12px] font-medium",
                    dark ? "text-white/70" : "text-muted-foreground",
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
                                        : "text-rose-500 dark:text-rose-400"
                                    : dark
                                      ? "text-emerald-300"
                                      : "text-emerald-600 dark:text-emerald-400",
                            )}
                        >
                            {down ? "↓" : "↑"} {trend}
                            {trendLabel ? ` ${trendLabel}` : ""}
                        </p>
                    ) : trendLabel ? (
                        <p
                            className={cn(
                                "mt-1.5 text-[11px]",
                                dark
                                    ? "text-white/55"
                                    : "text-muted-foreground",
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
                            stroke={QUANTRO_GOLD}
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground/80">
                        <ChartNoAxesCombined className="size-4" />
                    </span>
                    <div>
                        <h3 className="text-[16px] font-semibold text-foreground">
                            {t("charts.dailyOverviewTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                            {subtitle ?? t("charts.dailyOverviewSubtitle")}
                        </p>
                        <p className="mt-2 text-[22px] font-semibold tracking-tight tabular-nums text-foreground">
                            {mode === "revenue"
                                ? formatEtb(periodTotal)
                                : t("charts.ordersCount", {
                                      count: periodTotal,
                                  })}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-full bg-secondary p-0.5">
                        <button
                            type="button"
                            onClick={() => setMode("revenue")}
                            className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                                mode === "revenue"
                                    ? "bg-neutral-950 text-white dark:bg-foreground dark:text-background"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {t("charts.toggleRevenue")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("orders")}
                            className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                                mode === "orders"
                                    ? "bg-neutral-950 text-white dark:bg-foreground dark:text-background"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {t("charts.seriesOrders")}
                        </button>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge ?? t("today")}
                    </span>
                </div>
            </div>

            <div className="mt-3 h-[280px] w-full overflow-visible">
                {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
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
                                        stopColor={QUANTRO_GOLD}
                                        stopOpacity="0.35"
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor={QUANTRO_GOLD}
                                        stopOpacity="0.02"
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="var(--border)"
                            />
                            <XAxis
                                dataKey="period"
                                tickLine={false}
                                axisLine={false}
                                minTickGap={18}
                                interval="preserveStartEnd"
                                padding={{ left: 8, right: 8 }}
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                width={42}
                                allowDecimals={mode === "revenue"}
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
                                tickFormatter={value =>
                                    compactAxisValue(
                                        Number(value ?? 0),
                                        mode === "revenue",
                                    )
                                }
                            />
                            <Tooltip
                                cursor={{
                                    stroke: QUANTRO_GOLD,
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
                                        <div className="rounded-xl border border-hairline bg-neutral-950 px-3 py-2 shadow-lg">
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
                                stroke={QUANTRO_GOLD}
                                strokeWidth={2.6}
                                fill="url(#quantroGold)"
                                activeDot={{
                                    r: 5,
                                    fill: QUANTRO_GOLD,
                                    stroke: "var(--card)",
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground/80">
                        <Percent className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="text-[16px] font-semibold text-foreground">
                            {t("charts.paymentMixTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                            {t("charts.paymentMixSubtitle")}
                        </p>
                    </div>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                    {badge ??
                        (period === "week"
                            ? t("dashboard.periodWeek")
                            : period === "custom"
                              ? t("dashboard.periodCustom")
                              : t("today"))}
                </span>
            </div>

            {slices.length === 0 ? (
                <p className="mt-16 text-center text-[13px] text-muted-foreground">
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
                                    contentStyle={{
                                        backgroundColor: "var(--popover)",
                                        border: "1px solid var(--border)",
                                        borderRadius: "10px",
                                        color: "var(--popover-foreground)",
                                        fontSize: "12px",
                                    }}
                                    itemStyle={{
                                        color: "var(--popover-foreground)",
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <p className="text-[15px] font-semibold tabular-nums text-foreground">
                                {formatEtb(total)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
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
                                    <span className="truncate text-muted-foreground">
                                        {slice.name}
                                    </span>
                                </div>
                                <span className="shrink-0 font-semibold tabular-nums text-foreground">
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

export const quantroKpiIcons = {
    revenue: <CircleDollarSign className="size-4" />,
    orders: <ShoppingBag className="size-4" />,
    tenants: <Users className="size-4" />,
    mix: <Percent className="size-4" />,
};
