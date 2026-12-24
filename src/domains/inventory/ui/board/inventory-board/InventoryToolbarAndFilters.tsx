"use client";

import {
    FilterX,
    Plus,
    Ruler,
    Store,
    Tag,
    Truck,
    type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import UnderlineTabs from "@/components/custom/molecules/UnderlineTabs";
import type {
    InventoryCategoryItem,
    InventoryLocation,
} from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import {
    LEDGER_FILTER_OPTIONS,
    type InventoryCategory,
    type ItemScope,
    type Tab,
} from "./inventoryBoardTypes";

type InventoryToolbarAndFiltersProps = {
    routeCategory: InventoryCategory;
    isNetwork: boolean;
    tab: Tab;
    currentCategoryTabs: Array<{
        id: Tab;
        label: string;
        icon?: LucideIcon;
        iconColor?: string;
    }>;
    getTabBadge: (tabId: Tab) => number | undefined;
    goToTab: (next: Tab) => void;
    q: string;
    setQ: (v: string) => void;
    resetPageOnSearch: (value: string) => void;
    ledgerType: string;
    setLedgerType: (v: string) => void;
    setPage: (updater: number | ((p: number) => number)) => void;
    ledgerFilterLabel: (value: string) => string;
    selectedLocation?: InventoryLocation;
    itemScope: ItemScope;
    setItemScope: (scope: ItemScope) => void;
    selectedCategoryId: string;
    setSelectedCategoryId: (id: string) => void;
    dbCategories: InventoryCategoryItem[];
    canManageVendors: boolean;
    canOperateCentral: boolean;
    canManageInventory: boolean;
    canCreateItem: boolean;
    lowStockOnly: boolean;
    setLowStockOnly: (checked: boolean) => void;
    onOpenAddItemSheet: () => void;
};

export function InventoryToolbarAndFilters({
    routeCategory,
    isNetwork,
    tab,
    currentCategoryTabs,
    getTabBadge,
    goToTab,
    q,
    setQ,
    resetPageOnSearch,
    ledgerType,
    setLedgerType,
    setPage,
    ledgerFilterLabel,
    selectedLocation,
    itemScope,
    setItemScope,
    selectedCategoryId,
    setSelectedCategoryId,
    dbCategories,
    canManageVendors,
    canOperateCentral,
    canManageInventory,
    canCreateItem,
    lowStockOnly,
    setLowStockOnly,
    onOpenAddItemSheet,
}: InventoryToolbarAndFiltersProps) {
    const t = useTranslations("inventory");

    const showMainArea =
        !(routeCategory === "branch_supply" && !isNetwork) &&
        !(routeCategory === "central_prep" && !isNetwork) &&
        routeCategory !== "materials" &&
        tab !== "materials";

    if (!showMainArea) return null;

    return (
        <>
            {currentCategoryTabs.length > 0 ? (
                <UnderlineTabs
                    ariaLabel={t("title")}
                    value={tab}
                    onChange={goToTab}
                    barClassName="!mx-0 px-0"
                    tabs={currentCategoryTabs.map(tabItem => {
                        const badge = getTabBadge(tabItem.id);
                        const count =
                            badge != null && Number(badge) > 0
                                ? badge
                                : undefined;
                        return {
                            id: tabItem.id,
                            label: tabItem.label,
                            icon: tabItem.icon,
                            iconClassName: tabItem.iconColor,
                            count,
                        };
                    })}
                    endSlot={
                        tab === "ledger" ? (
                            <div className="flex items-center gap-1.5">
                                <input
                                    value={q}
                                    onChange={e =>
                                        resetPageOnSearch(e.target.value)
                                    }
                                    placeholder={t("ledgerSearchPlaceholder")}
                                    className="h-8 w-[7.5rem] rounded-md border border-hairline bg-background px-2 text-[12px] text-foreground outline-none transition-colors focus:border-amber-500 sm:w-36"
                                />
                                <select
                                    value={ledgerType || "__all__"}
                                    onChange={e => {
                                        const v = e.target.value;
                                        setLedgerType(v === "__all__" ? "" : v);
                                        setPage(1);
                                    }}
                                    className="h-8 max-w-[9.5rem] rounded-md border border-hairline bg-background px-1.5 text-[12px] text-foreground outline-none transition-colors focus:border-amber-500"
                                >
                                    <option value="__all__">
                                        {t("allTypes")}
                                    </option>
                                    {LEDGER_FILTER_OPTIONS.map(opt => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {ledgerFilterLabel(opt.value)}
                                        </option>
                                    ))}
                                </select>
                                {q.trim() || ledgerType ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQ("");
                                            setLedgerType("");
                                            setPage(1);
                                        }}
                                        title={t("clearFilters")}
                                        aria-label={t("clearFilters")}
                                        className="inline-flex size-8 items-center justify-center rounded-md border border-hairline text-slate-gray transition-colors hover:border-amber-500/40 hover:text-amber-700"
                                    >
                                        <FilterX className="size-3.5" />
                                    </button>
                                ) : null}
                            </div>
                        ) : null
                    }
                />
            ) : null}

            {(tab === "stock" || tab === "ingredients") && (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {(
                            [
                                ...(selectedLocation?.type === "STATION_STORE"
                                    ? (["STATION_RECIPES"] as const)
                                    : []),
                                "WITH_STOCK",
                                "ALL",
                            ] as const
                        ).map(scope => (
                            <button
                                key={scope}
                                type="button"
                                onClick={() => {
                                    setItemScope(scope);
                                    setPage(1);
                                }}
                                className={
                                    itemScope === scope
                                        ? "rounded-xl bg-brand px-3 py-2 text-[12px] font-semibold text-white"
                                        : "rounded-xl border border-hairline px-3 py-2 text-[12px] font-medium text-foreground"
                                }
                            >
                                {t(`countScope_${scope}`)}
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            value={q}
                            onChange={e => resetPageOnSearch(e.target.value)}
                            placeholder={t("searchPlaceholder")}
                            className="h-10 w-full max-w-xs rounded-xl border border-hairline bg-background px-3 text-[13px]"
                        />

                        <div className="hidden items-center gap-2 md:flex">
                            <div className="min-w-[14rem]">
                                <InventoryNiceSelect
                                    value={selectedCategoryId || "__all__"}
                                    placeholder={t("allCategories")}
                                    options={[
                                        {
                                            value: "__all__",
                                            label: t("allCategories"),
                                        },
                                        ...dbCategories.map(c => ({
                                            value: c.id,
                                            label: c.amharicName
                                                ? `${c.name} (${c.amharicName})`
                                                : c.name,
                                        })),
                                    ]}
                                    onChange={v => {
                                        setSelectedCategoryId(
                                            v === "__all__" ? "" : v,
                                        );
                                        setPage(1);
                                    }}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => goToTab("categories")}
                                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[13px] font-medium text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                            >
                                <Tag className="size-3.5 text-amber-600" />
                                <span>{t("tabs.categories")}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => goToTab("units")}
                                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[13px] font-medium text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                            >
                                <Ruler className="size-3.5 text-amber-600" />
                                <span>{t("tabs.units")}</span>
                            </button>
                            {canManageVendors && (
                                <button
                                    type="button"
                                    onClick={() => goToTab("vendors")}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[13px] font-medium text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                                >
                                    <Store className="size-3.5 text-amber-600" />
                                    <span>{t("tabs.vendors")}</span>
                                </button>
                            )}
                            {canOperateCentral && canManageInventory && (
                                <button
                                    type="button"
                                    onClick={() => goToTab("drivers")}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[13px] font-medium text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                                >
                                    <Truck className="size-3.5 text-amber-600" />
                                    <span>{t("tabs.drivers")}</span>
                                </button>
                            )}
                        </div>

                        {tab === "ingredients" && canCreateItem ? (
                            <button
                                type="button"
                                onClick={onOpenAddItemSheet}
                                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-3 text-[13px] font-medium text-white shadow-none transition-colors hover:opacity-90"
                            >
                                <Plus className="size-3.5" />
                                <span>{t("addIngredient")}</span>
                            </button>
                        ) : null}

                        {tab === "stock" ? (
                            <label className="flex items-center gap-2 text-[13px]">
                                <input
                                    type="checkbox"
                                    checked={lowStockOnly}
                                    onChange={e => {
                                        setLowStockOnly(e.target.checked);
                                        setPage(1);
                                    }}
                                />
                                {t("lowStockOnly")}
                            </label>
                        ) : null}
                    </div>
                </div>
            )}
        </>
    );
}

