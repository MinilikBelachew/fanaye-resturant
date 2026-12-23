import { useState } from "react";
import { closeAddEditStaff } from "@/context/slices/identitySlice";
import {
    useCreateAdminStaffMutation,
    useDeleteAdminStaffMutation,
    useSetWaiterTableCoverageMutation,
    useUpdateAdminStaffMutation,
} from "@/context/services/staffApi";
import { toast } from "@/lib/toast";
import { type StaffFormValues } from "@/lib/validators/staff";
import { validateStrongPassword, cleanPhoneForApi } from "../helpers";
import { resolveStaffRole, buildStaffSchedule } from "../helpers/staffPayload";
import type { useStaffForm } from "./useStaffForm";

export function useStaffSubmit({
    t,
    dispatch,
    editingStaff,
    sessionRoleCode,
    hasMainWarehouse,
    isEditMode,
    shiftIds,
    primaryShiftId,
    rosterMode,
    activeStations,
    form,
    tablesByShiftDay,
    usedShiftIds,
    editingMembershipId,
}: ReturnType<typeof useStaffForm>) {
    const [saving, setSaving] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [setCoverage] = useSetWaiterTableCoverageMutation();
    const [createStaff] = useCreateAdminStaffMutation();
    const [updateStaffApi] = useUpdateAdminStaffMutation();
    const [deleteStaffApi] = useDeleteAdminStaffMutation();
    function focusAndScrollToField(fieldName: string) {
        const baseField = fieldName.split(".")[0];
        requestAnimationFrame(() => {
            try {
                form.setFocus(baseField as keyof StaffFormValues);
            } catch {
                // Non-input fields (e.g. role grid, dayShiftByDay) fall back to DOM focus
            }
            const el = document.querySelector(
                `[name="${fieldName}"], [name="${baseField}"], #staff-${baseField}, #${baseField}, [data-field="${baseField}"], [aria-invalid="true"]`,
            );
            if (!el) return;
            el.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            if (
                "focus" in el &&
                typeof (el as HTMLElement).focus === "function"
            ) {
                (el as HTMLElement).focus({ preventScroll: true });
            }
        });
    }

    async function onSubmit(values: StaffFormValues) {
        const { apiRole, stationCode, preparationStationId } = resolveStaffRole(
            values,
            activeStations,
        );
        setSaving(true);
        try {
            const isManagerOrOwner = [
                "manager",
                "owner",
                "store_manager",
                "fnb_manager",
                "MANAGER",
                "OWNER_ADMIN",
                "STORE_MANAGER",
                "FNB_MANAGER",
            ].includes(values.role);
            if (isManagerOrOwner) {
                const isPromotingToManager =
                    isEditMode &&
                    editingStaff?.role !== "manager" &&
                    editingStaff?.role !== "owner" &&
                    editingStaff?.role !== "store_manager" &&
                    editingStaff?.role !== "fnb_manager";
                if (
                    (!isEditMode || isPromotingToManager) &&
                    !values.password?.trim()
                ) {
                    const pwdRequiredMsg =
                        "A password is required when creating or promoting to a Manager account.";
                    form.setError("password", {
                        type: "manual",
                        message: pwdRequiredMsg,
                    });
                    focusAndScrollToField("password");
                    toast.error(pwdRequiredMsg);
                    setSaving(false);
                    return;
                }
                if (values.password?.trim()) {
                    const strongErr = validateStrongPassword(
                        values.password.trim(),
                    );
                    if (strongErr) {
                        form.setError("password", {
                            type: "manual",
                            message: strongErr,
                        });
                        focusAndScrollToField("password");
                        toast.error(strongErr);
                        setSaving(false);
                        return;
                    }
                }
            } else {
                if (!isEditMode && !(values.pin || "").trim()) {
                    const pinErr = t("pinValidationError");
                    form.setError("pin", {
                        type: "manual",
                        message: pinErr,
                    });
                    focusAndScrollToField("pin");
                    toast.error(pinErr);
                    setSaving(false);
                    return;
                }
            }

            if (values.role === "waiter" && rosterMode) {
                if (!primaryShiftId) {
                    toast.error(
                        "No shift templates on this branch. Create at least one shift, then try again.",
                    );
                    setSaving(false);
                    return;
                }
            }
            const { dayShifts, tableCoverages } = buildStaffSchedule(values, {
                rosterMode,
                primaryShiftId,
                tablesByShiftDay,
                shiftIds,
                usedShiftIds,
            });
            if (isEditMode && editingMembershipId) {
                await updateStaffApi({
                    membershipId: editingMembershipId,
                    body: {
                        name: values.name.trim(),
                        role: apiRole,
                        phone: cleanPhoneForApi(values.phone),
                        email: values.email.trim(),
                        ...(isManagerOrOwner
                            ? values.password?.trim()
                                ? { password: values.password.trim() }
                                : {}
                            : values.pin?.trim()
                              ? { pin: values.pin.trim() }
                              : {}),
                        active: values.active,
                        dayShifts,
                        stationCode,
                        preparationStationId,
                        ...(tableCoverages.length > 0
                            ? { tableCoverages }
                            : {}),
                        hireDate: values.hireDate || undefined,
                        photoId: values.photoId || null,
                        licencePlate: values.licencePlate?.trim() || undefined,
                        vehicleDesc: values.vehicleDesc?.trim() || undefined,
                    },
                }).unwrap();

                if (values.role === "waiter" && tableCoverages.length > 0) {
                    for (const coverage of tableCoverages) {
                        await setCoverage({
                            membershipId: editingMembershipId,
                            shiftDefinitionId: coverage.shiftDefinitionId,
                            dayCode: coverage.dayCode,
                            applyToAllDays: coverage.applyToAllDays,
                            tableIds: coverage.tableIds,
                        }).unwrap();
                    }
                }
                toast.success(t("toastStaffUpdated"), values.name.trim());
                dispatch(closeAddEditStaff());
            } else {
                const isCentralRole =
                    apiRole === "store_manager" ||
                    apiRole === "driver" ||
                    (apiRole === "purchaser" &&
                        sessionRoleCode === "OWNER_ADMIN" &&
                        hasMainWarehouse);
                const targetBranchId =
                    !isCentralRole && typeof window !== "undefined"
                        ? sessionStorage.getItem(
                              "fanaye.staffTargetBranchId",
                          ) || undefined
                        : undefined;
                const created = await createStaff({
                    name: values.name.trim(),
                    role: apiRole,
                    phone: cleanPhoneForApi(values.phone),
                    email: values.email.trim(),
                    ...(isManagerOrOwner
                        ? { password: values.password?.trim() }
                        : { pin: (values.pin || "").trim() }),
                    active: values.active,
                    dayShifts,
                    stationCode,
                    preparationStationId,
                    ...(tableCoverages.length > 0 ? { tableCoverages } : {}),
                    ...(targetBranchId ? { branchId: targetBranchId } : {}),
                    ...(values.hireDate ? { hireDate: values.hireDate } : {}),
                    ...(values.photoId ? { photoId: values.photoId } : {}),
                    licencePlate: values.licencePlate?.trim() || undefined,
                    vehicleDesc: values.vehicleDesc?.trim() || undefined,
                }).unwrap();
                if (typeof window !== "undefined") {
                    sessionStorage.removeItem("fanaye.staffTargetBranchId");
                }
                if (
                    values.role === "waiter" &&
                    created?.data?.id &&
                    tableCoverages.length > 0
                ) {
                    for (const coverage of tableCoverages) {
                        await setCoverage({
                            membershipId: created.data.id,
                            shiftDefinitionId: coverage.shiftDefinitionId,
                            dayCode: coverage.dayCode,
                            applyToAllDays: coverage.applyToAllDays,
                            tableIds: coverage.tableIds,
                        }).unwrap();
                    }
                }
                toast.success(t("toastStaffRegistered"), values.name.trim());
                dispatch(closeAddEditStaff());
            }
        } catch (err) {
            const errData =
                err && typeof err === "object"
                    ? (
                          err as {
                              data?: {
                                  message?: string | string[];
                                  errors?: Record<string, string>;
                              };
                          }
                      ).data
                    : undefined;
            const fieldErrors = errData?.errors;
            const knownFields: Array<keyof StaffFormValues> = [
                "name",
                "phone",
                "password",
                "pin",
                "email",
                "role",
                "licencePlate",
            ];
            let focusedServerField = false;
            if (fieldErrors && typeof fieldErrors === "object") {
                for (const key of knownFields) {
                    const msg = fieldErrors[key];
                    if (typeof msg === "string" && msg.trim()) {
                        form.setError(key, { type: "server", message: msg });
                        if (!focusedServerField) {
                            focusAndScrollToField(key);
                            focusedServerField = true;
                        }
                    }
                }
            }
            if (!focusedServerField && errData?.message) {
                const rawText = Array.isArray(errData.message)
                    ? errData.message.join(" ")
                    : String(errData.message);
                const lower = rawText.toLowerCase();
                const matchedField: keyof StaffFormValues | null =
                    lower.includes("email")
                        ? "email"
                        : lower.includes("password")
                          ? "password"
                          : lower.includes("pin")
                            ? "pin"
                            : lower.includes("phone")
                              ? "phone"
                              : lower.includes("licence") ||
                                  lower.includes("plate")
                                ? "licencePlate"
                                : lower.includes("name")
                                  ? "name"
                                  : null;
                if (matchedField) {
                    form.setError(matchedField, {
                        type: "server",
                        message: rawText,
                    });
                    focusAndScrollToField(matchedField);
                }
            }
            toast.fromUnknown(
                err,
                isEditMode ? t("toastUpdateError") : t("toastRegisterError"),
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!editingStaff || !editingMembershipId) {
            toast.error(t("toastNotOnServer"));
            return;
        }
        setSaving(true);
        try {
            await deleteStaffApi(editingMembershipId).unwrap();
            toast.success(t("toastStaffDeleted"), editingStaff.name);
            setConfirmDeleteOpen(false);
            dispatch(closeAddEditStaff());
        } catch (err) {
            toast.fromUnknown(err, t("toastStaffDeleteError"));
        } finally {
            setSaving(false);
        }
    }

    return {
        saving,
        confirmDeleteOpen,
        setConfirmDeleteOpen,
        onSubmit,
        handleDelete,
        focusAndScrollToField,
    };
}
