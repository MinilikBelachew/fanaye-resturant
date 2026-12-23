import { Ban, Moon, Plus, Sunrise } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
    DAY_ETHIOPIAN,
    formatEthiopianShiftRange,
} from "@/domains/identity/domain/shift";
import { type ShiftDefinitionFormValues } from "@/lib/validators/floor";
import { cn } from "@/lib/utils";
import { format12HourTime } from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";
import { normalizeDayCode } from "./assignmentSchedule";
import type { TableAssignments } from "./useTableAssignments";

export default function AssignmentShifts({
    assignments,
}: {
    assignments: TableAssignments;
}) {
    const {
        isAmharic,
        rosterMode,
        shifts,
        dayShiftByDay,
        tablesByShiftDay,
        activeDayCode,
        showNewShift,
        setShowNewShift,
        shiftForm,
        handleSelectShiftForDay,
        handleEnableRosterDay,
        handleSetDayOff,
        onCreateShift,
        dayIsOn,
        creatingShift,
    } = assignments;
    return (
        <>
            {!rosterMode ? (
                <div className="space-y-1.5 rounded-xl border border-hairline bg-card/60 p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                {isAmharic
                                    ? `2. የ${DAY_ETHIOPIAN[normalizeDayCode(activeDayCode) ?? "Mon"]?.am || activeDayCode} ፈረቃ`
                                    : `2. Shift for ${activeDayCode}`}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowNewShift(v => !v)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 cursor-pointer"
                        >
                            <Plus className="size-3.5" />
                            New shift
                        </button>
                    </div>

                    {showNewShift ? (
                        <Form {...shiftForm}>
                            <form
                                onSubmit={shiftForm.handleSubmit(
                                    (values: ShiftDefinitionFormValues) =>
                                        void onCreateShift(values),
                                )}
                                className="my-2 space-y-2.5 rounded-xl border border-dashed border-hairline bg-muted/30 p-3"
                            >
                                <div className="flex items-center justify-between">
                                    <p className="text-[12px] font-semibold text-foreground">
                                        Create shift with any times
                                    </p>
                                    <span className="text-[11px] text-slate-gray">
                                        24h clock, e.g. 07:00
                                    </span>
                                </div>
                                <FormField
                                    control={shiftForm.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input
                                                    placeholder="e.g. Brunch, Late night"
                                                    className="h-9 text-[13px] bg-background"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <FormField
                                        control={shiftForm.control}
                                        name="startLocalTime"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        type="time"
                                                        className="h-9 text-[13px] bg-background"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={shiftForm.control}
                                        name="endLocalTime"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        type="time"
                                                        className="h-9 text-[13px] bg-background"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                {shiftForm.watch("startLocalTime") &&
                                shiftForm.watch("endLocalTime") ? (
                                    <div
                                        className={cn(
                                            "text-[11px] font-medium px-1",
                                            isAmharic
                                                ? "font-ethiopic text-amber-600 dark:text-amber-400"
                                                : "text-amber-600 dark:text-amber-400",
                                        )}
                                    >
                                        {isAmharic
                                            ? `የኢትዮጵያ ሰዓት፡ ${formatEthiopianShiftRange(shiftForm.watch("startLocalTime"), shiftForm.watch("endLocalTime"), true)}`
                                            : `Ethiopian Time: ${formatEthiopianShiftRange(shiftForm.watch("startLocalTime"), shiftForm.watch("endLocalTime"), false)}`}
                                    </div>
                                ) : null}
                                <div className="flex justify-end gap-2 pt-1">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 text-[12px]"
                                        onClick={() => setShowNewShift(false)}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        className="h-8 text-[12px] bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                                        disabled={creatingShift}
                                    >
                                        {creatingShift
                                            ? "Saving…"
                                            : "Save shift"}
                                    </Button>
                                </div>
                            </form>
                        </Form>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {shifts.map(shift => {
                            const isCurrentShift =
                                (dayShiftByDay[activeDayCode] || "") ===
                                shift.id;
                            const count = (
                                tablesByShiftDay[shift.id]?.[activeDayCode] ||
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
                                    {isCurrentShift ? (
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
                                !dayShiftByDay[activeDayCode]
                                    ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-xs"
                                    : "border-hairline bg-card hover:bg-muted text-muted-foreground",
                            )}
                        >
                            <Ban className="size-3.5 text-slate-gray" />
                            <span>{isAmharic ? "የእረፍት ቀን" : "Day Off"}</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-card/60 px-3 py-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                        {activeDayCode}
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
            )}
        </>
    );
}
