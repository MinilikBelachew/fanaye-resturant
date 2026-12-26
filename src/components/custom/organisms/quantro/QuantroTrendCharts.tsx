"use client";

import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ComposedChart,
    LabelList,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { useTranslations } from "next-intl";
import type {
    DailyNetworkPoint,
    PaymentMixItem,
} from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { cashAmount, compactAxisValue } from "./quantroHelpers";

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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-foreground">
                        {t("charts.collectionsTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {t("charts.collectionsSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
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
                        <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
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
                                    stroke="var(--border)"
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
                                    tick={{
                                        fill: "var(--muted-foreground)",
                                        fontSize: 11,
                                    }}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    width={40}
                                    tick={{
                                        fill: "var(--muted-foreground)",
                                        fontSize: 11,
                                    }}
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
                                        border: "1px solid var(--border)",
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
                <div className="flex flex-col justify-center gap-3 rounded-[14px] bg-secondary/60 p-3">
                    <div>
                        <p className="text-[11px] text-muted-foreground">
                            {t("charts.collectedTotal")}
                        </p>
                        <p className="text-[15px] font-semibold tabular-nums text-foreground">
                            {formatEtb(collected)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-muted-foreground">
                            {t("charts.digitalShare")}
                        </p>
                        <p className="text-[15px] font-semibold tabular-nums text-foreground">
                            {digitalShare}%
                        </p>
                    </div>
                    <div>
                        <p className="text-[11px] text-muted-foreground">
                            {t("charts.peakPeriod")}
                        </p>
                        <p className="text-[15px] font-semibold tabular-nums text-foreground">
                            {peak.period}
                        </p>
                        <p className="text-[11px] tabular-nums text-muted-foreground">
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-foreground">
                        {t("charts.channelBarsTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {t("charts.channelBarsSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-4 h-[280px] w-full">
                {chartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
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
                                stroke="var(--border)"
                            />
                            <XAxis
                                dataKey="name"
                                tickLine={false}
                                axisLine={false}
                                interval={0}
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                width={36}
                                domain={[0, 100]}
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
                                tickFormatter={value => `${value}%`}
                            />
                            <Tooltip
                                formatter={(value, _name, item) => [
                                    `${value}% · ${formatEtb(Number(item?.payload?.amount ?? 0))}`,
                                    t("charts.channelShare"),
                                ]}
                                contentStyle={{
                                    backgroundColor: "#171717",
                                    border: "1px solid var(--border)",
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
                                        fill: "var(--muted-foreground)",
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-foreground">
                        {t("charts.comboTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {t("charts.comboSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                <p className="text-[22px] font-semibold tabular-nums text-foreground">
                    {formatEtb(gmvTotal)}
                </p>
                <p className="text-[13px] font-medium tabular-nums text-muted-foreground">
                    {t("charts.ordersCount", { count: orderTotal })}
                </p>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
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
                    <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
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
                                stroke="var(--border)"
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
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
                            />
                            <YAxis
                                yAxisId="gmv"
                                tickLine={false}
                                axisLine={false}
                                width={40}
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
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
                                tick={{
                                    fill: "var(--muted-foreground)",
                                    fontSize: 11,
                                }}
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
                                    border: "1px solid var(--border)",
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
                                    stroke: "var(--card)",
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
