import { ArrowLeft, ArrowRight, Calendar, Globe, Search } from "lucide-react";
import { setSavedCalendarMode } from "@/lib/ethiopian-calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatShiftLabelWithEth } from "./scheduleDisplay";
import type { ScheduleMatrix } from "./useScheduleMatrix";

export default function ScheduleFilters({
    schedule,
}: {
    schedule: ScheduleMatrix;
}) {
    const {
        isAmharic,
        t,
        calendarMode,
        setCalendarMode,
        weekOffset,
        setWeekOffset,
        search,
        setSearch,
        roleFilter,
        setRoleFilter,
        shiftFilter,
        setShiftFilter,
        staffMembers,
        shiftDefs,
        weekLabel,
        analytics,
    } = schedule;
    return (
        <>
            <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-card p-2.5 shadow-subtle sm:gap-3 sm:rounded-2xl sm:p-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Week Navigation Controls */}
                <div className="-mx-0.5 flex items-center gap-1.5 overflow-x-auto px-0.5 [scrollbar-width:thin] sm:gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setWeekOffset(w => w - 1)}
                        className="h-7 shrink-0 gap-1 px-2 text-[10px] font-semibold sm:h-8 sm:px-2.5 sm:text-xs"
                    >
                        <ArrowLeft className="size-3 sm:size-3.5" />
                        {t("prevWeek")}
                    </Button>
                    <div className="flex shrink-0 items-center gap-1.5 px-1 sm:gap-2 sm:px-2">
                        <Calendar className="size-3.5 text-brand sm:size-4" />
                        <span className="whitespace-nowrap text-[10px] font-bold text-foreground sm:text-xs">
                            {weekLabel}
                        </span>
                        {weekOffset === 0 && (
                            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 sm:px-2 sm:text-[10px]">
                                {t("currentWeek")}
                            </span>
                        )}
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setWeekOffset(w => w + 1)}
                        className="h-7 shrink-0 gap-1 px-2 text-[10px] font-semibold sm:h-8 sm:px-2.5 sm:text-xs"
                    >
                        {t("nextWeek")}
                        <ArrowRight className="size-3 sm:size-3.5" />
                    </Button>
                    {weekOffset !== 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setWeekOffset(0)}
                            className="h-7 shrink-0 px-2 text-[10px] font-semibold text-brand hover:bg-brand-soft-hover sm:h-8 sm:text-xs"
                        >
                            {t("jumpToToday")}
                        </Button>
                    )}
                </div>

                {/* Search, Calendar Switcher & Shift Filter */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <div className="inline-flex items-center rounded-lg border border-hairline bg-secondary/40 p-0.5 sm:rounded-xl">
                        <button
                            type="button"
                            onClick={() => {
                                setCalendarMode("ETHIOPIAN");
                                setSavedCalendarMode("ETHIOPIAN");
                            }}
                            className={cn(
                                "flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-all sm:gap-1.5 sm:rounded-lg sm:px-2.5 sm:py-1 sm:text-xs",
                                calendarMode === "ETHIOPIAN"
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                            title={t("ethiopianCalTitle")}
                        >
                            <Calendar className="size-3 sm:size-3.5" />
                            <span>{t("ethiopianCal")}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setCalendarMode("GREGORIAN");
                                setSavedCalendarMode("GREGORIAN");
                            }}
                            className={cn(
                                "flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-all sm:gap-1.5 sm:rounded-lg sm:px-2.5 sm:py-1 sm:text-xs",
                                calendarMode === "GREGORIAN"
                                    ? "bg-primary text-primary-foreground shadow-xs"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                            title={t("gregorianCalTitle")}
                        >
                            <Globe className="size-3 sm:size-3.5" />
                            <span>{t("gregorianCal")}</span>
                        </button>
                    </div>

                    <div className="relative min-w-0 flex-1 sm:min-w-[180px] sm:w-52">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground sm:left-3 sm:size-3.5" />
                        <Input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={t("searchPlaceholder")}
                            className="h-7 pl-7 text-[11px] sm:h-8 sm:pl-8 sm:text-xs"
                        />
                    </div>

                    <select
                        value={shiftFilter}
                        onChange={e => setShiftFilter(e.target.value)}
                        aria-label={t("allShiftWindows")}
                        className="h-7 w-full rounded-lg border border-hairline bg-card px-2 text-[11px] text-foreground outline-none focus:ring-1 focus:ring-ring sm:h-8 sm:w-auto sm:px-2.5 sm:text-xs"
                    >
                        <option value="ALL">{t("allShiftWindows")}</option>
                        {shiftDefs.map(s => (
                            <option key={s.id} value={s.id}>
                                {formatShiftLabelWithEth(s, isAmharic)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Role Filter Chips */}
            <div className="-mx-0.5 flex items-center gap-2 overflow-x-auto px-0.5 [scrollbar-width:none] sm:flex-wrap sm:gap-2.5 sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                {[
                    {
                        id: "ALL",
                        label: t("tabAllStaff", {
                            count: staffMembers.length,
                        }),
                    },
                    {
                        id: "CASHIER",
                        label: t("tabCashiers", {
                            count: analytics.cashiersCount,
                        }),
                    },
                    {
                        id: "WAITER",
                        label: t("tabWaiters", {
                            count: analytics.waitersCount,
                        }),
                    },
                    {
                        id: "STATION_OPERATOR",
                        label: t("tabKitchen", {
                            count: analytics.kitchenCount,
                        }),
                    },
                    {
                        id: "MANAGER",
                        label: t("tabManagers", {
                            count: analytics.managersCount,
                        }),
                    },
                ].map(tab => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() =>
                            setRoleFilter(tab.id as typeof roleFilter)
                        }
                        className={cn(
                            "shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors sm:px-4 sm:py-2 sm:text-xs",
                            roleFilter === tab.id
                                ? "bg-foreground font-semibold text-background"
                                : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground",
                        )}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
        </>
    );
}
