"use client";

import { useState, useMemo } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    AlertTriangle,
    ArrowLeft,
    ChevronRight,
    Flame,
    Target,
    ArrowUpRight,
    ArrowDownRight,
    ChefHat,
    DollarSign,
    Award,
    Percent,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    MenuEngineeringRecipeLine,
    MenuEngineeringTrendDirection,
    useGetMenuEngineeringQuery,
} from "@/context/services/menuEngineeringApi";
import {
    filePublicUrl,
    IMAGE_KEY_TO_URL,
    imageForDish,
} from "@/domains/catalog/application/menuImages";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    QUADRANT_STYLES,
    formatMoney,
    formatPercent,
    getQuadrantText,
} from "./menu-board/menuBoardUtils";

function TrendBadge({ value }: { value: number | null }) {
    if (value == null) {
        return <span className="text-[10px] text-muted-foreground">—</span>;
    }
    const up = value >= 0;
    return (
        <span
            className={cn(
                "inline-flex items-center gap-0.5 text-[10px] font-medium tabular-nums",
                up
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400",
            )}
        >
            {up ? (
                <ArrowUpRight className="size-3" />
            ) : (
                <ArrowDownRight className="size-3" />
            )}
            {Math.abs(value).toFixed(0)}%
        </span>
    );
}

function MomentumBadge({
    momentum,
}: {
    momentum: MenuEngineeringTrendDirection;
}) {
    const t = useTranslations("menuEngineering");
    const map = {
        RISING: {
            label: t("table.momentum.RISING"),
            cls: "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300",
            icon: <ArrowUpRight className="size-2.5" />,
        },
        FALLING: {
            label: t("table.momentum.FALLING"),
            cls: "border-rose-500/20 bg-rose-500/5 text-rose-700 dark:text-rose-300",
            icon: <ArrowDownRight className="size-2.5" />,
        },
        FLAT: {
            label: t("table.momentum.FLAT"),
            cls: "border-border/60 bg-muted/30 text-muted-foreground",
            icon: null,
        },
    } as const;
    const entry = map[momentum];
    return (
        <span
            className={cn(
                "inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-medium",
                entry.cls,
            )}
        >
            {entry.icon}
            {entry.label}
        </span>
    );
}

function Stat({
    label,
    value,
    icon,
}: {
    label: string;
    value: string;
    icon?: React.ReactNode;
}) {
    return (
        <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
            <div className="flex items-center justify-between text-muted-foreground">
                <p className="text-[11px] font-medium text-muted-foreground">
                    {label}
                </p>
                {icon && <div className="text-muted-foreground/60">{icon}</div>}
            </div>
            <p className="mt-1 text-lg font-medium tabular-nums tracking-tight text-foreground font-mono">
                {value}
            </p>
        </div>
    );
}

