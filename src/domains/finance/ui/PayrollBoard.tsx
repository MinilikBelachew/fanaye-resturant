"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    Banknote,
    CalendarClock,
    ChevronLeft,
    ChevronRight,
    FileDown,
    Plus,
    Settings2,
    Wallet,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useAppSelector } from "@/context/hooks";
import { useListBranchesQuery } from "@/context/services/branchesApi";
import {
    useCreatePayrollRunMutation,
    useGetPayrollSettingsQuery,
    useListPayrollRunsQuery,
    usePrepareDuePayrollMutation,
    type CalendarPreference,
    type PayrollRunSummary,
} from "@/context/services/payrollApi";
import { ETHIOPIAN_MONTHS } from "@/lib/ethiopian-calendar";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import PayrollAdvancesPanel from "./payroll/PayrollAdvancesPanel";
import PayrollPdfModal from "./payroll/PayrollPdfModal";
import PayrollRunDetail from "./payroll/PayrollRunDetail";
import PayrollSettingsPanel from "./payroll/PayrollSettingsPanel";
import {
    customBoundsLabel,
    ethBounds,
    ethPeriodNow,
    formatEtb,
    gregBoundsFromKey,
    gregMonthKeyNow,
    shiftEthPeriod,
    statusClass,
} from "./payroll/payrollPeriod";

type PayrollTab = "runs" | "advances" | "settings";

