import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    useDeleteAdminStaffMutation,
    useResetAdminStaffPasswordMutation,
    useResetAdminStaffPinMutation,
} from "@/context/services/staffApi";
import type { AdminStaffMember } from "@/domains/identity/domain/staffApi";
import { toast } from "@/lib/toast";
import { validateStrongPassword } from "@/domains/identity/ui/staff-sheet/helpers/staffValidation";

export function useStaffActions(refetch: () => void) {
    const t = useTranslations("managerStaff");
    const tValidation = useTranslations("validation");
    const [resetPin, { isLoading: resettingPin }] =
        useResetAdminStaffPinMutation();
    const [resetPassword, { isLoading: resettingPassword }] =
        useResetAdminStaffPasswordMutation();
    const [deleteStaff, { isLoading: isDeletingStaff }] =
        useDeleteAdminStaffMutation();

    // Modal state for PIN & Password resets & Deletion
    const [pinTarget, setPinTarget] = useState<AdminStaffMember | null>(null);
    const [pinValue, setPinValue] = useState("");
    const [showPinValue, setShowPinValue] = useState(false);

    const [passwordTarget, setPasswordTarget] =
        useState<AdminStaffMember | null>(null);
    const [passwordValue, setPasswordValue] = useState("");
    const [showPasswordValue, setShowPasswordValue] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState<AdminStaffMember | null>(
        null,
    );
    async function handleSavePin() {
        if (!pinTarget) return;
        if (!/^\d{4}$/.test(pinValue.trim())) {
            toast.error(t("listPinValidationError"));
            return;
        }

        try {
            await resetPin({
                membershipId: pinTarget.id,
                pin: pinValue.trim(),
            }).unwrap();

            toast.success(t("toastPinUpdated"), pinTarget.name);
            setPinTarget(null);
            setPinValue("");
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("toastPinUpdateError");
            toast.error(message);
        }
    }

    async function handleSavePassword() {
        if (!passwordTarget) return;
        const trimmed = passwordValue.trim();
        const strongErr = validateStrongPassword(trimmed, tValidation);
        if (strongErr) {
            toast.error(strongErr);
            return;
        }

        try {
            await resetPassword({
                membershipId: passwordTarget.id,
                password: trimmed,
            }).unwrap();

            toast.success(t("toastPasswordUpdated"), passwordTarget.name);
            setPasswordTarget(null);
            setPasswordValue("");
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("toastPasswordError");
            toast.error(message);
        }
    }

    async function handleDeleteStaff() {
        if (!deleteTarget) return;
        try {
            await deleteStaff(deleteTarget.id).unwrap();
            toast.success(t("toastStaffDeleted"), deleteTarget.name);
            setDeleteTarget(null);
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("toastStaffDeleteError");
            toast.error(message);
        }
    }
    const openPinModal = (member: AdminStaffMember) => {
        setPinTarget(member);
        setPinValue("");
        setShowPinValue(false);
    };

    const openPasswordModal = (member: AdminStaffMember) => {
        setPasswordTarget(member);
        setPasswordValue("");
        setShowPasswordValue(false);
    };
    return {
        openPinModal,
        openPasswordModal,
        pinTarget,
        setPinTarget,
        pinValue,
        setPinValue,
        showPinValue,
        setShowPinValue,
        resettingPin,
        passwordTarget,
        setPasswordTarget,
        passwordValue,
        setPasswordValue,
        showPasswordValue,
        setShowPasswordValue,
        resettingPassword,
        deleteTarget,
        setDeleteTarget,
        isDeletingStaff,
        handleSavePin,
        handleSavePassword,
        handleDeleteStaff,
    };
}
