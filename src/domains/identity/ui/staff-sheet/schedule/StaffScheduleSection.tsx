import { Clock3, Plus, UtensilsCrossed } from "lucide-react";
import type { StaffScheduleSectionProps } from "../types/staffSheet.types";
import SchedulePresets from "./SchedulePresets";
import CreateShiftForm from "./CreateShiftForm";
import WeekdaySelector from "./WeekdaySelector";
import ShiftSelector from "./ShiftSelector";

export default function StaffScheduleSection({
    role,
    rosterMode,
    t,
    tCommon,
    isAmharic,
    shifts,
    showNewShift,
    setShowNewShift,
    morningShift,
    eveningShift,
    handleApplyPreset,
    shiftForm,
    onCreateShift,
    creatingShift,
    coverageDayCode,
    dayIsOn,
    dayShiftByDay,
    handleSelectDay,
    primaryShiftId,
    tablesForRosterDay,
    tablesByShiftDay,
    handleSetDayOff,
    handleEnableRosterDay,
    handleSelectShiftForDay,
    scheduledWorkingDaysCount,
}: StaffScheduleSectionProps) {
    return (
        <>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="flex size-8 items-center justify-center rounded-lg border border-hairline bg-card text-foreground">
                        {role === "waiter" ? (
                            <UtensilsCrossed className="size-4" />
                        ) : (
                            <Clock3 className="size-4" />
                        )}
                    </div>
                    <div>
                        <h4 className="text-[13px] font-semibold text-foreground">
                            {role === "waiter"
                                ? rosterMode
                                    ? t("weeklyDaysFloorTitle")
                                    : t("weeklyScheduleFloorTitle")
                                : t("shiftScheduleWindowTitle")}
                        </h4>
                        <p className="text-[11px] text-slate-gray">
                            {role === "waiter"
                                ? rosterMode
                                    ? t("weeklyDaysFloorDesc")
                                    : t("weeklyScheduleFloorDesc")
                                : t("shiftScheduleWindowDesc")}
                        </p>
                    </div>
                </div>
                {!rosterMode ? (
                    <button
                        type="button"
                        onClick={() => setShowNewShift(v => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                    >
                        <Plus className="size-3" />
                        {showNewShift ? tCommon("close") : t("newShift")}
                    </button>
                ) : null}
            </div>

            {/* Quick Preset Buttons (SHIFT mode) */}
            <SchedulePresets
                rosterMode={rosterMode}
                shifts={shifts}
                morningShift={morningShift}
                eveningShift={eveningShift}
                handleApplyPreset={handleApplyPreset}
            />

            {/* New Shift Creation Form (SHIFT mode) */}
            <CreateShiftForm
                rosterMode={rosterMode}
                t={t}
                tCommon={tCommon}
                showNewShift={showNewShift}
                setShowNewShift={setShowNewShift}
                shiftForm={shiftForm}
                onCreateShift={onCreateShift}
                creatingShift={creatingShift}
            />

            {/* Step 1: 7-Day Weekday Selector */}
            <WeekdaySelector
                t={t}
                tCommon={tCommon}
                role={role}
                rosterMode={rosterMode}
                isAmharic={isAmharic}
                shifts={shifts}
                coverageDayCode={coverageDayCode}
                dayShiftByDay={dayShiftByDay}
                handleSelectDay={handleSelectDay}
                primaryShiftId={primaryShiftId}
                tablesForRosterDay={tablesForRosterDay}
                tablesByShiftDay={tablesByShiftDay}
                scheduledWorkingDaysCount={scheduledWorkingDaysCount}
            />

            {/* Step 2: Shift Selector (SHIFT mode) / day on-off (ROSTER) */}
            <ShiftSelector
                t={t}
                role={role}
                rosterMode={rosterMode}
                isAmharic={isAmharic}
                shifts={shifts}
                coverageDayCode={coverageDayCode}
                dayIsOn={dayIsOn}
                dayShiftByDay={dayShiftByDay}
                tablesByShiftDay={tablesByShiftDay}
                handleSetDayOff={handleSetDayOff}
                handleEnableRosterDay={handleEnableRosterDay}
                handleSelectShiftForDay={handleSelectShiftForDay}
            />
        </>
    );
}
