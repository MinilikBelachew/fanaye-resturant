"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import InventoryAnalyticsRangePicker from "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker";
import { BranchAnalyticsModals } from "./branch-analytics/BranchAnalyticsModals";
import { BranchAnalyticsTables } from "./branch-analytics/BranchAnalyticsTables";
import { BranchAnalyticsTrendSection } from "./branch-analytics/BranchAnalyticsTrendSection";
import { useBranchAnalyticsBoard } from "./branch-analytics/useBranchAnalyticsBoard";

function InventoryAnalyticsBoardInner() {
    const t = useTranslations("inventory");
    const board = useBranchAnalyticsBoard();

    return (
        <div className="space-y-4">
            <InventoryAnalyticsRangePicker
                value={board.rangeState}
                onChange={board.pickRange}
                presets={["today", "week", "month"]}
                accent="amber"
            />

            {board.isLoading && !board.analytics ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-hairline bg-surface-card py-16 text-sm text-slate-gray">
                    <RestorchSpinner className="size-4 " />
                    {t("analyticsLoading")}
                </div>
            ) : board.isError || !board.analytics ? (
                <div className="rounded-2xl border border-hairline bg-surface-card py-16 text-center text-sm text-slate-gray">
                    {t("analyticsError")}
                </div>
            ) : (
                <>
                    <BranchAnalyticsTrendSection
                        analytics={board.analytics}
                        showMoney={board.showMoney}
                        trend={board.trend}
                        usedItemsByDay={board.usedItemsByDay}
                        receivedItemsByDay={board.receivedItemsByDay}
                    />

                    <BranchAnalyticsTables
                        analytics={board.analytics}
                        rangeState={board.rangeState}
                        showMoney={board.showMoney}
                        daysCount={board.daysCount}
                        tableTab={board.tableTab}
                        onSwitchTableTab={board.switchTableTab}
                        kindFilter={board.kindFilter}
                        onChangeKindFilter={board.setKindFilter}
                        categoryFilter={board.categoryFilter}
                        onChangeCategoryFilter={board.setCategoryFilter}
                        categoryOptions={board.categoryOptions}
                        onResetFilters={board.resetFilters}
                        filteredItems={board.filteredItems}
                        menuRows={board.menuRows}
                        filteredMenuRows={board.filteredMenuRows}
                        page={board.page}
                        onChangePage={board.setPage}
                        menuPage={board.menuPage}
                        onChangeMenuPage={board.setMenuPage}
                        onSelectItem={board.setSelected}
                        onSelectMenu={board.setMenuSelected}
                    />
                </>
            )}

            <BranchAnalyticsModals
                selected={board.selected}
                onCloseSelected={() => board.setSelected(null)}
                menuSelected={board.menuSelected}
                onCloseMenuSelected={() => board.setMenuSelected(null)}
                showMoney={board.showMoney}
                trend={board.trend}
            />
        </div>
    );
}

export default function InventoryAnalyticsBoard() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center rounded-2xl border border-hairline bg-surface-card py-16">
                    <RestorchSpinner className="size-5" />
                </div>
            }
        >
            <InventoryAnalyticsBoardInner />
        </Suspense>
    );
}
