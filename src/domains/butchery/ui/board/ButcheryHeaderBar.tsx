"use client";

import { Beef, Flame, HandCoins, Search, ShoppingBag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ButcheryTab, TButchery } from "./butcheryBoardTypes";

export function ButcheryHeaderBar({
    t,
    isApproveOnly,
    canSell,
    activeTab,
    onSelectTab,
    meatJobsCount,
    searchQuery,
    onChangeSearch,
}: {
    t: TButchery;
    isApproveOnly: boolean;
    canSell: boolean;
    activeTab: ButcheryTab;
    onSelectTab: (tab: ButcheryTab) => void;
    meatJobsCount: number;
    searchQuery: string;
    onChangeSearch: (q: string) => void;
}) {
    return (
        <>
            {isApproveOnly ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12px] text-amber-800 dark:text-amber-200">
                    {t("approveOnlyBanner")}
                </div>
            ) : null}

            {meatJobsCount > 0 && activeTab !== "tables" ? (
                <button
                    type="button"
                    onClick={() => onSelectTab("tables")}
                    className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-left text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-500/15 transition"
                >
                    {t("tablesQueueBanner", {
                        count: meatJobsCount,
                    })}
                </button>
            ) : null}

            {/* Top Mode Switcher + Search Bar */}
            <div className="rounded-2xl border border-hairline bg-card p-2.5 sm:p-3 shadow-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div
                    className={cn(
                        "grid sm:inline-flex rounded-xl bg-muted/60 p-1 gap-1 w-full sm:w-auto",
                        canSell ? "grid-cols-4" : "grid-cols-3",
                    )}
                >
                    <button
                        type="button"
                        onClick={() => onSelectTab("tables")}
                        className={cn(
                            "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                            activeTab === "tables"
                                ? "bg-foreground text-background shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <Beef className="size-3.5 shrink-0" />
                        <span className="truncate">
                            {t("tabTables")}
                            {meatJobsCount > 0 ? ` (${meatJobsCount})` : ""}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onSelectTab("takeaway")}
                        className={cn(
                            "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                            activeTab === "takeaway"
                                ? "bg-foreground text-background shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <ShoppingBag className="size-3.5 shrink-0" />
                        <span className="truncate">
                            {canSell ? t("tabTakeaway") : t("tabApprovals")}
                        </span>
                    </button>
                    {canSell ? (
                        <button
                            type="button"
                            onClick={() => onSelectTab("kitchen")}
                            className={cn(
                                "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                activeTab === "kitchen"
                                    ? "bg-foreground text-background shadow-sm"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                        >
                            <Flame className="size-3.5 shrink-0" />
                            <span className="truncate">{t("tabGuest")}</span>
                        </button>
                    ) : null}
                    <button
                        type="button"
                        onClick={() => onSelectTab("cash")}
                        className={cn(
                            "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                            activeTab === "cash"
                                ? "bg-foreground text-background shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <HandCoins className="size-3.5 shrink-0" />
                        <span className="truncate">{t("tabCash")}</span>
                    </button>
                </div>

                {activeTab !== "cash" && activeTab !== "tables" && canSell ? (
                    <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={searchQuery}
                            onChange={e => onChangeSearch(e.target.value)}
                            placeholder={t("searchPlaceholder")}
                            className="h-9 pl-8 text-xs"
                        />
                    </div>
                ) : null}
            </div>
        </>
    );
}
