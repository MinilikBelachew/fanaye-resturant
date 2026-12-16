"use client";

import {
    CalendarOff,
    ChevronDown,
    ChevronRight,
    Copy,
    MapPin,
    RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DiningTableVisualCard from "@/domains/identity/ui/DiningTableVisualCard";

import type { StaffWaiterCoveragePanelProps } from "./staffSheetSectionProps";

export type { StaffWaiterCoveragePanelProps };

export default function StaffWaiterCoveragePanel({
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
                        {coverageDayCode} is a Scheduled Day Off
                    </p>
                    <p className="text-[11px] text-slate-gray max-w-xs mt-1">
                        {rosterMode
                            ? `Mark ${coverageDayCode} as a work day to assign tables.`
                            : `Select a shift above (e.g. Morning or Evening) to assign tables for ${coverageDayCode}.`}
                    </p>
                    {rosterMode ? (
                        <Button
                            type="button"
                            size="sm"
                            className="mt-3 h-8 text-[12px]"
                            onClick={handleEnableRosterDay}
                            disabled={!primaryShiftId}
                        >
                            Work this day
                        </Button>
                    ) : null}
                </div>
            ) : (
                <div className="space-y-3 rounded-xl border border-hairline bg-card/60 p-3.5">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            {rosterMode
                                ? "2. Table Assignment"
                                : "3. Table Assignment"}{" "}
                            · {coverageDayCode}
                            {!rosterMode ? ` ${selectedShift?.name ?? ""}` : ""}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyDayToAllDays}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:text-foreground/80 hover:underline cursor-pointer"
                                title={`Copy ${coverageDayCode} tables to all working days`}
                            >
                                <Copy className="size-3" />
                                Copy {coverageDayCode} to all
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
                                title="Select every free table for this day"
                            >
                                All free
                            </button>
                            <span className="text-slate-300 dark:text-slate-600">
                                ·
                            </span>
                            <button
                                type="button"
                                onClick={handleClearDayTables}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                                title={`Clear tables for ${coverageDayCode}`}
                            >
                                <RotateCcw className="size-3" />
                                Clear {coverageDayCode}
                            </button>
                        </div>
                    </div>

                    {/* Summary across all places */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-card/70 px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded-full border border-hairline bg-background px-2.5 py-0.5 font-semibold text-foreground">
                                {shiftFloor?.locations?.length ?? 0} places
                            </span>
                            <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                                {t("statsTables", {
                                    count: assignmentStats.total,
                                })}
                            </span>
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
                                {t("statsFree", {
                                    count: assignmentStats.free,
                                })}
                            </span>
                            <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-slate-gray">
                                {t("statsAssigned", {
                                    count: assignmentStats.assigned,
                                })}
                            </span>
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                                {assignedTableIds.length} for{" "}
                                {nameValue?.trim().split(" ")[0] ||
                                    "this waiter"}
                            </span>
                        </div>
                        {shiftFloor?.locations?.length ? (
                            <div className="flex items-center gap-2 text-[11px]">
                                <button
                                    type="button"
                                    className="font-medium text-foreground hover:underline cursor-pointer"
                                    onClick={() =>
                                        setExpandedPlaceIds(
                                            shiftFloor.locations.map(l => l.id),
                                        )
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

                    {/* Position range: 1 = first in that place’s list (any label). */}
                    {shiftFloor?.locations?.length ? (
                        <div className="flex flex-col gap-1.5 rounded-xl border border-hairline bg-card/50 px-3 py-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                    By order
                                </span>
                                <select
                                    value={rangeLocationId}
                                    onChange={e =>
                                        setRangeLocationId(e.target.value)
                                    }
                                    className="h-8 max-w-[10rem] rounded-lg border border-hairline bg-background px-2 text-[12px] text-foreground"
                                >
                                    {shiftFloor.locations.map(loc => (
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
                                <span className="text-[12px] text-slate-gray">
                                    to
                                </span>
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
                                1 = first table in that place’s list — works
                                with any name (1, bb, B3…).
                            </p>
                        </div>
                    ) : null}

                    {floorError ? (
                        <p className="py-1 text-[12px] text-destructive">
                            {t("floorLoadError")}
                        </p>
                    ) : null}

                    {shiftFloor ? (
                        <div className="space-y-3 pt-1">
                            {shiftFloor.locations.map(location => {
                                const isExpanded = expandedPlaceIds.includes(
                                    location.id,
                                );
                                const selectedInPlace = location.tables.filter(
                                    t => assignedTableIds.includes(t.tableId),
                                ).length;
                                return (
                                    <div
                                        key={location.id}
                                        className="overflow-hidden rounded-xl border border-hairline bg-card/80 shadow-sm"
                                    >
                                        <div className="flex items-center gap-2 border-b border-hairline bg-muted/30 px-3 py-2.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    togglePlaceExpanded(
                                                        location.id,
                                                    )
                                                }
                                                className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                                            >
                                                {isExpanded ? (
                                                    <ChevronDown className="size-4 shrink-0 text-foreground" />
                                                ) : (
                                                    <ChevronRight className="size-4 shrink-0 text-slate-gray" />
                                                )}
                                                <MapPin className="size-3.5 shrink-0 text-slate-gray" />
                                                <span className="truncate text-[13px] font-semibold text-foreground">
                                                    {location.name}
                                                </span>
                                                <span className="shrink-0 rounded-md bg-background px-2 py-0.5 text-[10px] font-semibold text-slate-gray border border-hairline">
                                                    {selectedInPlace}/
                                                    {location.tables.length}{" "}
                                                    selected
                                                </span>
                                            </button>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void selectFreeTables(
                                                            {
                                                                locationId:
                                                                    location.id,
                                                            },
                                                            false,
                                                        )
                                                    }
                                                    className="rounded-lg border border-hairline bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                                                >
                                                    All here
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        clearTablesInLocation(
                                                            location.id,
                                                        )
                                                    }
                                                    className="rounded-lg border border-hairline bg-background px-2 py-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                                                >
                                                    Clear
                                                </button>
                                            </div>
                                        </div>
                                        {isExpanded ? (
                                            <div className="space-y-3 p-3">
                                                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-muted/20 px-2.5 py-2">
                                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-gray">
                                                        By order
                                                    </span>
                                                    <span className="text-[12px] text-slate-gray">
                                                        from
                                                    </span>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        inputMode="numeric"
                                                        value={
                                                            placeRange(
                                                                location.id,
                                                            ).from
                                                        }
                                                        onChange={e =>
                                                            setPlaceRange(
                                                                location.id,
                                                                {
                                                                    from: e
                                                                        .target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                        className="h-8 w-14 px-2 text-[12px] text-center"
                                                        aria-label={`${location.name} from position`}
                                                    />
                                                    <span className="text-[12px] text-slate-gray">
                                                        to
                                                    </span>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        inputMode="numeric"
                                                        value={
                                                            placeRange(
                                                                location.id,
                                                            ).to
                                                        }
                                                        onChange={e =>
                                                            setPlaceRange(
                                                                location.id,
                                                                {
                                                                    to: e.target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                        className="h-8 w-14 px-2 text-[12px] text-center"
                                                        aria-label={`${location.name} to position`}
                                                    />
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="h-8 px-3 text-[12px]"
                                                        onClick={() => {
                                                            const r =
                                                                placeRange(
                                                                    location.id,
                                                                );
                                                            void selectByPositionRange(
                                                                {
                                                                    locationId:
                                                                        location.id,
                                                                    from: r.from,
                                                                    to: r.to,
                                                                },
                                                            );
                                                        }}
                                                    >
                                                        Select
                                                    </Button>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                                    {location.tables.map(
                                                        table => {
                                                            const selected =
                                                                assignedTableIds.includes(
                                                                    table.tableId,
                                                                );
                                                            const ownerId =
                                                                table.assignedWaiterMembershipId;
                                                            const ownerName =
                                                                table.assignedWaiterName;
                                                            const ownedByOther =
                                                                Boolean(
                                                                    ownerId &&
                                                                        ownerId !==
                                                                            editingMembershipId &&
                                                                        !selected,
                                                                );
                                                            const ownedBySelf =
                                                                Boolean(
                                                                    ownerId &&
                                                                        editingMembershipId &&
                                                                        ownerId ===
                                                                            editingMembershipId,
                                                                );

                                                            return (
                                                                <DiningTableVisualCard
                                                                    key={
                                                                        table.tableId
                                                                    }
                                                                    tableId={
                                                                        table.tableId
                                                                    }
                                                                    displayName={
                                                                        table.displayName
                                                                    }
                                                                    displayNumber={
                                                                        table.displayNumber
                                                                    }
                                                                    selected={
                                                                        selected
                                                                    }
                                                                    ownedByOther={
                                                                        ownedByOther
                                                                    }
                                                                    ownedBySelf={
                                                                        ownedBySelf
                                                                    }
                                                                    ownerName={
                                                                        ownerName
                                                                    }
                                                                    currentWaiterName={
                                                                        nameValue
                                                                    }
                                                                    onToggle={() =>
                                                                        void handleToggleTable(
                                                                            table.tableId,
                                                                            ownerId,
                                                                            ownerName,
                                                                        )
                                                                    }
                                                                    labels={{
                                                                        mine:
                                                                            "Assigned to " +
                                                                            (nameValue
                                                                                ?.trim()
                                                                                .split(
                                                                                    " ",
                                                                                )[0] ||
                                                                                "Waiter"),
                                                                        free: "Available",
                                                                        assigned:
                                                                            name =>
                                                                                "Taken by " +
                                                                                name.split(
                                                                                    " ",
                                                                                )[0],
                                                                        thisWaiter:
                                                                            nameValue?.trim() ||
                                                                            "Waiter",
                                                                    }}
                                                                />
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })}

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
