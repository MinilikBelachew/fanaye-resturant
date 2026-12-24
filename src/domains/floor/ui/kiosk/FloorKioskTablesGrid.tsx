"use client";

import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Clock,
    Crown,
    User,
} from "lucide-react";
import {
    ReadyTimer,
    WaiterAvatar,
    type EnrichedKioskTable,
    type FloorKioskFilter,
    type WaiterKioskGroup,
} from "./kioskSupport";

export function FloorKioskTablesGrid({
    isAm,
    viewMode,
    activeWaiterGroup,
    visibleTablesCount,
    filteredTables,
    filter,
    readyCount,
    overdueCount,
    onBackToWaiters,
    onSelectFilter,
    onSelectTable,
}: {
    isAm: boolean;
    viewMode: string;
    activeWaiterGroup: WaiterKioskGroup | null;
    visibleTablesCount: number;
    filteredTables: EnrichedKioskTable[];
    filter: FloorKioskFilter;
    readyCount: number;
    overdueCount: number;
    onBackToWaiters: () => void;
    onSelectFilter: (filter: FloorKioskFilter) => void;
    onSelectTable: (table: EnrichedKioskTable) => void;
}) {
    return (
        <>
            {/* Back to Waiters bar when inside a waiter's table list */}
            {viewMode === "WAITER_LIST" && activeWaiterGroup ? (
                <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-subtle">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={onBackToWaiters}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary/70 hover:bg-secondary px-3 py-2 text-xs font-semibold transition cursor-pointer"
                            >
                                <ArrowLeft className="size-3.5" />
                                <span>
                                    {isAm ? "ሁሉም አስተናጋጆች" : "All Waiters"}
                                </span>
                            </button>
                            <WaiterAvatar
                                name={activeWaiterGroup.name}
                                isUnassigned={activeWaiterGroup.isUnassigned}
                                hasOverdue={activeWaiterGroup.overdueCount > 0}
                                hasReady={activeWaiterGroup.readyItemsCount > 0}
                                hasBill={
                                    activeWaiterGroup.billRequestedCount > 0
                                }
                                size="md"
                            />
                            <div>
                                <h2 className="text-sm sm:text-base font-bold">
                                    {activeWaiterGroup.name}
                                </h2>
                                <p className="text-[11px] text-muted-foreground">
                                    {activeWaiterGroup.tables.length}{" "}
                                    {isAm ? "ጠረጴዛዎች" : "tables"} ·{" "}
                                    {activeWaiterGroup.occupiedCount}{" "}
                                    {isAm ? "ተይዘዋል" : "busy"}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Filter Pills */}
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {(
                        [
                            {
                                id: "ALL",
                                label: isAm
                                    ? `ሁሉም (${visibleTablesCount})`
                                    : `All Tables (${visibleTablesCount})`,
                            },
                            {
                                id: "READY",
                                label: isAm
                                    ? `ዝግጁ (${readyCount})`
                                    : `Ready at Pass (${readyCount})`,
                            },
                            {
                                id: "OVERDUE",
                                label: isAm
                                    ? `ጊዜ ያለፈበት (${overdueCount})`
                                    : `Overdue (${overdueCount})`,
                            },
                            {
                                id: "AVAILABLE",
                                label: isAm ? "ክፍት" : "Available",
                            },
                        ] as const
                    ).map(pill => (
                        <button
                            key={pill.id}
                            type="button"
                            onClick={() => onSelectFilter(pill.id)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                filter === pill.id
                                    ? pill.id === "OVERDUE"
                                        ? "bg-rose-600 text-white"
                                        : "bg-foreground text-background"
                                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {pill.label}
                        </button>
                    ))}
                </div>

                <p className="text-xs text-muted-foreground">
                    {isAm
                        ? "ጠረጴዛውን ሲነኩ የግል ባለ 4 አሃዝ ፒንዎን ያስገቡ"
                        : "Tap any table & enter your 4-digit Waiter PIN to open"}
                </p>
            </div>

            {/* Table Grid — dense: 3 mobile / 4 tablet */}
            <main className="mx-auto w-full max-w-7xl flex-1 p-3 sm:p-4 md:p-5">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {filteredTables.map(table => {
                        const isOverdue = table.isOverdue;
                        const hasReady = table.hasReady;

                        return (
                            <button
                                key={table.id}
                                type="button"
                                onClick={() => onSelectTable(table)}
                                className={`group relative flex min-h-0 flex-col justify-between rounded-xl border p-2 text-left transition-all duration-200 sm:rounded-2xl sm:border-2 sm:p-2.5 md:p-3 ${
                                    isOverdue
                                        ? "border-rose-600 bg-rose-500/25 dark:bg-rose-600/30 ring-1 ring-rose-500/60 shadow-[0_0_16px_rgba(244,63,94,0.28)]"
                                        : hasReady
                                          ? "border-emerald-500 bg-emerald-500/20 dark:bg-emerald-500/25 ring-1 ring-emerald-500/50 shadow-[0_0_14px_rgba(16,185,129,0.22)]"
                                          : table.status === "BILL_REQUESTED"
                                            ? "border-amber-500/60 bg-amber-500/10"
                                            : table.status === "OCCUPIED"
                                              ? "border-orange-500/40 bg-card"
                                              : "border-border bg-card/70 hover:border-foreground/30"
                                }`}
                            >
                                <div className="min-w-0">
                                    <div className="flex items-start justify-between gap-1">
                                        <div className="min-w-0">
                                            <span className="block truncate text-[8px] font-mono uppercase tracking-wider text-muted-foreground sm:text-[9px]">
                                                {table.locationName}
                                            </span>
                                            <h3 className="flex items-center gap-0.5 truncate text-[12px] font-bold leading-tight tracking-tight sm:text-[13px] md:text-sm">
                                                {table.displayName}
                                                {table.isVip ? (
                                                    <Crown className="size-2.5 shrink-0 text-amber-500 sm:size-3" />
                                                ) : null}
                                            </h3>
                                        </div>

                                        <span
                                            className={`shrink-0 rounded-full px-1 py-0.5 text-[8px] font-mono font-bold sm:px-1.5 sm:text-[9px] ${
                                                isOverdue
                                                    ? "bg-rose-600 text-white animate-pulse"
                                                    : hasReady
                                                      ? "bg-emerald-600 text-white"
                                                      : table.status ===
                                                          "BILL_REQUESTED"
                                                        ? "bg-amber-500 text-white"
                                                        : table.status ===
                                                            "OCCUPIED"
                                                          ? "bg-orange-500/15 text-orange-600 dark:text-orange-400"
                                                          : "bg-secondary text-muted-foreground"
                                            }`}
                                        >
                                            {isOverdue
                                                ? isAm
                                                    ? "ዝግጁ · ዘግይቷል"
                                                    : "READY · RED"
                                                : hasReady
                                                  ? isAm
                                                      ? "ምግብ ዝግጁ"
                                                      : "FOOD READY"
                                                  : table.status ===
                                                      "BILL_REQUESTED"
                                                    ? isAm
                                                        ? "ሂሳብ"
                                                        : "BILL"
                                                    : table.status ===
                                                        "OCCUPIED"
                                                      ? isAm
                                                          ? "ተይዟል"
                                                          : "BUSY"
                                                      : isAm
                                                        ? "ክፍት"
                                                        : "FREE"}
                                        </span>
                                    </div>

                                    {/* Ready Items Alert Box */}
                                    {hasReady ? (
                                        <div
                                            className={`mt-1.5 rounded-lg px-1.5 py-1 text-[10px] sm:mt-2 sm:rounded-xl sm:px-2 sm:py-1.5 ${
                                                isOverdue
                                                    ? "bg-rose-600/15 text-rose-700 dark:text-rose-200"
                                                    : "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-1 font-mono text-[9px] font-bold sm:text-[10px]">
                                                <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                                                    {isOverdue ? (
                                                        <AlertTriangle className="size-2.5 shrink-0 sm:size-3" />
                                                    ) : (
                                                        <CheckCircle2 className="size-2.5 shrink-0 sm:size-3" />
                                                    )}
                                                    {table.readyItems.length}{" "}
                                                    {isAm ? "ዝግጁ" : "ready"}
                                                </span>
                                                <span className="inline-flex shrink-0 items-center gap-0.5">
                                                    <Clock className="size-2.5 sm:size-3" />
                                                    <ReadyTimer
                                                        since={table.readySince}
                                                    />
                                                </span>
                                            </div>
                                            <div className="mt-0.5 hidden space-y-0.5 truncate text-[9px] sm:block sm:text-[10px]">
                                                {table.readyItems
                                                    .slice(0, 1)
                                                    .map(ri => (
                                                        <div
                                                            key={ri.id}
                                                            className="truncate"
                                                        >
                                                            • {ri.quantity}×{" "}
                                                            {ri.name}
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    ) : null}
                                </div>

                                {/* Assigned Waiter for Current Shift */}
                                <div className="mt-1.5 flex items-center border-t border-border/60 pt-1.5 text-[9px] sm:mt-2 sm:pt-2 sm:text-[10px]">
                                    <span className="inline-flex min-w-0 items-center gap-1 truncate text-muted-foreground">
                                        <User className="size-2.5 shrink-0 sm:size-3" />
                                        <span className="truncate font-medium text-foreground/85">
                                            {table.assignedWaiterName ||
                                                (isAm
                                                    ? "ያልተመደበ"
                                                    : "Unassigned")}
                                        </span>
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </main>
        </>
    );
}
