"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    useListBranchesQuery,
    useUpdateBranchMutation,
} from "@/context/services/branchesApi";
import {
    useDeleteSuperAdminTenantMutation,
    useGetSuperAdminTenantByIdQuery,
    useGetSuperAdminTenantDesktopLicenseQuery,
    useResetSuperAdminTenantDesktopLicenseMutation,
    useSetSuperAdminTenantOfflineAccessMutation,
    useUpdateSuperAdminTenantMutation,
} from "@/context/services/superAdminApi";
import { useImpersonation } from "@/domains/identity/application/useImpersonation";
import { useRouter } from "@/i18n/navigation";
import { asApiError } from "@/lib/apiError";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";

export type FeatureFlagKey =
    | "featureInventory"
    | "featureCentralWarehouse"
    | "featureTelegramBackup"
    | "featureOutsideOrders"
    | "featureAiAdvisor";

export function useTenantDetailController(tenantId: string) {
    const t = useTranslations("tenancy");
    const tOwner = useTranslations("owner");
    const router = useRouter();

    const [editOpen, setEditOpen] = useState(false);
    const [addBranchOpen, setAddBranchOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteConfirmName, setDeleteConfirmName] = useState("");
    const [activeTab, setActiveTab] = useState<"overview" | "activity">(
        "overview",
    );
    const [confirmResetLicense, setConfirmResetLicense] = useState(false);

    const {
        data: response,
        isLoading,
        error,
        refetch,
    } = useGetSuperAdminTenantByIdQuery(tenantId);
    const [updateBranch] = useUpdateBranchMutation();
    const { data: branchesRes, refetch: refetchBranches } =
        useListBranchesQuery({ tenantId });
    const [updateTenantMutation, { isLoading: isUpdatingFeatures }] =
        useUpdateSuperAdminTenantMutation();
    const [deleteTenant, { isLoading: isDeleting }] =
        useDeleteSuperAdminTenantMutation();
    const { data: licenseRes, refetch: refetchLicense } =
        useGetSuperAdminTenantDesktopLicenseQuery(tenantId);
    const [resetDesktopLicense, { isLoading: isResettingLicense }] =
        useResetSuperAdminTenantDesktopLicenseMutation();
    const [setOfflineAccess, { isLoading: isTogglingOfflineAccess }] =
        useSetSuperAdminTenantOfflineAccessMutation();
    const { impersonate, isStarting: isImpersonating } = useImpersonation();

    const tenant = response?.data;
    const desktopLicense = licenseRes?.data;

    const metrics = tenant
        ? [
              {
                  label: t("todayGmv"),
                  value: tenant.gmvTodayFormatted || formatEtb(tenant.gmvToday),
              },
              {
                  label: t("detail.metricPhysicalBranches"),
                  value: String(tenant.branches),
              },
              {
                  label: t("detail.metricFloorTables"),
                  value: String(tenant.tableCount),
              },
              {
                  label: t("detail.metricStaffMembers"),
                  value: String(tenant.staffCount),
              },
          ]
        : [];

    const branches = branchesRes?.data ?? tenant?.branchesList ?? [];

    async function handleToggleBranchMode(
        branchId: string,
        currentMode?: string,
    ) {
        try {
            await updateBranch({
                branchId,
                body: {
                    tenantId,
                    serviceMode:
                        currentMode === "BAKERY" ? "RESTAURANT" : "BAKERY",
                },
            }).unwrap();
            void refetchBranches();
        } catch {
            toast.error(t("detail.couldNotUpdateBranchType"));
        }
    }

    async function handleToggleFeature(
        key: FeatureFlagKey,
        currentValue: boolean | undefined,
        onToast: string,
        offToast: string,
    ) {
        const nextVal = currentValue === false;
        try {
            await updateTenantMutation({
                id: tenantId,
                body: { [key]: nextVal },
            }).unwrap();
            toast.success(nextVal ? onToast : offToast);
            void refetch();
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    t("detail.failedUpdateFeature"),
            );
        }
    }

    async function handleToggleOfflineAccess() {
        const nextSuspended = !desktopLicense?.suspended;
        try {
            await setOfflineAccess({
                id: tenantId,
                suspended: nextSuspended,
            }).unwrap();
            toast.success(
                nextSuspended
                    ? t("detail.offlineAccessSuspendedToast")
                    : t("detail.offlineAccessAllowedToast"),
            );
            void refetchLicense();
        } catch {
            toast.error(t("detail.failedUpdateOfflineAccess"));
        }
    }

    async function handleResetDesktopLicense() {
        try {
            await resetDesktopLicense(tenantId).unwrap();
            toast.success(
                t("detail.licenseResetTitle"),
                t("detail.licenseResetSubtitle"),
            );
            setConfirmResetLicense(false);
            void refetchLicense();
        } catch {
            toast.error(t("detail.failedResetLicense"));
        }
    }

    async function handleDeleteTenant() {
        if (!tenant) return;
        try {
            await deleteTenant(tenantId).unwrap();
            toast.success(t("detail.deleteSuccess"), tenant.name);
            setDeleteOpen(false);
            router.push("/super-admin/tenants");
        } catch (err: unknown) {
            const errObj = err as {
                data?: { message?: string | string[] };
            };
            const message = Array.isArray(errObj?.data?.message)
                ? errObj.data.message.join(", ")
                : errObj?.data?.message || t("detail.deleteFailed");
            toast.error(message);
        }
    }

    return {
        t,
        tOwner,
        tenant,
        isLoading,
        error,
        refetch,
        branchesRes,
        refetchBranches,
        branches,
        metrics,
        desktopLicense,
        editOpen,
        setEditOpen,
        addBranchOpen,
        setAddBranchOpen,
        deleteOpen,
        setDeleteOpen,
        deleteConfirmName,
        setDeleteConfirmName,
        activeTab,
        setActiveTab,
        confirmResetLicense,
        setConfirmResetLicense,
        isUpdatingFeatures,
        isDeleting,
        isResettingLicense,
        isTogglingOfflineAccess,
        impersonate,
        isImpersonating,
        handleToggleBranchMode,
        handleToggleFeature,
        handleToggleOfflineAccess,
        handleResetDesktopLicense,
        handleDeleteTenant,
    };
}
