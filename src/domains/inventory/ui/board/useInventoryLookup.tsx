"use client";
import { lookupRows } from "./lookupRows";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useListInventoryIngredientsQuery,
    useListInventoryBalancesQuery,
    type InventoryIngredient,
    useListDriversQuery,
    useListVendorsQuery,
    type InventoryVendor,
    type InventoryDriver,
    type InventoryListParams,
} from "@/context/services/inventoryApi";

export function useLookupPage() {
    const t = useTranslations("inventory");
    const [input, setInput] = useState("");
    const [params, setParams] = useState({ page: 1, limit: 25, q: "" });
    useEffect(() => {
        const timer = setTimeout(
            () =>
                setParams(prev =>
                    prev.q === input.trim()
                        ? prev
                        : { ...prev, page: 1, q: input.trim() },
                ),
            250,
        );
        return () => clearTimeout(timer);
    }, [input]);
    function controls(pages = 1, busy = false) {
        return (
            <div
                className="flex items-center gap-2 p-1 text-xs"
                aria-busy={busy}
            >
                <input
                    type="search"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    aria-label={t("searchPlaceholder")}
                    placeholder={t("searchPlaceholder")}
                    className="min-w-0 flex-1 rounded-lg border bg-background p-2"
                />
                {pages > 1 || params.page > 1 ? (
                    <>
                        <button
                            type="button"
                            disabled={busy || params.page <= 1}
                            onClick={() =>
                                setParams(p => ({ ...p, page: p.page - 1 }))
                            }
                        >
                            {t("prev")}
                        </button>
                        <span>
                            {params.page}/{pages}
                        </span>
                        <button
                            type="button"
                            disabled={busy || params.page >= pages}
                            onClick={() =>
                                setParams(p => ({ ...p, page: p.page + 1 }))
                            }
                        >
                            {t("next")}
                        </button>
                    </>
                ) : null}
            </div>
        );
    }
    return { params, controls };
}

export function useIngredientLookup(locationId?: string, skip = false) {
    const { params, controls } = useLookupPage();
    const { currentData, isFetching } = useListInventoryIngredientsQuery(
        { ...params, locationId: locationId || undefined },
        { skip },
    );
    // Keep selected lines visible when changing the search or page.
    const [picked, setPicked] = useState<{
        location?: string;
        items: InventoryIngredient[];
    }>({ items: [] });
    const rows = useMemo(
        () =>
            lookupRows(
                currentData?.data ?? [],
                picked.items,
                picked.location === locationId,
            ),
        [picked, currentData, locationId],
    );
    function remember(id: string) {
        const row = rows.find(i => i.id === id);
        if (row)
            setPicked(prev => ({
                location: locationId,
                items: [
                    ...(prev.location === locationId
                        ? prev.items.filter(i => i.id !== id)
                        : []),
                    row,
                ],
            }));
    }
    return {
        rows,
        pageRows: currentData?.data ?? [],
        isFetching,
        remember,
        controls: controls(currentData?.meta.totalPages, isFetching),
    };
}

export function useStockLookup(locationId?: string) {
    const { params, controls } = useLookupPage();
    const { currentData, isFetching } = useListInventoryBalancesQuery(
        { ...params, locationId },
        { skip: !locationId },
    );
    return {
        data: currentData,
        controls: controls(currentData?.meta.totalPages, isFetching),
    };
}

function useSelectedOption<T extends { id: string }>(data: T[] | undefined) {
    const [selected, pin] = useState<T>();
    const rows = useMemo(
        () => lookupRows(data ?? [], selected ? [selected] : [], true),
        [data, selected],
    );
    function choose(id: string) {
        pin(rows.find(row => row.id === id));
    }
    return { rows, pin, choose };
}
export function useDriverLookup(skip = false) {
    const { params, controls } = useLookupPage();
    const { currentData, isLoading } = useListDriversQuery(
        { ...params, status: "ACTIVE" },
        { skip },
    );
    const selection = useSelectedOption<InventoryDriver>(currentData?.data);
    return {
        ...selection,
        isLoading,
        total: currentData?.meta.total ?? 0,
        controls: controls(currentData?.meta.totalPages, isLoading),
    };
}
export function useVendorLookup(
    skip: boolean,
    scope?: Pick<InventoryListParams, "branchId" | "scope">,
) {
    const { params, controls } = useLookupPage();
    const { currentData, isLoading } = useListVendorsQuery(
        { ...params, status: "ACTIVE", ...scope },
        { skip },
    );
    const selection = useSelectedOption<InventoryVendor>(currentData?.data);
    return {
        ...selection,
        controls: controls(currentData?.meta.totalPages, isLoading),
    };
}
