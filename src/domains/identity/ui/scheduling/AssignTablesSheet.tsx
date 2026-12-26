"use client";

import { CalendarOff, UtensilsCrossed, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
    useTableAssignments,
    type AssignTablesSheetProps,
} from "./table-assignment/useTableAssignments";
import AssignmentDays from "./table-assignment/AssignmentDays";
import AssignmentShifts from "./table-assignment/AssignmentShifts";
import AssignmentControls from "./table-assignment/AssignmentControls";
import LocationTables from "./table-assignment/LocationTables";

export default function AssignTablesSheet(props: AssignTablesSheetProps) {
    const t = useTranslations("managerStaff");
    const tCommon = useTranslations("common");
    const { isOpen, onClose } = props;
    const assignments = useTableAssignments(props);
    const {
        rosterMode,
        primaryShiftId,
        waiter,
        activeDayCode,
        shiftId,
        confirmDialog,
        handleEnableRosterDay,
        handleSave,
        floorShiftId,
        dayIsOn,
        isSaving,
        waiterName,
    } = assignments;
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside className="relative z-10 flex h-full w-full max-w-2xl lg:max-w-3xl flex-col border-l border-hairline bg-card shadow-2xl">
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
                            <UtensilsCrossed className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-[17px] font-semibold text-foreground">
                                {rosterMode
                                    ? t("assignTablesByDay")
                                    : t("assignTablesByShift")}
                            </h2>
                            <p className="text-[13px] text-slate-gray">
                                {waiterName ||
                                    waiter?.name ||
                                    t("waiterRoleFallback")}{" "}
                                —{" "}
                                {rosterMode
                                    ? t("selectDayAssignTables")
                                    : t("selectDayPickShiftAssign")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-slate-gray hover:bg-secondary cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    {/* Step 1: 7-Day Weekday Selector */}
                    <AssignmentDays assignments={assignments} />

                    {/* Step 2: Shift Selector (SHIFT mode only) */}
                    <AssignmentShifts assignments={assignments} />

                    {/* Step 3: Table Assignment */}
                    {!dayIsOn || !(rosterMode ? floorShiftId : shiftId) ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-hairline/80 bg-card/40 py-10 px-4 text-center">
                            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground mb-2">
                                <CalendarOff className="size-5" />
                            </div>
                            <p className="text-[13px] font-semibold text-foreground">
                                {t("dayScheduledOff", { day: activeDayCode })}
                            </p>
                            <p className="text-[11px] text-slate-gray max-w-xs mt-1">
                                {rosterMode
                                    ? t("markDayWorkHint", {
                                          day: activeDayCode,
                                      })
                                    : t("selectShiftForDayHint", {
                                          day: activeDayCode,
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
                            <AssignmentControls assignments={assignments} />

                            <LocationTables assignments={assignments} />
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex gap-2 border-t border-hairline px-5 py-4">
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={onClose}
                    >
                        {tCommon("cancel")}
                    </Button>
                    <Button
                        type="button"
                        className="flex-1 bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold cursor-pointer"
                        disabled={isSaving}
                        onClick={() => void handleSave()}
                    >
                        {isSaving
                            ? t("saving")
                            : rosterMode
                              ? t("saveDaysTables")
                              : t("saveForShift")}
                    </Button>
                </div>
            </aside>
            {confirmDialog}
        </div>
    );
}
