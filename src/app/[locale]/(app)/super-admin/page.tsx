"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import {
    QuantroDonutCard,
    QuantroKpiCard,
    QuantroRecentActivity,
    QuantroSalesVolumeCombo,
    QuantroTicketWave,
    QuantroRevenueOverview,
    QuantroTopRestaurants,
    QuantroTopTenantSales,
    quantroKpiIcons,
    seriesTrend,
} from "@/components/custom/organisms/SuperAdminQuantro";
import { useGetSuperAdminDashboardQuery } from "@/context/services/superAdminApi";
import { cn } from "@/lib/utils";

const POLL_MS = 15_000;
const PERIODS = ["today", "week", "custom"] as const;
type SuperAdminPeriod = (typeof PERIODS)[number];

export default function SuperAdminPage() {
    const t = useTranslations("superAdmin");
    const [period, setPeriod] = useState<SuperAdminPeriod>("today");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [customPickerOpen, setCustomPickerOpen] = useState(false);

    const queryArgs = useMemo(() => {
        if (period === "custom") {
            if (!fromDate || !toDate) return { period: "today" as const };
            return { period, fromDate, toDate };
        }
        return { period };
    }, [period, fromDate, toDate]);

    const { data, isLoading, error } = useGetSuperAdminDashboardQuery(
        queryArgs,
        {
            pollingInterval: POLL_MS,
            skipPollingIfUnfocused: true,
            refetchOnFocus: true,
        },
    );
    const dash = data?.data;
    const daily = dash?.dailyTrend ?? [];
    const gmvPoints = daily.map(point => point.gmv);
    const orderPoints = daily.map(point => point.orders);
    const digitalPoints = daily.map(point => point.digital);
    const tenantPoints = daily.map((_, index) =>
        index === daily.length - 1
            ? (dash?.kpis.provisionedTenantsCount ?? 0)
            : Math.max((dash?.kpis.provisionedTenantsCount ?? 0) - 0, 0),
    );
    const ordersTrend = seriesTrend(orderPoints);
    const mixTrend = seriesTrend(digitalPoints);
    const activePeriod = dash?.period ?? queryArgs.period;
    const periodBadge =
        dash?.periodLabel ??
        (activePeriod === "week"
            ? t("dashboard.periodWeek")
            : activePeriod === "custom"
              ? t("dashboard.periodCustom")
              : t("today"));
    const chartSubtitle =
        dash?.chartGranularity === "hour"
            ? t("charts.dailyOverviewHourly")
            : t("charts.dailyOverviewRange", { label: periodBadge });

    const periodLabel = (id: SuperAdminPeriod) => {
        if (id === "today") return t("dashboard.periodToday");
        if (id === "week") return t("dashboard.periodWeek");
        return t("dashboard.periodCustom");
    };

    return (
        <DashboardFrame className="max-w-none space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-[26px] font-semibold tracking-tight text-neutral-950 dark:text-foreground">
                        {t("dashboard.quantroTitle")}
                    </h1>
                    <p className="mt-1 text-[13px] text-neutral-400">
                        {t("dashboard.quantroSubtitle")}
                    </p>
                </div>
                <Link
                    href="/super-admin/live-ops"
                    className="inline-flex h-10 items-center justify-center rounded-full bg-neutral-950 px-4 text-[13px] font-medium text-white hover:bg-neutral-800 dark:bg-foreground dark:text-background dark:hover:bg-foreground/90"
                >
                    {t("dashboard.quantroAction")}
                </Link>
            </div>

            <div className="relative z-20 flex min-w-0 flex-col gap-2">
                <div className="no-scrollbar scrollbar-none -mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                    {PERIODS.map(id => {
                        const active = period === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => {
                                    if (id !== "custom") {
                                        setPeriod(id);
                                        setFromDate("");
                                        setToDate("");
                                        setCustomPickerOpen(false);
                                    } else {
                                        setPeriod("custom");
                                        setCustomPickerOpen(open =>
                                            period === "custom" ? !open : true,
                                        );
                                    }
                                }}
                                className={cn(
                                    "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-medium leading-none transition-colors sm:px-3 sm:text-[12px]",
                                    active
                                        ? "border-neutral-950 bg-neutral-950 text-white dark:border-foreground dark:bg-foreground dark:text-background"
                                        : "border-hairline bg-card text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {periodLabel(id)}
                            </button>
                        );
                    })}
                </div>
                {period === "custom" && customPickerOpen ? (
                    <DualCalendarDatePicker
                        variant="popover"
                        from={fromDate || undefined}
                        to={toDate || undefined}
                        defaultSelectionMode="range"
                        applyLabel={t("dashboard.applyRange")}
                        onDismiss={() => setCustomPickerOpen(false)}
                        onApply={({ from, to }) => {
                            setFromDate(from);
                            setToDate(to);
                            setPeriod("custom");
                            setCustomPickerOpen(false);
                        }}
                        onClear={() => {
                            setFromDate("");
                            setToDate("");
                            setPeriod("today");
                            setCustomPickerOpen(false);
                        }}
                    />
                ) : null}
            </div>

            {error ? (
                <div className="rounded-[14px] border border-destructive-border bg-destructive-soft p-4 text-xs text-destructive">
                    {t("dashboard.errorLoadTelemetry")}
                </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <QuantroKpiCard
                    dark
                    icon={quantroKpiIcons.revenue}
                    label={
                        activePeriod === "today"
                            ? t("dashboard.kpiNetworkGmvToday")
                            : t("dashboard.kpiNetworkGmvPeriod")
                    }
                    value={
                        isLoading
                            ? "..."
                            : (dash?.kpis.networkGmvTodayFormatted ?? "ETB 0")
                    }
                    trend={dash?.kpis.networkGmvTrend}
                    trendLabel={dash?.kpis.networkGmvTrendLabel ?? t("today")}
                    points={gmvPoints}
                />
                <QuantroKpiCard
                    icon={quantroKpiIcons.orders}
                    label={
                        activePeriod === "today"
                            ? t("dashboard.kpiOrdersToday")
                            : t("dashboard.kpiOrdersPeriod")
                    }
                    value={
                        isLoading
                            ? "..."
                            : String(dash?.kpis.ordersTodayCount ?? 0)
                    }
                    trend={ordersTrend?.value}
                    trendLabel={
                        activePeriod === "today"
                            ? t("dashboard.vsYesterday")
                            : t("dashboard.vsPreviousPeriod")
                    }
                    points={orderPoints}
                />
                <QuantroKpiCard
                    icon={quantroKpiIcons.tenants}
                    label={t("dashboard.kpiTotalTenants")}
                    value={
                        isLoading
                            ? "..."
                            : String(dash?.kpis.provisionedTenantsCount ?? 0)
                    }
                    trendLabel={t("dashboard.kpiLiveTenantsHint", {
                        count: dash?.kpis.liveTenantsCount ?? 0,
                    })}
                    points={
                        tenantPoints.length > 1
                            ? tenantPoints
                            : [
                                  dash?.kpis.provisionedTenantsCount ?? 0,
                                  dash?.kpis.provisionedTenantsCount ?? 0,
                              ]
                    }
                />
                <QuantroKpiCard
                    icon={quantroKpiIcons.mix}
                    label={t("dashboard.kpiDigitalSettlementMix")}
                    value={
                        isLoading
                            ? "..."
                            : (dash?.kpis.digitalSettlementPercentage ?? "0%")
                    }
                    trend={mixTrend?.value}
                    trendLabel={
                        activePeriod === "today"
                            ? t("dashboard.vsYesterday")
                            : t("dashboard.vsPreviousPeriod")
                    }
                    points={digitalPoints}
                />
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <div className="xl:col-span-2">
                    <QuantroRevenueOverview
                        data={dash?.dailyTrend}
                        subtitle={chartSubtitle}
                        badge={periodBadge}
                    />
                </div>
                <QuantroDonutCard
                    paymentMix={dash?.paymentMix}
                    period={dash?.paymentMixPeriod ?? activePeriod}
                    badge={periodBadge}
                />
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <QuantroSalesVolumeCombo
                    data={dash?.dailyTrend}
                    badge={periodBadge}
                />
                <QuantroTopTenantSales
                    tenants={dash?.tenants}
                    branchSales={dash?.branchSales}
                    badge={periodBadge}
                />
                <QuantroTicketWave
                    data={dash?.dailyTrend}
                    badge={periodBadge}
                />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                <QuantroTopRestaurants tenants={dash?.tenants} />
                <QuantroRecentActivity events={dash?.recentAuditEvents} />
            </div>
        </DashboardFrame>
    );
}
