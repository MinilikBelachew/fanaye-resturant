import type {StaffWaiterCoveragePanelProps} from "../types/staffSheet.types";

export default function CoverageSummary({shiftFloor,t,assignmentStats,assignedTableIds,nameValue,setExpandedPlaceIds}:Pick<StaffWaiterCoveragePanelProps,"shiftFloor"|"t"|"assignmentStats"|"assignedTableIds"|"nameValue"|"setExpandedPlaceIds">){return <>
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

</>}
