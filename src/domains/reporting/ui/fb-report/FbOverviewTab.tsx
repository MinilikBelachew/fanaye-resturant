"use client";

import { useTranslations } from "next-intl";
import {
    ChefHat,
    CircleDollarSign,
    Coffee,
    Flame,
    PieChart,
    TrendingUp,
    Wine,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
    FbReportData,
    FbReportSoldItem,
} from "@/context/services/managerReportsApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

type FbOverviewTabProps = {
    data: FbReportData;
    soldItems: FbReportSoldItem[];
    onBrowseAllSoldItems: () => void;
    onSelectDish: (dish: FbReportSoldItem) => void;
};

export function FbOverviewTab({
    data,
    soldItems,
    onBrowseAllSoldItems,
    onSelectDish,
}: FbOverviewTabProps) {
    const t = useTranslations("fbReport");
    const {
        totalRevenue,
        totalCost,
        grossProfit,
        overallCostPct,
        overallMarginPct,
        food,
        beverage,
        topCostDrivers = [],
        topSellingItems = [],
        targets,
    } = data;

    const foodTarget = targets?.foodCostPctTarget ?? 32;
    const bevTarget = targets?.beverageCostPctTarget ?? 22;
    const isFoodCostHealthy = food.costPct <= foodTarget;
    const isBevCostHealthy = beverage.costPct <= bevTarget;

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Top Executive F&B Summary Cards */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3.5 lg:grid-cols-4">
                {/* Total F&B Sales */}
                <div className="relative overflow-hidden rounded-xl border border-hairline bg-card p-2.5 shadow-2xs sm:p-4">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-normal uppercase tracking-wider text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("overview.totalRevenue")}
                        </span>
                        <div className="rounded-md bg-brand-soft p-1 text-brand sm:rounded-lg sm:p-1.5">
                            <CircleDollarSign className="size-3 sm:size-3.5" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-mono text-[16px] font-normal tracking-tight text-foreground sm:text-2xl sm:font-bold">
                            {formatEtb(Number(totalRevenue))}
                        </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground sm:mt-1.5 sm:text-xs">
                        <span>{t("overview.grossProfit")}</span>
                        <span
                            className={cn(
                                "font-mono font-normal sm:font-medium",
                                Number(grossProfit) >= 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400",
                            )}
                        >
                            {formatEtb(Number(grossProfit))}
                        </span>
                    </div>
                </div>

                {/* Overall Cost % */}
                <div className="relative overflow-hidden rounded-xl border border-hairline bg-card p-2.5 shadow-2xs sm:p-4">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-normal uppercase tracking-wider text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("overview.costOfGoods")}
                        </span>
                        <div className="rounded-md bg-amber-500/10 p-1 text-amber-600 dark:text-amber-400 sm:rounded-lg sm:p-1.5">
                            <PieChart className="size-3 sm:size-3.5" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-mono text-[16px] font-normal tracking-tight text-foreground sm:text-2xl sm:font-bold">
                            {overallCostPct}%
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">
                            ({formatEtb(Number(totalCost))})
                        </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground sm:mt-1.5 sm:text-xs">
                        <span>{t("overview.overallMargin")}</span>
                        <span className="font-mono font-normal text-foreground sm:font-medium">
                            {overallMarginPct}%
                        </span>
                    </div>
                </div>

                {/* Food Cost Health */}
                <div className="relative overflow-hidden rounded-xl border border-hairline bg-card p-2.5 shadow-2xs sm:p-4">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-normal uppercase tracking-wider text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("overview.foodCostRate")}
                        </span>
                        <div
                            className={cn(
                                "rounded-md p-1 sm:rounded-lg sm:p-1.5",
                                isFoodCostHealthy
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-destructive-soft text-destructive",
                            )}
                        >
                            <ChefHat className="size-3 sm:size-3.5" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-mono text-[16px] font-normal tracking-tight text-foreground sm:text-2xl sm:font-bold">
                            {food.costPct}%
                        </span>
                        <Badge
                            variant={isFoodCostHealthy ? "outline" : "danger"}
                            className="text-[10px] uppercase font-mono tracking-wider px-1.5 py-0"
                        >
                            {isFoodCostHealthy
                                ? t("overview.targetMet")
                                : t("overview.highCost")}
                        </Badge>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-muted-foreground sm:mt-1.5 sm:text-xs">
                        <span className="truncate">
                            {t("overview.foodSalesPrefix", {
                                amount: formatEtb(Number(food.revenue)),
                            })}
                        </span>
                        <span className="shrink-0 font-mono">
                            {food.sharePct}%
                        </span>
                    </div>
                </div>

                {/* Beverage Cost Health */}
                <div className="relative overflow-hidden rounded-xl border border-hairline bg-card p-2.5 shadow-2xs sm:p-4">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-normal uppercase tracking-wider text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("overview.beverageCostRate")}
                        </span>
                        <div
                            className={cn(
                                "rounded-md p-1 sm:rounded-lg sm:p-1.5",
                                isBevCostHealthy
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-destructive-soft text-destructive",
                            )}
                        >
                            <Wine className="size-3 sm:size-3.5" />
                        </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-mono text-[16px] font-normal tracking-tight text-foreground sm:text-2xl sm:font-bold">
                            {beverage.costPct}%
                        </span>
                        <Badge
                            variant={isBevCostHealthy ? "outline" : "danger"}
                            className="text-[10px] uppercase font-mono tracking-wider px-1.5 py-0"
                        >
                            {isBevCostHealthy
                                ? t("overview.healthy")
                                : t("overview.checkSpoilage")}
                        </Badge>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-muted-foreground sm:mt-1.5 sm:text-xs">
                        <span className="truncate">
                            {t("overview.drinkSalesPrefix", {
                                amount: formatEtb(Number(beverage.revenue)),
                            })}
                        </span>
                        <span className="font-mono">{beverage.sharePct}%</span>
                    </div>
                </div>
            </div>

            {/* Food vs Beverage Split */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Food Operations */}
                <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-hairline/80 pb-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <ChefHat className="size-4" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-sm text-foreground">
                                    {t("overview.foodOpsTitle")}
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    {t("overview.foodOpsDesc")}
                                </p>
                            </div>
                        </div>
                        <span className="rounded bg-secondary px-2 py-0.5 text-xs font-mono text-muted-foreground">
                            {t("overview.pctOfSales", { pct: food.sharePct })}
                        </span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                        <div className="rounded-lg border border-hairline/60 bg-muted/10 p-2.5">
                            <span className="text-[10.5px] text-muted-foreground">
                                {t("overview.revenueLabel")}
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                                {formatEtb(Number(food.revenue))}
                            </p>
                        </div>
                        <div className="rounded-lg border border-hairline/60 bg-muted/10 p-2.5">
                            <span className="text-[10.5px] text-muted-foreground">
                                {t("overview.recipeCostLabel")}
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                                {formatEtb(Number(food.cost))}
                            </p>
                        </div>
                        <div className="rounded-lg border border-hairline/60 bg-muted/10 p-2.5">
                            <span className="text-[10.5px] text-muted-foreground">
                                {t("overview.marginLabel")}
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                {food.marginPct}%
                            </p>
                        </div>
                    </div>
                </div>

                {/* Beverage Operations */}
                <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-hairline/80 pb-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                <Coffee className="size-4" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-sm text-foreground">
                                    {t("overview.beverageOpsTitle")}
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    {t("overview.beverageOpsDesc")}
                                </p>
                            </div>
                        </div>
                        <span className="rounded bg-secondary px-2 py-0.5 text-xs font-mono text-muted-foreground">
                            {t("overview.pctOfSales", {
                                pct: beverage.sharePct,
                            })}
                        </span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                        <div className="rounded-lg border border-hairline/60 bg-muted/10 p-2.5">
                            <span className="text-[10.5px] text-muted-foreground">
                                {t("overview.revenueLabel")}
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                                {formatEtb(Number(beverage.revenue))}
                            </p>
                        </div>
                        <div className="rounded-lg border border-hairline/60 bg-muted/10 p-2.5">
                            <span className="text-[10.5px] text-muted-foreground">
                                {t("overview.recipeCostLabel")}
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                                {formatEtb(Number(beverage.cost))}
                            </p>
                        </div>
                        <div className="rounded-lg border border-hairline/60 bg-muted/10 p-2.5">
                            <span className="text-[10.5px] text-muted-foreground">
                                {t("overview.marginLabel")}
                            </span>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                {beverage.marginPct}%
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Selling & Cost Drivers Cards */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Top Selling */}
                <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs">
                    <div className="flex items-center justify-between pb-3">
                        <div className="flex items-center gap-2">
                            <Flame className="size-4 text-amber-500" />
                            <div>
                                <h3 className="font-semibold text-sm text-foreground">
                                    {t("overview.topVolumeTitle")}
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    {t("overview.topVolumeDesc")}
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onBrowseAllSoldItems}
                            className="text-xs text-brand hover:text-brand-deep font-medium"
                        >
                            {t("overview.browseAll")}
                        </Button>
                    </div>
                    <div className="space-y-2">
                        {topSellingItems.map((item, idx) => {
                            const matchingSold = soldItems.find(
                                s => s.name === item.name,
                            );
                            return (
                                <div
                                    key={item.name}
                                    onClick={() =>
                                        matchingSold &&
                                        onSelectDish(matchingSold)
                                    }
                                    className="flex items-center justify-between rounded-lg border border-hairline/60 bg-muted/10 p-2.5 hover:bg-muted/30 cursor-pointer transition-colors"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex size-5 items-center justify-center rounded bg-card text-[11px] font-medium text-muted-foreground">
                                            {idx + 1}
                                        </span>
                                        <div>
                                            <p className="font-medium text-foreground text-xs">
                                                {item.name}
                                            </p>
                                            <p className="text-[10.5px] text-muted-foreground">
                                                {item.station}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-mono text-xs font-semibold text-foreground">
                                            {t("overview.soldCount", {
                                                count: item.quantitySold,
                                            })}
                                        </p>
                                        <p className="font-mono text-[10.5px] text-muted-foreground">
                                            {formatEtb(Number(item.revenue))}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Cost Drivers */}
                <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs">
                    <div className="flex items-center gap-2 pb-3">
                        <TrendingUp className="size-4 text-brand" />
                        <div>
                            <h3 className="font-semibold text-sm text-foreground">
                                {t("overview.topDriversTitle")}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                {t("overview.topDriversDesc")}
                            </p>
                        </div>
                    </div>
                    <div className="space-y-2">
                        {topCostDrivers.map(ing => (
                            <div
                                key={ing.name}
                                className="flex items-center justify-between rounded-lg border border-hairline/60 bg-muted/10 p-2.5"
                            >
                                <div>
                                    <p className="font-medium text-foreground text-xs">
                                        {ing.name}
                                    </p>
                                    <p className="text-[10.5px] text-muted-foreground">
                                        {ing.quantityConsumed} {ing.unit} @{" "}
                                        {formatEtb(Number(ing.unitCost))}/
                                        {ing.unit}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="font-mono text-xs font-semibold text-foreground">
                                        {formatEtb(Number(ing.totalCost))}
                                    </p>
                                    <span className="font-mono text-[10.5px] text-muted-foreground">
                                        {t("overview.pctTotalCost", {
                                            pct: ing.costSharePct,
                                        })}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
