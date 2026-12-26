import { ChevronDown, ChevronRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DiningTableVisualCard from "@/domains/identity/ui/scheduling/DiningTableVisualCard";
import type { TableAssignments } from "./useTableAssignments";

export default function LocationTables({
    assignments,
}: {
    assignments: TableAssignments;
}) {
    const {
        t,
        waiter,
        expandedPlaceIds,
        toggleTable,
        selectFreeTables,
        clearTablesInLocation,
        selectByPositionRange,
        shiftFloor,
        locations,
        tables,
        togglePlaceExpanded,
        placeRange,
        setPlaceRange,
        selectedTableIds,
        waiterMembershipId,
        waiterName,
    } = assignments;
    return (
        <>
            <div className="space-y-3 pt-1">
                {locations.map(location => {
                    const isExpanded = expandedPlaceIds.includes(location.id);
                    const selectedInPlace = location.tables.filter(t =>
                        selectedTableIds.includes(t.tableId),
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
                                        togglePlaceExpanded(location.id)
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
                                    <span className="shrink-0 rounded-md border border-hairline bg-background px-2 py-0.5 text-[10px] font-semibold text-slate-gray">
                                        {t("selectedCountRatio", {
                                            selected: selectedInPlace,
                                            total: location.tables.length,
                                        })}
                                    </span>
                                </button>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void selectFreeTables({
                                                locationId: location.id,
                                            })
                                        }
                                        className="rounded-lg border border-hairline bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                                    >
                                        {t("allHereBtn")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            clearTablesInLocation(location.id)
                                        }
                                        className="rounded-lg border border-hairline bg-background px-2 py-1 text-[11px] font-medium text-slate-gray hover:text-destructive cursor-pointer"
                                    >
                                        {t("clearBtn")}
                                    </button>
                                </div>
                            </div>
                            {isExpanded ? (
                                <div className="space-y-3 p-3">
                                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-muted/20 px-2.5 py-2">
                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-gray">
                                            {t("byOrder")}
                                        </span>
                                        <span className="text-[12px] text-slate-gray">
                                            {t("rangeFromLabel")}
                                        </span>
                                        <Input
                                            type="number"
                                            min={1}
                                            inputMode="numeric"
                                            value={placeRange(location.id).from}
                                            onChange={e =>
                                                setPlaceRange(location.id, {
                                                    from: e.target.value,
                                                })
                                            }
                                            className="h-8 w-14 px-2 text-[12px] text-center"
                                            aria-label={t(
                                                "placeFromPositionAria",
                                                { place: location.name },
                                            )}
                                        />
                                        <span className="text-[12px] text-slate-gray">
                                            {t("rangeToLabel")}
                                        </span>
                                        <Input
                                            type="number"
                                            min={1}
                                            inputMode="numeric"
                                            value={placeRange(location.id).to}
                                            onChange={e =>
                                                setPlaceRange(location.id, {
                                                    to: e.target.value,
                                                })
                                            }
                                            className="h-8 w-14 px-2 text-[12px] text-center"
                                            aria-label={t(
                                                "placeToPositionAria",
                                                { place: location.name },
                                            )}
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-8 px-3 text-[12px]"
                                            onClick={() => {
                                                const r = placeRange(
                                                    location.id,
                                                );
                                                void selectByPositionRange({
                                                    locationId: location.id,
                                                    from: r.from,
                                                    to: r.to,
                                                });
                                            }}
                                        >
                                            {t("rangeSelectBtn")}
                                        </Button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                        {location.tables.map(table => {
                                            const selected =
                                                selectedTableIds.includes(
                                                    table.tableId,
                                                );
                                            const ownerId =
                                                table.assignedWaiterMembershipId;
                                            const ownerName =
                                                table.assignedWaiterName;
                                            const ownedByOther = Boolean(
                                                ownerId &&
                                                    ownerId !==
                                                        waiterMembershipId &&
                                                    !selected,
                                            );
                                            const ownedBySelf = Boolean(
                                                ownerId &&
                                                    waiterMembershipId &&
                                                    ownerId ===
                                                        waiterMembershipId,
                                            );

                                            return (
                                                <DiningTableVisualCard
                                                    key={table.tableId}
                                                    tableId={table.tableId}
                                                    displayName={
                                                        table.displayName
                                                    }
                                                    displayNumber={
                                                        table.displayNumber
                                                    }
                                                    selected={selected}
                                                    ownedByOther={ownedByOther}
                                                    ownedBySelf={ownedBySelf}
                                                    ownerName={ownerName}
                                                    currentWaiterName={
                                                        waiterName ?? undefined
                                                    }
                                                    onToggle={() =>
                                                        void toggleTable(
                                                            table.tableId,
                                                            ownerId,
                                                            ownerName,
                                                        )
                                                    }
                                                    labels={{
                                                        mine: t("mineLabel"),
                                                        free: t("statsFree", {
                                                            count: 0,
                                                        })
                                                            ? t("legendFree")
                                                            : t("legendFree"),
                                                        assigned: name =>
                                                            t("takenPrefix", {
                                                                name: name.split(
                                                                    " ",
                                                                )[0],
                                                            }),
                                                        thisWaiter:
                                                            waiterName ||
                                                            waiter?.name ||
                                                            t(
                                                                "waiterRoleFallback",
                                                            ),
                                                    }}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    );
                })}

                {tables.length === 0 && shiftFloor ? (
                    <p className="text-[13px] text-slate-gray py-4 text-center">
                        {t("noTablesFloorConfig")}
                    </p>
                ) : null}

                {/* Legend */}
                <div className="flex flex-wrap gap-3 pt-2 text-[11px] text-slate-gray">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-sm border border-hairline bg-card" />
                        {t("legendFree")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-sm bg-indigo-500" />
                        {t("takenOtherWaiter")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-2.5 rounded-sm bg-emerald-500" />
                        {t("mineLabel")}
                    </span>
                </div>
            </div>
        </>
    );
}
