"use client";

import {
    AlertTriangle,
    Award,
    CalendarRange,
    DollarSign,
    FileDown,
    Info,
    Percent,
    Printer,
    RefreshCw,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type {
    MenuEngineeringItem,
    MenuEngineeringMeta,
    MenuEngineeringResponse,
    MenuEngineeringSummary,
} from "@/context/services/menuEngineeringApi";
import { cn } from "@/lib/utils";
import { TargetsPopover } from "./TargetsPopover";
import {
    PERIOD_PRESETS,
    QUADRANT_STYLES,
    exportCsv,
    formatMoney,
    formatPercent,
    getCostIssueLabel,
    type PeriodPreset,
} from "./menuBoardUtils";

export function MenuBoardFiltersBar({
    preset,
    onSelectPreset,
    customFrom,
    onChangeCustomFrom,
    customTo,
    onChangeCustomTo,
    branchId,
    onChangeBranchId,
    branches,
    categoryId,
    onChangeCategoryId,
    categories,
    minQty,
    onChangeMinQty,
    includeInactive,
    onChangeIncludeInactive,
    meta,
    data,
    itemsLength,
    isFetching,
    onRefresh,
    shortPeriod,
}: {
    preset: PeriodPreset;
    onSelectPreset: (preset: PeriodPreset) => void;
    customFrom: string;
    onChangeCustomFrom: (val: string) => void;
    customTo: string;
    onChangeCustomTo: (val: string) => void;
    branchId: string;
    onChangeBranchId: (val: string) => void;
    branches: { id: string; name: string }[];
    categoryId: string;
    onChangeCategoryId: (val: string) => void;
    categories: { id: string; name: string }[];
    minQty: number;
    onChangeMinQty: (val: number) => void;
    includeInactive: boolean;
    onChangeIncludeInactive: (val: boolean) => void;
    meta: MenuEngineeringMeta | undefined;
    data: MenuEngineeringResponse | undefined;
    itemsLength: number;
    isFetching: boolean;
    onRefresh: () => void;
    shortPeriod: boolean;
}) {
    const t = useTranslations("menuEngineering");
    return (
        <div className="space-y-2 rounded-xl border border-border/60 bg-card/30 p-2.5 sm:space-y-2.5 sm:p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Period segmented tabs */}
                <div className="-mx-0.5 flex items-center gap-1 overflow-x-auto rounded-lg bg-muted/40 p-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                    {PERIOD_PRESETS.map(id => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => onSelectPreset(id)}
                            className={cn(
                                "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-normal transition-colors sm:px-2.5 sm:py-1 sm:text-xs sm:font-medium",
                                preset === id
                                    ? "border border-border/40 bg-background text-foreground"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {t(`presets.${id}`)}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-1.5">
                    <TargetsPopover
                        fallbackTarget={
                            meta?.targets.targetFoodCostPercent ?? 30
                        }
                        fallbackAlert={meta?.targets.foodCostAlertPercent ?? 35}
                    />

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!data || itemsLength === 0}
                        onClick={() => (data ? exportCsv(data, t) : undefined)}
                        className="h-8 gap-1.5 border-border/60 text-xs font-medium"
                    >
                        <FileDown className="size-3.5" />
                        {t("filters.csv")}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!data || itemsLength === 0}
                        onClick={() => window.print()}
                        className="h-8 gap-1.5 border-border/60 text-xs font-medium print:hidden"
                    >
                        <Printer className="size-3.5" />
                        {t("filters.print")}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onRefresh}
                        className="h-8 gap-1.5 border-border/60 text-xs font-medium"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                        />
                        {t("filters.refresh")}
                    </Button>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/30">
                {preset === "custom" ? (
                    <div className="flex items-center gap-1.5">
                        <CalendarRange className="size-3.5 text-muted-foreground" />
                        <input
                            type="date"
                            value={customFrom}
                            onChange={e => onChangeCustomFrom(e.target.value)}
                            className="h-8 rounded-lg border border-border/60 bg-background px-2 text-xs"
                        />
                        <span className="text-xs text-muted-foreground">
                            {t("filters.to")}
                        </span>
                        <input
                            type="date"
                            value={customTo}
                            onChange={e => onChangeCustomTo(e.target.value)}
                            className="h-8 rounded-lg border border-border/60 bg-background px-2 text-xs"
                        />
                    </div>
                ) : null}

                <select
                    value={branchId}
                    onChange={e => onChangeBranchId(e.target.value)}
                    className="h-8 rounded-lg border border-border/60 bg-background px-2.5 text-xs text-foreground focus:outline-none"
                >
                    <option value="">{t("filters.allBranches")}</option>
                    {branches.map(branch => (
                        <option key={branch.id} value={branch.id}>
                            {branch.name}
                        </option>
                    ))}
                </select>

                <select
                    value={categoryId}
                    onChange={e => onChangeCategoryId(e.target.value)}
                    className="h-8 rounded-lg border border-border/60 bg-background px-2.5 text-xs text-foreground focus:outline-none"
                >
                    <option value="">{t("filters.allCategories")}</option>
                    {categories.map(category => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </select>

                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {t("filters.minSold")}
                    <input
                        type="number"
                        min={0}
                        value={minQty}
                        onChange={e =>
                            onChangeMinQty(
                                Math.max(0, Number(e.target.value) || 0),
                            )
                        }
                        className="h-8 w-14 rounded-lg border border-border/60 bg-background px-2 text-xs font-mono"
                    />
                </label>

                <label className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                    <input
                        type="checkbox"
                        checked={includeInactive}
                        onChange={e =>
                            onChangeIncludeInactive(e.target.checked)
                        }
                        className="size-3.5 rounded border-border"
                    />
                    {t("filters.includeInactive")}
                </label>
            </div>

            {shortPeriod ? (
                <p className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                    <Info className="size-3" />
                    {t("filters.shortPeriodWarn")}
                </p>
            ) : null}
        </div>
    );
}

export function MenuBoardSummaryStrips({
    meta,
    currency,
    avgFoodCost,
    summary,
    items,
    costIssues,
    uncostedCount,
    onSelect,
}: {
    meta: MenuEngineeringMeta | undefined;
    currency: string;
    avgFoodCost: number | null;
    summary: MenuEngineeringSummary | undefined;
    items: MenuEngineeringItem[];
    costIssues: MenuEngineeringItem[];
    uncostedCount: number;
    onSelect: (id: string) => void;
}) {
    const t = useTranslations("menuEngineering");
    return (
        <>
            {/* KPI row */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-border/60 bg-card/30 p-2.5 sm:p-3.5">
                    <p className="text-[10px] font-normal text-muted-foreground sm:text-[11px] sm:font-medium">
                        {t("summary.revenue")}
                    </p>
                    <p className="mt-0.5 text-[15px] font-normal tracking-tight tabular-nums text-foreground sm:mt-1 sm:text-xl sm:font-medium">
                        {formatMoney(meta?.totalRevenue ?? 0, currency)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-[11px]">
                        {meta
                            ? t("summary.unitsAndItems", {
                                  units: meta.totalQuantitySold,
                                  items: meta.itemCount,
                              })
                            : "—"}
                    </p>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/30 p-2.5 sm:p-3.5">
                    <div className="flex items-center justify-between">
                        <p className="text-[10px] font-normal text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("summary.avgFoodCost")}
                        </p>
                        <Percent className="size-3 text-muted-foreground" />
                    </div>
                    <p className="mt-0.5 text-[15px] font-normal tracking-tight tabular-nums text-foreground sm:mt-1 sm:text-xl sm:font-medium">
                        {formatPercent(avgFoodCost)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-[11px]">
                        {meta && meta.foodCostAlertCount > 0
                            ? t("summary.overTarget", {
                                  count: meta.foodCostAlertCount,
                              })
                            : t("summary.plateCostFormula")}
                    </p>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/30 p-2.5 sm:p-3.5">
                    <div className="flex items-center justify-between">
                        <p className="text-[10px] font-normal text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("summary.totalContribution")}
                        </p>
                        <DollarSign className="size-3 text-muted-foreground" />
                    </div>
                    <p className="mt-0.5 text-[15px] font-normal tracking-tight tabular-nums text-foreground sm:mt-1 sm:text-xl sm:font-medium">
                        {formatMoney(meta?.totalContribution ?? 0, currency)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-[11px]">
                        {t("summary.marginFormula")}
                    </p>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/30 p-2.5 sm:p-3.5">
                    <div className="flex items-center justify-between">
                        <p className="text-[10px] font-normal text-muted-foreground sm:text-[11px] sm:font-medium">
                            {t("summary.recipeCoverage")}
                        </p>
                        <Award className="size-3 text-muted-foreground" />
                    </div>
                    <p className="mt-0.5 text-[15px] font-normal tracking-tight tabular-nums text-foreground sm:mt-1 sm:text-xl sm:font-medium">
                        {meta
                            ? `${meta.costedItemCount}/${meta.itemCount}`
                            : "—"}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground sm:mt-1 sm:text-[11px]">
                        {meta
                            ? t("summary.costedPercent", {
                                  percent:
                                      meta.recipeCoveragePercent.toFixed(0),
                              })
                            : "—"}
                    </p>
                </div>
            </div>

            {/* Waste & shrinkage variance */}
            {meta && meta.usageVariancePercent > 0 ? (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="size-4 shrink-0 text-amber-500" />
                        <div>
                            <span className="font-medium text-foreground">
                                {t("summary.varianceTitle")}{" "}
                            </span>
                            <span className="text-muted-foreground">
                                {t("summary.varianceDetail", {
                                    amount: formatMoney(
                                        meta.usageVarianceCost,
                                        currency,
                                    ),
                                })}
                            </span>
                        </div>
                    </div>
                    <span className="font-mono text-sm font-medium text-amber-700 dark:text-amber-400">
                        +{formatPercent(meta.usageVariancePercent)}
                    </span>
                </div>
            ) : null}

            {/* Quadrant summary strip */}
            {summary ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(["STAR", "PLOWHORSE", "PUZZLE", "DOG"] as const).map(
                        quadrant => {
                            const qm = QUADRANT_STYLES[quadrant];
                            const share =
                                meta && meta.totalRevenue > 0
                                    ? items
                                          .filter(i => i.quadrant === quadrant)
                                          .reduce(
                                              (sum, i) =>
                                                  sum +
                                                  (i.totalContribution ?? 0),
                                              0,
                                          )
                                    : 0;
                            return (
                                <div
                                    key={quadrant}
                                    className="rounded-xl border border-border/60 bg-card/30 p-2.5 sm:p-3"
                                >
                                    <div className="flex items-center gap-1.5 text-[11px] font-normal text-foreground sm:text-xs sm:font-medium">
                                        <span
                                            className="size-2 shrink-0 rounded-full"
                                            style={{ backgroundColor: qm.hex }}
                                        />
                                        <span>
                                            {t(`quadrants.${quadrant}.short`)}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[15px] font-normal tabular-nums text-foreground sm:mt-1.5 sm:text-lg sm:font-medium">
                                        {summary.quadrantCounts[quadrant]}
                                    </p>
                                    <p className="text-[10px] tabular-nums text-muted-foreground">
                                        {formatMoney(share, currency)}
                                    </p>
                                </div>
                            );
                        },
                    )}
                </div>
            ) : null}

            {/* Data quality strip */}
            {uncostedCount > 0 ? (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                        <Info className="size-3.5" />
                        {t("summary.uncostedTitle", { count: uncostedCount })}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {t("summary.uncostedDesc")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                        {costIssues.slice(0, 8).map(item => (
                            <button
                                key={item.menuItemId}
                                type="button"
                                onClick={() => onSelect(item.menuItemId)}
                                className="rounded-md border border-border/60 bg-background px-2 py-0.5 text-[10px] text-foreground transition-colors hover:bg-muted/40"
                            >
                                {item.name}
                                <span className="ml-1 text-muted-foreground">
                                    (
                                    {item.costIssues
                                        .map(issue =>
                                            getCostIssueLabel(issue, t),
                                        )
                                        .join(", ")}
                                    )
                                </span>
                            </button>
                        ))}
                        {uncostedCount > 8 ? (
                            <span className="px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                {t("summary.plusMore", {
                                    count: uncostedCount - 8,
                                })}
                            </span>
                        ) : null}
                    </div>
                </div>
            ) : null}
        </>
    );
}
