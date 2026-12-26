"use client";

import {
    History,
    Layers,
    Plus,
    Save,
    Search,
    ShoppingBasket,
    TrendingUp,
    UserPlus,
    Users,
} from "lucide-react";
import {
    MarketItemsTab,
    MarketReportersTab,
    MarketTaxonomyTab,
} from "./super-admin/MarketItemsAndTaxonomyTabs";
import { MarketPriceAdminSheets } from "./super-admin/MarketPriceAdminSheets";
import { MarketPricesHistoryTab } from "./super-admin/MarketPricesHistoryTab";
import { MarketPricesMatrixTab } from "./super-admin/MarketPricesMatrixTab";
import { MarketPageControls } from "./super-admin/marketPricesShared";
import { useSuperAdminMarketPrices } from "./super-admin/useSuperAdminMarketPrices";

export default function SuperAdminMarketPricesBoard() {
    const m = useSuperAdminMarketPrices();

    if (m.isLoadingCaps) {
        return (
            <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
        );
    }

    if (m.isCapsError || !m.caps) {
        return (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 text-sm">
                <p className="font-semibold text-foreground">
                    {m.t("loadPermissionsError")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    {m.t("loadPermissionsHint", {
                        backend: "fanaye-resturant-backend",
                        routes: "/market-prices/*",
                    })}
                </p>
                <button
                    type="button"
                    onClick={() => void m.refetchCaps()}
                    className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                >
                    {m.t("retry")}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => m.setTab("prices")}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                            m.tab === "prices"
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                    >
                        <TrendingUp className="h-4 w-4" />
                        {m.t("tabs.matrix")}
                    </button>

                    <button
                        type="button"
                        onClick={() => m.setTab("history")}
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                            m.tab === "history"
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                    >
                        <History className="h-4 w-4" />
                        {m.t("tabs.history")}
                    </button>

                    {m.caps.canManageItems ? (
                        <button
                            type="button"
                            onClick={() => m.setTab("items")}
                            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                                m.tab === "items"
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-foreground hover:bg-muted"
                            }`}
                        >
                            <ShoppingBasket className="h-4 w-4" />
                            {m.t("tabs.items", {
                                count: m.itemsData?.total ?? 0,
                            })}
                        </button>
                    ) : null}

                    {m.caps.canManageLocations ? (
                        <button
                            type="button"
                            onClick={() => m.setTab("taxonomy")}
                            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                                m.tab === "taxonomy"
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-foreground hover:bg-muted"
                            }`}
                        >
                            <Layers className="h-4 w-4" />
                            {m.t("tabs.taxonomy")}
                        </button>
                    ) : null}

                    {m.caps.isSuperAdmin ? (
                        <button
                            type="button"
                            onClick={() => m.setTab("reporters")}
                            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                                m.tab === "reporters"
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-foreground hover:bg-muted"
                            }`}
                        >
                            <Users className="h-4 w-4" />
                            {m.t("tabs.reporters", {
                                count: m.reporters?.length ?? 0,
                            })}
                        </button>
                    ) : null}
                </div>

                {m.tab === "items" && m.caps.canManageItems ? (
                    <button
                        type="button"
                        onClick={m.openAddItem}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                    >
                        <Plus className="h-4 w-4" />
                        {m.t("actions.addItem")}
                    </button>
                ) : null}

                {m.tab === "reporters" && m.caps.isSuperAdmin ? (
                    <button
                        type="button"
                        onClick={() => m.setReporterSheetOpen(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                    >
                        <UserPlus className="h-4 w-4" />
                        {m.t("actions.addReporter")}
                    </button>
                ) : null}
            </div>

            {(m.tab === "prices" ||
                m.tab === "items" ||
                m.tab === "history") && (
                <MarketPageControls
                    page={m.itemPage}
                    pages={m.itemsData?.totalPages ?? 1}
                    setPage={m.setItemPage}
                    label={m.t("pagination.itemsTitle")}
                />
            )}

            {(m.tab === "prices" || m.tab === "items") && (
                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={m.search}
                                onChange={e => {
                                    m.setItemPage(1);
                                    m.setSearch(e.target.value);
                                }}
                                placeholder={m.t("filters.searchItems")}
                                className="w-full rounded-xl border border-border bg-background py-2 pr-3 pl-9 text-sm text-foreground outline-none focus:border-primary"
                            />
                        </div>
                        <select
                            value={m.categoryId}
                            onChange={e => {
                                m.setItemPage(1);
                                m.setCategoryId(e.target.value);
                            }}
                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                        >
                            <option value="ALL">
                                {m.t("filters.allCategories")}
                            </option>
                            {m.categories.map(c => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                        {m.tab === "prices" ? (
                            <select
                                value={m.priceMarketplaceId}
                                onChange={e =>
                                    m.setPriceMarketplaceId(e.target.value)
                                }
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                            >
                                <option value="ALL">
                                    {m.t("filters.allMarkets", {
                                        count: m.activeMarketplaces.length,
                                    })}
                                </option>
                                {m.activeMarketplaces.map(mp => (
                                    <option key={mp.id} value={mp.id}>
                                        {mp.name}
                                    </option>
                                ))}
                            </select>
                        ) : null}
                    </div>

                    {m.tab === "prices" && m.caps.canUpdatePrices ? (
                        <button
                            type="button"
                            disabled={
                                m.dirtyEntries.length === 0 || m.isBulkSaving
                            }
                            onClick={() => void m.handleSaveAllChanged()}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xs transition hover:opacity-90 disabled:opacity-40"
                        >
                            <Save className="h-4 w-4" />
                            <span>
                                {m.isBulkSaving
                                    ? m.t("actions.saving")
                                    : m.dirtyEntries.length > 0
                                      ? m.t("actions.savePageCount", {
                                            count: m.dirtyEntries.length,
                                        })
                                      : m.t("actions.allSaved")}
                            </span>
                        </button>
                    ) : null}
                </div>
            )}

            {m.tab === "prices" ? <MarketPricesMatrixTab m={m} /> : null}
            {m.tab === "history" ? <MarketPricesHistoryTab m={m} /> : null}
            {m.tab === "items" && m.caps.canManageItems ? (
                <MarketItemsTab m={m} />
            ) : null}
            {m.tab === "taxonomy" && m.caps.canManageLocations ? (
                <MarketTaxonomyTab m={m} />
            ) : null}
            {m.tab === "reporters" && m.caps.isSuperAdmin ? (
                <MarketReportersTab m={m} />
            ) : null}

            <MarketPriceAdminSheets m={m} />
        </div>
    );
}
