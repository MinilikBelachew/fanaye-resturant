"use client";

import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { useTranslations } from "next-intl";
import type { DailyNetworkPoint } from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { cashAmount, compactAxisValue } from "./quantroHelpers";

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
        <div className="min-w-[180px] rounded-xl border border-hairline bg-popover px-3 py-2 shadow-[0_10px_30px_rgba(15,23,42,0.18)]">
            <p className="text-center text-[12px] font-semibold text-popover-foreground">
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
                            className="text-[11px] text-muted-foreground"
                        >
                            {item.label}:{" "}
                            <span className="font-semibold tabular-nums text-popover-foreground">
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
        <div className="h-[240px] w-full rounded-[16px] bg-secondary/50 px-1 pt-2">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart
                    data={data}
                    margin={{ top: 16, right: 12, left: 0, bottom: 4 }}
                >
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis
                        dataKey="period"
                        tickLine={false}
                        axisLine={false}
                        minTickGap={data.length > 10 ? 18 : 10}
                        interval={data.length > 10 ? "preserveStartEnd" : 0}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        width={money ? 40 : 32}
                        allowDecimals={!money}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                        tickFormatter={value =>
                            compactAxisValue(Number(value ?? 0), money)
                        }
                    />
                    <Tooltip
                        cursor={{
                            stroke: "var(--border)",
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
                                stroke: "var(--card)",
                                strokeWidth: 3,
                            }}
                        />
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </div>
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-foreground">
                        {t("charts.ticketTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {t("charts.ticketSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-[22px] font-semibold tabular-nums text-foreground">
                {formatEtb(averageTicket)}
            </p>
            <div className="mt-3">
                {chartData.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-muted-foreground">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <QuantroWaveChart data={chartData} series={series} money />
                )}
            </div>
        </section>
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-foreground">
                        {t("charts.ordersBarsTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {t("charts.ordersWaveSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-[22px] font-semibold tabular-nums text-foreground">
                {t("charts.ordersCount", { count: total })}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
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
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-muted-foreground">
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
        <section className="flex h-full flex-col rounded-[18px] border border-hairline bg-card p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-foreground">
                        {t("charts.salesWaveTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        {t("charts.salesWaveSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {badge}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-[22px] font-semibold tabular-nums text-foreground">
                {formatEtb(total)}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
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
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-muted-foreground">
                        {t("charts.dailyOverviewEmpty")}
                    </div>
                ) : (
                    <QuantroWaveChart data={chartData} series={series} money />
                )}
            </div>
        </section>
    );
}
