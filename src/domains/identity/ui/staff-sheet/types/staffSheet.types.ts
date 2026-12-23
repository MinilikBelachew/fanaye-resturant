import type { useStaffForm } from "../hooks/useStaffForm";
import type { useStaffSchedule } from "../hooks/useStaffSchedule";
import type { useWaiterCoverage } from "../hooks/useWaiterCoverage";
import type { tablesForRosterDay } from "@/domains/identity/domain/rosterCoverage";
type StaffState = ReturnType<typeof useStaffForm>;
type Schedule = ReturnType<typeof useStaffSchedule>;
type Coverage = ReturnType<typeof useWaiterCoverage>;
export type ShiftFloorLocation = NonNullable<
    StaffState["shiftFloor"]
>["locations"][number];
export type StaffPersonalSectionProps = Pick<
    StaffState,
    | "t"
    | "isAmharic"
    | "photoPreviewUrl"
    | "nameValue"
    | "uploadingPhoto"
    | "handlePhotoFileChange"
    | "form"
    | "setPhotoPreviewUrl"
    | "role"
    | "isEditMode"
    | "editingStaff"
    | "allRoles"
> & {
    showPassword: boolean;
    showPin: boolean;
    setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
    setShowPin: React.Dispatch<React.SetStateAction<boolean>>;
};
export type StaffScheduleSectionProps = Pick<
    StaffState & Schedule,
    | "role"
    | "rosterMode"
    | "t"
    | "tCommon"
    | "isAmharic"
    | "shifts"
    | "showNewShift"
    | "setShowNewShift"
    | "morningShift"
    | "eveningShift"
    | "handleApplyPreset"
    | "shiftForm"
    | "onCreateShift"
    | "creatingShift"
    | "coverageDayCode"
    | "dayIsOn"
    | "dayShiftByDay"
    | "handleSelectDay"
    | "primaryShiftId"
    | "tablesByShiftDay"
    | "handleSetDayOff"
    | "handleEnableRosterDay"
    | "handleSelectShiftForDay"
    | "scheduledWorkingDaysCount"
> & { tablesForRosterDay: typeof tablesForRosterDay };
export type StaffWaiterCoveragePanelProps = Pick<
    StaffState & Schedule & Coverage,
    | "dayIsOn"
    | "coverageDayCode"
    | "rosterMode"
    | "handleEnableRosterDay"
    | "primaryShiftId"
    | "selectedShift"
    | "handleCopyDayToAllDays"
    | "selectFreeTables"
    | "handleClearDayTables"
    | "shiftFloor"
    | "t"
    | "assignmentStats"
    | "assignedTableIds"
    | "nameValue"
    | "setExpandedPlaceIds"
    | "rangeLocationId"
    | "setRangeLocationId"
    | "rangeFrom"
    | "setRangeFrom"
    | "rangeTo"
    | "setRangeTo"
    | "selectByPositionRange"
    | "floorError"
    | "expandedPlaceIds"
    | "togglePlaceExpanded"
    | "clearTablesInLocation"
    | "placeRange"
    | "setPlaceRange"
    | "editingMembershipId"
    | "handleToggleTable"
>;
