"use client";

function validateStrongPassword(pass: string): string | null {
    if (pass.length < 8) return "Password must be at least 8 characters long.";
    if (!/[A-Z]/.test(pass))
        return "Must include at least one uppercase letter (A-Z).";
    if (!/[a-z]/.test(pass))
        return "Must include at least one lowercase letter (a-z).";
    if (!/[0-9]/.test(pass)) return "Must include at least one number (0-9).";
    return null;
}

import { useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { createPortal } from "react-dom";
import {
    Building2,
    ChevronRight,
    Edit3,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    MoreVertical,
    Plus,
    Search,
    Trash2,
    UserPlus,
    UtensilsCrossed,
    X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch } from "@/context/hooks";
import { openAddStaff, openEditStaff } from "@/context/slices/identitySlice";
import {
    type AdminStaffQueryArg,
    useAdminStaffQuery,
    useDeleteAdminStaffMutation,
    useResetAdminStaffPasswordMutation,
    useResetAdminStaffPinMutation,
} from "@/context/services/staffApi";
import type { AdminStaffMember } from "@/domains/identity/domain/staffApi";
import type { Staff } from "@/domains/identity/domain/staff";
import type { Role } from "@/domains/identity/domain/role";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import dynamic from "next/dynamic";
import AssignTablesSheet from "@/domains/identity/ui/AssignTablesSheet";
import { Link } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useListBranchesQuery } from "@/context/services/branchesApi";

const AddEditStaffSheet = dynamic(() => import("./AddEditStaffSheet"), {
    ssr: false,
});

export type StaffDirectoryProps = {
    basePath?: string;
    multiBranch?: boolean;
    eyebrow?: string;
};

const AVATAR_SOLID_PALETTES = [
    "bg-emerald-600 text-white",
    "bg-blue-600 text-white",
    "bg-indigo-600 text-white",
    "bg-violet-600 text-white",
    "bg-teal-600 text-white",
    "bg-rose-600 text-white",
    "bg-cyan-700 text-white",
    "bg-amber-600 text-white",
    "bg-sky-600 text-white",
];

