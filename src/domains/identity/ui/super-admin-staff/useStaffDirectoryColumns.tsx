"use client";

import { useMemo } from "react";
import {
    Building2,
    Eye,
    KeyRound,
    Lock,
    ShieldCheck,
    ShieldOff,
} from "lucide-react";
import type { DataTableColumn } from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import type { PlatformStaffMember } from "@/context/services/superAdminApi";
import { getAvatarSolidColor } from "@/lib/avatarColors";
import { cn } from "@/lib/utils";
import { formatStaffLogin, getRoleBadgeStyle } from "./useSuperAdminStaff";

interface UseStaffDirectoryColumnsParams {
    t: (key: string) => string;
    tTenancy: (key: string) => string;
    isImpersonating: boolean;
    impersonate: (args: {
        membershipId: string;
        returnTo: string;
    }) => Promise<unknown>;
    onOpenPinModal: (row: PlatformStaffMember) => void;
    onOpenPasswordModal: (row: PlatformStaffMember) => void;
    onToggleSuspend: (row: PlatformStaffMember) => Promise<void>;
}

export function useStaffDirectoryColumns({
    t,
    tTenancy,
    isImpersonating,
    impersonate,
    onOpenPinModal,
    onOpenPasswordModal,
    onToggleSuspend,
}: UseStaffDirectoryColumnsParams): DataTableColumn<PlatformStaffMember>[] {
    return useMemo(
        () => [
            {
                id: "staff",
                header: t("staff.colStaffMember"),
                sortValue: row => row.displayName,
                cell: row => (
                    <div className="flex items-center gap-3">
                        <div
                            className={cn(
                                "size-9 rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 shadow-xs",
                                getAvatarSolidColor(row.displayName),
                            )}
                        >
                            {row.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <span className="font-semibold text-[13.5px] text-foreground block leading-tight">
                                {row.displayName}
                            </span>
                            <span className="text-[11.5px] text-slate-gray">
                                {row.email ||
                                    row.phone ||
                                    t("staff.noContactInfo")}
                            </span>
                        </div>
                    </div>
                ),
            },
            {
                id: "tenant",
                header: t("staff.colRestaurantTenant"),
                sortValue: row => row.tenantName,
                cell: row => (
                    <div className="flex items-center gap-2">
                        <Building2 className="size-3.5 text-slate-gray shrink-0" />
                        <span className="font-medium text-[13px] text-foreground">
                            {row.tenantName}
                        </span>
                    </div>
                ),
            },
            {
                id: "branch",
                header: t("staff.colBranch"),
                sortValue: row =>
                    (row.branches ?? []).map(branch => branch.name).join(", "),
                cell: row => {
                    const names = (row.branches ?? [])
                        .map(branch => branch.name)
                        .filter(Boolean);
                    return (
                        <span className="text-[13px] text-foreground">
                            {names.length > 0
                                ? names.join(", ")
                                : t("staff.noBranch")}
                        </span>
                    );
                },
            },
            {
                id: "role",
                header: t("staff.colRole"),
                sortValue: row => row.roles[0] || "",
                cell: row => (
                    <div className="flex flex-wrap gap-1">
                        {row.roles.map(r => (
                            <span
                                key={r}
                                className={cn(
                                    "px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border",
                                    getRoleBadgeStyle(),
                                )}
                            >
                                {r.replace("_", " ")}
                            </span>
                        ))}
                    </div>
                ),
            },
            {
                id: "pinStatus",
                header: t("staff.colPinStatus"),
                cell: () => (
                    <div className="flex items-center gap-1.5 text-[12px] font-mono text-muted-foreground">
                        <span className="text-foreground font-bold text-[14px] tracking-widest">
                            ••••
                        </span>
                        <span className="text-[11.5px] text-muted-foreground font-sans">
                            {t("staff.pinActive")}
                        </span>
                    </div>
                ),
            },
            {
                id: "status",
                header: t("staff.colStatus"),
                sortValue: row => row.accountStatus,
                cell: row => {
                    const isSuspended =
                        row.accountStatus !== "ACTIVE" ||
                        row.membershipStatus === "INACTIVE";
                    return isSuspended ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-2.5 py-0.5 text-[11.5px] font-medium text-red-700 dark:text-red-400">
                            <span className="size-1.5 rounded-full bg-red-500" />
                            {tTenancy("suspended")}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-400">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            {tTenancy("active")}
                        </span>
                    );
                },
            },
            {
                id: "lastLogin",
                header: t("staff.colLastLogin"),
                sortValue: row => row.lastLoginAt || "",
                cell: row => (
                    <span className="text-[12px] text-slate-gray">
                        {formatStaffLogin(row.lastLoginAt, t("never"))}
                    </span>
                ),
            },
            {
                id: "actions",
                header: t("staff.colActions"),
                headerClassName: "text-right",
                className: "text-right",
                cell: row => {
                    const isSuspended =
                        row.accountStatus !== "ACTIVE" ||
                        row.membershipStatus === "INACTIVE";
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isSuspended || isImpersonating}
                                onClick={() =>
                                    void impersonate({
                                        membershipId: row.membershipId,
                                        returnTo: "/super-admin/staff",
                                    })
                                }
                                className="h-8 gap-1.5 px-2.5 rounded-lg text-[12px] border-hairline hover:border-amber-500/40 hover:text-amber-600"
                                title="Impersonate this staff member"
                            >
                                <Eye className="size-3.5" />
                                <span className="hidden sm:inline">
                                    Impersonate
                                </span>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenPinModal(row)}
                                className="h-8 gap-1.5 px-2.5 rounded-lg text-[12px] border-hairline hover:border-primary-border hover:text-primary"
                                title={t("staff.titleChangePin")}
                            >
                                <KeyRound className="size-3.5" />
                                <span>{t("staff.btnPin")}</span>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenPasswordModal(row)}
                                className="h-8 gap-1.5 px-2.5 rounded-lg text-[12px] border-hairline hover:border-slate-400"
                                title={t("staff.titleResetWebPassword")}
                            >
                                <Lock className="size-3.5" />
                                <span className="hidden sm:inline">
                                    {t("staff.btnPassword")}
                                </span>
                            </Button>

                            <Button
                                type="button"
                                variant={isSuspended ? "default" : "outline"}
                                size="sm"
                                onClick={() => void onToggleSuspend(row)}
                                className={cn(
                                    "h-8 gap-1.5 px-2.5 rounded-lg text-[12px]",
                                    isSuspended
                                        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                        : "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-950 dark:text-red-400 dark:hover:bg-red-950/40",
                                )}
                                title={
                                    isSuspended
                                        ? t("staff.titleReactivateStaff")
                                        : t("staff.titleSuspendStaff")
                                }
                            >
                                {isSuspended ? (
                                    <>
                                        <ShieldCheck className="size-3.5" />
                                        <span>{t("staff.btnActivate")}</span>
                                    </>
                                ) : (
                                    <>
                                        <ShieldOff className="size-3.5" />
                                        <span>{t("staff.btnSuspend")}</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [
            t,
            tTenancy,
            impersonate,
            isImpersonating,
            onOpenPinModal,
            onOpenPasswordModal,
            onToggleSuspend,
        ],
    );
}
