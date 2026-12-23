import { Ban, Moon, Sunrise } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatEthiopianShiftRange } from "@/domains/identity/domain/shift";
import { cn } from "@/lib/utils";
import { format12HourTime } from "../helpers";
import type { StaffScheduleSectionProps } from "../types/staffSheet.types";

export default function ShiftSelector({
    role,
    rosterMode,
    isAmharic,
    shifts,
    coverageDayCode,
    dayIsOn,
    dayShiftByDay,
    tablesByShiftDay,
    handleSetDayOff,
    handleEnableRosterDay,
    handleSelectShiftForDay,
}: Pick<
    StaffScheduleSectionProps,
    | "role"
    | "rosterMode"
    | "isAmharic"
    | "shifts"
    | "coverageDayCode"
    | "dayIsOn"
    | "dayShiftByDay"
    | "tablesByShiftDay"
    | "handleSetDayOff"
    | "handleEnableRosterDay"
    | "handleSelectShiftForDay"
>) {
    return (
        <>
            {rosterMode ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-card/60 px-3 py-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                        {coverageDayCode}
                    </span>
                    <Button
                        type="button"
                        variant={dayIsOn ? "outline" : "default"}
                        size="sm"
                        className="h-9 gap-1.5 px-3 text-[12px] font-semibold shadow-sm active:scale-[0.98]"
                        onClick={() =>
                            dayIsOn
                                ? handleSetDayOff()
                                : handleEnableRosterDay()
                        }
                    >
                        <Ban className="size-3.5" />
                        {dayIsOn
                            ? isAmharic
                                ? "የእረፍት ቀን"
                                : "Mark day off"
                            : isAmharic
                              ? "የስራ ቀን"
                              : "Work this day"}
                    </Button>
                </div>
            ) : (
                <div className="space-y-1.5 rounded-xl border border-hairline bg-card/60 p-3">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            2. Shift for {coverageDayCode}
                        </span>
                        <span className="text-[11px] text-slate-gray">
                            {dayShiftByDay?.[coverageDayCode]
                                ? "Shift active on this day"
                                : "Scheduled Day Off"}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {shifts.map(shift => {
                            const isCurrentShift =
                                (dayShiftByDay?.[coverageDayCode] || "") ===
                                shift.id;
                            const count = (
                                tablesByShiftDay[shift.id]?.[coverageDayCode] ||
                                []
                            ).length;
                            const isMorning = shift.startLocalTime
                                ? parseInt(
                                      shift.startLocalTime.split(":")[0],
                                      10,
                                  ) < 14
                                : false;

                            return (
                                <button
                                    key={shift.id}
                                    type="button"
                                    onClick={() =>
                                        handleSelectShiftForDay(shift.id)
                                    }
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                                        isCurrentShift
                                            ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-xs"
                                            : "border-hairline bg-card hover:bg-muted text-muted-foreground",
                                    )}
                                >
                                    {isMorning ? (
                                        <Sunrise
                                            className={cn(
                                                "size-3.5",
                                                isCurrentShift
                                                    ? "text-amber-300"
                                                    : "text-amber-500",
                                            )}
                                        />
                                    ) : (
                                        <Moon
                                            className={cn(
                                                "size-3.5",
                                                isCurrentShift
                                                    ? "text-indigo-200"
                                                    : "text-indigo-400",
                                            )}
                                        />
                                    )}
                                    <div className="flex flex-col items-start text-left leading-tight">
                                        <span>
                                            {shift.name}{" "}
                                            <span className="font-normal opacity-90">
                                                (
                                                {format12HourTime(
                                                    shift.startLocalTime,
                                                )}
                                                –
                                                {format12HourTime(
                                                    shift.endLocalTime,
                                                )}
                                                )
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                "text-[10px] mt-0.5",
                                                isAmharic
                                                    ? "font-ethiopic"
                                                    : "",
                                                isCurrentShift
                                                    ? "text-amber-300 dark:text-amber-600 font-semibold"
                                                    : "text-amber-600 dark:text-amber-500 font-medium",
                                            )}
                                        >
                                            {isAmharic
                                                ? formatEthiopianShiftRange(
                                                      shift.startLocalTime,
                                                      shift.endLocalTime,
                                                      true,
                                                  )
                                                : `Eth: ${formatEthiopianShiftRange(
                                                      shift.startLocalTime,
                                                      shift.endLocalTime,
                                                      false,
                                                  )}`}
                                        </span>
                                    </div>
                                    {role === "waiter" && isCurrentShift ? (
                                        <span
                                            className={cn(
                                                "rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                                                isCurrentShift
                                                    ? "bg-white/20 text-white dark:bg-zinc-950/20 dark:text-zinc-950"
                                                    : "bg-muted text-foreground",
                                            )}
                                        >
                                            {count} tbls
                                        </span>
                                    ) : null}
                                </button>
                            );
                        })}
                        <button
                            type="button"
                            onClick={() => handleSetDayOff()}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                                !dayShiftByDay?.[coverageDayCode]
                                    ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-xs"
                                    : "border-hairline bg-card hover:bg-muted text-muted-foreground",
                            )}
                        >
                            <Ban className="size-3.5 text-slate-gray" />
                            <span>{isAmharic ? "የእረፍት ቀን" : "Day Off"}</span>
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
