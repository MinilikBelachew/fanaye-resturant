import type {
    MenuEngineeringItem,
    MenuEngineeringQuadrant,
    MenuEngineeringResponse,
} from "@/context/services/menuEngineeringApi";
import {
    IMAGE_KEY_TO_URL,
    filePublicUrl,
    imageForDish,
} from "@/domains/catalog/application/menuImages";

export type PeriodPreset =
    | "today"
    | "7d"
    | "30d"
    | "90d"
    | "this_month"
    | "last_month"
    | "custom";

export type SortKey =
    | "name"
    | "quantitySold"
    | "menuMixPercent"
    | "price"
    | "plateCost"
    | "foodCostPercent"
    | "contributionMargin"
    | "totalContribution";

export type MenuEngineeringTranslateFn = (
    key: string,
    values?: Record<string, string | number | Date>,
) => string;

export interface QuadrantVisualStyle {
    emoji: string;
    hex: string;
    chip: string;
}

export const QUADRANT_STYLES: Record<
    MenuEngineeringQuadrant,
    QuadrantVisualStyle
> = {
    STAR: {
        emoji: "⭐",
        hex: "#f59e0b",
        chip: "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300",
    },
    PLOWHORSE: {
        emoji: "🐴",
        hex: "#0284c7",
        chip: "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300",
    },
    PUZZLE: {
        emoji: "🧩",
        hex: "#8b5cf6",
        chip: "bg-violet-500/10 text-violet-700 border-violet-500/20 dark:text-violet-300",
    },
    DOG: {
        emoji: "🐕",
        hex: "#f43f5e",
        chip: "bg-rose-500/10 text-rose-700 border-rose-500/20 dark:text-rose-300",
    },
    UNCLASSIFIED: {
        emoji: "❔",
        hex: "#94a3b8",
        chip: "bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-300",
    },
};

export function getQuadrantText(
    quadrant: MenuEngineeringQuadrant | string,
    t: MenuEngineeringTranslateFn,
) {
    const key = quadrant in QUADRANT_STYLES ? quadrant : "UNCLASSIFIED";
    return {
        label: t(`quadrants.${key}.label`),
        short: t(`quadrants.${key}.short`),
        action: t(`quadrants.${key}.action`),
    };
}

const KNOWN_COST_ISSUES = new Set([
    "NO_RECIPE",
    "UNCONVERTIBLE_UNIT",
    "MISSING_COST",
]);

export function getCostIssueLabel(
    issue: string,
    t: MenuEngineeringTranslateFn,
): string {
    return KNOWN_COST_ISSUES.has(issue) ? t(`costIssues.${issue}`) : issue;
}

export const PERIOD_PRESETS: readonly PeriodPreset[] = [
    "today",
    "7d",
    "30d",
    "90d",
    "this_month",
    "last_month",
    "custom",
];

export function toDateInput(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function resolvePresetRange(preset: PeriodPreset): {
    from: string;
    to: string;
} {
    const now = new Date();
    const today = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );

    const daysAgo = (days: number) =>
        new Date(today.getTime() - days * 86400000);

    switch (preset) {
        case "today":
            return { from: toDateInput(today), to: toDateInput(today) };
        case "7d":
            return { from: toDateInput(daysAgo(6)), to: toDateInput(today) };
        case "90d":
            return { from: toDateInput(daysAgo(89)), to: toDateInput(today) };
        case "this_month": {
            const first = new Date(
                Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
            );
            return { from: toDateInput(first), to: toDateInput(today) };
        }
        case "last_month": {
            const first = new Date(
                Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1),
            );
            const last = new Date(
                Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0),
            );
            return { from: toDateInput(first), to: toDateInput(last) };
        }
        case "30d":
        default:
            return { from: toDateInput(daysAgo(29)), to: toDateInput(today) };
    }
}

export function formatMoney(value: number | null, currency: string): string {
    if (value == null) return "—";
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${value.toFixed(2)} ${currency}`;
    }
}

export function formatPercent(value: number | null): string {
    return value == null ? "—" : `${value.toFixed(1)}%`;
}

export function resolveDishImage(
    item: MenuEngineeringItem,
): string | undefined {
    return (
        filePublicUrl(item.imageUrl) ??
        (item.imageKey ? IMAGE_KEY_TO_URL[item.imageKey] : undefined) ??
        imageForDish(item.name)
    );
}

function csvCell(value: unknown): string {
    const text = value == null ? "" : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportCsv(
    data: MenuEngineeringResponse,
    t: MenuEngineeringTranslateFn,
) {
    const header = [
        t("csv.dish"),
        t("csv.category"),
        t("csv.quadrant"),
        t("csv.sold"),
        t("csv.menuMixPercent"),
        t("csv.price"),
        t("csv.plateCost"),
        t("csv.foodCostPercent"),
        t("csv.contribution"),
        t("csv.totalContribution"),
        t("csv.suggestedPrice"),
        t("csv.priceGapPercent"),
        t("csv.unitsLastPeriod"),
        t("csv.volumeTrendPercent"),
        t("csv.unitsLastYear"),
        t("csv.yoyTrendPercent"),
        t("csv.momentum"),
        t("csv.varianceAdjustedCost"),
    ];
    const rows = data.items.map(item => [
        item.name,
        item.categoryName ?? t("uncategorized"),
        item.quadrant,
        item.quantitySold,
        item.menuMixPercent,
        item.price,
        item.plateCost ?? "",
        item.foodCostPercent ?? "",
        item.contributionMargin ?? "",
        item.totalContribution ?? "",
        item.suggestedPrice ?? "",
        item.priceGapPercent ?? "",
        item.previousQuantitySold,
        item.quantityTrendPercent ?? "",
        item.previousYearQuantitySold,
        item.yearOverYearTrendPercent ?? "",
        item.momentum,
        item.usageAdjustedPlateCost ?? "",
    ]);
    const csv = [header, ...rows]
        .map(row => row.map(csvCell).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `menu-engineering-${data.meta.from}-to-${data.meta.to}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
