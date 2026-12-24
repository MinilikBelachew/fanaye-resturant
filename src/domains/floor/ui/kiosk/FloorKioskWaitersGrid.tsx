"use client";

import {
    AlertTriangle,
    BellRing,
    ChevronRight,
    Receipt,
    Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    ReadyTimer,
    WaiterAvatar,
    type WaiterKioskGroup,
} from "./kioskSupport";

export function FloorKioskWaitersGrid({
    isAm,
    waiterGroups,
    readyCount,
    overdueCount,
    onSelectWaiter,
}: {
    isAm: boolean;
    waiterGroups: WaiterKioskGroup[];
    readyCount: number;
    overdueCount: number;
    onSelectWaiter: (key: string) => void;
}) {
    return (
        <>
            {/* Waiter List Header */}
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background">
                        <Users className="size-3.5" />
                        {isAm
                            ? `አስተናጋጆች (${waiterGroups.length})`
                            : `Waiters (${waiterGroups.length})`}
                    </span>
                    {readyCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <BellRing className="size-3.5" />
                            {readyCount} {isAm ? "ዝግጁ ጠረጴዛዎች" : "Ready Tables"}
                        </span>
                    ) : null}
                    {overdueCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white animate-pulse">
                            <AlertTriangle className="size-3.5" />
                            {overdueCount} {isAm ? "ጊዜ ያለፈበት" : "Overdue"}
                        </span>
                    ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                    {isAm
                        ? "ጠረጴዛዎችን ለማየት አስተናጋጅ ይምረጡ"
                        : "Tap a waiter to view their tables"}
                </p>
            </div>

            {/* Waiter Cards — compact: ~6–8+ per screen; avatars from md+ */}
            <main className="mx-auto w-full max-w-7xl flex-1 p-2 sm:p-3 md:p-4">
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
                    {waiterGroups.map((waiter, idx) => {
                        const hasOverdue = waiter.overdueCount > 0;
                        const hasReady = waiter.readyItemsCount > 0;
                        const hasBill = waiter.billRequestedCount > 0;
                        const alertCount =
                            waiter.readyItemsCount + waiter.billRequestedCount;
                        const freeCount =
                            waiter.tables.length - waiter.occupiedCount;
                        const firstReadyItem =
                            waiter.tables.find(t => t.readyItems.length > 0)
                                ?.readyItems[0] ?? null;

                        const bannerGradient = hasOverdue
                            ? "from-rose-200 via-rose-100 to-orange-100 dark:from-rose-950/90 dark:via-rose-900/60 dark:to-orange-950/50"
                            : hasReady
                              ? "from-emerald-200 via-teal-100 to-sky-100 dark:from-emerald-950/90 dark:via-teal-900/60 dark:to-sky-950/50"
                              : hasBill
                                ? "from-amber-200 via-yellow-100 to-orange-100 dark:from-amber-950/80 dark:via-yellow-900/50 dark:to-orange-950/50"
                                : "from-sky-200 via-blue-100 to-indigo-100 dark:from-sky-950/75 dark:via-indigo-950/50 dark:to-slate-900/70";

                        return (
                            <button
                                key={waiter.key}
                                type="button"
                                onClick={() => onSelectWaiter(waiter.key)}
                                className={cn(
                                    "group relative flex flex-col overflow-hidden rounded-xl border bg-card p-1 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer",
                                    hasOverdue
                                        ? "border-rose-500 ring-1 ring-rose-500/35"
                                        : hasReady
                                          ? "border-emerald-500 ring-1 ring-emerald-500/30"
                                          : hasBill
                                            ? "border-amber-500/80"
                                            : "border-border hover:border-foreground/30",
                                )}
                            >
                                <div
                                    className={cn(
                                        "relative h-6 w-full overflow-hidden rounded-lg bg-gradient-to-br md:h-8",
                                        bannerGradient,
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "absolute top-0.5 right-0.5 inline-flex max-w-[calc(100%-0.25rem)] items-center gap-0.5 truncate rounded-full px-1 py-px text-[7px] font-extrabold shadow-xs backdrop-blur-xs md:top-1 md:right-1 md:px-1.5 md:text-[8px]",
                                            hasOverdue
                                                ? "bg-rose-600 text-white animate-pulse"
                                                : hasReady
                                                  ? "bg-emerald-600 text-white"
                                                  : hasBill
                                                    ? "bg-amber-500 text-white"
                                                    : "bg-white/90 text-foreground dark:bg-card/90",
                                        )}
                                    >
                                        {hasOverdue ? (
                                            <>
                                                <AlertTriangle className="size-2 shrink-0" />
                                                <span className="truncate">
                                                    <ReadyTimer
                                                        since={
                                                            waiter.oldestReadyMs
                                                        }
                                                    />
                                                </span>
                                            </>
                                        ) : hasReady ? (
                                            <>
                                                <BellRing className="size-2 shrink-0" />
                                                <span className="truncate">
                                                    {waiter.readyItemsCount}{" "}
                                                    {isAm ? "ዝግጁ" : "Ready"}
                                                </span>
                                            </>
                                        ) : hasBill ? (
                                            <>
                                                <Receipt className="size-2 shrink-0" />
                                                <span className="truncate">
                                                    {waiter.billRequestedCount}{" "}
                                                    {isAm ? "ሂሳብ" : "Bill"}
                                                </span>
                                            </>
                                        ) : (
                                            <span>{isAm ? "ክፈት" : "Open"}</span>
                                        )}
                                    </span>
                                </div>

                                {/* Avatars only from md up — saves height on phones/small tablets */}
                                <div className="-mt-3.5 hidden justify-center md:flex">
                                    <WaiterAvatar
                                        name={waiter.name}
                                        avatarIndex={idx}
                                        isUnassigned={waiter.isUnassigned}
                                        alertCount={alertCount}
                                        hasOverdue={hasOverdue}
                                        hasReady={hasReady}
                                        hasBill={hasBill}
                                        size="sm"
                                    />
                                </div>

                                <div className="px-0.5 pt-1 pb-0.5 md:pt-1.5">
                                    <h3 className="truncate text-[10px] font-extrabold tracking-tight text-foreground sm:text-[11px] md:text-[12px]">
                                        {waiter.name}
                                    </h3>
                                    <p
                                        className={cn(
                                            "mt-px truncate text-[7px] font-semibold md:text-[8px]",
                                            hasOverdue
                                                ? "text-rose-600 dark:text-rose-400"
                                                : hasReady
                                                  ? "text-emerald-700 dark:text-emerald-400"
                                                  : "text-muted-foreground",
                                        )}
                                    >
                                        {hasOverdue && firstReadyItem
                                            ? isAm
                                                ? `ዘግይቷል: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                                : `Overdue: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                            : hasReady && firstReadyItem
                                              ? isAm
                                                  ? `ዝግጁ: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                                  : `At pass: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                              : waiter.occupiedCount > 0
                                                ? isAm
                                                    ? `${waiter.occupiedCount} ጠረጴዛ`
                                                    : `${waiter.occupiedCount} active`
                                                : isAm
                                                  ? "ዝግጁ"
                                                  : "Clear"}
                                    </p>
                                </div>

                                <div className="mx-0.5 grid grid-cols-3 divide-x divide-border/80 rounded-md border border-border/80 bg-secondary/55 px-0.5 py-1 md:rounded-lg md:py-1.5">
                                    <div>
                                        <p className="font-mono text-[10px] font-black text-foreground md:text-[11px]">
                                            {waiter.occupiedCount}/
                                            {waiter.tables.length}
                                        </p>
                                        <p className="text-[7px] font-semibold text-muted-foreground">
                                            {isAm ? "ተይዟል" : "Busy"}
                                        </p>
                                    </div>
                                    <div>
                                        <p
                                            className={cn(
                                                "font-mono text-[10px] font-black md:text-[11px]",
                                                hasOverdue
                                                    ? "text-rose-600 dark:text-rose-400"
                                                    : hasReady
                                                      ? "text-emerald-600 dark:text-emerald-400"
                                                      : "text-foreground",
                                            )}
                                        >
                                            {waiter.readyItemsCount}
                                        </p>
                                        <p className="text-[7px] font-semibold text-muted-foreground">
                                            {isAm ? "ዝግጁ" : "Ready"}
                                        </p>
                                    </div>
                                    <div>
                                        <p
                                            className={cn(
                                                "font-mono text-[10px] font-black md:text-[11px]",
                                                hasBill
                                                    ? "text-amber-600 dark:text-amber-400"
                                                    : "text-foreground",
                                            )}
                                        >
                                            {hasBill
                                                ? waiter.billRequestedCount
                                                : freeCount}
                                        </p>
                                        <p className="text-[7px] font-semibold text-muted-foreground">
                                            {hasBill
                                                ? isAm
                                                    ? "ሂሳብ"
                                                    : "Bills"
                                                : isAm
                                                  ? "ክፍት"
                                                  : "Free"}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-0.5 px-0.5 pb-0.5">
                                    <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                                        <span className="truncate font-mono text-[7px] font-bold text-muted-foreground md:hidden">
                                            {waiter.tables.length}{" "}
                                            {isAm ? "ጠረጴዛ" : "tbl"}
                                        </span>
                                        <span className="hidden min-w-0 items-center gap-0.5 md:inline-flex">
                                            {waiter.tables
                                                .slice(0, 2)
                                                .map(tbl => (
                                                    <span
                                                        key={tbl.id}
                                                        className={cn(
                                                            "max-w-[3.5rem] truncate rounded px-1 py-px font-mono text-[8px] font-bold",
                                                            tbl.isOverdue
                                                                ? "bg-rose-600/20 text-rose-700 dark:text-rose-300"
                                                                : tbl.hasReady
                                                                  ? "bg-emerald-600/20 text-emerald-700 dark:text-emerald-300"
                                                                  : tbl.status ===
                                                                      "OCCUPIED"
                                                                    ? "bg-orange-500/15 text-orange-700 dark:text-orange-300"
                                                                    : "bg-secondary text-muted-foreground",
                                                        )}
                                                    >
                                                        {tbl.displayName}
                                                    </span>
                                                ))}
                                            {waiter.tables.length > 2 ? (
                                                <span className="shrink-0 font-mono text-[8px] font-bold">
                                                    +{waiter.tables.length - 2}
                                                </span>
                                            ) : null}
                                        </span>
                                    </span>
                                    <ChevronRight className="size-3 shrink-0 text-foreground transition-transform group-hover:translate-x-0.5" />
                                </div>
                            </button>
                        );
                    })}
                </div>
            </main>
        </>
    );
}
