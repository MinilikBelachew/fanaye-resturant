"use client";

import { AlertTriangle, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MenuEngineeringItem } from "@/context/services/menuEngineeringApi";
import { cn } from "@/lib/utils";
import {
    QUADRANT_STYLES,
    formatMoney,
    formatPercent,
    resolveDishImage,
    type SortKey,
} from "./menuBoardUtils";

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

function Sparkline({ series }: { series: number[] }) {
    const t = useTranslations("menuEngineering");
    if (series.length < 2) {
        return <span className="text-[10px] text-muted-foreground">—</span>;
    }
    const w = 60;
    const h = 18;
    const max = Math.max(...series, 1);
    const step = w / (series.length - 1);
    const points = series
        .map((value, index) => `${index * step},${h - (value / max) * h}`)
        .join(" ");
    const rising = series[series.length - 1] >= series[0];
    return (
        <svg
            viewBox={`0 0 ${w} ${h}`}
            className="h-4 w-[60px]"
            preserveAspectRatio="none"
            role="img"
            aria-label={t("table.salesTrendAria")}
        >
            <polyline
                points={points}
                fill="none"
                strokeWidth={1.25}
                className={cn(
                    rising ? "stroke-emerald-500/80" : "stroke-rose-500/80",
                )}
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}

function MomentumBadge({
    momentum,
}: {
    momentum: "RISING" | "FALLING" | "FLAT";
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

function SortableTh({
    label,
    active,
    dir,
    onClick,
    align = "right",
}: {
    label: string;
    active: boolean;
    dir: "asc" | "desc";
    onClick: () => void;
    align?: "left" | "right";
}) {
    return (
        <th
            className={cn(
                "cursor-pointer select-none px-3 py-2.5 font-medium transition-colors hover:text-foreground",
                align === "left" ? "text-left" : "text-right",
            )}
            onClick={onClick}
        >
            <span
                className={cn(
                    "inline-flex items-center gap-0.5",
                    active && "text-foreground",
                )}
            >
                {label}
                {active ? (
                    dir === "asc" ? (
                        <ArrowUpRight className="size-3" />
                    ) : (
                        <ArrowDownRight className="size-3" />
                    )
                ) : null}
            </span>
        </th>
    );
}

export function MenuEngineeringTable({
    items,
    currency,
    sortKey,
    sortDir,
    onToggleSort,
    onSelect,
}: {
    items: MenuEngineeringItem[];
    currency: string;
    sortKey: SortKey;
    sortDir: "asc" | "desc";
    onToggleSort: (key: SortKey) => void;
    onSelect: (id: string) => void;
}) {
    const t = useTranslations("menuEngineering");
    return (
        <div className="overflow-x-auto rounded-xl border border-border/60 bg-card/20">
            <table className="w-full min-w-[1020px] text-xs">
                <thead className="border-b border-border/50 bg-muted/20 text-[10px] text-muted-foreground">
                    <tr>
                        <SortableTh
                            label={t("table.cols.dish")}
                            active={sortKey === "name"}
                            dir={sortDir}
                            onClick={() => onToggleSort("name")}
                            align="left"
                        />
                        <th className="px-3 py-2.5 text-left font-medium">
                            {t("table.cols.quadrant")}
                        </th>
                        <SortableTh
                            label={t("table.cols.sold")}
                            active={sortKey === "quantitySold"}
                            dir={sortDir}
                            onClick={() => onToggleSort("quantitySold")}
                        />
                        <SortableTh
                            label={t("table.cols.mix")}
                            active={sortKey === "menuMixPercent"}
                            dir={sortDir}
                            onClick={() => onToggleSort("menuMixPercent")}
                        />
                        <SortableTh
                            label={t("table.cols.price")}
                            active={sortKey === "price"}
                            dir={sortDir}
                            onClick={() => onToggleSort("price")}
                        />
                        <SortableTh
                            label={t("table.cols.plateCost")}
                            active={sortKey === "plateCost"}
                            dir={sortDir}
                            onClick={() => onToggleSort("plateCost")}
                        />
                        <SortableTh
                            label={t("table.cols.foodCost")}
                            active={sortKey === "foodCostPercent"}
                            dir={sortDir}
                            onClick={() => onToggleSort("foodCostPercent")}
                        />
                        <SortableTh
                            label={t("table.cols.contribution")}
                            active={sortKey === "contributionMargin"}
                            dir={sortDir}
                            onClick={() => onToggleSort("contributionMargin")}
                        />
                        <SortableTh
                            label={t("table.cols.totalContribution")}
                            active={sortKey === "totalContribution"}
                            dir={sortDir}
                            onClick={() => onToggleSort("totalContribution")}
                        />
                        <th className="px-3 py-2.5 text-right font-medium">
                            {t("table.cols.suggested")}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                            {t("table.cols.trend")}
                        </th>
                        <th className="px-3 py-2.5 text-right font-medium">
                            {t("table.cols.momentum")}
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                    {items.map(item => {
                        const qm = QUADRANT_STYLES[item.quadrant];
                        const dishImg = resolveDishImage(item);
                        return (
                            <tr
                                key={item.menuItemId}
                                onClick={() => onSelect(item.menuItemId)}
                                className={cn(
                                    "cursor-pointer transition-colors hover:bg-muted/30",
                                    item.foodCostAlert && "bg-rose-500/[0.02]",
                                )}
                            >
                                <td className="px-3 py-2">
                                    <div className="flex items-center gap-2.5">
                                        {dishImg ? (
                                            <img
                                                src={dishImg}
                                                alt={item.name}
                                                className="size-7 shrink-0 rounded-md object-cover border border-border/40"
                                            />
                                        ) : (
                                            <div
                                                className="flex size-7 shrink-0 items-center justify-center rounded-md border text-[9px] font-mono text-muted-foreground"
                                                style={{
                                                    borderColor: `${qm.hex}40`,
                                                    backgroundColor: `${qm.hex}10`,
                                                }}
                                            >
                                                {item.name
                                                    .slice(0, 2)
                                                    .toUpperCase()}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-foreground">
                                                {item.name}
                                            </p>
                                            <p className="truncate text-[10px] text-muted-foreground">
                                                {item.categoryName ??
                                                    t("uncategorized")}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-3 py-2">
                                    <span
                                        className={cn(
                                            "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-medium",
                                            qm.chip,
                                        )}
                                    >
                                        {qm.emoji}{" "}
                                        {t(`quadrants.${item.quadrant}.label`)}
                                    </span>
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {item.quantitySold}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {formatPercent(item.menuMixPercent)}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {formatMoney(item.price, currency)}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {formatMoney(item.plateCost, currency)}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {formatPercent(item.foodCostPercent)}
                                    {item.foodCostAlert ? (
                                        <AlertTriangle className="ml-1 inline size-2.5 text-rose-500" />
                                    ) : null}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {formatMoney(
                                        item.contributionMargin,
                                        currency,
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right font-medium tabular-nums font-mono text-[11px] text-foreground">
                                    {formatMoney(
                                        item.totalContribution,
                                        currency,
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums font-mono text-[11px]">
                                    {item.suggestedPrice != null ? (
                                        <span className="inline-flex flex-col items-end leading-tight">
                                            <span>
                                                {formatMoney(
                                                    item.suggestedPrice,
                                                    currency,
                                                )}
                                            </span>
                                            {item.priceGapPercent != null ? (
                                                <span
                                                    className={cn(
                                                        "text-[9px]",
                                                        item.priceGapPercent < 0
                                                            ? "text-rose-600 dark:text-rose-400"
                                                            : "text-emerald-600 dark:text-emerald-400",
                                                    )}
                                                >
                                                    {item.priceGapPercent > 0
                                                        ? "+"
                                                        : ""}
                                                    {item.priceGapPercent.toFixed(
                                                        0,
                                                    )}
                                                    %
                                                </span>
                                            ) : null}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            —
                                        </span>
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right">
                                    <TrendBadge
                                        value={item.quantityTrendPercent}
                                    />
                                </td>
                                <td className="px-3 py-2">
                                    <div className="flex items-center justify-end gap-1.5">
                                        <Sparkline series={item.series} />
                                        <MomentumBadge
                                            momentum={item.momentum}
                                        />
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
