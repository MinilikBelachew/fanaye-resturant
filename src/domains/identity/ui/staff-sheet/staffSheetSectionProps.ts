import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { Staff } from "@/domains/identity/domain/staff";
import type { ShiftDefinitionFormValues } from "@/lib/validators/floor";
import type { StaffFormValues } from "@/lib/validators/staff";
import type { WEEKDAYS } from "./staffSheetHelpers";

export type StaffRoleGridEntry = {
    id: string;
    label: string;
    description: string;
    stationId?: string;
    stationCode?: string;
    isStation?: boolean;
    color?: string;
};

export type AdminShiftRow = {
    id: string;
    name: string;
    startLocalTime: string;
    endLocalTime: string;
};

export type TablesByShiftDay = Record<string, Record<string, string[]>>;

export type ShiftFloorLocation = {
    id: string;
    name: string;
    tables: Array<{
        tableId: string;
        displayName: string;
        displayNumber?: string | null;
        assignedWaiterMembershipId?: string | null;
        assignedWaiterName?: string | null;
    }>;
};

export type ShiftFloorSnapshot = {
    locations: ShiftFloorLocation[];
};

export type AssignmentStats = {
    total: number;
    free: number;
    assigned: number;
};

/** Loose translator — matches next-intl `useTranslations` return at runtime. */
export type IntlTranslate = (
    key: string,
    values?: Record<string, unknown>,
) => string;

export type StaffPersonalSectionProps = {
    t: IntlTranslate;
    isAmharic: boolean;
    photoPreviewUrl: string | null;
    nameValue: string | undefined;
    uploadingPhoto: boolean;
    handlePhotoFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
    form: UseFormReturn<StaffFormValues>;
    setPhotoPreviewUrl: Dispatch<SetStateAction<string | null>>;
    role: StaffFormValues["role"];
    isEditMode: boolean;
    editingStaff: Staff | null;
    showPassword: boolean;
    showPin: boolean;
    setShowPassword: Dispatch<SetStateAction<boolean>>;
    setShowPin: Dispatch<SetStateAction<boolean>>;
    allRoles: StaffRoleGridEntry[];
};

export type StaffScheduleSectionProps = {
    role: StaffFormValues["role"];
    rosterMode: boolean;
    t: IntlTranslate;
    tCommon: IntlTranslate;
    isAmharic: boolean;
    shifts: AdminShiftRow[];
    showNewShift: boolean;
    setShowNewShift: Dispatch<SetStateAction<boolean>>;
    morningShift: AdminShiftRow | undefined;
    eveningShift: AdminShiftRow | undefined;
    handleApplyPreset: (
        days: (typeof WEEKDAYS)[number][],
        shiftId: string,
    ) => void;
    shiftForm: UseFormReturn<ShiftDefinitionFormValues>;
    onCreateShift: (values: ShiftDefinitionFormValues) => void | Promise<void>;
    creatingShift: boolean;
    coverageDayCode: (typeof WEEKDAYS)[number];
    dayIsOn: boolean;
    dayShiftByDay: StaffFormValues["dayShiftByDay"];
    handleSelectDay: (day: (typeof WEEKDAYS)[number]) => void;
    primaryShiftId: string;
    tablesForRosterDay: (
        byShift: TablesByShiftDay,
        day: (typeof WEEKDAYS)[number],
        primaryShiftId: string,
    ) => string[];
    tablesByShiftDay: TablesByShiftDay;
    handleSetDayOff: () => void;
    handleEnableRosterDay: () => void;
    handleSelectShiftForDay: (shiftId: string) => void;
    scheduledWorkingDaysCount: number;
};

export type StaffWaiterCoveragePanelProps = {
    dayIsOn: boolean;
    coverageDayCode: (typeof WEEKDAYS)[number];
    rosterMode: boolean;
    handleEnableRosterDay: () => void;
    primaryShiftId: string;
    selectedShift: AdminShiftRow | undefined;
    handleCopyDayToAllDays: () => void;
    selectFreeTables: (
        scope:
            | "all"
            | { locationId: string }
            | { locationId: string; from: string; to: string },
        skipConfirm: boolean,
    ) => void | Promise<void>;
    handleClearDayTables: () => void;
    shiftFloor: ShiftFloorSnapshot | undefined;
    t: IntlTranslate;
    assignmentStats: AssignmentStats;
    assignedTableIds: string[];
    nameValue: string | undefined;
    setExpandedPlaceIds: Dispatch<SetStateAction<string[]>>;
    rangeLocationId: string;
    setRangeLocationId: Dispatch<SetStateAction<string>>;
    rangeFrom: string;
    setRangeFrom: Dispatch<SetStateAction<string>>;
    rangeTo: string;
    setRangeTo: Dispatch<SetStateAction<string>>;
    selectByPositionRange: (opts?: {
        locationId: string;
        from: string;
        to: string;
    }) => void | Promise<void>;
    floorError: boolean;
    expandedPlaceIds: string[];
    togglePlaceExpanded: (locationId: string) => void;
    clearTablesInLocation: (locationId: string) => void;
    placeRange: (locationId: string) => { from: string; to: string };
    setPlaceRange: (
        locationId: string,
        patch: Partial<{ from: string; to: string }>,
    ) => void;
    editingMembershipId: string | undefined;
    handleToggleTable: (
        tableId: string,
        ownerId: string | null | undefined,
        ownerName: string | null | undefined,
    ) => void | Promise<void>;
    isAmharic: boolean;
};
