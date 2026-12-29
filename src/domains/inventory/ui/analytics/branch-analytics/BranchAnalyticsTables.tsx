"use client";

import { Boxes, FileSpreadsheet, FilterX, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import EmptyState from "@/components/custom/molecules/EmptyState";
import UnderlineTabs from "@/components/custom/molecules/UnderlineTabs";
import DataTable from "@/components/custom/organisms/DataTable";
import type {
    BranchAnalytics,
    BranchAnalyticsItem,
    BranchAnalyticsMenuItem,
} from "@/context/services/inventoryApi";
import type { AnalyticsRangeState } from "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker";
import InventoryStoreSheetPanel from "@/domains/inventory/ui/analytics/InventoryStoreSheetPanel";
import { useBranchAnalyticsColumns } from "./branchAnalyticsColumns";
import type { MenuRow } from "./branchAnalyticsTypes";

const TABLE_PAGE_SIZE = 10;

type Props = {
    analytics: BranchAnalytics;
    rangeState: AnalyticsRangeState;
    showMoney: boolean;
    daysCount: number;
    tableTab: "items" | "menu" | "sheet";
    onSwitchTableTab: (tab: "items" | "menu" | "sheet") => void;
    kindFilter: string;
    onChangeKindFilter: (value: string) => void;
    categoryFilter: string;
    onChangeCategoryFilter: (value: string) => void;
    categoryOptions: { id: string; name: string }[];
    onResetFilters: () => void;
    filteredItems: BranchAnalyticsItem[];
    menuRows: MenuRow[];
    filteredMenuRows: MenuRow[];
    page: number;
    onChangePage: (page: number) => void;
    menuPage: number;
    onChangeMenuPage: (page: number) => void;
    onSelectItem: (item: BranchAnalyticsItem | null) => void;
    onSelectMenu: (menu: BranchAnalyticsMenuItem | null) => void;
};

export function BranchAnalyticsTables({
    analytics,
    rangeState,
    showMoney,
    daysCount,
    tableTab,
    onSwitchTableTab,
    kindFilter,
    onChangeKindFilter,
    categoryFilter,
    onChangeCategoryFilter,
    categoryOptions,
    onResetFilters,
    filteredItems,
    menuRows,
    filteredMenuRows,
    page,
    onChangePage,
    menuPage,
    onChangeMenuPage,
    onSelectItem,
    onSelectMenu,
}: Props) {
    const t = useTranslations("inventory");
    const { columns, menuColumns } = useBranchAnalyticsColumns({
        showMoney,
        daysCount,
    });

    const kindLabel = (kind: string) => {
        if (kind === "RAW") return t("itemKindRaw");
        if (kind === "PRODUCED") return t("itemKindProduced");
        if (kind === "FINISHED") return t("itemKindFinished");
        return kind;
    };

    return (
        <div className="rounded-2xl border border-hairline bg-surface-card p-4 sm:p-5">
            <UnderlineTabs
                ariaLabel={t("analyticsTableTabs")}
                value={tableTab}
                onChange={onSwitchTableTab}
                tabs={[
                    {
                        id: "items",
                        icon: Boxes,
                        label: t("analyticsAllItems"),
                        count: analytics.items.length,
                        iconClassName: "text-amber-600",
                    },
                    {
                        id: "menu",
                        icon: UtensilsCrossed,
                        label: t("analyticsMenuItems"),
                        count: menuRows.length,
                        iconClassName: "text-emerald-600",
                    },
                    {
                        id: "sheet",
                        icon: FileSpreadsheet,
                        label: t("storeSheetTab"),
                        iconClassName: "text-amber-600",
                    },
                ]}
                endSlot={
                    tableTab === "items" ? (
                        <>
                            <label className="flex w-auto flex-col gap-1">
                                <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                    {t("analyticsFilterByKind")}
                                </span>
                                <select
                                    value={kindFilter}
                                    onChange={e => {
                                        onChangeKindFilter(e.target.value);
                                        onChangePage(1);
                                    }}
                                    className="h-8 w-auto min-w-[7.5rem] max-w-[11rem] rounded-lg border border-hairline bg-canvas-cream px-2 text-[11px] font-medium text-foreground outline-none transition-colors focus:border-amber-500"
                                >
                                    <option value="ALL">
                                        {t("analyticsFilterAll")}
                                    </option>
                                    <option value="RAW">
                                        {kindLabel("RAW")}
                                    </option>
                                    <option value="PRODUCED">
                                        {kindLabel("PRODUCED")}
                                    </option>
                                    <option value="FINISHED">
                                        {kindLabel("FINISHED")}
                                    </option>
                                </select>
                            </label>
                            <label className="flex w-auto flex-col gap-1">
                                <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                    {t("analyticsFilterByCategory")}
                                </span>
                                <select
                                    value={categoryFilter}
                                    onChange={e => {
                                        onChangeCategoryFilter(e.target.value);
                                        onChangePage(1);
                                    }}
                                    className="h-8 w-auto min-w-[8rem] max-w-[12rem] rounded-lg border border-hairline bg-canvas-cream px-2 text-[11px] font-medium text-foreground outline-none transition-colors focus:border-amber-500"
                                >
                                    <option value="ALL">
                                        {t("analyticsFilterAll")}
                                    </option>
                                    <option value="NONE">
                                        {t("analyticsFilterUncategorized")}
                                    </option>
                                    {categoryOptions.map(cat => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {(kindFilter !== "ALL" ||
                                categoryFilter !== "ALL") && (
                                <button
                                    type="button"
                                    onClick={onResetFilters}
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-hairline bg-card px-2.5 text-[11px] font-semibold text-slate-gray transition-colors hover:border-amber-500/40 hover:text-amber-700"
                                >
                                    <FilterX className="size-3" />
                                    {t("analyticsClearFilters")}
                                </button>
                            )}
                        </>
                    ) : null
                }
            />

            <div className="mt-4 space-y-3">
                {tableTab === "sheet" ? (
                    <InventoryStoreSheetPanel rangeState={rangeState} />
                ) : tableTab === "items" ? (
                    <DataTable
                        columns={columns}
                        data={filteredItems}
                        rowKey={row => row.ingredientId}
                        empty={
                            <EmptyState
                                compact
                                icon={Boxes}
                                title={t("analyticsUsageEmptyTitle")}
                                description={t("analyticsUsageEmpty")}
                            />
                        }
                        searchPlaceholder={t("analyticsSearchItems")}
                        searchText={row =>
                            `${row.name} ${row.unit} ${row.usedBy
                                .map(u => u.label)
                                .join(" ")}`
                        }
                        onRowClick={onSelectItem}
                        pagination={{
                            page,
                            totalPages: Math.max(
                                1,
                                Math.ceil(
                                    filteredItems.length / TABLE_PAGE_SIZE,
                                ),
                            ),
                            total: filteredItems.length,
                            limit: TABLE_PAGE_SIZE,
                            onPageChange: onChangePage,
                        }}
                    />
                ) : (
                    <DataTable
                        columns={menuColumns}
                        data={filteredMenuRows}
                        rowKey={row => row.key}
                        empty={
                            <EmptyState
                                compact
                                icon={UtensilsCrossed}
                                title={t("analyticsMenuEmptyTitle")}
                                description={t("analyticsMenuEmpty")}
                            />
                        }
                        searchPlaceholder={t("analyticsMenuSearch")}
                        searchText={row =>
                            `${row.menuName} ${row.ingredientName}`
                        }
                        onRowClick={row =>
                            onSelectMenu(
                                analytics.menuItems.find(
                                    m => m.name === row.menuName,
                                ) ?? null,
                            )
                        }
                        pagination={{
                            page: menuPage,
                            totalPages: Math.max(
                                1,
                                Math.ceil(
                                    filteredMenuRows.length / TABLE_PAGE_SIZE,
                                ),
                            ),
                            total: filteredMenuRows.length,
                            limit: TABLE_PAGE_SIZE,
                            onPageChange: onChangeMenuPage,
                        }}
                    />
                )}
            </div>
        </div>
    );
}
