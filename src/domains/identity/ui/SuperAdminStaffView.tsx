"use client";

import { RefreshCw, UserPlus } from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import DataTable from "@/components/custom/organisms/DataTable";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SuperAdminStaffModals } from "./super-admin-staff/SuperAdminStaffModals";
import { useStaffDirectoryColumns } from "./super-admin-staff/useStaffDirectoryColumns";
import { useSuperAdminStaff } from "./super-admin-staff/useSuperAdminStaff";

export function SuperAdminStaffView() {
    const s = useSuperAdminStaff();
    const columns = useStaffDirectoryColumns({
        t: s.t,
        tTenancy: s.tTenancy,
        isImpersonating: s.isImpersonating,
        impersonate: s.impersonate,
        onOpenPinModal: s.openPinModal,
        onOpenPasswordModal: s.openPasswordModal,
        onToggleSuspend: s.handleToggleSuspend,
    });

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
                <PageHeader
                    eyebrow={s.isAm ? "የፕላትፎርም አስተዳደር" : "Platform Management"}
                    title={s.isAm ? "የሰራተኞች ማህደር" : "Staff Directory"}
                    description={
                        s.isAm
                            ? "በሁሉም የሬስቶራንት ተከራዮች ውስጥ ያሉትን ሰራተኞች ይመልከቱ፣ ያጣሩ፣ ፒን ያስተዳድሩ እና አዲስ መለያዎችን ይፍጠሩ።"
                            : "View, filter, manage PINs, and create staff accounts across all restaurant tenants."
                    }
                />

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void s.refetch()}
                        disabled={s.isFetching}
                        className="h-9 gap-1.5 rounded-xl border-hairline text-[13px]"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                s.isFetching && "animate-spin",
                            )}
                        />
                        <span>{s.t("refresh")}</span>
                    </Button>

                    <Button
                        type="button"
                        onClick={s.openCreateModal}
                        className="h-9 gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold shadow-sm shadow-primary/20"
                    >
                        <UserPlus className="size-4" />
                        <span>{s.t("staff.createStaffUser")}</span>
                    </Button>
                </div>
            </div>

            {s.error && (
                <div className="mb-4 rounded-[16px] border border-red-200 bg-red-50 p-4 text-[13px] text-red-700 dark:border-red-950 dark:bg-red-950/40 dark:text-red-400">
                    {s.t("staff.errorLoadDirectory")}
                </div>
            )}

            <DataTable
                columns={columns}
                data={s.staffList}
                rowKey={row => row.membershipId}
                searchPlaceholder={s.t("staff.searchPlaceholder")}
                searchQuery={s.search}
                onSearchChange={val => {
                    s.setSearch(val);
                    s.setPage(1);
                }}
                serverSide={true}
                empty={
                    s.isLoading ? (
                        <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-slate-gray">
                            <span className="size-4 rounded-full border-2 border-primary-border border-t-primary animate-spin" />
                            <span>{s.t("staff.loadingStaff")}</span>
                        </div>
                    ) : (
                        s.t("staff.emptyNoMatches")
                    )
                }
                headerActions={
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={s.selectedTenantId}
                            onChange={e => {
                                s.setSelectedTenantId(e.target.value);
                                s.setSelectedBranchId("");
                                s.setPage(1);
                            }}
                            className="h-9 rounded-md border border-hairline bg-card px-2.5 text-[12.5px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            <option value="">
                                {s.t("staff.filterAllTenants")}
                            </option>
                            {s.tenantsList.map(tenant => (
                                <option key={tenant.id} value={tenant.id}>
                                    {tenant.name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={s.selectedBranchId}
                            onChange={e => {
                                s.setSelectedBranchId(e.target.value);
                                s.setPage(1);
                            }}
                            className="h-9 rounded-md border border-hairline bg-card px-2.5 text-[12.5px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            <option value="">
                                {s.t("staff.filterAllBranches")}
                            </option>
                            {s.branchOptions.map(branch => (
                                <option key={branch.id} value={branch.id}>
                                    {branch.label}
                                </option>
                            ))}
                        </select>

                        <select
                            value={s.selectedRole}
                            onChange={e => {
                                s.setSelectedRole(e.target.value);
                                s.setPage(1);
                            }}
                            className="h-9 rounded-md border border-hairline bg-card px-2.5 text-[12.5px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            <option value="">
                                {s.t("staff.filterAllRoles")}
                            </option>
                            <option value="WAITER">
                                {s.t("staff.filterWaiters")}
                            </option>
                            <option value="CASHIER">
                                {s.t("staff.filterCashiers")}
                            </option>
                            <option value="MANAGER">
                                {s.t("staff.filterManagers")}
                            </option>
                            <option value="OWNER_ADMIN">
                                {s.t("staff.filterOwnersAdmins")}
                            </option>
                            <option value="STATION_OPERATOR">
                                {s.t("staff.filterStationOperators")}
                            </option>
                        </select>

                        <select
                            value={s.selectedStatus}
                            onChange={e => {
                                s.setSelectedStatus(e.target.value);
                                s.setPage(1);
                            }}
                            className="h-9 rounded-md border border-hairline bg-card px-2.5 text-[12.5px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                            <option value="">
                                {s.t("staff.filterAllStatuses")}
                            </option>
                            <option value="ACTIVE">
                                {s.tTenancy("active")}
                            </option>
                            <option value="SUSPENDED">
                                {s.tTenancy("suspended")}
                            </option>
                        </select>
                    </div>
                }
                pagination={
                    s.meta
                        ? {
                              page: s.meta.page,
                              totalPages: s.meta.totalPages,
                              total: s.meta.total,
                              onPageChange: p => s.setPage(p),
                          }
                        : undefined
                }
            />

            <SuperAdminStaffModals
                t={s.t}
                tCommon={s.tCommon}
                tenantsList={s.tenantsList}
                roleOptions={s.roleOptions}
                isCreateOpen={s.isCreateOpen}
                onCloseCreate={() => s.setIsCreateOpen(false)}
                newStaffTenantId={s.newStaffTenantId}
                setNewStaffTenantId={s.setNewStaffTenantId}
                newStaffName={s.newStaffName}
                setNewStaffName={s.setNewStaffName}
                newStaffRole={s.newStaffRole}
                setNewStaffRole={s.setNewStaffRole}
                newStaffPin={s.newStaffPin}
                setNewStaffPin={s.setNewStaffPin}
                showNewStaffPin={s.showNewStaffPin}
                onToggleShowNewStaffPin={() => s.setShowNewStaffPin(v => !v)}
                newStaffEmail={s.newStaffEmail}
                setNewStaffEmail={s.setNewStaffEmail}
                newStaffPhone={s.newStaffPhone}
                setNewStaffPhone={s.setNewStaffPhone}
                creatingStaff={s.creatingStaff}
                onCreateStaff={s.handleCreateStaff}
                pinTarget={s.pinTarget}
                onClosePin={() => s.setPinTarget(null)}
                pinValue={s.pinValue}
                setPinValue={s.setPinValue}
                showPinValue={s.showPinValue}
                onToggleShowPinValue={() => s.setShowPinValue(v => !v)}
                resettingPin={s.resettingPin}
                onSavePin={s.handleSavePin}
                passwordTarget={s.passwordTarget}
                onClosePassword={() => s.setPasswordTarget(null)}
                passwordValue={s.passwordValue}
                setPasswordValue={s.setPasswordValue}
                showPasswordValue={s.showPasswordValue}
                onToggleShowPasswordValue={() =>
                    s.setShowPasswordValue(v => !v)
                }
                resettingPassword={s.resettingPassword}
                onSavePassword={s.handleSavePassword}
            />
        </DashboardFrame>
    );
}
