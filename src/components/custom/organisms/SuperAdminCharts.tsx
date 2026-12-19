"use client";

import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    PolarAngleAxis,
    PolarGrid,
    PolarRadiusAxis,
    Radar,
    RadarChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { ShieldCheck, Activity, Layers, MapPin, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatEtb } from "@/lib/money";
import type {
    CityDistributionItem,
    DailyNetworkPoint,
    NetworkGmvTrendPoint,
    PaymentMixItem,
    PlanDistributionItem,
    PlatformAuditEvent,
    PlatformHealthRadarPoint,
    TenantFleetItem,
} from "@/context/services/superAdminApi";
import { Badge } from "@/components/ui/badge";

const tooltipStyle = {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    border: "1px solid #efefef",
    boxShadow: "none",
    fontSize: "12px",
};

export function DailyNetworkOverviewChart({
    data = [],
}: {
    data?: DailyNetworkPoint[];
}) {
    const t = useTranslations("superAdmin");

    return (
        <div className="flex h-full flex-col justify-between rounded-[16px] border border-hairline bg-card p-5 shadow-subtle sm:p-6">
            <div>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="text-[17px] font-semibold text-foreground">
                            {t("charts.dailyOverviewTitle")}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-slate-gray">
                            {t("charts.dailyOverviewSubtitle")}
                        </p>
                    </div>
                    <Badge variant="outline" className="text-[11px]">
                        {t("charts.last14Days")}
                    </Badge>
                </div>

                <div className="mt-6 h-[280px] w-full">
                    {data.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                            {t("charts.dailyOverviewEmpty")}
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={data}
                                margin={{
                                    top: 10,
                                    right: 10,
                                    left: -8,
                                    bottom: 0,
                                }}
                            >
                                <defs>
                                    <linearGradient
                                        id="dailyGmvGrad"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#e85d04"
                                            stopOpacity="0.28"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor="#e85d04"
                                            stopOpacity="0.02"
                                        />
                                    </linearGradient>
                                    <linearGradient
                                        id="dailyDigitalGrad"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#171717"
                                            stopOpacity="0.18"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor="#171717"
                                            stopOpacity="0.0"
                                        />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#f0f0f2"
                                />
                                <XAxis
                                    dataKey="period"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#777c86", fontSize: 12 }}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#777c86", fontSize: 12 }}
                                />
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    formatter={(value, name) => {
                                        const amount = Number(value ?? 0);
                                        if (name === t("charts.seriesOrders")) {
                                            return [amount, name];
                                        }
                                        return [formatEtb(amount), name];
                                    }}
                                />
                                <Area
                                    dataKey="gmv"
                                    name={t("charts.seriesNetworkGmv")}
                                    type="monotone"
                                    stroke="#e85d04"
                                    strokeWidth={2.4}
                                    fill="url(#dailyGmvGrad)"
                                />
                                <Area
                                    dataKey="digital"
                                    name={t("charts.seriesDigitalSettlements")}
                                    type="monotone"
                                    stroke="#171717"
                                    strokeWidth={2}
                                    fill="url(#dailyDigitalGrad)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-[12px] font-medium text-slate-gray">
                <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#e85d04]" />
                    <span>{t("charts.seriesNetworkGmv")}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#171717]" />
                    <span>{t("charts.seriesDigitalSettlements")}</span>
                </div>
            </div>
        </div>
    );
}

export function PaymentMixDonut({ items = [] }: { items?: PaymentMixItem[] }) {
    const t = useTranslations("superAdmin");
    const total = items.reduce((sum, item) => sum + item.amountValue, 0);

    return (
        <div className="flex h-full flex-col rounded-[16px] border border-hairline bg-card p-5 shadow-subtle sm:p-6">
            <h3 className="text-[17px] font-semibold text-foreground">
                {t("charts.paymentMixTitle")}
            </h3>
            <p className="mt-0.5 text-[13px] text-slate-gray">
                {t("charts.paymentMixSubtitle")}
            </p>

            {items.length === 0 ? (
                <div className="mt-10 text-center text-[13px] text-slate-gray">
                    {t("charts.paymentMixEmpty")}
                </div>
            ) : (
                <>
                    <div className="relative mt-4 h-[220px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={items}
                                    dataKey="amountValue"
                                    nameKey="name"
                                    innerRadius={62}
                                    outerRadius={88}
                                    paddingAngle={3}
                                >
                                    {items.map(item => (
                                        <Cell key={item.id} fill={item.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    formatter={value =>
                                        formatEtb(Number(value ?? 0))
                                    }
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <p className="text-[11px] text-slate-gray">
                                {t("today")}
                            </p>
                            <p className="text-[15px] font-semibold tabular-nums text-foreground">
                                {formatEtb(total)}
                            </p>
                        </div>
                    </div>
                    <div className="mt-2 space-y-2.5">
                        {items.map(item => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between text-[13px]"
                            >
                                <div className="flex items-center gap-2.5">
                                    <span
                                        className="size-2.5 rounded-full"
                                        style={{ backgroundColor: item.color }}
                                    />
                                    <span className="font-medium text-foreground">
                                        {item.name}
                                    </span>
                                </div>
                                <span className="font-semibold tabular-nums text-foreground">
                                    {item.sharePercentage}%
                                </span>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export function TopTenantsGmvChart({
    tenants = [],
}: {
    tenants?: TenantFleetItem[];
}) {
    const t = useTranslations("superAdmin");
    const data = [...tenants]
        .sort((a, b) => b.gmvTodayValue - a.gmvTodayValue)
        .slice(0, 6)
        .map(tenant => ({
            name: tenant.name,
            gmv: tenant.gmvTodayValue,
        }));

    return (
        <div className="flex h-full flex-col rounded-[16px] border border-hairline bg-card p-5 shadow-subtle sm:p-6">
            <div className="flex items-center gap-2">
                <Store className="size-4 text-foreground" />
                <h3 className="text-[17px] font-semibold text-foreground">
                    {t("charts.topTenantsTitle")}
                </h3>
            </div>
            <p className="mt-0.5 text-[13px] text-slate-gray">
                {t("charts.topTenantsSubtitle")}
            </p>
            <div className="mt-5 h-[250px] w-full">
                {data.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                        {t("charts.topTenantsEmpty")}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={data}
                            layout="vertical"
                            margin={{ top: 4, right: 12, left: 8, bottom: 0 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                horizontal={false}
                                stroke="#f0f0f2"
                            />
                            <XAxis
                                type="number"
                                tickLine={false}
                                axisLine={false}
                                tick={{ fill: "#777c86", fontSize: 12 }}
                            />
                            <YAxis
                                type="category"
                                dataKey="name"
                                width={110}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fill: "#777c86", fontSize: 11 }}
                            />
                            <Tooltip
                                contentStyle={tooltipStyle}
                                formatter={value =>
                                    formatEtb(Number(value ?? 0))
                                }
                            />
                            <Bar
                                dataKey="gmv"
                                name={t("charts.seriesNetworkGmv")}
                                fill="#e85d04"
                                radius={[0, 8, 8, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
}

export function CityDistributionChart({
    cities = [],
}: {
    cities?: CityDistributionItem[];
}) {
    const t = useTranslations("superAdmin");

    return (
        <div className="flex h-full flex-col rounded-[16px] border border-hairline bg-card p-5 shadow-subtle sm:p-6">
            <div className="flex items-center gap-2">
                <MapPin className="size-4 text-foreground" />
                <h3 className="text-[17px] font-semibold text-foreground">
                    {t("charts.cityTitle")}
                </h3>
            </div>
            <p className="mt-0.5 text-[13px] text-slate-gray">
                {t("charts.citySubtitle")}
            </p>
            <div className="mt-5 h-[250px] w-full">
                {cities.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                        {t("charts.cityEmpty")}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={cities}
                            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#f0f0f2"
                            />
                            <XAxis
                                dataKey="city"
                                tickLine={false}
                                axisLine={false}
                                tick={{ fill: "#777c86", fontSize: 12 }}
                            />
                            <YAxis
                                allowDecimals={false}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fill: "#777c86", fontSize: 12 }}
                            />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Bar
                                dataKey="branchCount"
                                name={t("charts.seriesBranches")}
                                fill="#171717"
                                radius={[8, 8, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
}

export function NetworkGmvGrowthChart({
    data = [],
}: {
    data?: NetworkGmvTrendPoint[];
}) {
    const t = useTranslations("superAdmin");

    return (
        <div className="flex h-full flex-col justify-between rounded-[16px] border border-hairline bg-card p-6 shadow-subtle">
            <div>
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-[17px] font-semibold text-foreground">
                            {t("charts.networkGmvTitle")}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-slate-gray">
                            {t("charts.networkGmvSubtitle")}
                        </p>
                    </div>
                </div>

                <div className="mt-6 h-[260px] w-full">
                    {data.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                            {t("charts.networkGmvEmpty")}
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={data}
                                margin={{
                                    top: 10,
                                    right: 10,
                                    left: -20,
                                    bottom: 0,
                                }}
                            >
                                <defs>
                                    <linearGradient
                                        id="gmvGrad"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#171717"
                                            stopOpacity="0.22"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor="#171717"
                                            stopOpacity="0.0"
                                        />
                                    </linearGradient>
                                    <linearGradient
                                        id="digitalGrad"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#0068f9"
                                            stopOpacity="0.2"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor="#0068f9"
                                            stopOpacity="0.0"
                                        />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#f0f0f2"
                                />
                                <XAxis
                                    dataKey="period"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#777c86", fontSize: 12 }}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "#777c86", fontSize: 12 }}
                                />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Area
                                    dataKey="networkGmv"
                                    name={t("charts.seriesNetworkGmv")}
                                    type="monotone"
                                    stroke="#171717"
                                    strokeWidth={2.5}
                                    fill="url(#gmvGrad)"
                                />
                                <Area
                                    dataKey="digitalVolume"
                                    name={t("charts.seriesDigitalSettlements")}
                                    type="monotone"
                                    stroke="#0068f9"
                                    strokeWidth={2.2}
                                    fill="url(#digitalGrad)"
                                />
                                <Area
                                    dataKey="subscriptionInflow"
                                    name={t("charts.seriesPlatformMrrInflow")}
                                    type="monotone"
                                    stroke="#10b981"
                                    strokeWidth={1.8}
                                    fill="none"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-6 text-[12px] font-medium text-slate-gray">
                <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#171717]" />
                    <span>{t("charts.seriesNetworkGmv")}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#0068f9]" />
                    <span>{t("charts.seriesDigitalSettlements")}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#10b981]" />
                    <span>{t("charts.seriesPlatformMrrInflow")}</span>
                </div>
            </div>
        </div>
    );
}

export function PlatformHealthRadarChart({
    data = [],
}: {
    data?: PlatformHealthRadarPoint[];
}) {
    const t = useTranslations("superAdmin");
    const avgScore =
        data.length > 0
            ? (data.reduce((sum, d) => sum + d.score, 0) / data.length).toFixed(
                  1,
              )
            : "0";

    return (
        <div className="flex h-full flex-col justify-between rounded-[16px] border border-hairline bg-card p-6 shadow-subtle">
            <div>
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-[17px] font-semibold text-foreground">
                            {t("charts.healthMatrixTitle")}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-slate-gray">
                            {t("charts.healthMatrixSubtitle")}
                        </p>
                    </div>
                    <Badge
                        variant="outline"
                        className="gap-1 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                    >
                        <Activity className="size-3" />
                        <span>
                            {t("charts.healthBadge", { score: avgScore })}
                        </span>
                    </Badge>
                </div>

                <div className="mt-4 h-[240px] w-full">
                    {data.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                            {t("charts.healthMatrixEmpty")}
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart
                                cx="50%"
                                cy="50%"
                                outerRadius="75%"
                                data={data}
                            >
                                <PolarGrid
                                    stroke="#e5e7eb"
                                    strokeDasharray="2 2"
                                />
                                <PolarAngleAxis
                                    dataKey="dimension"
                                    tick={{ fill: "#777c86", fontSize: 11 }}
                                />
                                <PolarRadiusAxis
                                    angle={30}
                                    domain={[0, 100]}
                                    tick={false}
                                    axisLine={false}
                                />
                                <Radar
                                    name={t("charts.healthScoreSeries")}
                                    dataKey="score"
                                    stroke="#171717"
                                    fill="#171717"
                                    fillOpacity={0.35}
                                />
                            </RadarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-hairline pt-3 text-[12px] text-slate-gray">
                <span>{t("charts.healthDerivedFooter")}</span>
                <span className="font-semibold text-foreground">
                    {t("charts.healthTarget")}
                </span>
            </div>
        </div>
    );
}

export function PlanDistributionChart({
    plans = [],
}: {
    plans?: PlanDistributionItem[];
}) {
    const t = useTranslations("superAdmin");
    const total = plans.reduce((sum, plan) => sum + plan.tenantCount, 0);

    return (
        <div className="flex h-full flex-col justify-between rounded-[16px] border border-hairline bg-card p-6 shadow-subtle">
            <div>
                <div className="flex items-center gap-2">
                    <Layers className="size-4 text-foreground" />
                    <h3 className="text-[17px] font-semibold text-foreground">
                        {t("charts.planMixTitle")}
                    </h3>
                </div>
                <p className="mt-0.5 text-[13px] text-slate-gray">
                    {t("charts.planMixSubtitle")}
                </p>

                {plans.length === 0 ? (
                    <div className="mt-8 text-center text-[13px] text-slate-gray">
                        {t("charts.planMixEmpty")}
                    </div>
                ) : (
                    <>
                        <div className="relative mt-4 h-[200px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={plans}
                                        dataKey="tenantCount"
                                        nameKey="name"
                                        innerRadius={56}
                                        outerRadius={82}
                                        paddingAngle={3}
                                    >
                                        {plans.map(plan => (
                                            <Cell
                                                key={plan.planCode}
                                                fill={plan.color}
                                            />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={tooltipStyle} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                <p className="text-[11px] text-slate-gray">
                                    {t("restaurants")}
                                </p>
                                <p className="text-[18px] font-semibold tabular-nums text-foreground">
                                    {total}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 space-y-3">
                            {plans.map(p => (
                                <div
                                    key={p.planCode}
                                    className="flex items-center justify-between text-[13px]"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span
                                            className="size-2.5 rounded-full shrink-0"
                                            style={{ backgroundColor: p.color }}
                                        />
                                        <span className="font-medium text-foreground">
                                            {p.name}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-slate-gray font-mono text-[12px]">
                                            {t("charts.planTenantCount", {
                                                count: p.tenantCount,
                                            })}
                                        </span>
                                        <span className="font-semibold text-foreground w-8 text-right">
                                            {p.percentage}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export function PlatformAuditStream({
    events = [],
}: {
    events?: PlatformAuditEvent[];
}) {
    const t = useTranslations("superAdmin");

    return (
        <div className="flex h-full flex-col justify-between rounded-[16px] border border-hairline bg-card p-6 shadow-subtle">
            <div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="size-4 text-foreground" />
                        <h3 className="text-[17px] font-semibold text-foreground">
                            {t("charts.auditStreamTitle")}
                        </h3>
                    </div>
                    <Badge variant="secondary" className="text-[11px]">
                        {t("charts.auditStreamBadge")}
                    </Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-slate-gray">
                    {t("charts.auditStreamSubtitle")}
                </p>

                <div className="mt-5 space-y-3.5">
                    {events.length === 0 ? (
                        <div className="py-6 text-center text-[13px] text-slate-gray">
                            {t("charts.auditStreamEmpty")}
                        </div>
                    ) : (
                        events.map(ev => (
                            <div
                                key={ev.id}
                                className="flex items-start justify-between gap-3 rounded-xl border border-border/40 bg-secondary/30 p-3 text-xs"
                            >
                                <div className="space-y-0.5">
                                    <div className="font-semibold text-foreground">
                                        {ev.action}
                                    </div>
                                    <div className="text-slate-gray">
                                        {ev.description}
                                    </div>
                                </div>
                                <span className="shrink-0 text-[11px] font-mono text-muted-foreground">
                                    {new Date(ev.occurredAt).toLocaleTimeString(
                                        [],
                                        {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        },
                                    )}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
