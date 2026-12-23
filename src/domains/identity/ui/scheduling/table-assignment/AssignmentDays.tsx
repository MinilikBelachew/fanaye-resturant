import { DAY_ETHIOPIAN } from "@/domains/identity/domain/shift";
import { tablesForRosterDay } from "@/domains/identity/domain/rosterCoverage";
import { cn } from "@/lib/utils";
import { WEEKDAYS as DAY_ORDER } from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";
import type { TableAssignments } from "./useTableAssignments";

export default function AssignmentDays({
    assignments,
}: {
    assignments: TableAssignments;
}) {
    const {
        isAmharic,
        rosterMode,
        primaryShiftId,
        dayShiftByDay,
        tablesByShiftDay,
        activeDayCode,
        handleSelectDay,
        scheduledDaysCount,
    } = assignments;
    return (
        <>
            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                        1. Select Day
                    </span>
                    <span className="text-[11px] text-slate-gray">
                        {scheduledDaysCount} day
                        {scheduledDaysCount === 1 ? "" : "s"} scheduled
                    </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                    {DAY_ORDER.map(day => {
                        const isDaySelected = activeDayCode === day;
                        const assignedShiftId = dayShiftByDay[day];
                        const count = assignedShiftId
                            ? rosterMode
                                ? tablesForRosterDay(
                                      tablesByShiftDay,
                                      day,
                                      primaryShiftId || assignedShiftId,
                                  ).length
                                : (
                                      tablesByShiftDay[assignedShiftId]?.[
                                          day
                                      ] || []
                                  ).length
                            : 0;

                        return (
                            <button
                                key={day}
                                type="button"
                                onClick={() => handleSelectDay(day)}
                                className={cn(
                                    "flex min-h-14 flex-col items-center justify-center rounded-xl border px-1 py-2 text-center shadow-sm transition-all cursor-pointer active:scale-[0.97]",
                                    isDaySelected
                                        ? "border-zinc-800 bg-zinc-900 text-white shadow-md ring-2 ring-zinc-900/20 dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-950 dark:ring-zinc-100/30 font-bold"
                                        : "border-border bg-background text-foreground hover:border-zinc-400 hover:bg-muted hover:shadow-md",
                                )}
                            >
                                <span className="text-[12px] font-bold leading-tight">
                                    {isAmharic
                                        ? DAY_ETHIOPIAN[day]?.am || day
                                        : day}
                                </span>
                                {isAmharic ? (
                                    <span
                                        className={cn(
                                            "text-[10px] font-ethiopic leading-tight opacity-75 mt-0.5",
                                            isDaySelected
                                                ? "text-white/80 dark:text-zinc-950/80"
                                                : "text-muted-foreground",
                                        )}
                                    >
                                        {DAY_ETHIOPIAN[day]?.shortAm}
                                    </span>
                                ) : null}
                                <span
                                    className={cn(
                                        "mt-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                                        isDaySelected
                                            ? "bg-white/20 text-white dark:bg-zinc-950/15 dark:text-zinc-950"
                                            : assignedShiftId
                                              ? "bg-muted text-foreground"
                                              : "bg-muted/60 text-slate-500",
                                    )}
                                >
                                    {!assignedShiftId ? "Off" : `${count} tbls`}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </>
    );
}
