"use client";

import { ChefHat, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { MatrixScatter } from "./menu-board/MatrixScatter";
import {
    MenuBoardFiltersBar,
    MenuBoardSummaryStrips,
} from "./menu-board/MenuBoardFiltersAndSummary";
import {
    MenuBoardBottomInsights,
    MenuBoardPriorityInsights,
} from "./menu-board/MenuBoardInsights";
import { MenuEngineeringTable } from "./menu-board/MenuEngineeringTable";
import { useMenuEngineeringBoard } from "./menu-board/useMenuEngineeringBoard";

export default function MenuEngineeringBoard() {
    const t = useTranslations("menuEngineering");
    const board = useMenuEngineeringBoard();

    return (
        <div className="space-y-4">
            <MenuBoardFiltersBar
                preset={board.preset}
                onSelectPreset={board.setPreset}
                customFrom={board.customFrom}
                onChangeCustomFrom={board.setCustomFrom}
                customTo={board.customTo}
                onChangeCustomTo={board.setCustomTo}
                branchId={board.branchId}
                onChangeBranchId={board.setBranchId}
                branches={board.branches}
                categoryId={board.categoryId}
                onChangeCategoryId={board.setCategoryId}
                categories={board.categories}
                minQty={board.minQty}
                onChangeMinQty={board.setMinQty}
                includeInactive={board.includeInactive}
                onChangeIncludeInactive={board.setIncludeInactive}
                meta={board.meta}
                data={board.data}
                itemsLength={board.items.length}
                isFetching={board.isFetching}
                onRefresh={() => void board.refetch()}
                shortPeriod={board.shortPeriod}
            />

            <MenuBoardSummaryStrips
                meta={board.meta}
                currency={board.currency}
                avgFoodCost={board.avgFoodCost}
                summary={board.summary}
                items={board.items}
                costIssues={board.costIssues}
                uncostedCount={board.uncostedCount}
                onSelect={board.handleSelect}
            />

            {board.isLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/20 py-16 text-xs text-muted-foreground">
                    <RestorchSpinner className="size-4 " />
                    {t("board.loading")}
                </div>
            ) : board.isError ? (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 py-12 text-center text-xs text-rose-600 dark:text-rose-400">
                    {t("board.error")}
                </div>
            ) : board.items.length === 0 ? (
                <div className="rounded-xl border border-border/60 bg-card/20 py-12 text-center">
                    <ChefHat className="mx-auto size-7 text-muted-foreground/40" />
                    <p className="mt-2 text-xs font-medium text-foreground">
                        {t("board.emptyTitle")}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {t("board.emptyDesc")}
                    </p>
                </div>
            ) : (
                <>
                    <MatrixScatter
                        data={board.data!}
                        currency={board.currency}
                        onSelect={board.handleSelect}
                    />

                    {board.summary && (
                        <MenuBoardPriorityInsights
                            summary={board.summary}
                            foodCostAlertCount={board.meta?.foodCostAlertCount}
                            onSelect={board.handleSelect}
                        />
                    )}

                    <MenuEngineeringTable
                        items={board.sortedItems}
                        currency={board.currency}
                        sortKey={board.sortKey}
                        sortDir={board.sortDir}
                        onToggleSort={board.toggleSort}
                        onSelect={board.handleSelect}
                    />

                    {board.summary ? (
                        <MenuBoardBottomInsights
                            summary={board.summary}
                            currency={board.currency}
                            onSelect={board.handleSelect}
                        />
                    ) : null}

                    {board.meta ? (
                        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Undo2 className="size-3" />
                            {t("board.comparing", {
                                from: board.meta.from,
                                to: board.meta.to,
                                previousFrom: board.meta.previousFrom,
                                previousTo: board.meta.previousTo,
                            })}
                        </p>
                    ) : null}
                </>
            )}
        </div>
    );
}
