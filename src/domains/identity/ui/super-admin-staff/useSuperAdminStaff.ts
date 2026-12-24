"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    useCreateSuperAdminStaffMutation,
    useGetSuperAdminStaffQuery,
    useGetSuperAdminTenantOptionsQuery,
    useResetSuperAdminStaffPasswordMutation,
    useResetSuperAdminStaffPinMutation,
    useSuspendSuperAdminStaffMutation,
    type PlatformStaffMember,
} from "@/context/services/superAdminApi";
import { useImpersonation } from "@/domains/identity/application/useImpersonation";
import { toast } from "@/lib/toast";

export function getRoleBadgeStyle() {
    return "bg-secondary text-foreground border-border/80 font-medium";
}

export function formatStaffLogin(
    value: string | null | undefined,
    neverLabel: string,
) {
    if (!value) return neverLabel;
    try {
        return new Date(value).toLocaleString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return value;
    }
}

export function useSuperAdminStaff() {
    const isAm = useLocale() === "am";
    const t = useTranslations("superAdmin");
    const tCommon = useTranslations("common");
    const tTenancy = useTranslations("tenancy");

    const roleOptions = useMemo(
        () => [
            { value: "waiter", label: t("staff.roleWaiterServer") },
            { value: "cashier", label: t("staff.roleCashier") },
            { value: "manager", label: t("staff.roleFloorManager") },
            { value: "owner", label: t("staff.roleOwnerAdmin") },
            { value: "kitchen", label: t("staff.roleKitchenStation") },
            { value: "barista", label: t("staff.roleBaristaStation") },
            { value: "cakes", label: t("staff.roleCakesPastry") },
            { value: "soft_drinks", label: t("staff.roleSoftDrinks") },
        ],
        [t],
    );

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [selectedTenantId, setSelectedTenantId] = useState("");
    const [selectedBranchId, setSelectedBranchId] = useState("");
    const [selectedRole, setSelectedRole] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");

    const { data: tenantsData } = useGetSuperAdminTenantOptionsQuery(
        undefined,
        {
            pollingInterval: 30_000,
            skipPollingIfUnfocused: true,
            refetchOnFocus: true,
        },
    );
    const {
        data: staffData,
        isLoading,
        isFetching,
        error,
        refetch,
    } = useGetSuperAdminStaffQuery(
        {
            page,
            limit: 15,
            search: search || undefined,
            tenantId: selectedTenantId || undefined,
            branchId: selectedBranchId || undefined,
            role: selectedRole || undefined,
            status: selectedStatus || undefined,
        },
        {
            pollingInterval: 20_000,
            skipPollingIfUnfocused: true,
            refetchOnFocus: true,
        },
    );

    const [createStaff, { isLoading: creatingStaff }] =
        useCreateSuperAdminStaffMutation();
    const [resetPin, { isLoading: resettingPin }] =
        useResetSuperAdminStaffPinMutation();
    const [resetPassword, { isLoading: resettingPassword }] =
        useResetSuperAdminStaffPasswordMutation();
    const [suspendStaff] = useSuspendSuperAdminStaffMutation();
    const { impersonate, isStarting: isImpersonating } = useImpersonation();

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [pinTarget, setPinTarget] = useState<PlatformStaffMember | null>(
        null,
    );
    const [passwordTarget, setPasswordTarget] =
        useState<PlatformStaffMember | null>(null);

    const [newStaffTenantId, setNewStaffTenantId] = useState("");
    const [newStaffName, setNewStaffName] = useState("");
    const [newStaffRole, setNewStaffRole] = useState("waiter");
    const [newStaffPin, setNewStaffPin] = useState("1234");
    const [newStaffEmail, setNewStaffEmail] = useState("");
    const [newStaffPhone, setNewStaffPhone] = useState("");
    const [showNewStaffPin, setShowNewStaffPin] = useState(false);

    const [pinValue, setPinValue] = useState("");
    const [showPinValue, setShowPinValue] = useState(false);
    const [passwordValue, setPasswordValue] = useState("");
    const [showPasswordValue, setShowPasswordValue] = useState(false);

    const tenantsList = useMemo(
        () => tenantsData?.data ?? [],
        [tenantsData?.data],
    );
    const staffList = staffData?.data ?? [];
    const meta = staffData?.meta;
    const branchOptions = useMemo(() => {
        const tenants = selectedTenantId
            ? tenantsList.filter(tenant => tenant.id === selectedTenantId)
            : tenantsList;
        return tenants.flatMap(tenant =>
            (tenant.branchesList ?? []).map(branch => ({
                id: branch.id,
                label: selectedTenantId
                    ? branch.name
                    : `${tenant.name} · ${branch.name}`,
            })),
        );
    }, [selectedTenantId, tenantsList]);

    const openCreateModal = () => {
        if (tenantsList.length > 0 && !newStaffTenantId) {
            setNewStaffTenantId(tenantsList[0].id);
        }
        setIsCreateOpen(true);
    };

    const handleCreateStaff = async (e: FormEvent) => {
        e.preventDefault();
        if (!newStaffTenantId) {
            toast.error(t("staff.toastSelectTenant"));
            return;
        }
        if (!newStaffName.trim()) {
            toast.error(t("staff.toastNameRequired"));
            return;
        }
        if (!/^\d{4,6}$/.test(newStaffPin.trim())) {
            toast.error(t("staff.toastPinInvalid"));
            return;
        }

        try {
            await createStaff({
                tenantId: newStaffTenantId,
                name: newStaffName.trim(),
                role: newStaffRole,
                pin: newStaffPin.trim(),
                email: newStaffEmail.trim() || undefined,
                phone: newStaffPhone.trim() || undefined,
            }).unwrap();

            toast.success(t("staff.toastStaffCreated"), newStaffName.trim());
            setIsCreateOpen(false);
            setNewStaffName("");
            setNewStaffPin("1234");
            setNewStaffEmail("");
            setNewStaffPhone("");
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("staff.toastCreateFailed");
            toast.error(message);
        }
    };

    const handleSavePin = async () => {
        if (!pinTarget) return;
        if (!/^\d{4,6}$/.test(pinValue.trim())) {
            toast.error(t("staff.toastPinInvalid"));
            return;
        }

        try {
            await resetPin({
                membershipId: pinTarget.membershipId,
                pin: pinValue.trim(),
            }).unwrap();

            toast.success(t("staff.toastPinUpdated"), pinTarget.displayName);
            setPinTarget(null);
            setPinValue("");
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("staff.toastPinUpdateFailed");
            toast.error(message);
        }
    };

    const handleSavePassword = async () => {
        if (!passwordTarget) return;
        if (passwordValue.trim().length < 6) {
            toast.error(t("staff.toastPasswordMinLength"));
            return;
        }

        try {
            await resetPassword({
                membershipId: passwordTarget.membershipId,
                password: passwordValue.trim(),
            }).unwrap();

            toast.success(
                t("staff.toastPasswordUpdated"),
                passwordTarget.displayName,
            );
            setPasswordTarget(null);
            setPasswordValue("");
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("staff.toastPasswordResetFailed");
            toast.error(message);
        }
    };

    const handleToggleSuspend = useCallback(
        async (row: PlatformStaffMember) => {
            const suspended =
                row.accountStatus !== "SUSPENDED" &&
                row.membershipStatus !== "INACTIVE";
            try {
                await suspendStaff({
                    membershipId: row.membershipId,
                    suspended,
                }).unwrap();

                toast.success(
                    suspended
                        ? t("staff.toastUserSuspended")
                        : t("staff.toastUserReactivated"),
                    row.displayName,
                );
                void refetch();
            } catch (err: unknown) {
                const message =
                    (err as { data?: { message?: string } })?.data?.message ||
                    t("staff.toastStatusUpdateFailed");
                toast.error(message);
            }
        },
        [suspendStaff, refetch, t],
    );

    const openPinModal = useCallback((row: PlatformStaffMember) => {
        setPinTarget(row);
        setPinValue("");
    }, []);

    const openPasswordModal = useCallback((row: PlatformStaffMember) => {
        setPasswordTarget(row);
        setPasswordValue("");
    }, []);

    return {
        isAm,
        t,
        tCommon,
        tTenancy,
        roleOptions,
        page,
        setPage,
        search,
        setSearch,
        selectedTenantId,
        setSelectedTenantId,
        selectedBranchId,
        setSelectedBranchId,
        selectedRole,
        setSelectedRole,
        selectedStatus,
        setSelectedStatus,
        tenantsList,
        staffList,
        meta,
        branchOptions,
        isLoading,
        isFetching,
        error,
        refetch,
        impersonate,
        isImpersonating,
        creatingStaff,
        resettingPin,
        resettingPassword,
        isCreateOpen,
        setIsCreateOpen,
        openCreateModal,
        pinTarget,
        setPinTarget,
        openPinModal,
        passwordTarget,
        setPasswordTarget,
        openPasswordModal,
        newStaffTenantId,
        setNewStaffTenantId,
        newStaffName,
        setNewStaffName,
        newStaffRole,
        setNewStaffRole,
        newStaffPin,
        setNewStaffPin,
        newStaffEmail,
        setNewStaffEmail,
        newStaffPhone,
        setNewStaffPhone,
        showNewStaffPin,
        setShowNewStaffPin,
        pinValue,
        setPinValue,
        showPinValue,
        setShowPinValue,
        passwordValue,
        setPasswordValue,
        showPasswordValue,
        setShowPasswordValue,
        handleCreateStaff,
        handleSavePin,
        handleSavePassword,
        handleToggleSuspend,
    };
}
