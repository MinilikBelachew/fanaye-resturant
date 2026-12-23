import { Copy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    DAY_ETHIOPIAN,
    formatEthiopianShiftRange,
} from "@/domains/identity/domain/shift";
import { cn } from "@/lib/utils";
import { format12HourTime } from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";
import { normalizeDayCode } from "./assignmentSchedule";
import type { TableAssignments } from "./useTableAssignments";

export default function AssignmentControls({
    assignments,
}: {
    assignments: TableAssignments;
}) {
    const {
        isAmharic,
        rosterMode,
        waiter,
        activeDayCode,
        rangeLocationId,
        setRangeLocationId,
        rangeFrom,
        setRangeFrom,
        rangeTo,
        setRangeTo,
        setExpandedPlaceIds,
        applyCurrentDayToAllDays,
        handleClearCurrentDay,
        selectFreeTables,
        selectByPositionRange,
        locations,
        selectedTableIds,
        activeShift,
        assignmentStats,
        waiterName,
    } = assignments;
    return (
        <>
            <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                    {rosterMode
                        ? isAmharic
                            ? "2. የጠረጴዛ ምደባ"
                            : "2. Table Assignment"
                        : isAmharic
                          ? "3. የጠረጴዛ ምደባ"
                          : "3. Table Assignment"}{" "}
                    ·{" "}
                    {isAmharic
                        ? DAY_ETHIOPIAN[
                              normalizeDayCode(activeDayCode) ?? "Mon"
                          ]?.am || activeDayCode
                        : activeDayCode}{" "}
                    {!rosterMode ? activeShift?.name : null}
                    {!rosterMode && activeShift ? (
                        <span className="ml-1.5 normal-case font-normal text-slate-500">
                            ({format12HourTime(activeShift.startLocalTime)}–
                            {format12HourTime(activeShift.endLocalTime)} ·{" "}
                            <span
                                className={cn(
                                    "font-medium",
                                    isAmharic
                                        ? "font-ethiopic text-amber-600 dark:text-amber-500"
                                        : "text-amber-600 dark:text-amber-500",
                                )}
                            >
                                {isAmharic
                                    ? formatEthiopianShiftRange(
                                          activeShift.startLocalTime,
                                          activeShift.endLocalTime,
                                          true,
                                      )
                                    : `Eth: ${formatEthiopianShiftRange(activeShift.startLocalTime, activeShift.endLocalTime, false)}`}
                            </span>
                            )
                        </span>
                    ) : null}
                </span>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={applyCurrentDayToAllDays}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                        title={`Copy ${activeDayCode} tables to all working days`}
                    >
                        <Copy className="size-3" />
                        Copy {activeDayCode} to all
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <button
                        type="button"
                        onClick={() => void selectFreeTables("all")}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                        title="Select every free table for this day"
                    >
                        All free
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <button
                        type="button"
                        onClick={handleClearCurrentDay}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                        title={`Clear tables for ${activeDayCode}`}
                    >
                        <RotateCcw className="size-3" />
                        Clear {activeDayCode}
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-card/70 px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full border border-hairline bg-background px-2.5 py-0.5 font-semibold text-foreground">
                        {locations.length} places
                    </span>
                    <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                        {assignmentStats.total} tables total
                    </span>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
                        {assignmentStats.free} free
                    </span>
                    <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                        {assignmentStats.assigned} assigned
                    </span>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        {selectedTableIds.length} for{" "}
                        {waiterName?.split(" ")[0] ||
                            waiter?.name?.split(" ")[0] ||
                            "this waiter"}
                    </span>
                </div>
                {locations.length > 0 ? (
                    <div className="flex items-center gap-2 text-[11px]">
                        <button
                            type="button"
                            className="font-medium text-foreground hover:underline cursor-pointer"
                            onClick={() =>
                                setExpandedPlaceIds(locations.map(l => l.id))
                            }
                        >
                            Expand all
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                            type="button"
                            className="font-medium text-slate-gray hover:underline cursor-pointer"
                            onClick={() => setExpandedPlaceIds([])}
                        >
                            Collapse all
                        </button>
                    </div>
                ) : null}
            </div>

            {locations.length > 0 ? (
                <div className="flex flex-col gap-1.5 rounded-xl border border-hairline bg-card/50 px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            By order
                        </span>
                        <select
                            value={rangeLocationId}
                            onChange={e => setRangeLocationId(e.target.value)}
                            className="h-8 max-w-[10rem] rounded-lg border border-hairline bg-background px-2 text-[12px] text-foreground"
                        >
                            {locations.map(loc => (
                                <option key={loc.id} value={loc.id}>
                                    {loc.name} ({loc.tables.length})
                                </option>
                            ))}
                        </select>
                        <span className="text-[12px] text-slate-gray">
                            from
                        </span>
                        <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={rangeFrom}
                            onChange={e => setRangeFrom(e.target.value)}
                            className="h-8 w-14 px-2 text-[12px] text-center"
                            aria-label="From position"
                        />
                        <span className="text-[12px] text-slate-gray">to</span>
                        <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={rangeTo}
                            onChange={e => setRangeTo(e.target.value)}
                            className="h-8 w-14 px-2 text-[12px] text-center"
                            aria-label="To position"
                        />
                        <Button
                            type="button"
                            size="sm"
                            className="h-8 px-3 text-[12px]"
                            onClick={() => void selectByPositionRange()}
                        >
                            Select
                        </Button>
                    </div>
                    <p className="text-[11px] text-slate-gray">
                        1 = first table in that place’s list — works with any
                        name (1, bb, B3…).
                    </p>
                </div>
            ) : null}
        </>
    );
}