const TABS_WITHOUT_PAGER = new Set<Tab>([
    "receive",
    "waste",
    "send",
    "incoming",
    "outgoing",
    "produce",
    "request",
    "pending-supply",
    "my-requests",
    "materials",
    "categories",
    "units",
    "vendors",
    "drivers",
]);

export function InventoryBoardPager({
    meta,
    tab,
    page,
    ledgerIsFetching,
    ledgerLastRowId,
    ledgerScope,
    setLedgerAnchor,
    setPage,
}: {
    meta?: { page: number; totalPages: number; total: number };
    tab: Tab;
    page: number;
    ledgerIsFetching: boolean;
    ledgerLastRowId?: string;
    ledgerScope: string;
    setLedgerAnchor: (
        anchor: { page: number; scope: string; id: string } | undefined,
    ) => void;
    setPage: (updater: number | ((p: number) => number)) => void;
}) {
    const t = useTranslations("inventory");

    if (
        !meta ||
        !(tab === "ledger" || meta.totalPages > 1) ||
        TABS_WITHOUT_PAGER.has(tab)
    ) {
        return null;
    }

    return (
        <div className="flex items-center justify-between gap-3 border-t border-hairline pt-3 text-[13px]">
            <span className="text-slate-gray">
                {t("pageMeta", {
                    page: meta.page,
                    totalPages: Math.max(1, meta.totalPages),
                    total: meta.total,
                })}
            </span>
            <div className="flex gap-2">
                <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="rounded-md border border-hairline px-3 py-1.5 shadow-none disabled:opacity-40"
                >
                    {t("prev")}
                </button>
                <button
                    type="button"
                    disabled={
                        page >= Math.max(1, meta.totalPages) ||
                        (tab === "ledger" && ledgerIsFetching)
                    }
                    onClick={() => {
                        setLedgerAnchor(
                            tab === "ledger" && ledgerLastRowId
                                ? {
                                      id: ledgerLastRowId,
                                      page: page + 1,
                                      scope: ledgerScope,
                                  }
                                : undefined,
                        );
                        setPage(p => p + 1);
                    }}
                    className="rounded-md border border-hairline px-3 py-1.5 shadow-none disabled:opacity-40"
                >
                    {t("next")}
                </button>
            </div>
        </div>
    );
}
