"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    useGetBranchAnalyticsQuery,
    type BranchAnalyticsItem,
    type BranchAnalyticsMenuItem,
} from "@/context/services/inventoryApi";
import { useCanSeeInventoryMoney } from "@/domains/inventory/application/inventoryMoneyVisibility";
import {
    toAnalyticsQuery,
    type AnalyticsRangeState,
} from "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { DayItems, MenuRow } from "./branchAnalyticsTypes";

export type AnalyticsTableTab = "items" | "menu" | "sheet";

export function parseAnalyticsTableTab(
    raw: string | null | undefined,
): AnalyticsTableTab {
    if (raw === "menu" || raw === "sheet") return raw;
    return "items";
}

export function useBranchAnalyticsBoard() {
    const showMoney = useCanSeeInventoryMoney();
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const [rangeState, setRangeState] = useState<AnalyticsRangeState>({
        preset: "today",
    });
    const analyticsQuery = useMemo(
        () => toAnalyticsQuery(rangeState),
        [rangeState],
    );
    const [selected, setSelected] = useState<BranchAnalyticsItem | null>(null);
    const [menuSelected, setMenuSelected] =
        useState<BranchAnalyticsMenuItem | null>(null);
    const tableTab = parseAnalyticsTableTab(searchParams.get("tab"));
    const [kindFilter, setKindFilter] = useState<string>("ALL");
    const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
    const [page, setPage] = useState(1);
    const [menuPage, setMenuPage] = useState(1);

    const { data, isLoading, isError } =
        useGetBranchAnalyticsQuery(analyticsQuery);

    const analytics = data?.data;

    const trend = useMemo(() => {
        if (!analytics) return [];
        const max = Math.max(
            ...analytics.trend.map(d => Math.max(d.used, d.received)),
            0,
        );
        return analytics.trend.map(d => {
            const [y, m, day] = d.date.split("-").map(Number);
            const date = new Date(y, m - 1, day);
            return {
                ...d,
                label: String(day),
                dayName: date.toLocaleDateString(undefined, {
                    weekday: "short",
                }),
                usedPct: max > 0 ? (d.used / max) * 100 : 0,
                receivedPct: max > 0 ? (d.received / max) * 100 : 0,
            };
        });
    }, [analytics]);

    const daysCount = trend.length || 1;

    const usedItemsByDay = useMemo<DayItems[]>(() => {
        if (!analytics) return [];
        return analytics.trend.map((_, i) => {
            const list = analytics.items
                .map(it => ({
                    ingredientId: it.ingredientId,
                    name: it.name,
                    unit: it.unit,
                    qty: it.dailyUsed[i] ?? 0,
                }))
                .filter(x => x.qty > 0)
                .sort((a, b) => b.qty - a.qty);
            return {
                items: list.slice(0, 6),
                extra: Math.max(0, list.length - 6),
            };
        });
    }, [analytics]);

    const receivedItemsByDay = useMemo<DayItems[]>(() => {
        if (!analytics) return [];
        return analytics.trend.map((_, i) => {
            const list = analytics.items
                .map(it => ({
                    ingredientId: it.ingredientId,
                    name: it.name,
                    unit: it.unit,
                    qty: it.dailyReceived[i] ?? 0,
                }))
                .filter(x => x.qty > 0)
                .sort((a, b) => b.qty - a.qty);
            return {
                items: list.slice(0, 6),
                extra: Math.max(0, list.length - 6),
            };
        });
    }, [analytics]);

    const menuRows = useMemo<MenuRow[]>(() => {
        const rows: MenuRow[] = [];
        for (const m of analytics?.menuItems ?? []) {
            for (const ing of m.ingredients) {
                rows.push({
                    key: `${m.name}|${ing.ingredientId}`,
                    menuName: m.name,
                    menuValue: m.value,
                    ingredientId: ing.ingredientId,
                    ingredientName: ing.name,
                    unit: ing.unit,
                    totalQty: ing.totalQty,
                    value: ing.value,
                    daily: ing.daily,
                });
            }
        }
        return rows;
    }, [analytics]);

    const resetFilters = () => {
        setKindFilter("ALL");
        setCategoryFilter("ALL");
        setPage(1);
        setMenuPage(1);
    };

    const pickRange = (next: AnalyticsRangeState) => {
        setRangeState(next);
        resetFilters();
        setSelected(null);
        setMenuSelected(null);
    };

    const switchTableTab = (tab: AnalyticsTableTab) => {
        resetFilters();
        setSelected(null);
        setMenuSelected(null);
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", tab);
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    };

    const categoryOptions = useMemo(() => {
        if (!analytics) return [] as { id: string; name: string }[];
        const map = new Map<string, string>();
        for (const item of analytics.items) {
            if (item.categoryId && item.categoryName) {
                map.set(item.categoryId, item.categoryName);
            }
        }
        return Array.from(map.entries())
            .map(([id, name]) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [analytics]);

    const filteredItems = useMemo(() => {
        if (!analytics) return [];
        return analytics.items.filter(row => {
            const kind = (row.itemKind ?? "RAW").toUpperCase();
            if (kindFilter !== "ALL" && kind !== kindFilter) return false;
            if (categoryFilter === "NONE") {
                if (row.categoryId) return false;
            } else if (
                categoryFilter !== "ALL" &&
                row.categoryId !== categoryFilter
            ) {
                return false;
            }
            return true;
        });
    }, [analytics, kindFilter, categoryFilter]);

    return {
        showMoney,
        rangeState,
        pickRange,
        selected,
        setSelected,
        menuSelected,
        setMenuSelected,
        tableTab,
        switchTableTab,
        kindFilter,
        setKindFilter,
        categoryFilter,
        setCategoryFilter,
        page,
        setPage,
        menuPage,
        setMenuPage,
        isLoading,
        isError,
        analytics,
        trend,
        daysCount,
        usedItemsByDay,
        receivedItemsByDay,
        menuRows,
        resetFilters,
        categoryOptions,
        filteredItems,
        filteredMenuRows: menuRows,
    };
}
