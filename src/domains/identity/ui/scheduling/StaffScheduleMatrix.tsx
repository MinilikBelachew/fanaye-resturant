"use client";

import {
    AlertCircle,
    Building2,
    Calendar,
    CheckCircle2,
    Clock,
    Coffee,
    Layers,
    Moon,
    Plus,
    Sunrise,
    Sunset,
    Users,
    UtensilsCrossed,
} from "lucide-react";
import { openAddStaff } from "@/context/slices/identitySlice";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useScheduleMatrix } from "./schedule-matrix/useScheduleMatrix";
import ScheduleFilters from "./schedule-matrix/ScheduleFilters";
import ScheduleCards from "./schedule-matrix/ScheduleCards";
import ScheduleTable from "./schedule-matrix/ScheduleTable";

const AddEditStaffSheet = dynamic(() => import("../staff-sheet"), {
    ssr: false,
});

export type StaffScheduleMatrixProps = {
    basePath?: string;
    multiBranch?: boolean;
    eyebrow?: string;
};

export default function StaffScheduleMatrix({
    basePath = "/manager/staff",
    multiBranch = false,
    eyebrow,
}: StaffScheduleMatrixProps) {
    const schedule = useScheduleMatrix(multiBranch);
    const {
        isAmharic,
        t,
        dispatch,
        branchFilter,
        setBranchFilter,
        branches,
        staffLoading,
        filteredStaff,
        analytics,
    } = schedule;
    return (
        <DashboardFrame>
            <div className="animate-in space-y-3 fade-in duration-200 sm:space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <PageHeader
                        compact
                        eyebrow={eyebrow || t("eyebrow")}
                        title={t("title")}
                        description={t("description")}
                    />
                    <div className="flex items-center gap-2.5">
                        <Button
                            type="button"
                            onClick={() => dispatch(openAddStaff(undefined))}
                            className="h-8 gap-1.5 px-3 text-[11px] shadow-xs sm:h-9 sm:gap-2 sm:px-4 sm:text-sm"
                        >
                            <Plus className="size-3.5 sm:size-4" />
                            {t("registerStaff")}
                        </Button>
                    </div>
                </div>

                {/* Multi-Branch Selector if enabled */}
                {multiBranch ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setBranchFilter("all")}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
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
                                    "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                                    branchFilter === branch.id
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                )}
                            >
                                {branch.name}
                            </button>
                        ))}
                    </div>
                ) : null}

                {/* KPI Summary Banner */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4 lg:gap-3.5">
                    <div className="flex items-center justify-between rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                                {t("kpiTotalTeam")}
                            </p>
                            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-foreground sm:mt-1 sm:text-xl">
                                {t("kpiTotalMembers", {
                                    count: analytics.totalStaff,
                                })}
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-[11px]">
                                {t("kpiAcrossStations")}
                            </p>
                        </div>
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground sm:size-10">
                            <Users className="size-3.5 sm:size-4" />
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                                {t("kpiCashierCoverage")}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 sm:mt-1 sm:gap-2">
                                <p className="text-[15px] font-semibold tabular-nums text-foreground sm:text-xl">
                                    {t("kpiCashiersCount", {
                                        count: analytics.cashiersCount,
                                    })}
                                </p>
                                <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground sm:px-2 sm:text-[10px]">
                                    {t("kpiRotationsCovered", {
                                        covered:
                                            analytics.coveredCashierRotations,
                                    })}
                                </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-[11px]">
                                {t("kpiRotationsHint")}
                            </p>
                        </div>
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground sm:size-10">
                            <Clock className="size-3.5 sm:size-4" />
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                                {t("kpiWaitstaff")}
                            </p>
                            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-foreground sm:mt-1 sm:text-xl">
                                {t("kpiWaitersCount", {
                                    count: analytics.waitersCount,
                                })}
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-[11px]">
                                {t("kpiWaitersHint")}
                            </p>
                        </div>
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground sm:size-10">
                            <UtensilsCrossed className="size-3.5 sm:size-4" />
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                                {t("kpiKitchenStations")}
                            </p>
                            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-foreground sm:mt-1 sm:text-xl">
                                {t("kpiOperatorsCount", {
                                    count: analytics.kitchenCount,
                                })}
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-[11px]">
                                {t("kpiKitchenHint")}
                            </p>
                        </div>
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground sm:size-10">
                            <Coffee className="size-3.5 sm:size-4" />
                        </div>
                    </div>
                </div>

                {/* Week Selector & Filters Bar */}
                <ScheduleFilters schedule={schedule} />

                {/* Schedule Matrix */}
                <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-subtle">
                    {staffLoading ? (
                        <div className="p-12 text-center text-xs text-muted-foreground">
                            {t("loading")}
                        </div>
                    ) : filteredStaff.length === 0 ? (
                        <div className="space-y-2 p-12 text-center">
                            <Calendar className="mx-auto size-8 text-muted-foreground/40" />
                            <p className="text-sm font-semibold text-foreground">
                                {t("emptyTitle")}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t("emptyDesc")}
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Mobile: readable staff + day rows */}
                            <ScheduleCards schedule={schedule} />

                            {/* Desktop / tablet table */}
                            <ScheduleTable schedule={schedule} />
                        </>
                    )}
                </div>

                {/* Shift Coverage Health Breakdown (Bottom Row) */}
                <div className="space-y-3 rounded-xl border border-hairline bg-card p-3 shadow-subtle sm:space-y-4 sm:rounded-2xl sm:p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Layers className="size-4 text-brand" />
                                {t("rotationTitle")}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {t("rotationDesc")}
                            </p>
                        </div>
                        <Link
                            href={`${basePath}/shifts`}
                            className="text-xs font-semibold text-brand hover:underline"
                        >
                            {t("configureShifts")}
                        </Link>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-4">
                        {/* Morning Shift */}
                        <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3 dark:border-sky-900/40 dark:bg-sky-950/20 sm:p-4">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                                    <Sunrise className="size-3.5 shrink-0 text-sky-600 dark:text-sky-400 sm:size-4" />
                                    <span className="truncate text-[10px] font-bold text-foreground sm:text-xs">
                                        {t("morningShift")} · 7:00 AM–3:00 PM{" "}
                                        {isAmharic
                                            ? "(1:00 ጠዋት – 9:00 ከሰዓት)"
                                            : ""}
                                    </span>
                                </div>
                                {analytics.morningCashier ? (
                                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 text-[9px] font-bold">
                                        <CheckCircle2 className="size-2.5" />
                                        {t("cashierSet")}
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[9px] font-bold">
                                        <AlertCircle className="size-2.5" />
                                        {t("deskUnassigned")}
                                    </span>
                                )}
                            </div>
                            <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
                                {t("morningDesc")}
                            </p>
                        </div>

                        {/* Afternoon Shift */}
                        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/40 bg-indigo-50/40 dark:bg-indigo-950/20 p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Sunset className="size-4 text-indigo-600 dark:text-indigo-400" />
                                    <span className="text-xs font-bold text-foreground">
                                        {t("afternoonShift")} · 3:00 PM–11:00 PM{" "}
                                        {isAmharic
                                            ? "(9:00 ከሰዓት – 5:00 ማታ)"
                                            : ""}
                                    </span>
                                </div>
                                {analytics.afternoonCashier ? (
                                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 text-[9px] font-bold">
                                        <CheckCircle2 className="size-2.5" />
                                        {t("cashierSet")}
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[9px] font-bold">
                                        <AlertCircle className="size-2.5" />
                                        {t("deskUnassigned")}
                                    </span>
                                )}
                            </div>
                            <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
                                {t("afternoonDesc")}
                            </p>
                        </div>

                        {/* Night Shift */}
                        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/40 bg-indigo-50/40 dark:bg-indigo-950/20 p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Moon className="size-4 text-indigo-600 dark:text-indigo-400" />
                                    <span className="text-xs font-bold text-foreground">
                                        {t("nightShift")} · 11:00 PM–7:00 AM{" "}
                                        {isAmharic
                                            ? "(5:00 ማታ – 1:00 ጠዋት)"
                                            : ""}
                                    </span>
                                </div>
                                {analytics.nightCashier ? (
                                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 text-[9px] font-bold">
                                        <CheckCircle2 className="size-2.5" />
                                        {t("cashierSet")}
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 rounded-full bg-secondary text-muted-foreground px-2 py-0.5 text-[9px] font-bold">
                                        {t("optionalLate")}
                                    </span>
                                )}
                            </div>
                            <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
                                {t("nightDesc")}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sheets for modifying staff details and table coverage */}
            <AddEditStaffSheet />
        </DashboardFrame>
    );
}