function getAvatarSolidColor(name: string): string {
    if (!name) return AVATAR_SOLID_PALETTES[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % AVATAR_SOLID_PALETTES.length;
    return AVATAR_SOLID_PALETTES[index];
}

type FilterTab = "all" | "waiters" | "stations" | "management";

type StaffTabLabelKey =
    | "tabAllStaff"
    | "tabWaitersTables"
    | "tabStations"
    | "tabManagement";

function mapRoleCode(code: string): Role {
    switch (code) {
        case "OWNER_ADMIN":
            return "owner";
        case "MANAGER":
            return "manager";
        case "FNB_MANAGER":
            return "fnb_manager";
        case "SUPERVISOR":
            return "supervisor";
        case "STORE_MANAGER":
            return "store_manager";
        case "CASHIER":
            return "cashier";
        case "WAITER":
            return "waiter";
        case "DISPATCHER":
            return "dispatcher";
        case "DRIVER":
            return "driver";
        case "PURCHASER":
            return "purchaser";
        case "STATION_OPERATOR":
            return "kitchen";
        case "CHEF":
            return "chef";
        case "BUTCHER":
            return "butcher";
        default:
            return "waiter";
    }
}

function toLegacyStaff(member: AdminStaffMember): Staff {
    return {
        id: member.id,
        name: member.name,
        role: mapRoleCode(member.roleCode),
        pinHint: member.hasPin ? "••••" : "",
        phone: member.phone ?? undefined,
        email: member.email ?? undefined,
        active: member.active,
        stationId: member.stationId ?? undefined,
        workingDays: member.workingDays?.length
            ? member.workingDays
            : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
        assignedTableIds: member.shiftCoverages.flatMap(coverage =>
            coverage.tables.map(table => table.tableId),
        ),
    };
}

function formatMemberShiftCoverages(
    shiftCoverages: AdminStaffMember["shiftCoverages"],
    roleCode: string,
    stationName?: string | null,
    labels?: {
        cashRegister?: string;
        noTablesAssigned?: string;
        stationDuty?: string;
        scheduledShift?: string;
    },
) {
    const map = new Map<
        string,
        {
            shiftDefinitionId: string;
            shiftName: string;
            startLocalTime: string;
            endLocalTime: string;
            byDay: Map<string, string[]>;
            allTables: Set<string>;
        }
    >();

    for (const cov of shiftCoverages) {
        if (!map.has(cov.shiftDefinitionId)) {
            map.set(cov.shiftDefinitionId, {
                shiftDefinitionId: cov.shiftDefinitionId,
                shiftName: cov.shiftName,
                startLocalTime: cov.startLocalTime,
                endLocalTime: cov.endLocalTime,
                byDay: new Map(),
                allTables: new Set(),
            });
        }
        const item = map.get(cov.shiftDefinitionId)!;
        const day = cov.dayCode || "Mon";
        const tableNames = cov.tables.map(
            tbl => tbl.displayNumber || tbl.displayName,
        );
        item.byDay.set(day, tableNames);
        tableNames.forEach(t => item.allTables.add(t));
    }

    return Array.from(map.values()).map(item => {
        const days = Array.from(item.byDay.keys());
        const firstTables =
            days.length > 0 ? (item.byDay.get(days[0]) ?? []).join(", ") : "";
        const allSame = days.every(
            d => (item.byDay.get(d) ?? []).join(", ") === firstTables,
        );

        let tablesSummary = "";
        if (item.allTables.size === 0) {
            if (roleCode === "CASHIER") {
                tablesSummary = labels?.cashRegister || "Cash Register";
            } else if (roleCode === "STATION_OPERATOR" || stationName) {
                tablesSummary = stationName
                    ? `${stationName} Station`
                    : labels?.stationDuty || "Station Duty";
            } else if (roleCode === "WAITER") {
                tablesSummary =
                    labels?.noTablesAssigned || "No tables assigned";
            } else {
                tablesSummary = labels?.scheduledShift || "Scheduled shift";
            }
        } else if (allSame) {
            tablesSummary = firstTables;
        } else {
            tablesSummary = days
                .filter(d => (item.byDay.get(d) ?? []).length > 0)
                .map(d => `${d}: ${(item.byDay.get(d) ?? []).join(", ")}`)
                .join(" · ");
        }

        return {
            key: item.shiftDefinitionId,
            shiftName: item.shiftName,
            startLocalTime: item.startLocalTime.slice(0, 5),
            endLocalTime: item.endLocalTime.slice(0, 5),
            tablesSummary,
        };
    });
}

export default function StaffDirectory({
    basePath = "/manager/staff",
    multiBranch = false,
    eyebrow = "House",
}: StaffDirectoryProps) {
    const t = useTranslations("managerStaff");
    const tDetail = useTranslations("managerStaffDetail");
    const tCommon = useTranslations("common");
    const dispatch = useAppDispatch();
    const [branchFilter, setBranchFilter] = useState<"all" | string>(
        multiBranch ? "all" : "session",
    );
    const { data: branchesData } = useListBranchesQuery(
        multiBranch ? { activeOnly: true } : undefined,
        { skip: !multiBranch },
    );
    const branches = branchesData?.data ?? [];
    const staffQueryArg = useMemo((): AdminStaffQueryArg => {
        if (!multiBranch) return {};
        if (branchFilter === "all") return { scope: "all" };
        return { branchId: branchFilter };
    }, [multiBranch, branchFilter]);
    const { data, isLoading, isError, refetch } = useAdminStaffQuery(
        staffQueryArg,
        { refetchOnMountOrArgChange: true },
    );
    const liveStaff = data?.data ?? [];
    const shifts = data?.shifts ?? [];
    const canRegister =
        !multiBranch || (branchFilter !== "all" && Boolean(branchFilter));
    const registerBranchId =
        multiBranch && branchFilter !== "all" ? branchFilter : undefined;

    const [resetPin, { isLoading: resettingPin }] =
        useResetAdminStaffPinMutation();
    const [resetPassword, { isLoading: resettingPassword }] =
        useResetAdminStaffPasswordMutation();
    const [deleteStaff, { isLoading: isDeletingStaff }] =
        useDeleteAdminStaffMutation();

    const [activeTab, setActiveTab] = useState<FilterTab>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [assignWaiter, setAssignWaiter] = useState<AdminStaffMember | null>(
        null,
    );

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

    const [menuOpenMemberId, setMenuOpenMemberId] = useState<string | null>(
        null,
    );
    const [menuPos, setMenuPos] = useState<{
        top: number;
        left: number;
    } | null>(null);

    const filteredStaff = useMemo(() => {
        return liveStaff.filter(member => {
            const role = mapRoleCode(member.roleCode);
            if (activeTab === "waiters" && role !== "waiter") return false;
            if (
                activeTab === "stations" &&
                member.roleCode !== "STATION_OPERATOR"
            ) {
                return false;
            }
            if (
                activeTab === "management" &&
                ![
                    "OWNER_ADMIN",
                    "MANAGER",
                    "SUPERVISOR",
                    "FNB_MANAGER",
                    "CASHIER",
                    "STORE_MANAGER",
                ].includes(member.roleCode)
            ) {
                return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay =
                    `${member.name} ${member.roleLabel} ${member.stationName ?? ""} ${member.branchName ?? ""} ${member.phone ?? ""} ${member.email ?? ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [liveStaff, activeTab, searchQuery]);

    const totalStaffCount = liveStaff.length;
    const waitersCount = liveStaff.filter(m => m.roleCode === "WAITER").length;
    const stationStaffCount = liveStaff.filter(
        m => m.roleCode === "STATION_OPERATOR",
    ).length;
    const allocatedTables = new Set(
        liveStaff.flatMap(member =>
            member.shiftCoverages.flatMap(coverage =>
                coverage.tables.map(table => table.tableId),
            ),
        ),
    ).size;

    function openAssign(member: AdminStaffMember) {
        setAssignWaiter(member);
    }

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
        const strongErr = validateStrongPassword(trimmed);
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

    const filterTabs = useMemo((): Array<
        [FilterTab, StaffTabLabelKey, number]
    > => {
        return [
            ["all", "tabAllStaff", totalStaffCount],
            ["waiters", "tabWaitersTables", waitersCount],
            ["stations", "tabStations", stationStaffCount],
            [
                "management",
                "tabManagement",
                totalStaffCount - waitersCount - stationStaffCount,
            ],
        ];
    }, [totalStaffCount, waitersCount, stationStaffCount]);

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={eyebrow}
                    title={multiBranch ? "HR · All locations" : "HR"}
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
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setBranchFilter("all")}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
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
                                    "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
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
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[12px] font-medium text-slate-gray">
                            {t("shiftsLabel")}
                        </p>
                        {shifts.map(shift => (
                            <span
                                key={shift.id}
                                className="rounded-full border border-hairline bg-secondary/50 px-2.5 py-1 text-[12px] font-medium"
                            >
                                {shift.name} · {shift.startLocalTime}–
                                {shift.endLocalTime}
                            </span>
                        ))}
                    </div>
                </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("kpiTotal")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold">
                        {totalStaffCount}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("kpiWaiters")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold text-brand">
                        {waitersCount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-gray">
                        {t("tablesCovered", { count: allocatedTables })}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("kpiStations")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold">
                        {stationStaffCount}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("kpiShifts")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold">
                        {shifts.length}
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex rounded-[14px] border border-hairline bg-surface-ivory/50 p-1">
                    {filterTabs.map(([id, labelKey, count]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setActiveTab(id)}
                            className={cn(
                                "rounded-[10px] px-3.5 py-1.5 text-[13px] font-medium transition-all",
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

            <div className="overflow-hidden rounded-[16px] border border-hairline bg-card">
                {isLoading ? (
                    <p className="px-6 py-10 text-center text-[13px] text-slate-gray">
                        {t("loadingStaff")}
                    </p>
                ) : isError ? (
                    <p className="px-6 py-10 text-center text-[13px] text-destructive">
                        {t("loadStaffError")}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[14px]">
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
                                        {activeTab === "waiters"
                                            ? t("colTablesByShift")
                                            : activeTab === "stations"
                                              ? t("colStationShift")
                                              : activeTab === "management"
                                                ? t("colManagementShift")
                                                : t("colShiftCoverage")}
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
                                                                {member.name}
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
                                                    {member.shiftCoverages
                                                        .length > 0 ? (
                                                        <div className="max-w-md space-y-1.5">
                                                            {formatMemberShiftCoverages(
                                                                member.shiftCoverages,
                                                                member.roleCode,
                                                                member.stationName,
                                                                {
                                                                    cashRegister:
                                                                        t(
                                                                            "cashRegister",
                                                                        ),
                                                                    noTablesAssigned:
                                                                        t(
                                                                            "noTablesAssigned",
                                                                        ),
                                                                },
                                                            ).map(item => (
                                                                <div
                                                                    key={
                                                                        item.key
                                                                    }
                                                                    className="text-[12px]"
                                                                >
                                                                    <span className="font-semibold text-foreground">
                                                                        {
                                                                            item.shiftName
                                                                        }{" "}
                                                                        (
                                                                        {
                                                                            item.startLocalTime
                                                                        }{" "}
                                                                        –{" "}
                                                                        {
                                                                            item.endLocalTime
                                                                        }
                                                                        ):
                                                                    </span>{" "}
                                                                    <span className="text-slate-gray">
                                                                        {
                                                                            item.tablesSummary
                                                                        }
                                                                    </span>
                                                                </div>
                                                            ))}
                                                            {isWaiter ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openAssign(
                                                                            member,
                                                                        )
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                                                                >
                                                                    <Plus className="size-3" />
                                                                    {t(
                                                                        "assignByShift",
                                                                    )}
                                                                </button>
                                                            ) : null}
                                                        </div>
                                                    ) : isWaiter ? (
                                                        <div className="space-y-1">
                                                            <span className="text-[12px] text-slate-gray italic">
                                                                {t(
                                                                    "noShiftCoverage",
                                                                )}
                                                            </span>
                                                            <div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openAssign(
                                                                            member,
                                                                        )
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                                                                >
                                                                    <Plus className="size-3" />
                                                                    {t(
                                                                        "assignByShift",
                                                                    )}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : member.stationName ? (
                                                        <span className="text-[12px] font-medium text-foreground">
                                                            {member.stationName}{" "}
                                                            Station
                                                        </span>
                                                    ) : (
                                                        <span className="text-[12px] text-slate-gray">
                                                            —
                                                        </span>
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
                                                            ? t("statusActive")
                                                            : t("statusOff")}
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={e => {
                                                            e.stopPropagation();
                                                            if (
                                                                menuOpenMemberId ===
                                                                member.id
                                                            ) {
                                                                setMenuOpenMemberId(
                                                                    null,
                                                                );
                                                                setMenuPos(
                                                                    null,
                                                                );
                                                                return;
                                                            }
                                                            const rect = (
                                                                e.currentTarget as HTMLElement
                                                            ).getBoundingClientRect();
                                                            const menuW = 192;
                                                            const menuH = 260;
                                                            const left =
                                                                Math.min(
                                                                    Math.max(
                                                                        8,
                                                                        rect.right -
                                                                            menuW,
                                                                    ),
                                                                    window.innerWidth -
                                                                        menuW -
                                                                        8,
                                                                );
                                                            const openUp =
                                                                rect.bottom +
                                                                    menuH >
                                                                window.innerHeight -
                                                                    8;
                                                            const top = openUp
                                                                ? Math.max(
                                                                      8,
                                                                      rect.top -
                                                                          menuH -
                                                                          6,
                                                                  )
                                                                : rect.bottom +
                                                                  6;
                                                            setMenuPos({
                                                                top,
                                                                left,
                                                            });
                                                            setMenuOpenMemberId(
                                                                member.id,
                                                            );
                                                        }}
                                                        className={cn(
                                                            "size-8 p-0 rounded-lg text-slate-gray hover:text-foreground hover:bg-secondary transition-colors",
                                                            menuOpenMemberId ===
                                                                member.id &&
                                                                "bg-secondary text-foreground",
                                                        )}
                                                        title={t(
                                                            "staffOptions",
                                                        )}
                                                    >
                                                        <MoreVertical className="size-4" />
                                                    </Button>

                                                    {menuOpenMemberId ===
                                                        member.id &&
                                                    menuPos &&
                                                    typeof document !==
                                                        "undefined"
                                                        ? createPortal(
                                                              <>
                                                                  <div
                                                                      className="fixed inset-0 z-[200]"
                                                                      onClick={() => {
                                                                          setMenuOpenMemberId(
                                                                              null,
                                                                          );
                                                                          setMenuPos(
                                                                              null,
                                                                          );
                                                                      }}
                                                                  />
                                                                  <div
                                                                      className="fixed z-[210] w-48 rounded-xl border border-hairline bg-white p-1 shadow-xl animate-in fade-in zoom-in-95 dark:bg-card"
                                                                      style={{
                                                                          top: menuPos.top,
                                                                          left: menuPos.left,
                                                                      }}
                                                                  >
                                                                      <Link
                                                                          href={`${basePath}/${member.id}`}
                                                                          onClick={() => {
                                                                              setMenuOpenMemberId(
                                                                                  null,
                                                                              );
                                                                              setMenuPos(
                                                                                  null,
                                                                              );
                                                                          }}
                                                                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                                                      >
                                                                          <ChevronRight className="size-3.5 text-primary" />
                                                                          <span>
                                                                              {tDetail(
                                                                                  "viewDetail",
                                                                              )}
                                                                          </span>
                                                                      </Link>
                                                                      {isManagerOrOwner ? (
                                                                          <button
                                                                              type="button"
                                                                              onClick={() => {
                                                                                  setMenuOpenMemberId(
                                                                                      null,
                                                                                  );
                                                                                  setMenuPos(
                                                                                      null,
                                                                                  );
                                                                                  setPasswordTarget(
                                                                                      member,
                                                                                  );
                                                                                  setPasswordValue(
                                                                                      "",
                                                                                  );
                                                                                  setShowPasswordValue(
                                                                                      false,
                                                                                  );
                                                                              }}
                                                                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                                                          >
                                                                              <Lock className="size-3.5 text-slate-gray" />
                                                                              <span>
                                                                                  {t(
                                                                                      "menuResetPassword",
                                                                                  )}
                                                                              </span>
                                                                          </button>
                                                                      ) : (
                                                                          <button
                                                                              type="button"
                                                                              onClick={() => {
                                                                                  setMenuOpenMemberId(
                                                                                      null,
                                                                                  );
                                                                                  setMenuPos(
                                                                                      null,
                                                                                  );
                                                                                  setPinTarget(
                                                                                      member,
                                                                                  );
                                                                                  setPinValue(
                                                                                      "",
                                                                                  );
                                                                                  setShowPinValue(
                                                                                      false,
                                                                                  );
                                                                              }}
                                                                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                                                          >
                                                                              <KeyRound className="size-3.5 text-primary" />
                                                                              <span>
                                                                                  {t(
                                                                                      "menuChangePin",
                                                                                  )}
                                                                              </span>
                                                                          </button>
                                                                      )}
                                                                      {isWaiter ? (
                                                                          <button
                                                                              type="button"
                                                                              onClick={() => {
                                                                                  setMenuOpenMemberId(
                                                                                      null,
                                                                                  );
                                                                                  setMenuPos(
                                                                                      null,
                                                                                  );
                                                                                  openAssign(
                                                                                      member,
                                                                                  );
                                                                              }}
                                                                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                                                          >
                                                                              <UtensilsCrossed className="size-3.5 text-slate-gray" />
                                                                              <span>
                                                                                  {t(
                                                                                      "menuAssignTables",
                                                                                  )}
                                                                              </span>
                                                                          </button>
                                                                      ) : null}
                                                                      <div className="my-1 border-t border-hairline" />
                                                                      <button
                                                                          type="button"
                                                                          onClick={() => {
                                                                              setMenuOpenMemberId(
                                                                                  null,
                                                                              );
                                                                              setMenuPos(
                                                                                  null,
                                                                              );
                                                                              dispatch(
                                                                                  openEditStaff(
                                                                                      toLegacyStaff(
                                                                                          member,
                                                                                      ),
                                                                                  ),
                                                                              );
                                                                          }}
                                                                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                                                      >
                                                                          <Edit3 className="size-3.5 text-slate-gray" />
                                                                          <span>
                                                                              {t(
                                                                                  "menuEditStaff",
                                                                              )}
                                                                          </span>
                                                                      </button>
                                                                      <div className="my-1 border-t border-hairline" />
                                                                      <button
                                                                          type="button"
                                                                          onClick={() => {
                                                                              setMenuOpenMemberId(
                                                                                  null,
                                                                              );
                                                                              setMenuPos(
                                                                                  null,
                                                                              );
                                                                              setDeleteTarget(
                                                                                  member,
                                                                              );
                                                                          }}
                                                                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                                                                      >
                                                                          <Trash2 className="size-3.5 text-red-500" />
                                                                          <span>
                                                                              {t(
                                                                                  "menuDeleteStaff",
                                                                              )}
                                                                          </span>
                                                                      </button>
                                                                  </div>
                                                              </>,
                                                              document.body,
                                                          )
                                                        : null}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* RESET PIN MODAL DIALOG */}
            {pinTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
                    <div
                        className="fixed inset-0"
                        onClick={() => setPinTarget(null)}
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
                            <div className="flex items-center gap-2">
                                <div className="size-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                                    <KeyRound className="size-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-[15px] text-foreground">
                                        {t("changeStaffPinTitle")}
                                    </h3>
                                    <p className="text-[12px] text-slate-gray">
                                        {pinTarget.name} ({pinTarget.roleLabel})
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPinTarget(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-4 text-[13px]">
                            <div className="space-y-1">
                                <label className="font-medium text-foreground">
                                    {t("newNumericPin")}
                                </label>
                                <p className="text-[11.5px] text-slate-gray">
                                    {t("pinModalHint")}
                                </p>
                                <div className="relative mt-1">
                                    <Input
                                        type={
                                            showPinValue ? "text" : "password"
                                        }
                                        maxLength={4}
                                        autoComplete="new-password"
                                        value={pinValue}
                                        onChange={e =>
                                            setPinValue(
                                                e.target.value.replace(
                                                    /\D/g,
                                                    "",
                                                ),
                                            )
                                        }
                                        placeholder={t("pinModalPlaceholder")}
                                        className="h-10 rounded-[10px] pr-10 font-mono tracking-wider text-[15px]"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPinValue(v => !v)}
                                        className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                        title={
                                            showPinValue
                                                ? t("hidePin")
                                                : t("showPin")
                                        }
                                    >
                                        {showPinValue ? (
                                            <EyeOff className="size-4" />
                                        ) : (
                                            <Eye className="size-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPinTarget(null)}
                                    className="h-9 rounded-xl text-[13px]"
                                >
                                    {tCommon("cancel")}
                                </Button>
                                <Button
                                    type="button"
                                    disabled={
                                        resettingPin || pinValue.length < 4
                                    }
                                    onClick={() => void handleSavePin()}
                                    className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-[13px] font-semibold"
                                >
                                    {resettingPin
                                        ? t("saving")
                                        : t("updatePin")}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* RESET PASSWORD MODAL DIALOG */}
            {passwordTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
                    <div
                        className="fixed inset-0"
                        onClick={() => setPasswordTarget(null)}
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
                            <div className="flex items-center gap-2">
                                <div className="size-8 rounded-lg bg-secondary text-foreground flex items-center justify-center border border-border/60">
                                    <Lock className="size-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-[15px] text-foreground">
                                        {t("resetWebPasswordTitle")}
                                    </h3>
                                    <p className="text-[12px] text-slate-gray">
                                        {passwordTarget.name} (
                                        {passwordTarget.roleLabel})
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPasswordTarget(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-4 text-[13px]">
                            <div className="space-y-1">
                                <label className="font-medium text-foreground">
                                    {t("newPasswordLabel")}
                                </label>
                                <p className="text-[11.5px] text-slate-gray">
                                    {t("passwordModalHint")} — Must be at least
                                    8 characters with uppercase, lowercase, and
                                    numbers.
                                </p>
                                <div className="relative mt-1">
                                    <Input
                                        type={
                                            showPasswordValue
                                                ? "text"
                                                : "password"
                                        }
                                        value={passwordValue}
                                        onChange={e =>
                                            setPasswordValue(e.target.value)
                                        }
                                        placeholder={t(
                                            "passwordModalPlaceholder",
                                        )}
                                        className="h-10 rounded-[10px] pr-10"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPasswordValue(v => !v)
                                        }
                                        className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                        title={
                                            showPasswordValue
                                                ? t("hidePassword")
                                                : t("showPassword")
                                        }
                                    >
                                        {showPasswordValue ? (
                                            <EyeOff className="size-4" />
                                        ) : (
                                            <Eye className="size-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPasswordTarget(null)}
                                    className="h-9 rounded-xl text-[13px]"
                                >
                                    {tCommon("cancel")}
                                </Button>
                                <Button
                                    type="button"
                                    disabled={
                                        resettingPassword ||
                                        passwordValue.length < 8
                                    }
                                    onClick={() => void handleSavePassword()}
                                    className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-[13px] font-semibold"
                                >
                                    {resettingPassword
                                        ? t("saving")
                                        : t("updatePassword")}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DELETE STAFF CONFIRMATION MODAL */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4 animate-in fade-in">
                    <div
                        className="fixed inset-0"
                        onClick={() =>
                            !isDeletingStaff && setDeleteTarget(null)
                        }
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-start gap-3 mb-4">
                            <div className="size-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                                <Trash2 className="size-5" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-[16px] text-foreground">
                                    {t("deleteStaffTitle")}
                                </h3>
                                <p className="text-[12px] text-slate-gray mt-0.5">
                                    {deleteTarget.name} (
                                    {deleteTarget.roleLabel})
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={isDeletingStaff}
                                onClick={() => setDeleteTarget(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <p className="text-[13px] text-slate-gray leading-relaxed mb-6">
                            {t("deleteStaffConfirmMsg", {
                                name: deleteTarget.name,
                            })}
                        </p>

                        <div className="flex items-center justify-end gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isDeletingStaff}
                                onClick={() => setDeleteTarget(null)}
                                className="h-9 rounded-xl text-[13px]"
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={isDeletingStaff}
                                onClick={() => void handleDeleteStaff()}
                                className="h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold gap-1.5 shadow-sm"
                            >
                                {isDeletingStaff ? (
                                    <>
                                        <RestorchSpinner className="size-3.5 " />
                                        <span>{t("deleting")}</span>
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="size-3.5" />
                                        <span>{t("deleteStaffButton")}</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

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
