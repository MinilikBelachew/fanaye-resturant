"use client";
import { useState } from "react";
import { Controller } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { tablesForRosterDay } from "@/domains/identity/domain/rosterCoverage";
import { closeAddEditStaff } from "@/context/slices/identitySlice";
import { Form } from "@/components/ui/form";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { extractFirstFormError } from "./helpers";
import { useStaffForm } from "./hooks/useStaffForm";
import { useStaffSchedule } from "./hooks/useStaffSchedule";
import { useWaiterCoverage } from "./hooks/useWaiterCoverage";
import { useStaffSubmit } from "./hooks/useStaffSubmit";
import PersonalInfoSection from "./sections/PersonalInfoSection";
import StaffScheduleSection from "./schedule/StaffScheduleSection";
import WaiterCoveragePanel from "./coverage/WaiterCoveragePanel";
import StaffSheetHeader from "./components/StaffSheetHeader";
import StaffSheetFooter from "./components/StaffSheetFooter";
import DeleteStaffDialog from "./components/DeleteStaffDialog";

export default function AddEditStaffSheet() {
    const state = useStaffForm();
    const {
        t,
        tCommon,
        isAmharic,
        dispatch,
        isOpen,
        editingStaff,
        isEditMode,
        shifts,
        primaryShiftId,
        rosterMode,
        allRoles,
        form,
        role,
        dayShiftByDay,
        nameValue,
        coverageDayCode,
        tablesByShiftDay,
        assignedTableIds,
        shiftFloor,
        floorError,
        dayIsOn,
        editingMembershipId,
        photoPreviewUrl,
        setPhotoPreviewUrl,
        uploadingPhoto,
        handlePhotoFileChange,
    } = state;
    const {
        selectedShift,
        morningShift,
        eveningShift,
        scheduledWorkingDaysCount,
        showNewShift,
        setShowNewShift,
        shiftForm,
        onCreateShift,
        creatingShift,
        handleSelectDay,
        handleSelectShiftForDay,
        handleEnableRosterDay,
        handleSetDayOff,
        handleApplyPreset,
    } = useStaffSchedule(state);
    const {
        assignmentStats,
        confirmDialog,
        handleCopyDayToAllDays,
        selectFreeTables,
        handleClearDayTables,
        setExpandedPlaceIds,
        rangeLocationId,
        setRangeLocationId,
        rangeFrom,
        setRangeFrom,
        rangeTo,
        setRangeTo,
        selectByPositionRange,
        expandedPlaceIds,
        togglePlaceExpanded,
        clearTablesInLocation,
        placeRange,
        setPlaceRange,
        handleToggleTable,
    } = useWaiterCoverage(state);
    const {
        saving,
        confirmDeleteOpen,
        setConfirmDeleteOpen,
        onSubmit,
        handleDelete,
        focusAndScrollToField,
    } = useStaffSubmit(state);
    const [showPin, setShowPin] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    if (!isOpen) return null;
    const close = () => dispatch(closeAddEditStaff());
    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="fixed inset-0" onClick={close} />

            <aside className="relative z-10 flex h-full w-full max-w-2xl lg:max-w-3xl flex-col overflow-hidden border-l border-hairline bg-white shadow-2xl dark:bg-card">
                <StaffSheetHeader
                    isEditMode={isEditMode}
                    name={editingStaff?.name ?? ""}
                    onClose={close}
                />

                <Form {...form}>
                    <form
                        id="staff-form"
                        onSubmit={form.handleSubmit(
                            values => void onSubmit(values),
                            errors => {
                                const firstErr = extractFirstFormError(
                                    errors as Record<string, unknown>,
                                );
                                if (firstErr) {
                                    focusAndScrollToField(firstErr.field);
                                    toast.error(
                                        firstErr.message ||
                                            (isAmharic
                                                ? "እባክዎ የተሳሳቱ መረጃዎችን አስተካክለው እንደገና ይሞክሩ።"
                                                : "Please correct the highlighted fields before saving."),
                                    );
                                }
                            },
                        )}
                        className="app-scroll flex-1 space-y-6 overflow-y-auto p-6 text-[14px]"
                    >
                        <PersonalInfoSection
                            t={t}
                            isAmharic={isAmharic}
                            photoPreviewUrl={photoPreviewUrl}
                            nameValue={nameValue}
                            uploadingPhoto={uploadingPhoto}
                            handlePhotoFileChange={handlePhotoFileChange}
                            form={form}
                            setPhotoPreviewUrl={setPhotoPreviewUrl}
                            role={role}
                            isEditMode={isEditMode}
                            editingStaff={editingStaff}
                            showPassword={showPassword}
                            showPin={showPin}
                            setShowPassword={setShowPassword}
                            setShowPin={setShowPin}
                            allRoles={allRoles}
                        />

                        {role ? (
                            <div
                                id="staff-dayShiftByDay"
                                data-field="dayShiftByDay"
                                tabIndex={-1}
                                className={cn(
                                    "space-y-4 rounded-2xl border p-4 transition-colors outline-none",
                                    form.formState.errors.dayShiftByDay
                                        ? "border-red-500/60 bg-red-500/5 dark:bg-red-950/10 shadow-xs"
                                        : "border-hairline/80 bg-surface-ivory/40 dark:bg-card/40",
                                )}
                            >
                                {form.formState.errors.dayShiftByDay ? (
                                    <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-[12px] font-medium text-red-600 dark:text-red-400">
                                        <AlertTriangle className="size-4 shrink-0" />
                                        <span>
                                            {String(
                                                form.formState.errors
                                                    .dayShiftByDay.message ||
                                                    "Please assign at least one day and shift window.",
                                            )}
                                        </span>
                                    </div>
                                ) : null}

                                <StaffScheduleSection
                                    role={role}
                                    rosterMode={rosterMode}
                                    t={t}
                                    tCommon={tCommon}
                                    isAmharic={isAmharic}
                                    shifts={shifts}
                                    showNewShift={showNewShift}
                                    setShowNewShift={setShowNewShift}
                                    morningShift={morningShift}
                                    eveningShift={eveningShift}
                                    handleApplyPreset={handleApplyPreset}
                                    shiftForm={shiftForm}
                                    onCreateShift={onCreateShift}
                                    creatingShift={creatingShift}
                                    coverageDayCode={coverageDayCode}
                                    dayIsOn={dayIsOn}
                                    dayShiftByDay={dayShiftByDay}
                                    handleSelectDay={handleSelectDay}
                                    primaryShiftId={primaryShiftId}
                                    tablesForRosterDay={tablesForRosterDay}
                                    tablesByShiftDay={tablesByShiftDay}
                                    handleSetDayOff={handleSetDayOff}
                                    handleEnableRosterDay={
                                        handleEnableRosterDay
                                    }
                                    handleSelectShiftForDay={
                                        handleSelectShiftForDay
                                    }
                                    scheduledWorkingDaysCount={
                                        scheduledWorkingDaysCount
                                    }
                                />
                                {role === "waiter" ? (
                                    <WaiterCoveragePanel
                                        dayIsOn={dayIsOn}
                                        coverageDayCode={coverageDayCode}
                                        rosterMode={rosterMode}
                                        handleEnableRosterDay={
                                            handleEnableRosterDay
                                        }
                                        primaryShiftId={primaryShiftId}
                                        selectedShift={selectedShift}
                                        handleCopyDayToAllDays={
                                            handleCopyDayToAllDays
                                        }
                                        selectFreeTables={selectFreeTables}
                                        handleClearDayTables={
                                            handleClearDayTables
                                        }
                                        shiftFloor={shiftFloor}
                                        t={t}
                                        assignmentStats={assignmentStats}
                                        assignedTableIds={assignedTableIds}
                                        nameValue={nameValue}
                                        setExpandedPlaceIds={
                                            setExpandedPlaceIds
                                        }
                                        rangeLocationId={rangeLocationId}
                                        setRangeLocationId={setRangeLocationId}
                                        rangeFrom={rangeFrom}
                                        setRangeFrom={setRangeFrom}
                                        rangeTo={rangeTo}
                                        setRangeTo={setRangeTo}
                                        selectByPositionRange={
                                            selectByPositionRange
                                        }
                                        floorError={floorError}
                                        expandedPlaceIds={expandedPlaceIds}
                                        togglePlaceExpanded={
                                            togglePlaceExpanded
                                        }
                                        clearTablesInLocation={
                                            clearTablesInLocation
                                        }
                                        placeRange={placeRange}
                                        setPlaceRange={setPlaceRange}
                                        editingMembershipId={
                                            editingMembershipId
                                        }
                                        handleToggleTable={handleToggleTable}
                                    />
                                ) : null}
                            </div>
                        ) : null}

                        <div className="space-y-4 pt-2">
                            <h3 className="text-[12px] font-semibold tracking-wider text-slate-gray uppercase">
                                {t("accountActive")}
                            </h3>

                            <Controller
                                control={form.control}
                                name="active"
                                render={({ field }) => (
                                    <div className="flex items-center justify-between rounded-[14px] border border-hairline bg-surface-ivory/40 p-4">
                                        <div>
                                            <p className="text-[14px] font-medium">
                                                {t("accountActive")}
                                            </p>
                                            <p className="text-[12px] text-slate-gray">
                                                {t("accountActiveDesc")}
                                            </p>
                                        </div>
                                        <button
                                            id="staff-active"
                                            name={field.name}
                                            ref={field.ref}
                                            type="button"
                                            onClick={() =>
                                                field.onChange(!field.value)
                                            }
                                            className={cn(
                                                "relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer",
                                                field.value
                                                    ? "bg-emerald-600"
                                                    : "bg-zinc-300 dark:bg-zinc-700",
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition",
                                                    field.value
                                                        ? "translate-x-5"
                                                        : "translate-x-0",
                                                )}
                                            />
                                        </button>
                                    </div>
                                )}
                            />
                        </div>
                    </form>
                </Form>

                <StaffSheetFooter
                    isEditMode={isEditMode}
                    saving={saving}
                    submitting={form.formState.isSubmitting}
                    onClose={close}
                    onDelete={() => setConfirmDeleteOpen(true)}
                />
            </aside>

            {/* REMOVE / DELETE CONFIRMATION MODAL */}
            {confirmDeleteOpen && editingStaff && (
                <DeleteStaffDialog
                    name={editingStaff?.name ?? ""}
                    saving={saving}
                    onCancel={() => setConfirmDeleteOpen(false)}
                    handleDelete={handleDelete}
                />
            )}
            {confirmDialog}
        </div>
    );
}