export default function PayrollBoard({
    audience,
}: {
    audience?: "manager" | "owner";
}) {
    const t = useTranslations("financeExtra.payroll");
    const tCommon = useTranslations("common");
    const locale = useLocale();
    const isAmharic = locale === "am";
    const session = useAppSelector(state => state.identity.session);
    const isOwner =
        audience === "owner" ||
        (audience == null &&
            (session?.roleCode === "OWNER_ADMIN" ||
                session?.roleCode === "OWNER"));

    const [activeTab, setActiveTab] = useState<PayrollTab>("runs");
    const [branchScope, setBranchScope] = useState<string>("all");
    const { data: branchesData } = useListBranchesQuery(undefined, {
        skip: !isOwner,
    });
    const activeBranchParam =
        isOwner && branchScope !== "all" ? branchScope : undefined;

    const { data: settingsRes } = useGetPayrollSettingsQuery(
        activeBranchParam ? { branchId: activeBranchParam } : undefined,
    );
    const effectiveSettings = settingsRes?.data;
    const effectiveCalendar: CalendarPreference =
        effectiveSettings?.calendarPreference ?? "ETHIOPIAN";

    const [periodMode, setPeriodMode] = useState<"monthly" | "custom">(
        "monthly",
    );
    const [gregMonthKey, setGregMonthKey] = useState(gregMonthKeyNow);
    const [ethPeriod, setEthPeriod] = useState(ethPeriodNow);
    const initialGreg = useMemo(() => gregBoundsFromKey(gregMonthKeyNow()), []);
    const [customStart, setCustomStart] = useState(initialGreg.periodStart);
    const [customEnd, setCustomEnd] = useState(initialGreg.periodEnd);

    const bounds = useMemo(() => {
        if (periodMode === "custom") {
            return {
                periodStart: customStart,
                periodEnd: customEnd,
                label: customBoundsLabel(
                    customStart,
                    customEnd,
                    effectiveCalendar,
                    isAmharic,
                ),
            };
        }
        if (effectiveCalendar === "ETHIOPIAN") {
            return ethBounds(ethPeriod.year, ethPeriod.month, isAmharic);
        }
        return gregBoundsFromKey(gregMonthKey);
    }, [
        customEnd,
        customStart,
        effectiveCalendar,
        ethPeriod.month,
        ethPeriod.year,
        gregMonthKey,
        isAmharic,
        periodMode,
    ]);

    const [page, setPage] = useState(1);
    const validCustomRange =
        Boolean(bounds.periodStart) &&
        Boolean(bounds.periodEnd) &&
        bounds.periodEnd >= bounds.periodStart;

    const {
        currentData: data,
        isLoading,
        isError,
    } = useListPayrollRunsQuery(
        {
            ...(activeBranchParam ? { branchId: activeBranchParam } : {}),
            ...(validCustomRange
                ? { from: bounds.periodStart, to: bounds.periodEnd }
                : {}),
            page,
            limit: 25,
        },
        { skip: !validCustomRange },
    );

    const payrollMeta = data?.meta;
    const periodRuns = useMemo(() => data?.data ?? [], [data?.data]);
    const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
    const [reportPdfOpen, setReportPdfOpen] = useState(false);
    const [createRun, creating] = useCreatePayrollRunMutation();
    const [prepareDue, preparing] = usePrepareDuePayrollMutation();

    const activeRunId = useMemo(() => {
        if (selectedRunId && periodRuns.some(r => r.id === selectedRunId)) {
            return selectedRunId;
        }
        return periodRuns[0]?.id ?? null;
    }, [periodRuns, selectedRunId]);

    useEffect(() => {
        if (selectedRunId && !periodRuns.some(r => r.id === selectedRunId)) {
            setSelectedRunId(periodRuns[0]?.id ?? null);
        }
    }, [periodRuns, selectedRunId]);

    const activeBranchesCount = useMemo(
        () => (branchesData?.data ?? []).length,
        [branchesData?.data],
    );

    const canPrepareAllBranches =
        isOwner &&
        !activeBranchParam &&
        activeBranchesCount > 0 &&
        effectiveSettings?.payrollAutoDraftScope !== "COMPANY_WIDE";

    async function handlePreparePeriod() {
        if (!validCustomRange) {
            toast.error(t("invalidPeriodRange"));
            return;
        }
        try {
            if (canPrepareAllBranches) {
                const res = await prepareDue({
                    periodStart: bounds.periodStart,
                    periodEnd: bounds.periodEnd,
                    label: bounds.label,
                }).unwrap();
                const firstId = res.data.runs[0]?.id;
                if (firstId) setSelectedRunId(firstId);
                if (res.data.createdCount > 0) {
                    toast.success(
                        t("prepareSuccessCount", {
                            count: res.data.createdCount,
                        }),
                        bounds.label,
                    );
                } else {
                    toast.info(t("prepareAlreadyUpToDate"));
                }
                return;
            }

            const res = await createRun({
                periodStart: bounds.periodStart,
                periodEnd: bounds.periodEnd,
                label: bounds.label,
                ...(activeBranchParam ? { branchId: activeBranchParam } : {}),
            }).unwrap();
            setSelectedRunId(res.data.id);
            toast.success(t("createSuccess"), bounds.label);
        } catch (err) {
            toast.fromUnknown(err, t("createError"));
        }
    }

    const ethYearOptions = useMemo(() => {
        const current = ethPeriodNow().year;
        return [current - 2, current - 1, current, current + 1];
    }, []);

    const activeScopeLabel = activeBranchParam
        ? branchesData?.data?.find(b => b.id === activeBranchParam)?.name ||
          effectiveSettings?.branchName ||
          t("thisBranch")
        : isOwner
          ? t("allBranchesOption")
          : effectiveSettings?.branchName || t("thisBranch");

    const showTopPrepareButton =
        periodRuns.length === 0 ||
        (canPrepareAllBranches && periodRuns.length < activeBranchesCount);
    const prepareBusy = creating.isLoading || preparing.isLoading;

    return (
        <DashboardFrame>
            {/* Clean Top Header + Workspace Tabs */}
            <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <PageHeader
                        compact
                        eyebrow={t("eyebrow")}
                        title={t("title")}
                        description={t("description")}
                    />
                    {effectiveSettings ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span className="rounded-md border border-hairline bg-secondary/40 px-2 py-0.5">
                                {effectiveSettings.calendarPreference ===
                                "ETHIOPIAN"
                                    ? t("calendarEthiopianShort")
                                    : t("calendarGregorianShort")}
                                {" · "}
                                {effectiveSettings.payrollMode ===
                                "ETHIOPIAN_TAX"
                                    ? t("modeEthiopianTaxShort")
                                    : t("modeSimpleNetShort")}
                            </span>
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1 rounded-md px-2 py-0.5",
                                    effectiveSettings.payrollAutoDraftEnabled
                                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                        : "bg-secondary/60 text-muted-foreground",
                                )}
                            >
                                <CalendarClock className="size-3" />
                                {effectiveSettings.payrollAutoDraftEnabled
                                    ? t("autoDraftActiveShort", {
                                          days:
                                              effectiveSettings.payrollAutoDraftLeadDays ??
                                              2,
                                      })
                                    : t("autoDraftOffShort")}
                            </span>
                            {effectiveSettings.calendarPreferenceSource ===
                                "branch" ||
                            effectiveSettings.payrollModeSource === "branch" ? (
                                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[10px] font-medium text-foreground">
                                    {t("branchOverrideBadge")}
                                </span>
                            ) : null}
                        </div>
                    ) : null}
                </div>

                {/* Clean 3-Tab Switcher */}
                <div className="flex w-fit rounded-xl border border-hairline bg-secondary/30 p-1 text-[12px]">
                    {(
                        [
                            {
                                id: "runs",
                                label: t("tabPayRuns"),
                                icon: Wallet,
                            },
                            {
                                id: "advances",
                                label: t("tabAdvances"),
                                icon: Banknote,
                            },
                            {
                                id: "settings",
                                label: t("tabSettings"),
                                icon: Settings2,
                            },
                        ] as const
                    ).map(tab => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={cn(
                                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer",
                                    active
                                        ? "bg-card text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Icon className="size-3.5" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {activeTab === "advances" ? (
                <div className="space-y-4">
                    {isOwner ? (
                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-card px-4 py-3">
                            <span className="text-[12px] font-medium text-muted-foreground">
                                {t("branchFilterLabel")}
                            </span>
                            <Select
                                value={branchScope}
                                onValueChange={val => setBranchScope(val)}
                            >
                                <SelectTrigger
                                    aria-label={t("branchFilterAria")}
                                    className="h-9 w-auto min-w-[12rem] rounded-md border-input bg-background text-[13px]"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="all">
                                        {t("allBranchesOption")}
                                    </SelectItem>
                                    {(branchesData?.data ?? []).map(branch => (
                                        <SelectItem
                                            key={branch.id}
                                            value={branch.id}
                                        >
                                            {branch.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    ) : null}
                    <PayrollAdvancesPanel
                        branchId={activeBranchParam}
                        branchLabel={activeScopeLabel}
                    />
                </div>
            ) : activeTab === "settings" ? (
                effectiveSettings ? (
                    <PayrollSettingsPanel
                        settings={effectiveSettings}
                        isOwner={isOwner}
                        onPreparedRuns={firstId => {
                            if (firstId) setSelectedRunId(firstId);
                            setActiveTab("runs");
                        }}
                    />
                ) : (
                    <p className="text-[13px] text-muted-foreground">
                        {t("loading")}
                    </p>
                )
            ) : (
                <div className="space-y-4">
                    {/* Clean Filter & Primary Toolbar */}
                    <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            {isOwner ? (
                                <Select
                                    value={branchScope}
                                    onValueChange={val => {
                                        setBranchScope(val);
                                        setPage(1);
                                        setSelectedRunId(null);
                                    }}
                                >
                                    <SelectTrigger
                                        aria-label={t("branchFilterAria")}
                                        className="h-9 w-auto min-w-[11rem] rounded-md border-input bg-background text-[13px]"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="all">
                                            {t("allBranchesOption")}
                                        </SelectItem>
                                        {(branchesData?.data ?? []).map(
                                            branch => (
                                                <SelectItem
                                                    key={branch.id}
                                                    value={branch.id}
                                                >
                                                    {branch.name}
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                            ) : null}

                            <div className="flex rounded-lg border border-hairline p-0.5">
                                {(["monthly", "custom"] as const).map(mode => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => {
                                            setPeriodMode(mode);
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                        className={cn(
                                            "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                                            periodMode === mode
                                                ? "bg-secondary text-foreground"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {mode === "monthly"
                                            ? t("periodModeMonthly")
                                            : t("periodModeCustom")}
                                    </button>
                                ))}
                            </div>

                            {periodMode === "custom" ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <Input
                                        type="date"
                                        value={customStart}
                                        onChange={e => {
                                            setCustomStart(e.target.value);
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                        className="h-9 w-[9.25rem]"
                                        aria-label={t("periodStartAria")}
                                    />
                                    <span className="text-xs text-muted-foreground">
                                        –
                                    </span>
                                    <Input
                                        type="date"
                                        value={customEnd}
                                        onChange={e => {
                                            setCustomEnd(e.target.value);
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                        className="h-9 w-[9.25rem]"
                                        aria-label={t("periodEndAria")}
                                    />
                                </div>
                            ) : effectiveCalendar === "ETHIOPIAN" ? (
                                <div className="flex items-center gap-1">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="size-9 p-0"
                                        aria-label={tCommon("prev")}
                                        onClick={() => {
                                            setEthPeriod(p =>
                                                shiftEthPeriod(
                                                    p.year,
                                                    p.month,
                                                    -1,
                                                ),
                                            );
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                    >
                                        <ChevronLeft className="size-4" />
                                    </Button>
                                    <Select
                                        value={String(ethPeriod.month)}
                                        onValueChange={val => {
                                            setEthPeriod(p => ({
                                                ...p,
                                                month: Number(val),
                                            }));
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                    >
                                        <SelectTrigger
                                            aria-label={t("ethMonthAria")}
                                            className="h-9 w-[8.5rem] rounded-md border-input bg-background text-[13px]"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            {ETHIOPIAN_MONTHS.map(m => (
                                                <SelectItem
                                                    key={m.id}
                                                    value={String(m.id)}
                                                >
                                                    {isAmharic
                                                        ? m.nameAm
                                                        : m.nameEn}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Select
                                        value={String(ethPeriod.year)}
                                        onValueChange={val => {
                                            setEthPeriod(p => ({
                                                ...p,
                                                year: Number(val),
                                            }));
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                    >
                                        <SelectTrigger
                                            aria-label={t("ethYearAria")}
                                            className="h-9 w-[5.25rem] rounded-md border-input bg-background text-[13px]"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                            {ethYearOptions.map(yr => (
                                                <SelectItem
                                                    key={yr}
                                                    value={String(yr)}
                                                >
                                                    {yr}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="size-9 p-0"
                                        aria-label={tCommon("next")}
                                        onClick={() => {
                                            setEthPeriod(p =>
                                                shiftEthPeriod(
                                                    p.year,
                                                    p.month,
                                                    1,
                                                ),
                                            );
                                            setPage(1);
                                            setSelectedRunId(null);
                                        }}
                                    >
                                        <ChevronRight className="size-4" />
                                    </Button>
                                </div>
                            ) : (
                                <Input
                                    type="month"
                                    value={gregMonthKey}
                                    onChange={e => {
                                        setGregMonthKey(
                                            e.target.value || gregMonthKeyNow(),
                                        );
                                        setPage(1);
                                        setSelectedRunId(null);
                                    }}
                                    className="h-9 w-[11.5rem]"
                                    aria-label={t("payrollPeriodAria")}
                                />
                            )}

                            <span className="px-1 text-[11px] text-muted-foreground">
                                {bounds.periodStart} – {bounds.periodEnd}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {periodRuns.length > 0 ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-9 gap-1.5"
                                    disabled={!validCustomRange}
                                    onClick={() => setReportPdfOpen(true)}
                                >
                                    <FileDown className="size-4" />
                                    {t("exportReportPdfBtn")}
                                </Button>
                            ) : null}

                            {showTopPrepareButton ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => void handlePreparePeriod()}
                                    disabled={prepareBusy || !validCustomRange}
                                    className="h-9 gap-1.5"
                                >
                                    {prepareBusy ? (
                                        <RestorchSpinner className="size-4" />
                                    ) : (
                                        <Plus className="size-4" />
                                    )}
                                    {canPrepareAllBranches
                                        ? t("prepareAllBranchesBtn", {
                                              month: bounds.label,
                                          })
                                        : t("preparePeriodBtn", {
                                              month: bounds.label,
                                          })}
                                </Button>
                            ) : null}
                        </div>
                    </div>

                    {isLoading ? (
                        <p className="text-[13px] text-muted-foreground">
                            {t("loading")}
                        </p>
                    ) : isError ? (
                        <p className="text-[13px] text-destructive">
                            {t("loadError")}
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {periodRuns.length > 1 ? (
                                <RunPicker
                                    runs={periodRuns}
                                    activeRunId={activeRunId}
                                    onSelect={setSelectedRunId}
                                />
                            ) : null}

                            {activeRunId ? (
                                <PayrollRunDetail
                                    runId={activeRunId}
                                    onRunCancelled={() =>
                                        setSelectedRunId(null)
                                    }
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-hairline bg-card px-6 py-14 text-center">
                                    <p className="text-[14px] font-medium text-foreground">
                                        {t("emptyInMonth", {
                                            month: bounds.label,
                                        })}
                                    </p>
                                    <p className="max-w-md text-[12px] text-muted-foreground">
                                        {t("emptyPeriodHint")}
                                    </p>
                                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={
                                                prepareBusy || !validCustomRange
                                            }
                                            onClick={() =>
                                                void handlePreparePeriod()
                                            }
                                            className="gap-1.5"
                                        >
                                            {prepareBusy ? (
                                                <RestorchSpinner className="size-4" />
                                            ) : (
                                                <Plus className="size-4" />
                                            )}
                                            {canPrepareAllBranches
                                                ? t("prepareAllBranchesBtn", {
                                                      month: bounds.label,
                                                  })
                                                : t("preparePeriodBtn", {
                                                      month: bounds.label,
                                                  })}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                                setActiveTab("settings")
                                            }
                                        >
                                            {t("configureAutoDraftBtn")}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {(payrollMeta?.totalPages ?? 1) > 1 ? (
                        <div className="mt-3 flex items-center justify-between text-[12px] text-muted-foreground">
                            <span>
                                {t("pageSummary", {
                                    page: payrollMeta?.page ?? page,
                                    totalPages: payrollMeta?.totalPages ?? 1,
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
                                        page >= (payrollMeta?.totalPages ?? 1)
                                    }
                                    onClick={() =>
                                        setPage(p =>
                                            Math.min(
                                                payrollMeta?.totalPages ?? 1,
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
                </div>
            )}

            {reportPdfOpen ? (
                <PayrollPdfModal
                    request={{
                        kind: "month-report",
                        filterLabel: bounds.label,
                        periodStart: bounds.periodStart,
                        periodEnd: bounds.periodEnd,
                        scopeLabel: activeScopeLabel,
                        runs: periodRuns,
                    }}
                    onClose={() => setReportPdfOpen(false)}
                />
            ) : null}
        </DashboardFrame>
    );
}

function RunPicker({
    runs,
    activeRunId,
    onSelect,
}: {
    runs: PayrollRunSummary[];
    activeRunId: string | null;
    onSelect: (id: string) => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    return (
        <div className="flex gap-2 overflow-x-auto pb-1">
            {runs.map(run => {
                const active = activeRunId === run.id;
                return (
                    <button
                        key={run.id}
                        type="button"
                        onClick={() => onSelect(run.id)}
                        className={cn(
                            "min-w-[12.5rem] shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                            active
                                ? "border-brand-border bg-brand-soft"
                                : "border-hairline bg-card hover:bg-secondary/40",
                        )}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold text-foreground">
                                {run.branchName || t("allBranchesShort")}
                            </span>
                            <span
                                className={cn(
                                    "rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                                    statusClass(run.status),
                                )}
                            >
                                {run.status}
                            </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {run.label ||
                                `${run.periodStart} – ${run.periodEnd}`}
                        </p>
                        <p className="mt-1 text-[12px] font-semibold tabular-nums text-foreground">
                            {t("peopleCount", { count: run.lineCount })} ·{" "}
                            {formatEtb(run.totalNet)}
                        </p>
                    </button>
                );
            })}
        </div>
    );
}
