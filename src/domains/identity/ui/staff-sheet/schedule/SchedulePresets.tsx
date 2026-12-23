import { Ban, Sun, Sunrise, Sunset } from "lucide-react";
import type { StaffScheduleSectionProps } from "../types/staffSheet.types";

export default function SchedulePresets({
    rosterMode,
    shifts,
    morningShift,
    eveningShift,
    handleApplyPreset,
}: Pick<
    StaffScheduleSectionProps,
    | "rosterMode"
    | "shifts"
    | "morningShift"
    | "eveningShift"
    | "handleApplyPreset"
>) {
    return (
        <>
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
        </>
    );
}
