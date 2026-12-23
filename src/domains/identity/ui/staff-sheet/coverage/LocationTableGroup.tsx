import {ChevronDown,ChevronRight,MapPin} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import type {StaffWaiterCoveragePanelProps, ShiftFloorLocation} from "../types/staffSheet.types";
import TableAssignmentCard from "./TableAssignmentCard";
export default function LocationTableGroup({location,selectFreeTables,assignedTableIds,nameValue,selectByPositionRange,expandedPlaceIds,togglePlaceExpanded,clearTablesInLocation,placeRange,setPlaceRange,editingMembershipId,handleToggleTable}:Pick<StaffWaiterCoveragePanelProps,"selectFreeTables"|"assignedTableIds"|"nameValue"|"selectByPositionRange"|"expandedPlaceIds"|"togglePlaceExpanded"|"clearTablesInLocation"|"placeRange"|"setPlaceRange"|"editingMembershipId"|"handleToggleTable"> & {location:ShiftFloorLocation}){                                const isExpanded = expandedPlaceIds.includes(
                                    location.id,
                                );
                                const selectedInPlace = location.tables.filter(
                                    t => assignedTableIds.includes(t.tableId),
                                ).length;
                                return (
                                    <div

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
{location.tables.map(table=><TableAssignmentCard key={table.tableId} table={table} assignedTableIds={assignedTableIds} nameValue={nameValue} editingMembershipId={editingMembershipId} handleToggleTable={handleToggleTable}/>) }                                                </div>
                                            </div>
                                        ) : null}
                                    </div>
                                );
}
