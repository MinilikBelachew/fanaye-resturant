"use client";

import {
    Ban,
    Clock3,
    Moon,
    Plus,
    Sun,
    Sunrise,
    Sunset,
    UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DAY_ETHIOPIAN,
    formatEthiopianShiftRange,
} from "@/domains/identity/domain/shift";
import { cn } from "@/lib/utils";
import { format12HourTime, WEEKDAYS } from "./staffSheetHelpers";
import type { StaffScheduleSectionProps } from "./staffSheetSectionProps";

export type { StaffScheduleSectionProps };

export default function StaffScheduleSection({
    role,
    rosterMode,
    t,
    tCommon,
    isAmharic,
    shifts,
    showNewShift,
    setShowNewShift,
    morningShift,
    eveningShift,
    handleApplyPreset,
    shiftForm,
    onCreateShift,
    creatingShift,
    coverageDayCode,
    dayIsOn,
    dayShiftByDay,
    handleSelectDay,
    primaryShiftId,
    tablesForRosterDay,
    tablesByShiftDay,
    handleSetDayOff,
    handleEnableRosterDay,
    handleSelectShiftForDay,
    scheduledWorkingDaysCount,
}: StaffScheduleSectionProps) {
    return (
        <>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="flex size-8 items-center justify-center rounded-lg border border-hairline bg-card text-foreground">
                        {role === "waiter" ? (
                            <UtensilsCrossed className="size-4" />
                        ) : (
                            <Clock3 className="size-4" />
                        )}
                    </div>
                    <div>
                        <h4 className="text-[13px] font-semibold text-foreground">
                            {role === "waiter"
                                ? rosterMode
                                    ? "Weekly Days & Floor Tables"
                                    : "Weekly Schedule & Floor Tables"
                                : "Shift Schedule Window"}
                        </h4>
                        <p className="text-[11px] text-slate-gray">
                            {role === "waiter"
                                ? rosterMode
                                    ? "Select a day, then assign floor tables."
                                    : "Select a day, choose its shift, then assign floor tables."
                                : "Select a day and choose its shift."}
                        </p>
                    </div>
                </div>
                {!rosterMode ? (
                    <button
                        type="button"
                        onClick={() => setShowNewShift(v => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                    >
                        <Plus className="size-3" />
                        {showNewShift ? tCommon("close") : t("newShift")}
                    </button>
                ) : null}
            </div>

            {/* Quick Preset Buttons (SHIFT mode) */}
            {!rosterMode && shifts.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 pb-1">
                    <span className="text-[11px] font-medium text-slate-gray">
                        Quick set:
                    </span>
                    {morningShift ? (
                        <button
                            type="button"
                            onClick={() =>
                                handleApplyPreset(
                                    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
                                    morningShift.id,
                                )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-hairline bg-card px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                            <Sunrise className="size-3 text-amber-500" />
                            Mon–Sat {morningShift.name}
                        </button>
                    ) : null}
                    {morningShift ? (
                        <button
                            type="button"
                            onClick={() =>
                                handleApplyPreset(
                                    ["Mon", "Tue", "Wed", "Thu", "Fri"],
                                    morningShift.id,
                                )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-hairline bg-card px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                            <Sun className="size-3 text-amber-500" />
                            Mon–Fri {morningShift.name}
                        </button>
                    ) : null}
                    {eveningShift ? (
                        <button
                            type="button"
                            onClick={() =>
                                handleApplyPreset(
                                    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
                                    eveningShift.id,
                                )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-hairline bg-card px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                            <Sunset className="size-3 text-indigo-400" />
                            Mon–Sat {eveningShift.name}
                        </button>
                    ) : null}
                    <button
                        type="button"
                        onClick={() => handleApplyPreset([], "")}
                        className="inline-flex items-center gap-1 rounded-md border border-hairline bg-card px-2 py-0.5 text-[11px] font-medium text-slate-gray hover:text-foreground transition-colors cursor-pointer"
                    >
                        <Ban className="size-3 text-slate-gray" />
                        All Off
                    </button>
                </div>
            ) : null}

            {/* New Shift Creation Form (SHIFT mode) */}
            {!rosterMode && showNewShift ? (
                <div className="space-y-2.5 rounded-xl border border-dashed border-hairline bg-card/60 p-3.5">
                    <div className="flex items-center justify-between">
                        <p className="text-[12px] font-semibold text-foreground">
                            {t("createShiftTitle")}
                        </p>
                        <span className="text-[11px] text-slate-gray">
                            {t("createShiftHint")}
                        </span>
                    </div>
                    <div>
                        <label className="sr-only">{t("shiftNameSr")}</label>
                        <Input
                            placeholder={t("shiftNamePlaceholder")}
                            className="h-9 text-[13px] bg-white dark:bg-card"
                            value={shiftForm.watch("name")}
                            onChange={e =>
                                shiftForm.setValue("name", e.target.value, {
                                    shouldValidate: true,
                                })
                            }
                        />
                        {shiftForm.formState.errors.name ? (
                            <p className="mt-1 text-[11px] text-red-500">
                                {shiftForm.formState.errors.name.message}
                            </p>
                        ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="text-[11px] font-medium text-slate-gray">
                                {t("startTime")}
                            </label>
                            <Input
                                type="time"
                                className="h-9 text-[13px] bg-white dark:bg-card"
                                value={shiftForm.watch("startLocalTime")}
                                onChange={e =>
                                    shiftForm.setValue(
                                        "startLocalTime",
                                        e.target.value,
                                        {
                                            shouldValidate: true,
                                        },
                                    )
                                }
                            />
                            {shiftForm.formState.errors.startLocalTime ? (
                                <p className="mt-1 text-[11px] text-red-500">
                                    {
                                        shiftForm.formState.errors
                                            .startLocalTime.message
                                    }
                                </p>
                            ) : null}
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-slate-gray">
                                {t("endTime")}
                            </label>
                            <Input
                                type="time"
                                className="h-9 text-[13px] bg-white dark:bg-card"
                                value={shiftForm.watch("endLocalTime")}
                                onChange={e =>
                                    shiftForm.setValue(
                                        "endLocalTime",
                                        e.target.value,
                                        {
                                            shouldValidate: true,
                                        },
                                    )
                                }
                            />
                            {shiftForm.formState.errors.endLocalTime ? (
                                <p className="mt-1 text-[11px] text-red-500">
                                    {
                                        shiftForm.formState.errors.endLocalTime
                                            .message
                                    }
                                </p>
                            ) : null}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-[12px]"
                            onClick={() => setShowNewShift(false)}
                        >
                            {tCommon("cancel")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            className="h-8 text-[12px]"
                            disabled={creatingShift}
                            onClick={shiftForm.handleSubmit(
                                values => void onCreateShift(values),
                            )}
                        >
                            {creatingShift ? t("saving") : t("saveShift")}
                        </Button>
                    </div>
                </div>
            ) : null}

            {/* Step 1: 7-Day Weekday Selector */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                        1. Select Day
                    </span>
                    <span className="text-[11px] text-slate-gray">
                        {scheduledWorkingDaysCount} day
                        {scheduledWorkingDaysCount === 1 ? "" : "s"} scheduled
                    </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAYS.map(day => {
                        const isDaySelected = coverageDayCode === day;
                        const shiftId = dayShiftByDay?.[day];
                        const assignedShift = shifts.find(
                            s => s.id === shiftId,
                        );
                        const count = shiftId
                            ? rosterMode
                                ? tablesForRosterDay(
                                      tablesByShiftDay,
                                      day,
                                      primaryShiftId || shiftId,
                                  ).length
                                : (tablesByShiftDay[shiftId]?.[day] || [])
                                      .length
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
                                            : shiftId
                                              ? "bg-muted text-foreground"
                                              : "bg-muted/60 text-slate-500",
                                    )}
                                >
                                    {!shiftId
                                        ? "Off"
                                        : role === "waiter"
                                          ? `${count} tbls`
                                          : rosterMode
                                            ? "On"
                                            : assignedShift?.name?.slice(
                                                  0,
                                                  4,
                                              ) || "Set"}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Step 2: Shift Selector (SHIFT mode) / day on-off (ROSTER) */}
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