function RecipeBreakdown({
    lines,
    currency,
}: {
    lines: MenuEngineeringRecipeLine[];
    currency: string;
}) {
    const t = useTranslations("menuEngineering");
    if (lines.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 p-8 text-center">
                <ChefHat className="size-6 text-muted-foreground/40" />
                <p className="mt-2 text-xs font-medium text-foreground">
                    {t("detail.noRecipeLines")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                    {t("detail.noPlateCostYet")}
                </p>
            </div>
        );
    }
    return (
        <div className="overflow-hidden rounded-xl border border-border/60 bg-card/20">
            <table className="w-full text-xs">
                <thead className="border-b border-border/50 bg-muted/20 text-[10px] text-muted-foreground">
                    <tr>
                        <th className="px-3.5 py-2 text-left font-medium">
                            {t("detail.colIngredient")}
                        </th>
                        <th className="px-3.5 py-2 text-right font-medium">
                            {t("detail.colQty")}
                        </th>
                        <th className="px-3.5 py-2 text-right font-medium">
                            {t("detail.colUnitCost")}
                        </th>
                        <th className="px-3.5 py-2 text-right font-medium">
                            {t("detail.colLineCost")}
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                    {lines.map(line => (
                        <tr
                            key={line.ingredientId}
                            className="hover:bg-muted/30 transition-colors"
                        >
                            <td className="px-3.5 py-2">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-foreground">
                                        {line.ingredientName}
                                    </span>
                                    <span
                                        className={cn(
                                            "rounded-full border px-1.5 py-0.2 text-[8px] font-medium tracking-wide",
                                            line.costSource === "LEDGER"
                                                ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                                                : "border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-300",
                                        )}
                                    >
                                        {line.costSource === "LEDGER"
                                            ? t("detail.sourceLatest")
                                            : t("detail.sourceList")}
                                    </span>
                                </div>
                            </td>
                            <td className="px-3.5 py-2 text-right tabular-nums font-mono text-[11px] text-muted-foreground">
                                {line.quantityPerServing}{" "}
                                {line.unit ?? line.baseUnit}
                            </td>
                            <td className="px-3.5 py-2 text-right tabular-nums font-mono text-[11px]">
                                <span className="text-foreground">
                                    {formatMoney(
                                        line.costPerBaseUnit,
                                        currency,
                                    )}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                    /{line.baseUnit}
                                </span>
                                {line.costChangePercent != null &&
                                    line.costChangePercent !== 0 && (
                                        <span
                                            className={cn(
                                                "ml-1 text-[9px] font-medium",
                                                line.costChangePercent > 0
                                                    ? "text-rose-600"
                                                    : "text-emerald-600",
                                            )}
                                        >
                                            {line.costChangePercent > 0
                                                ? "+"
                                                : ""}
                                            {line.costChangePercent.toFixed(0)}%
                                        </span>
                                    )}
                            </td>
                            <td className="px-3.5 py-2 text-right font-medium tabular-nums font-mono text-[11px] text-foreground">
                                {formatMoney(line.lineCost, currency)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function MenuEngineeringItemDetail({
    itemId,
    backPath,
}: {
    itemId: string;
    backPath: string;
}) {
    const t = useTranslations("menuEngineering");
    const router = useRouter();
    const { data, isLoading } = useGetMenuEngineeringQuery();
    const [simPrice, setSimPrice] = useState<number | null>(null);
    const [simPortion, setSimPortion] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<
        "performance" | "recipe" | "simulator"
    >("performance");

    const item = useMemo(
        () => data?.items.find(i => i.menuItemId === itemId),
        [data, itemId],
    );

    const actualImageUrl = useMemo(() => {
        if (!item) return undefined;
        return (
            filePublicUrl(item.imageUrl) ??
            (item.imageKey ? IMAGE_KEY_TO_URL[item.imageKey] : undefined) ??
            imageForDish(item.name)
        );
    }, [item]);

    const imageUrl = useMemo(() => {
        if (!item) return "";
        if (actualImageUrl) return actualImageUrl;
        const imagePrompt = `gourmet ${item.name} food photography, professional plating, restaurant background`;
        return `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encodeURIComponent(imagePrompt)}&image_size=landscape_16_9`;
    }, [item, actualImageUrl]);

    if (isLoading) {
        return (
            <div className="flex h-[320px] items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                    <RestorchSpinner className="size-5 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                        {t("detail.loading")}
                    </p>
                </div>
            </div>
        );
    }

    if (!item) {
        return (
            <div className="flex h-[320px] flex-col items-center justify-center text-center">
                <ChefHat className="size-7 text-muted-foreground/30 mb-2" />
                <h3 className="text-sm font-medium text-foreground">
                    {t("detail.notFoundTitle")}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                    {t("detail.notFoundDesc")}
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 text-xs"
                    onClick={() => router.push(backPath)}
                >
                    <ArrowLeft className="mr-1.5 size-3.5" />{" "}
                    {t("detail.backToDashboard")}
                </Button>
            </div>
        );
    }

    const currency = data?.meta.currencyCode ?? "ETB";
    const targetFoodCostPercent =
        data?.meta.targets.targetFoodCostPercent ?? 30;
    const style =
        QUADRANT_STYLES[item.quadrant] ?? QUADRANT_STYLES.UNCLASSIFIED;
    const qText = getQuadrantText(item.quadrant, t);
    const meta = { ...style, ...qText };
    const buckets = data?.meta.buckets ?? [];

    const price = simPrice ?? item.price;
    const portion = simPortion ?? 1;
    const simPlateCost =
        item.plateCost != null ? item.plateCost * portion : null;
    const simFoodCostPercent =
        simPlateCost != null && price > 0 ? (simPlateCost / price) * 100 : null;
    const simMargin = simPlateCost != null ? price - simPlateCost : null;
    const simSuggestedPrice =
        simPlateCost != null && targetFoodCostPercent > 0
            ? simPlateCost / (targetFoodCostPercent / 100)
            : null;

    return (
        <div className="space-y-4">
            {/* Header / Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Link
                    href={backPath}
                    className="hover:text-foreground transition-colors"
                >
                    {t("detail.breadcrumb")}
                </Link>
                <ChevronRight className="size-3 text-muted-foreground/50" />
                <span className="text-foreground font-medium">{item.name}</span>
            </div>

            {/* Top Grid: Hero & Strategy */}
            <div className="grid gap-3 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-3">
                    {/* Hero Visual Card */}
                    <div className="relative h-52 w-full overflow-hidden rounded-xl border border-border/60 bg-muted/20">
                        <img
                            src={imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4">
                            <div className="flex items-center gap-1.5">
                                <span
                                    className={cn(
                                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-medium tracking-wide",
                                        meta.chip,
                                    )}
                                >
                                    {meta.emoji} {meta.label}
                                </span>
                                {item.foodCostAlert && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/20 bg-rose-500/80 px-2 py-0.5 text-[9px] font-medium text-white">
                                        <AlertTriangle className="size-2.5" />{" "}
                                        {t("detail.highCostBadge")}
                                    </span>
                                )}
                            </div>
                            <h1 className="mt-1.5 text-xl font-medium tracking-tight text-white">
                                {item.name}
                            </h1>
                            <p className="text-[11px] text-white/80">
                                {item.categoryName ?? t("uncategorized")}
                                {item.stationName
                                    ? ` · ${item.stationName}`
                                    : ""}
                            </p>
                        </div>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Stat
                            label={t("detail.statPrice")}
                            value={formatMoney(item.price, currency)}
                            icon={<DollarSign className="size-3.5" />}
                        />
                        <Stat
                            label={t("detail.statPlateCost")}
                            value={formatMoney(item.plateCost, currency)}
                            icon={<ChefHat className="size-3.5" />}
                        />
                        <Stat
                            label={t("detail.statMargin")}
                            value={formatMoney(
                                item.contributionMargin,
                                currency,
                            )}
                            icon={<Percent className="size-3.5" />}
                        />
                        <Stat
                            label={t("detail.statFoodCost")}
                            value={formatPercent(item.foodCostPercent)}
                            icon={<Target className="size-3.5" />}
                        />
                    </div>
                </div>

                {/* Strategy Card */}
                <div className="rounded-xl border border-border/60 bg-card/30 p-4 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-medium text-muted-foreground">
                                {t("detail.strategicAction")}
                            </h3>
                            <MomentumBadge momentum={item.momentum} />
                        </div>
                        <div className="mt-4 flex flex-col items-center text-center">
                            <div className="size-12 rounded-full bg-muted/40 flex items-center justify-center text-2xl mb-2">
                                {meta.emoji}
                            </div>
                            <h4 className="text-sm font-medium text-foreground">
                                {meta.short}
                            </h4>
                            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                {meta.action}
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border/40">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-2">
                            <span>{t("detail.salesMomentum")}</span>
                            <span className="font-mono text-foreground font-medium">
                                {t("insights.soldValue", {
                                    count: item.quantitySold,
                                })}
                            </span>
                        </div>
                        <div className="flex h-9 items-end gap-1">
                            {item.series.map((val, i) => {
                                const max = Math.max(...item.series, 1);
                                const height = (val / max) * 100;
                                return (
                                    <div
                                        key={i}
                                        className="flex-1 bg-primary/25 hover:bg-primary transition-colors rounded-t-sm"
                                        style={{
                                            height: `${Math.max(4, height)}%`,
                                        }}
                                        title={t("detail.bucketTooltip", {
                                            count: val,
                                            bucket:
                                                buckets[i]?.label ?? String(i),
                                        })}
                                    />
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Clean Segmented Tabs Navigation */}
            <div className="flex items-center gap-1 border-b border-border/50 pb-2">
                {(["performance", "recipe", "simulator"] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={cn(
                            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                            activeTab === tab
                                ? "bg-muted/70 text-foreground"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/30",
                        )}
                    >
                        {t(`detail.tabs.${tab}`)}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div>
                {activeTab === "performance" && (
                    <div className="grid gap-3 md:grid-cols-2">
                        <div className="space-y-3">
                            <div className="rounded-xl border border-border/60 bg-card/30 p-4">
                                <h4 className="text-xs font-medium text-muted-foreground mb-4">
                                    {t("detail.salesPerformance")}
                                </h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <p className="text-[11px] text-muted-foreground">
                                            {t("detail.volumeGrowth")}
                                        </p>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-xl font-medium font-mono tabular-nums">
                                                {item.quantitySold}
                                            </span>
                                            <TrendBadge
                                                value={
                                                    item.quantityTrendPercent
                                                }
                                            />
                                        </div>
                                        <p className="text-[10px] text-muted-foreground">
                                            {t("detail.vsPreviousPeriod")}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[11px] text-muted-foreground">
                                            {t("detail.marketShare")}
                                        </p>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-xl font-medium font-mono tabular-nums">
                                                {formatPercent(
                                                    item.menuMixPercent,
                                                )}
                                            </span>
                                        </div>
                                        <p className="text-[10px] text-muted-foreground">
                                            {t("detail.ofTotalCategorySales")}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-xl border border-border/60 bg-card/30 p-4">
                                <h4 className="text-xs font-medium text-muted-foreground mb-4">
                                    {t("detail.profitImpact")}
                                </h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <p className="text-[11px] text-muted-foreground">
                                            {t("table.cols.totalContribution")}
                                        </p>
                                        <span className="text-xl font-medium font-mono tabular-nums text-foreground">
                                            {formatMoney(
                                                item.totalContribution,
                                                currency,
                                            )}
                                        </span>
                                        <p className="text-[10px] text-muted-foreground">
                                            {t("detail.revenueMinusFoodCost")}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[11px] text-muted-foreground">
                                            {t("detail.marginQuality")}
                                        </p>
                                        <span className="text-xl font-medium font-mono tabular-nums text-foreground">
                                            {formatPercent(
                                                item.contributionMarginPercent,
                                            )}
                                        </span>
                                        <p className="text-[10px] text-muted-foreground">
                                            {t("detail.contributionPerUnit")}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {item.foodCostAlert && (
                                <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 flex gap-3">
                                    <AlertTriangle className="size-4 shrink-0 text-rose-500 mt-0.5" />
                                    <div>
                                        <h4 className="text-xs font-medium text-rose-700 dark:text-rose-400">
                                            {t("detail.highCostAlertTitle")}
                                        </h4>
                                        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                            {t("detail.highCostAlertBefore")}
                                            <span className="font-medium text-rose-600">
                                                {formatPercent(
                                                    item.foodCostPercent,
                                                )}
                                            </span>
                                            {t("detail.highCostAlertAfter", {
                                                target: targetFoodCostPercent,
                                            })}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {item.topCostDriver && (
                                <div className="rounded-xl border border-border/60 bg-card/30 p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-xs font-medium text-muted-foreground">
                                            {t("detail.topCostDriver")}
                                        </h4>
                                        <Flame className="size-3.5 text-rose-500" />
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-medium text-foreground">
                                                {
                                                    item.topCostDriver
                                                        .ingredientName
                                                }
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {t(
                                                    "detail.percentOfPlateCost",
                                                    {
                                                        percent: formatPercent(
                                                            item.topCostDriver
                                                                .percentOfPlateCost,
                                                        ),
                                                    },
                                                )}
                                            </p>
                                        </div>
                                        <p className="text-sm font-medium font-mono tabular-nums text-foreground">
                                            {formatMoney(
                                                item.topCostDriver.cost,
                                                currency,
                                            )}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === "recipe" && (
                    <div className="space-y-5">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">
                                    {t("detail.standardPlateCost")}
                                </span>
                                <span className="text-[11px]">
                                    {t("detail.yieldOneServing")}
                                </span>
                            </div>
                            <RecipeBreakdown
                                lines={item.recipe}
                                currency={currency}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">
                                    {t("detail.theoreticalConsumption")}
                                </span>
                                <span className="text-[11px] font-mono">
                                    {t("detail.unitsSold", {
                                        count: item.quantitySold,
                                    })}
                                </span>
                            </div>

                            <div className="overflow-hidden rounded-xl border border-border/60 bg-card/20">
                                <table className="w-full text-xs">
                                    <thead className="border-b border-border/50 bg-muted/20 text-[10px] text-muted-foreground">
                                        <tr>
                                            <th className="px-3.5 py-2 text-left font-medium">
                                                {t("detail.colIngredient")}
                                            </th>
                                            <th className="px-3.5 py-2 text-right font-medium">
                                                {t("detail.colTotalQtyUsed")}
                                            </th>
                                            <th className="px-3.5 py-2 text-right font-medium">
                                                {t("detail.colUsageCost")}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/40">
                                        {item.recipe.map(line => {
                                            const totalQty =
                                                line.quantityPerServing *
                                                item.quantitySold;
                                            const totalCost =
                                                (line.lineCost ?? 0) *
                                                item.quantitySold;
                                            return (
                                                <tr
                                                    key={line.ingredientId}
                                                    className="hover:bg-muted/30 transition-colors"
                                                >
                                                    <td className="px-3.5 py-2 font-medium text-foreground">
                                                        {line.ingredientName}
                                                    </td>
                                                    <td className="px-3.5 py-2 text-right tabular-nums font-mono text-[11px] text-muted-foreground">
                                                        {totalQty.toFixed(2)}{" "}
                                                        {line.unit ??
                                                            line.baseUnit}
                                                    </td>
                                                    <td className="px-3.5 py-2 text-right tabular-nums font-mono text-[11px] text-foreground">
                                                        {formatMoney(
                                                            totalCost,
                                                            currency,
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        <tr className="bg-muted/15 font-medium">
                                            <td
                                                colSpan={2}
                                                className="px-3.5 py-2.5 text-right text-[11px] text-muted-foreground"
                                            >
                                                {t("detail.totalPeriodCost")}
                                            </td>
                                            <td className="px-3.5 py-2.5 text-right text-xs tabular-nums font-mono text-foreground font-medium">
                                                {formatMoney(
                                                    (item.plateCost ?? 0) *
                                                        item.quantitySold,
                                                    currency,
                                                )}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {item.usageAdjustedPlateCost != null && (
                            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 flex gap-3">
                                <Award className="size-4 shrink-0 text-amber-500 mt-0.5" />
                                <div>
                                    <h4 className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                        {t("detail.varianceAdjustedTitle")}
                                    </h4>
                                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                        {t("detail.varianceAdjustedBefore")}
                                        <span className="font-medium text-foreground mx-1">
                                            {formatMoney(
                                                item.usageAdjustedPlateCost,
                                                currency,
                                            )}
                                        </span>
                                        {t("detail.varianceAdjustedAfter", {
                                            variance: formatPercent(
                                                item.varianceDeltaPercent,
                                            ),
                                        })}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === "simulator" && (
                    <div className="max-w-xl mx-auto space-y-6 py-2">
                        <div className="text-center space-y-1">
                            <h4 className="text-sm font-medium text-foreground">
                                {t("detail.simulatorTitle")}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                {t("detail.simulatorDesc", {
                                    target: targetFoodCostPercent,
                                })}
                            </p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5 rounded-xl border border-border/60 bg-card/30 p-3.5">
                                <label className="text-[11px] text-muted-foreground">
                                    {t("detail.simulatedPrice")}
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={price}
                                        onChange={e =>
                                            setSimPrice(Number(e.target.value))
                                        }
                                        className="h-9 w-full rounded-lg border border-border/60 bg-background px-3 text-sm font-mono text-foreground focus:outline-none focus:border-primary"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                                        {currency}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-1.5 rounded-xl border border-border/60 bg-card/30 p-3.5">
                                <label className="text-[11px] text-muted-foreground">
                                    {t("detail.portionMultiplier")}
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        step="0.05"
                                        value={portion}
                                        onChange={e =>
                                            setSimPortion(
                                                Number(e.target.value),
                                            )
                                        }
                                        className="h-9 w-full rounded-lg border border-border/60 bg-background px-3 text-sm font-mono text-foreground focus:outline-none focus:border-primary"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                                        x
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-border/60 bg-card/30 p-4 text-center">
                                <p className="text-[11px] text-muted-foreground">
                                    {t("detail.simulatedFoodCost")}
                                </p>
                                <p
                                    className={cn(
                                        "mt-1 text-2xl font-medium font-mono tabular-nums",
                                        simFoodCostPercent &&
                                            simFoodCostPercent >
                                                targetFoodCostPercent
                                            ? "text-rose-500"
                                            : "text-emerald-500",
                                    )}
                                >
                                    {formatPercent(simFoodCostPercent)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-border/60 bg-card/30 p-4 text-center">
                                <p className="text-[11px] text-muted-foreground">
                                    {t("detail.simulatedMargin")}
                                </p>
                                <p className="mt-1 text-2xl font-medium font-mono tabular-nums text-foreground">
                                    {formatMoney(simMargin, currency)}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-card/30 p-4 text-center">
                            <p className="text-xs text-muted-foreground">
                                {t("detail.recommendCharging", {
                                    target: targetFoodCostPercent,
                                })}
                            </p>
                            <p className="mt-1 text-2xl font-medium text-foreground font-mono tabular-nums">
                                {formatMoney(simSuggestedPrice, currency)}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
