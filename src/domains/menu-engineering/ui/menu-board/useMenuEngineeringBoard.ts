"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useListBranchesQuery } from "@/context/services/branchesApi";
import { useAdminMenuMetaQuery } from "@/context/services/menuApi";
import { useGetMenuEngineeringQuery } from "@/context/services/menuEngineeringApi";
import {
    resolvePresetRange,
    type PeriodPreset,
    type SortKey,
} from "./menuBoardUtils";

export function useMenuEngineeringBoard() {
    const router = useRouter();
    const pathname = usePathname();
    const [preset, setPreset] = useState<PeriodPreset>("30d");
    const [customFrom, setCustomFrom] = useState("");
    const [customTo, setCustomTo] = useState("");
    const [branchId, setBranchId] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [minQty, setMinQty] = useState(0);
    const [includeInactive, setIncludeInactive] = useState(false);
    const [sortKey, setSortKey] = useState<SortKey>("totalContribution");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

    function handleSelect(id: string) {
        router.push(`${pathname}/${id}`);
    }

    const range = useMemo(() => {
        if (preset === "custom") {
            return {
                from: customFrom || undefined,
                to: customTo || undefined,
            };
        }
        return resolvePresetRange(preset);
    }, [preset, customFrom, customTo]);

    const queryArgs = useMemo(
        () => ({
            from: range.from,
            to: range.to,
            branchId: branchId || undefined,
            categoryId: categoryId || undefined,
            minQty: minQty > 0 ? minQty : undefined,
            includeInactive,
        }),
        [range, branchId, categoryId, minQty, includeInactive],
    );

    const { data, isLoading, isFetching, isError, refetch } =
        useGetMenuEngineeringQuery(queryArgs);
    const { data: branchesData } = useListBranchesQuery();
    const { data: menuMeta } = useAdminMenuMetaQuery();

    const currency = data?.meta.currencyCode ?? "ETB";
    const items = useMemo(() => data?.items ?? [], [data?.items]);
    const meta = data?.meta;
    const summary = data?.summary;

    const sortedItems = useMemo(() => {
        const list = [...items];
        list.sort((a, b) => {
            const dir = sortDir === "asc" ? 1 : -1;
            if (sortKey === "name") {
                return a.name.localeCompare(b.name) * dir;
            }
            const av = (a[sortKey] ?? -Infinity) as number;
            const bv = (b[sortKey] ?? -Infinity) as number;
            return (av - bv) * dir;
        });
        return list;
    }, [items, sortKey, sortDir]);

    const costIssues = items.filter(item => !item.costComplete);
    const uncostedCount = costIssues.length;

    function toggleSort(key: SortKey) {
        if (sortKey === key) {
            setSortDir(dir => (dir === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(key === "name" ? "asc" : "desc");
        }
    }

    const shortPeriod =
        meta != null &&
        (new Date(meta.to).getTime() - new Date(meta.from).getTime()) /
            86400000 <
            6;

    const avgFoodCost =
        meta && meta.totalRevenue > 0
            ? (items.reduce(
                  (sum, item) =>
                      sum + (item.plateCost ?? 0) * item.quantitySold,
                  0,
              ) /
                  meta.totalRevenue) *
              100
            : null;

    return {
        preset,
        setPreset,
        customFrom,
        setCustomFrom,
        customTo,
        setCustomTo,
        branchId,
        setBranchId,
        categoryId,
        setCategoryId,
        minQty,
        setMinQty,
        includeInactive,
        setIncludeInactive,
        sortKey,
        sortDir,
        toggleSort,
        handleSelect,
        data,
        isLoading,
        isFetching,
        isError,
        refetch,
        branches: branchesData?.data ?? [],
        categories: menuMeta?.data.categories ?? [],
        currency,
        items,
        meta,
        summary,
        sortedItems,
        costIssues,
        uncostedCount,
        shortPeriod,
        avgFoodCost,
    };
}
