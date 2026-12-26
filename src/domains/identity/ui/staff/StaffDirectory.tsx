"use client";

import { useState } from "react";
import {
    Building2,
    KeyRound,
    Lock,
    Plus,
    Search,
    UserPlus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch } from "@/context/hooks";
import { openAddStaff } from "@/context/slices/identitySlice";
import type { AdminStaffMember } from "@/domains/identity/domain/staffApi";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import dynamic from "next/dynamic";
import AssignTablesSheet from "@/domains/identity/ui/scheduling/AssignTablesSheet";
import { Link } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { getAvatarSolidColor } from "@/domains/identity/ui/staff/staffMember";
import { formatMemberShiftCoverages } from "./directory/formatMemberShiftCoverages";
import { useStaffDirectory } from "./directory/useStaffDirectory";
import { useStaffActions } from "./directory/useStaffActions";
import StaffMemberOptionsMenu from "./directory/StaffMemberOptionsMenu";
import StaffActionDialogs from "./directory/StaffActionDialogs";

const AddEditStaffSheet = dynamic(() => import("../staff-sheet"), {
    ssr: false,
});

export type StaffDirectoryProps = {
    basePath?: string;
    multiBranch?: boolean;
    eyebrow?: string;
};
export default function StaffDirectory({
    basePath = "/manager/staff",
    multiBranch = false,
    eyebrow,
}: StaffDirectoryProps) {
    const t = useTranslations("managerStaff");
    const tNav = useTranslations("appNav");
    const tCommon = useTranslations("common");
    const dispatch = useAppDispatch();
    const {
        branches,
        branchFilter,
        setBranchFilter,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        page,
        setPage,
        isLoading,
        isError,
        refetch,
        shifts,
        canRegister,
        registerBranchId,
        filteredStaff,
        pagination,
        totalStaffCount,
        waitersCount,
        stationStaffCount,
        allocatedTables,
        filterTabs,
    } = useStaffDirectory(multiBranch);
    const actions = useStaffActions(refetch);
    const { openPinModal, openPasswordModal, setDeleteTarget } = actions;
    const [assignWaiter, setAssignWaiter] = useState<AdminStaffMember | null>(
        null,
    );
    const [menuOpenMemberId, setMenuOpenMemberId] = useState<string | null>(
        null,
    );
    const [menuPos, setMenuPos] = useState<{
        top: number;
        left: number;
    } | null>(null);
    function openAssign(member: AdminStaffMember) {
        setAssignWaiter(member);
    }
    const shiftCoverageColumnLabel =
        activeTab === "waiters"
            ? t("colTablesByShift")
            : activeTab === "stations"
              ? t("colStationShift")
              : activeTab === "management"
                ? t("colManagementShift")
                : t("colShiftCoverage");
    const renderShiftCoverage = (
        member: AdminStaffMember,
        isWaiter: boolean,
        compact?: boolean,
    ) => {
        if (member.shiftCoverages.length > 0) {
            return (
                <div className={cn("space-y-1.5", !compact && "max-w-md")}>
                    {formatMemberShiftCoverages(
                        member.shiftCoverages,
                        member.roleCode,
                        member.stationName,
                        {
                            cashRegister: t("cashRegister"),
                            noTablesAssigned: t("noTablesAssigned"),
                            stationDuty: t("stationDutyFallback"),
                            scheduledShift: t("scheduledShiftFallback"),
                        },
                    ).map(item => (
                        <div key={item.key} className="text-[12px]">
                            <span className="font-semibold text-foreground">
                                {item.shiftName} ({item.startLocalTime} –{" "}
                                {item.endLocalTime}):
                            </span>{" "}
                            <span className="text-slate-gray">
                                {item.tablesSummary}
                            </span>
                        </div>
                    ))}
                    {isWaiter ? (
                        <button
                            type="button"
                            onClick={() => openAssign(member)}
                            className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                        >
                            <Plus className="size-3" />
                            {t("assignByShift")}
                        </button>
                    ) : null}
                </div>
            );
        }
        if (isWaiter) {
            return (
                <div className="space-y-1">
                    <span className="text-[12px] text-slate-gray italic">
                        {t("noShiftCoverage")}
                    </span>
                    <div>
                        <button
                            type="button"
                            onClick={() => openAssign(member)}
                            className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                        >
                            <Plus className="size-3" />
                            {t("assignByShift")}
                        </button>
                    </div>
                </div>
            );
        }
        if (member.stationName) {
            return (
                <span className="text-[12px] font-medium text-foreground">
                    {t("stationSuffix", { name: member.stationName })}
                </span>
            );
        }
        return <span className="text-[12px] text-slate-gray">—</span>;
    };

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={eyebrow ?? tNav("house")}
                    title={multiBranch ? t("hrTitleOwner") : t("hrTitle")}
                    description={
                        multiBranch
                            ? t("pageDescriptionOwner")
                            : t("pageDescription")
                    }
                />
                <button
                    type="button"
                    onClick={() => {
                        if (!canRegister) {
                            toast.error(t("pickBranchToRegister"));
                            return;
                        }
                        if (typeof window !== "undefined") {
                            if (registerBranchId) {
                                sessionStorage.setItem(
                                    "fanaye.staffTargetBranchId",
                                    registerBranchId,
                                );
                            } else {
                                sessionStorage.removeItem(
                                    "fanaye.staffTargetBranchId",
                                );
                            }
                        }
                        dispatch(openAddStaff(undefined));
                    }}
                    disabled={multiBranch && !canRegister}
                    className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors sm:self-auto disabled:opacity-50"
                >
                    <UserPlus className="size-4" />
                    {t("registerStaff")}
                </button>
            </div>

            {multiBranch ? (
                <div className="flex flex-col gap-2">
                    <div className="no-scrollbar scrollbar-none -mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible">
                        <button
                            type="button"
                            onClick={() => setBranchFilter("all")}
                            className={cn(
                                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                                branchFilter === "all"
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            <Building2 className="size-3.5" />
                            {t("allBranches")}
                        </button>
                        {branches.map(branch => (
                            <button
                                key={branch.id}
                                type="button"
                                onClick={() => setBranchFilter(branch.id)}
                                className={cn(
                                    "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                                    branchFilter === branch.id
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                )}
                            >
                                {branch.displayCode || branch.name}
                            </button>
                        ))}
                    </div>
                    <p className="text-[12px] text-slate-gray">
                        {branchFilter === "all"
                            ? t("allBranchesStaffHint")
                            : t("branchStaffHint")}
                    </p>
                </div>
            ) : null}

            {shifts.length > 0 ? (
                <div className="rounded-[16px] border border-hairline bg-card px-3 py-2.5 sm:px-4 sm:py-3">
                    <div className="no-scrollbar scrollbar-none -mx-0.5 flex flex-nowrap items-center gap-2 overflow-x-auto px-0.5 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <p className="shrink-0 whitespace-nowrap text-[12px] font-medium text-slate-gray">
                            {t("shiftsLabel")}
                        </p>
                        {shifts.map(shift => (
                            <span
                                key={shift.id}
                                className="shrink-0 whitespace-nowrap rounded-full border border-hairline bg-secondary/50 px-2.5 py-1 text-[12px] font-medium"
                            >
                                {shift.name} · {shift.startLocalTime}–
                                {shift.endLocalTime}
                            </span>
                        ))}
                    </div>
                </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-2.5">
                <div className="rounded-[16px] border border-hairline bg-card px-3 py-2.5 sm:px-4 sm:py-3">
                    <p className="text-[10px] uppercase tracking-wide text-slate-gray sm:text-[11px]">
                        {t("kpiTotal")}
                    </p>
                    <p className="mt-1 text-xl font-semibold sm:text-[22px]">
                        {totalStaffCount}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-3 py-2.5 sm:px-4 sm:py-3">
                    <p className="text-[10px] uppercase tracking-wide text-slate-gray sm:text-[11px]">
                        {t("kpiWaiters")}
                    </p>
                    <p className="mt-1 text-xl font-semibold text-brand sm:text-[22px]">
                        {waitersCount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-gray">
                        {t("tablesCovered", { count: allocatedTables })}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-3 py-2.5 sm:px-4 sm:py-3">
                    <p className="text-[10px] uppercase tracking-wide text-slate-gray sm:text-[11px]">
                        {t("kpiStations")}
                    </p>
                    <p className="mt-1 text-xl font-semibold sm:text-[22px]">
                        {stationStaffCount}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-3 py-2.5 sm:px-4 sm:py-3">
                    <p className="text-[10px] uppercase tracking-wide text-slate-gray sm:text-[11px]">
                        {t("kpiShifts")}
                    </p>
                    <p className="mt-1 text-xl font-semibold sm:text-[22px]">
                        {shifts.length}
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="no-scrollbar scrollbar-none -mx-1 min-w-0 flex flex-nowrap items-center gap-0.5 overflow-x-auto rounded-[14px] border border-hairline bg-surface-ivory/50 p-1 px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                    {filterTabs.map(([id, labelKey, count]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setActiveTab(id)}
                            className={cn(
                                "shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-[12px] font-medium transition-all sm:px-3.5 sm:text-[13px]",
                                activeTab === id
                                    ? "bg-white font-semibold shadow-xs dark:bg-card text-foreground"
                                    : "text-slate-gray hover:text-foreground",
                            )}
                        >
                            {t(labelKey)}{" "}
                            <span className="text-[11px] text-slate-gray">
                                ({count})
                            </span>
                        </button>
                    ))}
                </div>
                <div className="relative w-full sm:w-72">
                    <Search className="absolute top-2.5 left-3 size-4 text-slate-gray" />
                    <Input
                        placeholder={t("searchPlaceholder")}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="h-9.5 rounded-[12px] bg-white pl-9 text-[13px] dark:bg-card"
                    />
                </div>
            </div>

            {isLoading ? (
                <p className="rounded-[16px] border border-hairline bg-card px-6 py-10 text-center text-[13px] text-slate-gray">
                    {t("loadingStaff")}
                </p>
            ) : isError ? (
                <p className="rounded-[16px] border border-hairline bg-card px-6 py-10 text-center text-[13px] text-destructive">
                    {t("loadStaffError")}
                </p>
            ) : (
                <>
                    <div className="space-y-2 md:hidden">
                        {filteredStaff.length === 0 ? (
                            <div className="rounded-2xl border border-hairline bg-card px-4 py-12 text-center text-slate-gray">
                                {t("emptyStaff")}
                            </div>
                        ) : (
                            filteredStaff.map(member => {
                                const isWaiter = member.roleCode === "WAITER";
                                const isManagerOrOwner = [
                                    "MANAGER",
                                    "FNB_MANAGER",
                                    "BRANCH_MANAGER",
                                    "STORE_MANAGER",
                                    "OWNER_ADMIN",
                                    "OWNER",
                                ].includes(member.roleCode);
                                return (
                                    <article
                                        key={member.id}
                                        className="rounded-2xl border border-hairline bg-card p-3.5 shadow-xs"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={cn(
                                                    "flex size-10 shrink-0 items-center justify-center rounded-full text-[14px] font-bold shadow-xs",
                                                    getAvatarSolidColor(
                                                        member.name,
                                                    ),
                                                )}
                                            >
                                                {member.name
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={`${basePath}/${member.id}`}
                                                            className="font-semibold text-foreground hover:underline"
                                                        >
                                                            {member.name}
                                                        </Link>
                                                        <p className="truncate text-[12px] text-slate-gray">
                                                            {member.email ||
                                                                member.phone ||
                                                                t(
                                                                    "noContactInfo",
                                                                )}
                                                        </p>
                                                    </div>
                                                    <StaffMemberOptionsMenu
                                                        member={member}
                                                        basePath={basePath}
                                                        isWaiter={isWaiter}
                                                        isManagerOrOwner={
                                                            isManagerOrOwner
                                                        }
                                                        menuOpenMemberId={
                                                            menuOpenMemberId
                                                        }
                                                        setMenuOpenMemberId={
                                                            setMenuOpenMemberId
                                                        }
                                                        menuPos={menuPos}
                                                        setMenuPos={setMenuPos}
                                                        onAssign={openAssign}
                                                        onPin={openPinModal}
                                                        onPassword={
                                                            openPasswordModal
                                                        }
                                                        onDelete={
                                                            setDeleteTarget
                                                        }
                                                    />
                                                </div>
                                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        className={cn(
                                                            "inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium",
                                                            isWaiter
                                                                ? "bg-primary-soft border-primary-border text-primary"
                                                                : "bg-secondary text-foreground border-border/80",
                                                        )}
                                                    >
                                                        {member.roleLabel}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            member.active
                                                                ? "success"
                                                                : "secondary"
                                                        }
                                                    >
                                                        {member.active
                                                            ? t("statusActive")
                                                            : t("statusOff")}
                                                    </Badge>
                                                    {multiBranch &&
                                                    member.branchName ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-secondary/40 px-2 py-0.5 text-[11px] font-medium">
                                                            <Building2 className="size-3 text-slate-gray" />
                                                            {member.branchName}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </div>
                                        <dl className="mt-3 space-y-2 border-t border-hairline pt-3 text-[12px]">
                                            <div className="flex items-start justify-between gap-3">
                                                <dt className="shrink-0 text-[11px] font-medium text-slate-gray">
                                                    {t("colCredentials")}
                                                </dt>
                                                <dd className="min-w-0 text-right">
                                                    {isManagerOrOwner ? (
                                                        <span
                                                            className={cn(
                                                                "font-medium",
                                                                member.hasPassword
                                                                    ? "text-emerald-600 dark:text-emerald-400"
                                                                    : "text-amber-600 dark:text-amber-400",
                                                            )}
                                                        >
                                                            {member.hasPassword
                                                                ? t(
                                                                      "passwordSet",
                                                                  )
                                                                : t(
                                                                      "passwordNotSet",
                                                                  )}
                                                        </span>
                                                    ) : (
                                                        <span className="font-mono font-bold tracking-widest">
                                                            {member.hasPin
                                                                ? "••••"
                                                                : t(
                                                                      "credentialNone",
                                                                  )}
                                                        </span>
                                                    )}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[11px] font-medium text-slate-gray">
                                                    {shiftCoverageColumnLabel}
                                                </dt>
                                                <dd className="mt-1 text-foreground">
                                                    {renderShiftCoverage(
                                                        member,
                                                        isWaiter,
                                                        true,
                                                    )}
                                                </dd>
                                            </div>
                                        </dl>
                                    </article>
                                );
                            })
                        )}
                    </div>

                    <div className="hidden overflow-hidden rounded-[16px] border border-hairline bg-card md:block">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-[14px]">
                                <thead className="border-b border-hairline bg-secondary/30 text-[11px] font-medium tracking-wide text-slate-gray uppercase">
                                    <tr>
                                        <th className="px-5 py-3">
                                            {t("colStaff")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colRole")}
                                        </th>
                                        {multiBranch ? (
                                            <th className="px-5 py-3">
                                                {t("colBranch")}
                                            </th>
                                        ) : null}
                                        <th className="px-5 py-3">
                                            {t("colCredentials")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {shiftCoverageColumnLabel}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colStatus")}
                                        </th>
                                        <th className="px-5 py-3 text-right">
                                            {t("colActions")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {filteredStaff.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={multiBranch ? 7 : 6}
                                                className="px-6 py-12 text-center text-slate-gray"
                                            >
                                                {t("emptyStaff")}
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredStaff.map(member => {
                                            const isWaiter =
                                                member.roleCode === "WAITER";
                                            const isManagerOrOwner = [
                                                "MANAGER",
                                                "FNB_MANAGER",
                                                "BRANCH_MANAGER",
                                                "STORE_MANAGER",
                                                "OWNER_ADMIN",
                                                "OWNER",
                                            ].includes(member.roleCode);
                                            return (
                                                <tr
                                                    key={member.id}
                                                    className="hover:bg-secondary/40 transition-colors"
                                                >
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div
                                                                className={cn(
                                                                    "flex size-10 items-center justify-center rounded-full font-bold text-[14px] shrink-0 shadow-xs",
                                                                    getAvatarSolidColor(
                                                                        member.name,
                                                                    ),
                                                                )}
                                                            >
                                                                {member.name
                                                                    .charAt(0)
                                                                    .toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <Link
                                                                    href={`${basePath}/${member.id}`}
                                                                    className="font-semibold text-foreground hover:underline"
                                                                >
                                                                    {
                                                                        member.name
                                                                    }
                                                                </Link>
                                                                <p className="text-[12px] text-slate-gray">
                                                                    {member.email ||
                                                                        member.phone ||
                                                                        t(
                                                                            "noContactInfo",
                                                                        )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span
                                                            className={cn(
                                                                "inline-flex rounded-full px-2.5 py-1 text-[12px] font-medium border",
                                                                isWaiter
                                                                    ? "bg-primary-soft border-primary-border text-primary"
                                                                    : "bg-secondary text-foreground border-border/80",
                                                            )}
                                                        >
                                                            {member.roleLabel}
                                                        </span>
                                                    </td>
                                                    {multiBranch ? (
                                                        <td className="px-5 py-4">
                                                            <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-secondary/40 px-2.5 py-1 text-[12px] font-medium">
                                                                <Building2 className="size-3 text-slate-gray" />
                                                                {member.branchName ||
                                                                    "—"}
                                                            </span>
                                                        </td>
                                                    ) : null}
                                                    <td className="px-6 py-4">
                                                        <div className="flex flex-col gap-1 text-[11.5px]">
                                                            {isManagerOrOwner ? (
                                                                <div className="flex items-center gap-1.5">
                                                                    <Lock className="size-3 text-slate-gray" />
                                                                    <span className="text-slate-gray">
                                                                        {t(
                                                                            "passwordLabel",
                                                                        )}
                                                                    </span>
                                                                    <span
                                                                        className={cn(
                                                                            "font-medium",
                                                                            member.hasPassword
                                                                                ? "text-emerald-600 dark:text-emerald-400"
                                                                                : "text-amber-600 dark:text-amber-400",
                                                                        )}
                                                                    >
                                                                        {member.hasPassword
                                                                            ? t(
                                                                                  "passwordSet",
                                                                              )
                                                                            : t(
                                                                                  "passwordNotSet",
                                                                              )}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-1.5 font-mono">
                                                                    <KeyRound className="size-3 text-slate-gray" />
                                                                    <span className="font-sans text-slate-gray">
                                                                        {t(
                                                                            "pinLabel",
                                                                        )}
                                                                    </span>
                                                                    <span className="font-bold tracking-widest text-foreground">
                                                                        {member.hasPin
                                                                            ? "••••"
                                                                            : t(
                                                                                  "credentialNone",
                                                                              )}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {renderShiftCoverage(
                                                            member,
                                                            isWaiter,
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <Badge
                                                            variant={
                                                                member.active
                                                                    ? "success"
                                                                    : "secondary"
                                                            }
                                                        >
                                                            {member.active
                                                                ? t(
                                                                      "statusActive",
                                                                  )
                                                                : t(
                                                                      "statusOff",
                                                                  )}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <StaffMemberOptionsMenu
                                                            member={member}
                                                            basePath={basePath}
                                                            isWaiter={isWaiter}
                                                            isManagerOrOwner={
                                                                isManagerOrOwner
                                                            }
                                                            menuOpenMemberId={
                                                                menuOpenMemberId
                                                            }
                                                            setMenuOpenMemberId={
                                                                setMenuOpenMemberId
                                                            }
                                                            menuPos={menuPos}
                                                            setMenuPos={
                                                                setMenuPos
                                                            }
                                                            onAssign={
                                                                openAssign
                                                            }
                                                            onPin={openPinModal}
                                                            onPassword={
                                                                openPasswordModal
                                                            }
                                                            onDelete={
                                                                setDeleteTarget
                                                            }
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {(pagination?.totalPages ?? 1) > 1 ? (
                        <div className="flex items-center justify-between text-[12px] text-slate-gray">
                            <span>
                                {t("paginationStaffSummary", {
                                    page: pagination?.page ?? page,
                                    totalPages: pagination?.totalPages ?? 1,
                                    total:
                                        pagination?.total ??
                                        filteredStaff.length,
                                })}
                            </span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                    className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                                >
                                    {tCommon("prev")}
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        page >= (pagination?.totalPages ?? 1)
                                    }
                                    onClick={() =>
                                        setPage(p =>
                                            Math.min(
                                                pagination?.totalPages ?? 1,
                                                p + 1,
                                            ),
                                        )
                                    }
                                    className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                                >
                                    {tCommon("next")}
                                </button>
                            </div>
                        </div>
                    ) : null}
                </>
            )}

            <StaffActionDialogs actions={actions} />
            <AddEditStaffSheet />
            <AssignTablesSheet
                isOpen={Boolean(assignWaiter)}
                waiter={assignWaiter}
                waiterMembershipId={assignWaiter?.id ?? null}
                waiterName={assignWaiter?.name ?? null}
                shifts={shifts}
                onClose={() => setAssignWaiter(null)}
            />
        </DashboardFrame>
    );
}
