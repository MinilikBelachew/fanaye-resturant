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

export interface QuadrantMeta {
    label: string;
    short: string;
    emoji: string;
    action: string;
    hex: string;
    chip: string;
}

export const QUADRANT_META: Record<MenuEngineeringQuadrant, QuadrantMeta> = {
    STAR: {
        label: "Star",
        short: "Stars",
        emoji: "⭐",
        action: "High volume, high margin. Feature it, protect quality and keep it prominent on the menu.",
        hex: "#f59e0b",
        chip: "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300",
    },
    PLOWHORSE: {
        label: "Plowhorse",
        short: "Plowhorses",
        emoji: "🐴",
        action: "Sells well but thin margin. Trim portion cost, adjust the price, or upsell a side or drink.",
        hex: "#0284c7",
        chip: "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300",
    },
    PUZZLE: {
        label: "Puzzle",
        short: "Puzzles",
        emoji: "🧩",
        action: "Great margin but low sales. Rename or re-describe it, reposition it on the menu, and train staff to recommend it.",
        hex: "#8b5cf6",
        chip: "bg-violet-500/10 text-violet-700 border-violet-500/20 dark:text-violet-300",
    },
    DOG: {
        label: "Dog",
        short: "Dogs",
        emoji: "🐕",
        action: "Low volume, low margin. Remove it or fully reinvent the dish.",
        hex: "#f43f5e",
        chip: "bg-rose-500/10 text-rose-700 border-rose-500/20 dark:text-rose-300",
    },
    UNCLASSIFIED: {
        label: "Unclassified",
        short: "Unclassified",
        emoji: "❔",
        action: "Add a recipe (and ingredient costs) so this item can be placed in the matrix.",
        hex: "#94a3b8",
        chip: "bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-300",
    },
};

export const COST_ISSUE_LABELS: Record<string, string> = {
    NO_RECIPE: "Needs recipe",
    UNCONVERTIBLE_UNIT: "Unit not convertible",
    MISSING_COST: "Missing ingredient cost",
};

export const PRESETS: { id: PeriodPreset; label: string }[] = [
    { id: "today", label: "Today" },
    { id: "7d", label: "7D" },
    { id: "30d", label: "30D" },
    { id: "90d", label: "90D" },
    { id: "this_month", label: "This month" },
    { id: "last_month", label: "Last month" },
    { id: "custom", label: "Custom" },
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

export function exportCsv(data: MenuEngineeringResponse) {
    const header = [
        "Dish",
        "Category",
        "Quadrant",
        "Sold",
        "Menu mix %",
        "Price",
        "Plate cost",
        "Food cost %",
        "Contribution",
        "Total contribution",
        "Suggested price",
        "Price gap %",
        "Units last period",
        "Volume trend %",
        "Units last year",
        "YoY trend %",
        "Momentum",
        "Variance-adjusted cost",
    ];
    const rows = data.items.map(item => [
        item.name,
        item.categoryName ?? "Uncategorized",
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
