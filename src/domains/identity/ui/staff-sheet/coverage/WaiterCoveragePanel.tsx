import { CalendarOff, Copy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StaffWaiterCoveragePanelProps } from "../types/staffSheet.types";
import CoverageSummary from "./CoverageSummary";
import TableRangeSelector from "./TableRangeSelector";
import LocationTableGroup from "./LocationTableGroup";

export default function WaiterCoveragePanel({
    dayIsOn,
    coverageDayCode,
    rosterMode,
    handleEnableRosterDay,
    primaryShiftId,
    selectedShift,
    handleCopyDayToAllDays,
    selectFreeTables,
    handleClearDayTables,
    shiftFloor,
    t,
    assignmentStats,
    assignedTableIds,
    nameValue,
    setExpandedPlaceIds,
    rangeLocationId,
    setRangeLocationId,
    rangeFrom,
    setRangeFrom,
    rangeTo,
    setRangeTo,
    selectByPositionRange,
    floorError,
    expandedPlaceIds,
    togglePlaceExpanded,
    clearTablesInLocation,
    placeRange,
    setPlaceRange,
    editingMembershipId,
    handleToggleTable,
}: StaffWaiterCoveragePanelProps) {
    return (
        <>
            {!dayIsOn ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-hairline/80 bg-card/40 py-8 px-4 text-center">
                    <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground mb-2">
                        <CalendarOff className="size-5" />
                    </div>
                    <p className="text-[13px] font-semibold text-foreground">
                        {t("dayScheduledOff", { day: coverageDayCode })}
                    </p>
                    <p className="text-[11px] text-slate-gray max-w-xs mt-1">
                        {rosterMode
                            ? t("markDayWorkHint", { day: coverageDayCode })
                            : t("selectShiftForDayHint", {
                                  day: coverageDayCode,
                              })}
                    </p>
                    {rosterMode ? (
                        <Button
                            type="button"
                            size="sm"
                            className="mt-3 h-8 text-[12px]"
                            onClick={handleEnableRosterDay}
                            disabled={!primaryShiftId}
                        >
                            {t("workThisDay")}
                        </Button>
                    ) : null}
                </div>
            ) : (
                <div className="space-y-3 rounded-xl border border-hairline bg-card/60 p-3.5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            {t("tableAssignmentStep", {
                                step: rosterMode ? 2 : 3,
                            })}{" "}
                            · {coverageDayCode}
                            {!rosterMode ? ` ${selectedShift?.name ?? ""}` : ""}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyDayToAllDays}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                                title={t("copyDayToAllTitle", {
                                    day: coverageDayCode,
                                })}
                            >
                                <Copy className="size-3" />
                                {t("copyDayToAllBtn", { day: coverageDayCode })}
                            </button>
                            <span className="text-slate-300 dark:text-slate-600">
                                ·
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    void selectFreeTables("all", false)
                                }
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
                                onClick={handleClearDayTables}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                                title={t("clearDayTitle", {
                                    day: coverageDayCode,
                                })}
                            >
                                <RotateCcw className="size-3" />
                                {t("clearDayBtn", { day: coverageDayCode })}
                            </button>
                        </div>
                    </div>

                    {/* Summary across all places */}
                    <CoverageSummary
                        shiftFloor={shiftFloor}
                        t={t}
                        assignmentStats={assignmentStats}
                        assignedTableIds={assignedTableIds}
                        nameValue={nameValue}
                        setExpandedPlaceIds={setExpandedPlaceIds}
                    />

                    {/* Position range: 1 = first in that place’s list (any label). */}
                    <TableRangeSelector
                        shiftFloor={shiftFloor}
                        rangeLocationId={rangeLocationId}
                        setRangeLocationId={setRangeLocationId}
                        rangeFrom={rangeFrom}
                        setRangeFrom={setRangeFrom}
                        rangeTo={rangeTo}
                        setRangeTo={setRangeTo}
                        selectByPositionRange={selectByPositionRange}
                    />

                    {floorError ? (
                        <p className="py-1 text-[12px] text-destructive">
                            {t("floorLoadError")}
                        </p>
                    ) : null}

                    {shiftFloor ? (
                        <div className="space-y-3 pt-1">
                            {shiftFloor.locations.map(location => (
                                <LocationTableGroup
                                    key={location.id}
                                    location={location}
                                    selectFreeTables={selectFreeTables}
                                    assignedTableIds={assignedTableIds}
                                    nameValue={nameValue}
                                    selectByPositionRange={
                                        selectByPositionRange
                                    }
                                    expandedPlaceIds={expandedPlaceIds}
                                    togglePlaceExpanded={togglePlaceExpanded}
                                    clearTablesInLocation={
                                        clearTablesInLocation
                                    }
                                    placeRange={placeRange}
                                    setPlaceRange={setPlaceRange}
                                    editingMembershipId={editingMembershipId}
                                    handleToggleTable={handleToggleTable}
                                />
                            ))}
                            <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-slate-gray">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="size-2.5 rounded-sm border border-hairline bg-card" />
                                    {t("legendFree")}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="size-2.5 rounded-sm bg-indigo-500" />
                                    {t("legendTaken")}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="size-2.5 rounded-sm bg-emerald-500" />
                                    {t("legendSelected")}
                                </span>
                            </div>
                        </div>
                    ) : null}
                </div>
            )}
        </>
    );
}
