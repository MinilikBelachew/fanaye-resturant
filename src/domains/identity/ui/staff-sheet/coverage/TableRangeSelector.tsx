import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import type {StaffWaiterCoveragePanelProps} from "../types/staffSheet.types";

export default function TableRangeSelector({shiftFloor,rangeLocationId,setRangeLocationId,rangeFrom,setRangeFrom,rangeTo,setRangeTo,selectByPositionRange}:Pick<StaffWaiterCoveragePanelProps,"shiftFloor"|"rangeLocationId"|"setRangeLocationId"|"rangeFrom"|"setRangeFrom"|"rangeTo"|"setRangeTo"|"selectByPositionRange">){return <>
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

</>}
