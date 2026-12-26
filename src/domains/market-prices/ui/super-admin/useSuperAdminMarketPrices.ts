"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    useBulkUpsertMarketPricesMutation,
    useGetMyMarketCapabilitiesQuery,
    useListAdminMarketItemsQuery,
    useListAdminMarketMetadataQuery,
    useListMarketReportersQuery,
    useListPublicMarketHistoryQuery,
    useUpsertMarketPriceMutation,
} from "@/context/services/marketPricesApi";
import { useCalendarMode } from "@/hooks/useCalendarMode";
import { toast } from "@/lib/toast";
import {
    formatMarketYmd,
    getMarketPresetDates,
    type MarketAdminTab,
    type MarketDatePreset,
} from "./marketPricesShared";
import {
    showMarketApiError,
    useMarketPriceAdminMutations,
} from "./useMarketPriceAdminMutations";

export function useSuperAdminMarketPrices() {
    const locale = useLocale();
    const t = useTranslations("marketPrices");
    const { calendarMode } = useCalendarMode();
    const [tab, setTab] = useState<MarketAdminTab>("prices");
    const [search, setSearch] = useState("");
    const [categoryId, setCategoryId] = useState("ALL");
    const [priceMarketplaceId, setPriceMarketplaceId] = useState("ALL");

    const [datePreset, setDatePreset] = useState<MarketDatePreset>("7d");
    const [customDateFrom, setCustomDateFrom] = useState(() =>
        formatMarketYmd(new Date()),
    );
    const [customDateTo, setCustomDateTo] = useState(() =>
        formatMarketYmd(new Date()),
    );
    const [itemPage, setItemPage] = useState(1);
    const [historyPage, setHistoryPage] = useState(1);
    const [historyItemId, setHistoryItemId] = useState("ALL");
    const [historyMarketplaceId, setHistoryMarketplaceId] = useState("ALL");

    const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
    const [savingKey, setSavingKey] = useState<string | null>(null);

    const {
        data: caps,
        isLoading: isLoadingCaps,
        isError: isCapsError,
        refetch: refetchCaps,
    } = useGetMyMarketCapabilitiesQuery();
    const { data: meta } = useListAdminMarketMetadataQuery({
        includeInactive: true,
    });
    const { data: itemsData, isLoading: isLoadingItems } =
        useListAdminMarketItemsQuery({
            page: itemPage,
            limit: 50,
            search: search.trim() || undefined,
            categoryId: categoryId === "ALL" ? undefined : categoryId,
            includeInactive: true,
        });
    const { data: reporters } = useListMarketReportersQuery(undefined, {
        skip: !caps?.isSuperAdmin,
    });

    const activeDateRange =
        datePreset === "custom"
            ? { from: customDateFrom, to: customDateTo }
            : getMarketPresetDates(datePreset);

    const { data: historyData, isLoading: isLoadingHistory } =
        useListPublicMarketHistoryQuery(
            {
                dateFrom: activeDateRange.from,
                dateTo: activeDateRange.to,
                itemId: historyItemId === "ALL" ? undefined : historyItemId,
                marketplaceId:
                    historyMarketplaceId === "ALL"
                        ? undefined
                        : historyMarketplaceId,
                page: historyPage,
                limit: 25,
            },
            { skip: tab !== "history" },
        );

    const [upsertPrice] = useUpsertMarketPriceMutation();
    const [bulkUpsertPrices, { isLoading: isBulkSaving }] =
        useBulkUpsertMarketPricesMutation();

    const categories = meta?.categories ?? [];
    const units = meta?.units ?? [];
    const marketplaces = meta?.marketplaces ?? [];
    const activeMarketplaces = marketplaces.filter(m => m.isActive);
    const items = itemsData?.items ?? [];

    const adminMutations = useMarketPriceAdminMutations({ categories, units });

    const handleSaveInlinePrice = async (
        itemId: string,
        marketplaceId: string,
        fallbackPrice?: number,
    ) => {
        const key = `${itemId}:${marketplaceId}`;
        const raw =
            priceDrafts[key] ?? (fallbackPrice ? String(fallbackPrice) : "");
        const numeric = Number(raw);
        if (!raw || Number.isNaN(numeric) || numeric <= 0) {
            toast.error(t("invalidPrice"));
            return;
        }

        setSavingKey(key);
        try {
            await upsertPrice({
                itemId,
                marketplaceId,
                price: numeric,
            }).unwrap();
            setPriceDrafts(prev => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
            toast.success(t("priceUpdated"));
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.priceUpdateFailed"));
        } finally {
            setSavingKey(null);
        }
    };

    const visibleMarketplaces =
        priceMarketplaceId === "ALL"
            ? activeMarketplaces
            : activeMarketplaces.filter(m => m.id === priceMarketplaceId);

    const activeItems = items.filter(i => i.isActive);
    const dirtyEntries: Array<{
        key: string;
        itemId: string;
        marketplaceId: string;
        price: number;
    }> = [];

    for (const item of activeItems) {
        const priceByMarket = new Map(
            item.marketPrices.map(mp => [mp.marketplaceId, mp.price]),
        );
        for (const mp of activeMarketplaces) {
            const key = `${item.id}:${mp.id}`;
            const draft = priceDrafts[key];
            if (draft === undefined || draft === "") continue;
            const numeric = Number(draft);
            if (Number.isNaN(numeric) || numeric <= 0) continue;
            const existing = priceByMarket.get(mp.id);
            if (existing !== numeric) {
                dirtyEntries.push({
                    key,
                    itemId: item.id,
                    marketplaceId: mp.id,
                    price: numeric,
                });
            }
        }
    }

    const handleSaveAllChanged = async () => {
        if (dirtyEntries.length === 0) return;
        try {
            await bulkUpsertPrices({
                entries: dirtyEntries.map(e => ({
                    itemId: e.itemId,
                    marketplaceId: e.marketplaceId,
                    price: e.price,
                })),
            }).unwrap();
            setPriceDrafts(prev => {
                const next = { ...prev };
                for (const entry of dirtyEntries) {
                    if (Number(next[entry.key]) === entry.price) {
                        delete next[entry.key];
                    }
                }
                return next;
            });
            toast.success(
                t("toasts.savedPricesBatch", {
                    count: dirtyEntries.length,
                    unit:
                        dirtyEntries.length === 1
                            ? t("toasts.priceSingular")
                            : t("toasts.pricePlural"),
                }),
            );
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.priceSaveFailed"));
        }
    };

    return {
        t,
        locale,
        calendarMode,
        tab,
        setTab,
        search,
        setSearch,
        categoryId,
        setCategoryId,
        priceMarketplaceId,
        setPriceMarketplaceId,
        datePreset,
        setDatePreset,
        customDateFrom,
        setCustomDateFrom,
        customDateTo,
        setCustomDateTo,
        itemPage,
        setItemPage,
        historyPage,
        setHistoryPage,
        historyItemId,
        setHistoryItemId,
        historyMarketplaceId,
        setHistoryMarketplaceId,
        priceDrafts,
        setPriceDrafts,
        savingKey,
        caps,
        isLoadingCaps,
        isCapsError,
        refetchCaps,
        itemsData,
        isLoadingItems,
        reporters,
        historyData,
        isLoadingHistory,
        isBulkSaving,
        categories,
        units,
        marketplaces,
        activeMarketplaces,
        items,
        visibleMarketplaces,
        activeItems,
        dirtyEntries,
        handleSaveInlinePrice,
        handleSaveAllChanged,
        ...adminMutations,
    };
}

export type SuperAdminMarketPricesState = ReturnType<
    typeof useSuperAdminMarketPrices
>;
