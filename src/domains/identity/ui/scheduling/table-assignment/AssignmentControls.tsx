import { Copy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEthiopianShiftRange } from "@/domains/identity/domain/shift";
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
        t,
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
                    {t("tableAssignmentHeading", {
                        step: rosterMode ? 2 : 3,
                    })}{" "}
                    ·{" "}
                    {t(`daysFull.${normalizeDayCode(activeDayCode) ?? "Mon"}`)}{" "}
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
                                {t("ethShortPrefix", {
                                    range: formatEthiopianShiftRange(
                                        activeShift.startLocalTime,
                                        activeShift.endLocalTime,
                                        isAmharic,
                                    ),
                                })}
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
                        title={t("copyDayToAllTitle", { day: activeDayCode })}
                    >
                        <Copy className="size-3" />
                        {t("copyDayToAllBtn", { day: activeDayCode })}
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <button
                        type="button"
                        onClick={() => void selectFreeTables("all")}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                        title={t("selectAllFreeTitle")}
                    >
                        {t("allFreeBtn")}
                    </button>
                    <span className="text-slate-300 dark:text-slate-600">
                        ·
                    </span>
                    <button
                        type="button"
                        onClick={handleClearCurrentDay}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                        title={t("clearDayTitle", { day: activeDayCode })}
                    >
                        <RotateCcw className="size-3" />
                        {t("clearDayBtn", { day: activeDayCode })}
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-card/70 px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full border border-hairline bg-background px-2.5 py-0.5 font-semibold text-foreground">
                        {t("placesCount", { count: locations.length })}
                    </span>
                    <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                        {t("statsTables", { count: assignmentStats.total })}
                    </span>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
                        {t("statsFree", { count: assignmentStats.free })}
                    </span>
                    <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                        {t("statsAssigned", {
                            count: assignmentStats.assigned,
                        })}
                    </span>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        {t("selectedForWaiterBadge", {
                            count: selectedTableIds.length,
                            name:
                                waiterName?.split(" ")[0] ||
                                waiter?.name?.split(" ")[0] ||
                                t("thisWaiter"),
                        })}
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
                            {t("expandAll")}
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                            type="button"
                            className="font-medium text-slate-gray hover:underline cursor-pointer"
                            onClick={() => setExpandedPlaceIds([])}
                        >
                            {t("collapseAll")}
                        </button>
                    </div>
                ) : null}
            </div>

            {locations.length > 0 ? (
                <div className="flex flex-col gap-1.5 rounded-xl border border-hairline bg-card/50 px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            {t("byOrder")}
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
                            {t("rangeFromLabel")}
                        </span>
                        <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={rangeFrom}
                            onChange={e => setRangeFrom(e.target.value)}
                            className="h-8 w-14 px-2 text-[12px] text-center"
                            aria-label={t("rangeFromAria")}
                        />
                        <span className="text-[12px] text-slate-gray">
                            {t("rangeToLabel")}
                        </span>
                        <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={rangeTo}
                            onChange={e => setRangeTo(e.target.value)}
                            className="h-8 w-14 px-2 text-[12px] text-center"
                            aria-label={t("rangeToAria")}
                        />
                        <Button
                            type="button"
                            size="sm"
                            className="h-8 px-3 text-[12px]"
                            onClick={() => void selectByPositionRange()}
                        >
                            {t("rangeSelectBtn")}
                        </Button>
                    </div>
                    <p className="text-[11px] text-slate-gray">
                        {t("rangeHelperText")}
                    </p>
                </div>
            ) : null}
        </>
    );
}
