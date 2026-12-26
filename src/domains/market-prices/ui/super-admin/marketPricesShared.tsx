"use client";

import { useTranslations } from "next-intl";

export type MarketAdminTab =
    | "prices"
    | "history"
    | "items"
    | "taxonomy"
    | "reporters";
export type MarketDatePreset =
    | "today"
    | "yesterday"
    | "7d"
    | "30d"
    | "all"
    | "custom";

export function formatMarketYmd(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

export function getMarketPresetDates(preset: MarketDatePreset): {
    from?: string;
    to?: string;
} {
    const now = new Date();
    const today = formatMarketYmd(now);
    if (preset === "today") return { from: today, to: today };
    if (preset === "yesterday") {
        const y = new Date(now);
        y.setDate(now.getDate() - 1);
        const ymd = formatMarketYmd(y);
        return { from: ymd, to: ymd };
    }
    if (preset === "7d") {
        const d = new Date(now);
        d.setDate(now.getDate() - 6);
        return { from: formatMarketYmd(d), to: today };
    }
    if (preset === "30d") {
        const d = new Date(now);
        d.setDate(now.getDate() - 29);
        return { from: formatMarketYmd(d), to: today };
    }
    return {};
}

export function MarketPageControls({
    page,
    pages,
    setPage,
    label,
}: {
    page: number;
    pages: number;
    setPage: (p: number) => void;
    label: string;
}) {
    const t = useTranslations("marketPrices");
    if (page === 1 && pages <= 1) return null;
    return (
        <div className="flex items-center justify-end gap-3 text-sm">
            <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
            >
                {t("pagination.prev")}
            </button>
            {label} {page} / {pages}
            <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
            >
                {t("pagination.next")}
            </button>
        </div>
    );
}
