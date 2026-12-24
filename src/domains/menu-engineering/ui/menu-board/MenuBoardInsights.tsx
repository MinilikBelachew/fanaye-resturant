"use client";

import type { ReactNode } from "react";
import {
    AlertTriangle,
    ArrowUpRight,
    Flame,
    Star,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import type {
    MenuEngineeringCostSpike,
    MenuEngineeringSummary,
    MenuEngineeringVarianceItem,
} from "@/context/services/menuEngineeringApi";
import { cn } from "@/lib/utils";
import { formatMoney } from "./menuBoardUtils";

function AttentionCard({
    title,
    description,
    icon,
    items,
    onSelect,
    badge,
    badgeCls,
    isCostSpike = false,
}: {
    title: string;
    description: string;
    icon: ReactNode;
    items: { menuItemId: string; name: string }[];
    onSelect: (id: string) => void;
    badge: string;
    badgeCls: string;
    isCostSpike?: boolean;
}) {
    return (
        <div className="rounded-xl border border-border/60 bg-card/30 p-3.5 transition-colors hover:border-border">
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                    <div className="text-muted-foreground">{icon}</div>
                    <h3 className="text-xs font-medium text-foreground">
                        {title}
                    </h3>
                </div>
                <span
                    className={cn(
                        "rounded-full border px-2 py-0.5 text-[9px] font-medium tracking-wide",
                        badgeCls,
                    )}
                >
                    {badge}
                </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground line-clamp-1">
                {description}
            </p>
            <div className="mt-3 space-y-1">
                {items.length === 0 ? (
                    <p className="text-[11px] italic text-muted-foreground">
                        No items
                    </p>
                ) : (
                    items.map(item => (
                        <button
                            key={item.menuItemId}
                            type="button"
                            onClick={() =>
                                !isCostSpike && onSelect(item.menuItemId)
                            }
                            className={cn(
                                "flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-xs transition-colors",
                                isCostSpike
                                    ? "cursor-default text-muted-foreground"
                                    : "text-foreground hover:bg-muted/40",
                            )}
                        >
                            <span className="truncate">{item.name}</span>
                            {!isCostSpike && (
                                <ArrowUpRight className="size-3 shrink-0 text-muted-foreground opacity-60" />
                            )}
                        </button>
                    ))
                )}
            </div>
        </div>
    );
}

function CostIntelligencePanel({
    spikes,
    varianceItems,
    currency,
    onSelect,
}: {
    spikes: MenuEngineeringCostSpike[];
    varianceItems: MenuEngineeringVarianceItem[];
    currency: string;
    onSelect: (id: string) => void;
}) {
    if (spikes.length === 0 && varianceItems.length === 0) {
        return null;
    }
    return (
        <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Flame className="size-3.5 text-rose-500" />
                    <span>Ingredient cost spikes</span>
                </div>
                <div className="mt-3 space-y-2">
                    {spikes.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                            No recent cost spikes.
                        </p>
                    ) : (
                        spikes.map(spike => (
                            <div
                                key={spike.ingredientId}
                                className="flex items-center justify-between gap-2 text-xs"
                            >
                                <span className="min-w-0 truncate text-foreground">
                                    {spike.ingredientName}
                                </span>
                                <span className="shrink-0 text-right tabular-nums text-xs">
                                    <span className="text-muted-foreground">
                                        {formatMoney(
                                            spike.previousCost,
                                            currency,
                                        )}
                                        {" → "}
                                    </span>
                                    {formatMoney(spike.latestCost, currency)}
                                    <span className="ml-1.5 inline-flex items-center gap-0.5 font-medium text-rose-600 dark:text-rose-400">
                                        +{spike.changePercent.toFixed(0)}%
                                    </span>
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <AlertTriangle className="size-3.5 text-amber-500" />
                    <span>True cost vs standard</span>
                </div>
                <div className="mt-3 space-y-2">
                    {varianceItems.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                            Waste and shrinkage are within normal range.
                        </p>
                    ) : (
                        varianceItems.map(row => (
                            <button
                                key={row.menuItemId}
                                type="button"
                                onClick={() => onSelect(row.menuItemId)}
                                className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition-colors hover:bg-muted/40"
                            >
                                <span className="min-w-0 truncate text-foreground">
                                    {row.name}
                                </span>
                                <span className="shrink-0 tabular-nums text-xs">
                                    <span className="text-muted-foreground">
                                        {formatMoney(row.plateCost, currency)}
                                        {" → "}
                                    </span>
                                    {formatMoney(
                                        row.adjustedPlateCost,
                                        currency,
                                    )}
                                    <span className="ml-1.5 font-medium text-amber-600 dark:text-amber-400">
                                        +{row.deltaPercent.toFixed(0)}%
                                    </span>
                                </span>
                            </button>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

function RankedList({
    title,
    icon,
    rows,
    onSelect,
}: {
    title: string;
    icon: ReactNode;
    rows: { id: string; name: string; value: string }[];
    onSelect: (id: string) => void;
}) {
    return (
        <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <span className="text-muted-foreground">{icon}</span>
                <span>{title}</span>
            </div>
            <div className="mt-3 space-y-1.5">
                {rows.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No data</p>
                ) : (
                    rows.map(row => (
                        <button
                            key={row.id}
                            type="button"
                            onClick={() => onSelect(row.id)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors hover:bg-muted/40"
                        >
                            <span className="min-w-0 truncate text-foreground">
                                {row.name}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                                {row.value}
                            </span>
                        </button>
                    ))
                )}
            </div>
        </div>
    );
}

export function MenuBoardPriorityInsights({
    summary,
    foodCostAlertCount,
    onSelect,
}: {
    summary: MenuEngineeringSummary;
    foodCostAlertCount?: number;
    onSelect: (id: string) => void;
}) {
    return (
        <div className="space-y-2.5">
            <h2 className="text-xs font-medium text-muted-foreground">
                Priority Insights
            </h2>
            <div className="grid gap-3 md:grid-cols-3">
                <AttentionCard
                    title="Top performers"
                    description="Dishes generating strong sales & margins."
                    icon={<Star className="size-3.5 text-amber-500" />}
                    items={summary.fastestSellers.slice(0, 3)}
                    onSelect={onSelect}
                    badge="High profit"
                    badgeCls="bg-emerald-500/5 text-emerald-700 border-emerald-500/20"
                />
                <AttentionCard
                    title="High-cost dishes"
                    description="Dishes with high ingredient cost ratios."
                    icon={<Flame className="size-3.5 text-rose-500" />}
                    items={summary.highestFoodCostItems.slice(0, 3)}
                    onSelect={onSelect}
                    badge={
                        foodCostAlertCount
                            ? `${foodCostAlertCount} alerts`
                            : "Review"
                    }
                    badgeCls="bg-rose-500/5 text-rose-700 border-rose-500/20"
                />
                <AttentionCard
                    title="Slow movers"
                    description="Low volume items with limited contribution."
                    icon={<TrendingDown className="size-3.5 text-sky-500" />}
                    items={summary.slowestSellers.slice(0, 3)}
                    onSelect={onSelect}
                    badge="Low volume"
                    badgeCls="bg-sky-500/5 text-sky-700 border-sky-500/20"
                />
            </div>
        </div>
    );
}

export function MenuBoardBottomInsights({
    summary,
    currency,
    onSelect,
}: {
    summary: MenuEngineeringSummary;
    currency: string;
    onSelect: (id: string) => void;
}) {
    return (
        <>
            <CostIntelligencePanel
                spikes={summary.costSpikes}
                varianceItems={summary.varianceAdjustedItems}
                currency={currency}
                onSelect={onSelect}
            />

            <div className="grid gap-3 md:grid-cols-3">
                <RankedList
                    title="Fastest sellers"
                    icon={<TrendingUp className="size-3.5" />}
                    rows={summary.fastestSellers.map(row => ({
                        id: row.menuItemId,
                        name: row.name,
                        value: `${row.quantitySold} sold`,
                    }))}
                    onSelect={onSelect}
                />
                <RankedList
                    title="Slowest sellers"
                    icon={<TrendingDown className="size-3.5" />}
                    rows={summary.slowestSellers.map(row => ({
                        id: row.menuItemId,
                        name: row.name,
                        value: `${row.quantitySold} sold`,
                    }))}
                    onSelect={onSelect}
                />
                <RankedList
                    title="Top contribution"
                    icon={<Star className="size-3.5" />}
                    rows={summary.topContributionItems.map(row => ({
                        id: row.menuItemId,
                        name: row.name,
                        value: formatMoney(row.totalContribution, currency),
                    }))}
                    onSelect={onSelect}
                />
            </div>
        </>
    );
}
