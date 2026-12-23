"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useSearchParams } from "next/navigation";
import {
    Ban,
    Banknote,
    CalendarRange,
    ChefHat,
    ChevronRight,
    Clock3,
    Package,
    RefreshCw,
    Replace,
    Search,
    UserRound,
    UtensilsCrossed,
    Wallet,
    X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import {
    useManagerReportsQuery,
    useFbReportQuery,
    usePaymentDetailsQuery,
    type ManagerReportsData,
    type ReportsPeriod,
    type ReportsSection,
} from "@/context/services/managerReportsApi";
import {
    ApprovalDecisionDonut,
    CancelledItemsBarChart,
    CashByWaiterChart,
    InventoryMixDonut,
    InventoryWasteBarChart,
    StationPrepBarChart,
    WaiterSalesBarChart,
} from "@/domains/reporting/ui/ManagerReportCharts";
import dynamic from "next/dynamic";
import ChefReportBoard from "@/domains/fulfillment/ui/ChefReportBoard";
import { ButcheryCashHandoverPanel } from "@/domains/butchery/ui/ButcheryCashHandoverPanel";
import { useGetButcheryCashSummaryQuery } from "@/context/services/butcheryApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import IngredientStockPanel from "@/domains/finance/ui/IngredientStockPanel";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAppSelector } from "@/context/hooks";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

const FbReportView = dynamic(
    () => import("@/domains/reporting/ui/FbReportView"),
    {
        ssr: false,
        loading: () => (
            <div className="flex min-h-[30vh] items-center justify-center py-12">
                <RestorchLoader size="md" />
            </div>
        ),
    },
);

type TReports = ReturnType<typeof useTranslations<"managerReports">>;

type ReportTab = Exclude<ReportsSection, "all"> | "chefs" | "custody";

const SECTIONS: Array<{
    id: Exclude<ReportsSection, "all"> | "custody";
    icon: typeof UserRound;
}> = [
    { id: "waiters", icon: UserRound },
    { id: "cancels", icon: Ban },
    { id: "inventory", icon: Package },
    { id: "cash", icon: Wallet },
    { id: "custody", icon: Banknote },
    { id: "stations", icon: UtensilsCrossed },
    { id: "fb", icon: ChefHat },
];

const VALID_PERIODS: ReportsPeriod[] = ["day", "week", "month"];

function ManagerReportsContent() {
    const t = useTranslations("managerReports");
    const tCommon = useTranslations("common");
    const router = useRouter();
    const pathname = usePathname();
    const basePath = pathname.startsWith("/owner/") ? "/owner" : "/manager";
    const searchParams = useSearchParams();

    const [datePickerOpen, setDatePickerOpen] = useState(false);

    const sectionParam = searchParams.get("section");
    const periodParam = searchParams.get("period");
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const { data: chefSettings } = useGetChefSettingsQuery();
    const chefEnabled = chefSettings?.chefAssignmentEnabled ?? false;
    const currentStaff = useAppSelector(selectCurrentStaff);
    const isFnbManager = currentStaff?.role === "fnb_manager";
    const visibleSections = useMemo(
        () =>
            isFnbManager
                ? SECTIONS.filter(
                      s =>
                          s.id !== "cash" &&
                          s.id !== "custody" &&
                          s.id !== "waiters",
                  )
                : SECTIONS,
        [isFnbManager],
    );

    const section: ReportTab =
        sectionParam === "chefs" && chefEnabled
            ? "chefs"
            : visibleSections.some(s => s.id === sectionParam)
              ? (sectionParam as ReportTab)
              : isFnbManager
                ? "fb"
                : "waiters";

    const period: ReportsPeriod =
        periodParam && VALID_PERIODS.includes(periodParam as ReportsPeriod)
            ? (periodParam as ReportsPeriod)
            : "day";

    const fromDate = fromParam ?? "";
    const toDate = toParam ?? "";
    const isCustomRange = Boolean(fromDate && toDate);

    const updateUrl = useCallback(
        (updates: {
            section?: ReportTab;
            period?: ReportsPeriod;
            from?: string;
            to?: string;
        }) => {
            const params = new URLSearchParams(searchParams.toString());
            if (updates.section !== undefined) {
                if (updates.section === "waiters") params.delete("section");
                else params.set("section", updates.section);
            }
            if (updates.period !== undefined) {
                if (updates.period === "day") params.delete("period");
                else params.set("period", updates.period);
                if (updates.from === undefined) params.delete("from");
                if (updates.to === undefined) params.delete("to");
            }
            if (updates.from !== undefined) {
                if (updates.from) params.set("from", updates.from);
                else params.delete("from");
            }
            if (updates.to !== undefined) {
                if (updates.to) params.set("to", updates.to);
                else params.delete("to");
            }
            const qs = params.toString();
            router.replace(`${pathname}${qs ? `?${qs}` : ""}`, {
                scroll: false,
            });
        },
        [pathname, router, searchParams],
    );

    const { data, isLoading, isError, isFetching, refetch } =
        useManagerReportsQuery(
            {
                period,
                section:
                    section === "chefs"
                        ? "waiters"
                        : section === "custody"
                          ? "cash"
                          : section,
                ...(isCustomRange ? { from: fromDate, to: toDate } : {}),
            },
            { skip: section === "fb" || section === "chefs" },
        );

    const {
        data: fbData,
        isLoading: isFbLoading,
        isError: isFbError,
        isFetching: isFbFetching,
        refetch: refetchFb,
    } = useFbReportQuery(
        {
            period,
            ...(isCustomRange ? { from: fromDate, to: toDate } : {}),
        },
        { skip: section !== "fb" },
    );

    const activeLoading = section === "fb" ? isFbLoading : isLoading;
    const activeFetching = section === "fb" ? isFbFetching : isFetching;
    const activeError = section === "fb" ? isFbError : isError;
    const { data: butcheryCashRes, refetch: refreshCash } =
        useGetButcheryCashSummaryQuery(
            isCustomRange ? { from: fromDate, to: toDate } : undefined,
            { skip: isFnbManager },
        );
    const pendingButcheryCash =
        butcheryCashRes?.data?.enabled &&
        (butcheryCashRes.data.drawer.pendingHandoverTotal ?? 0) > 0.01
            ? butcheryCashRes.data.drawer.pendingHandoverTotal
            : 0;

    const handleRefresh = () => {
        if (!isFnbManager) void refreshCash();
        if (section === "fb") refetchFb();
        else refetch();
    };

    const report = data?.data;
    const periods: Array<{ id: ReportsPeriod; label: string }> = [
        { id: "day", label: t("periodDay") },
        { id: "week", label: t("periodWeek") },
        { id: "month", label: t("periodMonth") },
    ];

    const sectionMeta = useMemo(
        () =>
            visibleSections.find(s => s.id === section) ??
            visibleSections[0] ??
            SECTIONS[0],
        [section, visibleSections],
    );

    const rangeLabel = isCustomRange ? `${fromDate} → ${toDate}` : null;

    return (
        <DashboardFrame>
            {/* Reduced, Sleek Top Header Bar */}
            <div className="relative z-30 flex flex-col gap-2 rounded-xl border border-hairline bg-card p-2.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-2xl sm:p-3 sm:px-4 sm:py-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-normal uppercase tracking-wider text-slate-gray sm:text-[10.5px] sm:font-medium">
                        <span>{t("eyebrow")}</span>
                        {report?.branchName ? (
                            <>
                                <span className="opacity-40">·</span>
                                <span className="font-normal normal-case text-slate-gray">
                                    {report.branchName}
                                </span>
                            </>
                        ) : null}
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-2">
                        <h1 className="text-[15px] font-normal tracking-tight text-foreground sm:text-lg sm:font-medium">
                            {t("title")}
                        </h1>
                        <span className="text-[10px] font-normal tabular-nums text-slate-gray sm:text-[11.5px]">
                            {report ? `(${report.from} → ${report.to})` : ""}
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {/* Period pills + Custom date range */}
                    <div className="flex items-center rounded-xl border border-hairline bg-secondary/40 p-0.5">
                        {periods.map(entry => (
                            <button
                                key={entry.id}
                                type="button"
                                onClick={() => {
                                    setDatePickerOpen(false);
                                    updateUrl({
                                        period: entry.id,
                                        from: "",
                                        to: "",
                                    });
                                }}
                                className={cn(
                                    "cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-normal transition-all sm:px-2.5 sm:py-1 sm:text-[12px] sm:font-medium",
                                    period === entry.id && !isCustomRange
                                        ? "bg-foreground font-medium text-background shadow-xs sm:font-semibold"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {entry.label}
                            </button>
                        ))}

                        {/* Custom Range Pill */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setDatePickerOpen(open => !open)}
                                className={cn(
                                    "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-normal transition-all sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[12px] sm:font-medium",
                                    isCustomRange
                                        ? "bg-foreground font-medium text-background shadow-xs sm:font-semibold"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                <CalendarRange className="size-3.5" />
                                <span>{rangeLabel ?? "Custom"}</span>
                                {isCustomRange ? (
                                    <span
                                        role="button"
                                        tabIndex={0}
                                        aria-label="Clear range"
                                        onClick={e => {
                                            e.stopPropagation();
                                            updateUrl({ from: "", to: "" });
                                            setDatePickerOpen(false);
                                        }}
                                        className="ml-0.5 rounded-full p-0.5 text-background hover:bg-background/20"
                                    >
                                        <X className="size-3" />
                                    </span>
                                ) : null}
                            </button>

                            {/* DualCalendarDatePicker dropdown popover */}
                            {datePickerOpen ? (
                                <DualCalendarDatePicker
                                    variant="popover"
                                    align="right"
                                    from={fromDate || undefined}
                                    to={toDate || undefined}
                                    defaultSelectionMode="range"
                                    applyLabel="Apply range"
                                    onDismiss={() => setDatePickerOpen(false)}
                                    onApply={({ from, to }) => {
                                        updateUrl({ from, to });
                                        setDatePickerOpen(false);
                                    }}
                                    onClear={() => {
                                        updateUrl({ from: "", to: "" });
                                        setDatePickerOpen(false);
                                    }}
                                />
                            ) : null}
                        </div>
                    </div>

                    {/* Refresh */}
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-xl px-2.5 text-[12px]"
                        disabled={activeFetching}
                        onClick={handleRefresh}
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                activeFetching && "animate-spin",
                            )}
                        />
                        <span className="hidden sm:inline">
                            {tCommon("refresh")}
                        </span>
                    </Button>
                </div>
            </div>

            {/* Minimal Modern Section Segmented Bar */}
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-hairline bg-card p-1 shadow-2xs [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-1.5 sm:rounded-2xl sm:p-1.5 [&::-webkit-scrollbar]:hidden">
                {visibleSections.map(entry => {
                    const Icon = entry.icon;
                    const active = section === entry.id;
                    return (
                        <button
                            key={entry.id}
                            type="button"
                            onClick={() => updateUrl({ section: entry.id })}
                            className={cn(
                                "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-normal transition-all cursor-pointer whitespace-nowrap sm:gap-2 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-[12.5px] sm:font-medium",
                                active
                                    ? "bg-foreground text-background font-medium shadow-xs sm:font-semibold"
                                    : "text-slate-gray hover:bg-secondary/70 hover:text-foreground",
                            )}
                        >
                            <Icon
                                className={cn(
                                    "size-3 sm:size-3.5",
                                    active
                                        ? "text-background"
                                        : "text-slate-gray",
                                )}
                            />
                            <span>{t(`sections.${entry.id}`)}</span>
                        </button>
                    );
                })}
                {chefEnabled ? (
                    <button
                        type="button"
                        onClick={() => updateUrl({ section: "chefs" })}
                        className={cn(
                            "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-normal transition-all cursor-pointer whitespace-nowrap sm:gap-2 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-[12.5px] sm:font-medium",
                            section === "chefs"
                                ? "bg-foreground text-background font-medium shadow-xs sm:font-semibold"
                                : "text-slate-gray hover:bg-secondary/70 hover:text-foreground",
                        )}
                    >
                        <ChefHat
                            className={cn(
                                "size-3.5",
                                section === "chefs"
                                    ? "text-background"
                                    : "text-slate-gray",
                            )}
                        />
                        <span>Chefs</span>
                    </button>
                ) : null}
            </div>

            {pendingButcheryCash > 0 && section !== "custody" && (
                <button
                    type="button"
                    onClick={() => updateUrl({ section: "custody" })}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 px-4 py-2.5 text-left text-[12px] text-amber-950 transition-colors hover:bg-amber-50 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-100"
                >
                    <span className="inline-flex items-center gap-2 font-medium">
                        <Banknote className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                            Pending Butchery cash handover:{" "}
                            <strong className="tabular-nums">
                                {formatEtb(pendingButcheryCash)}
                            </strong>{" "}
                            waiting for confirmation
                        </span>
                    </span>
                    <span className="shrink-0 font-semibold underline">
                        Review &amp; confirm →
                    </span>
                </button>
            )}

            {section === "chefs" ? (
                <ChefReportBoard />
            ) : activeLoading ? (
                <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                    <RestorchLoader size="md" label={t("loading")} />
                </div>
            ) : null}

            {section !== "chefs" && activeError ? (
                <div className="rounded-2xl border border-destructive-border bg-destructive-soft px-4 py-8 text-center text-[13px] text-destructive">
                    {t("loadError")}
                </div>
            ) : null}

            {section !== "chefs" &&
            !activeLoading &&
            !activeError &&
            (section === "fb" ? !!fbData : !!report) ? (
                <div className="space-y-4 animate-in fade-in-0 duration-300">
                    <div className="flex items-center gap-1.5 px-0.5 text-[11px] font-normal text-slate-gray sm:gap-2 sm:text-[13px]">
                        <sectionMeta.icon className="size-3.5 shrink-0 text-brand sm:size-4" />
                        <span className="shrink-0 font-normal text-foreground sm:font-medium">
                            {t(`sections.${section}`)}
                        </span>
                        <span className="hidden opacity-40 sm:inline">·</span>
                        <span className="hidden truncate sm:inline">
                            {t(`sections.${section}Desc`)}
                        </span>
                        {isCustomRange && (
                            <>
                                <span className="opacity-40">·</span>
                                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                                    {fromDate} → {toDate}
                                </span>
                            </>
                        )}
                    </div>

                    {section === "waiters" && report?.waiters ? (
                        <WaitersReport
                            data={report!.waiters}
                            t={t}
                            basePath={basePath}
                        />
                    ) : null}
                    {section === "cancels" && report?.cancels ? (
                        <CancelsReport
                            data={report!.cancels}
                            t={t}
                            basePath={basePath}
                        />
                    ) : null}
                    {section === "inventory" && report?.inventory ? (
                        <InventoryReport
                            data={report!.inventory}
                            t={t}
                            period={isCustomRange ? undefined : period}
                            from={fromDate || undefined}
                            to={toDate || undefined}
                            basePath={basePath}
                        />
                    ) : null}
                    {section === "cash" && report?.cash ? (
                        <CashReport
                            data={report!.cash}
                            period={isCustomRange ? undefined : period}
                            from={fromDate || undefined}
                            to={toDate || undefined}
                        />
                    ) : null}
                    {section === "custody" && report?.cash ? (
                        <CashCustodyReport
                            data={report!.cash}
                            t={t}
                            from={report?.from}
                            to={report?.to}
                        />
                    ) : null}
                    {section === "stations" && report?.stations ? (
                        <StationsReport
                            data={report!.stations}
                            t={t}
                            basePath={basePath}
                        />
                    ) : null}
                    {section === "fb" ? (
                        <FbReportView
                            data={fbData?.data}
                            isLoading={isFbLoading}
                            isError={isFbError}
                            onRetry={refetchFb}
                        />
                    ) : null}
                </div>
            ) : null}
        </DashboardFrame>
    );
}

export default function ManagerReportsPage() {
    return (
        <Suspense
            fallback={
                <DashboardFrame>
                    <div className="flex items-center justify-center py-20 text-slate-gray">
                        <RestorchSpinner className="size-5 " />
                    </div>
                </DashboardFrame>
            }
        >
            <ManagerReportsContent />
        </Suspense>
    );
}

function StatGrid({
    items,
}: {
    items: Array<{
        label: string;
        value: string;
        hint?: string;
        accent?: boolean;
    }>;
}) {
    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {items.map((item, index) => (
                <div
                    key={item.label}
                    className={cn(
                        "rounded-xl border border-hairline bg-card px-3.5 py-3 transition-transform",
                        "hover:-translate-y-0.5",
                    )}
                    style={{ animationDelay: `${index * 40}ms` }}
                >
                    <p className="text-[9px] font-normal uppercase tracking-[0.07em] text-slate-gray sm:text-[10px]">
                        {item.label}
                    </p>
                    <p
                        className={cn(
                            "mt-0.5 text-[15px] font-normal tabular-nums tracking-tight sm:mt-1 sm:text-[18px] sm:font-semibold",
                            item.accent ? "text-brand" : "text-foreground",
                        )}
                    >
                        {item.value}
                    </p>
                    {item.hint ? (
                        <p className="mt-0.5 text-[10px] font-normal text-slate-gray sm:text-[11px]">
                            {item.hint}
                        </p>
                    ) : null}
                </div>
            ))}
        </div>
    );
}

function WaitersReport({
    data,
    t,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["waiters"]>;
    t: TReports;
    basePath: string;
}) {
    return (
        <>
            <StatGrid
                items={[
                    {
                        label: t("waiters.cardSales"),
                        value: formatEtb(Number(data.totalNetSales)),
                        accent: true,
                    },
                    {
                        label: t("waiters.cardOrders"),
                        value: String(data.totalOrders),
                    },
                    {
                        label: t("waiters.cardHours"),
                        value: `${data.totalHoursWorked}h`,
                    },
                    {
                        label: t("waiters.cardUndropped"),
                        value: formatEtb(Number(data.totalUndroppedCash)),
                    },
                ]}
            />
            <div className="grid gap-3 lg:grid-cols-5">
                <div className="lg:col-span-3">
                    <WaiterSalesBarChart
                        rows={data.rows}
                        title={t("charts.waiterSales")}
                        subtitle={t("charts.waiterSalesDesc")}
                        empty={t("empty")}
                        salesLabel={t("waiters.cardSales")}
                    />
                </div>
                <div className="overflow-hidden rounded-2xl border border-hairline bg-card lg:col-span-2">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                        <p className="text-[13px] font-medium">
                            {t("waiters.tableTitle")}
                        </p>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 rounded-full text-[12px]"
                            asChild
                        >
                            <Link href={`${basePath}/waiters`}>
                                {t("openBoard")}
                                <ChevronRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                    {data.rows.length === 0 ? (
                        <p className="px-4 py-10 text-center text-[13px] text-slate-gray">
                            {t("empty")}
                        </p>
                    ) : (
                        <div className="max-h-[280px] divide-y divide-hairline overflow-y-auto">
                            {data.rows.map(row => (
                                <Link
                                    key={row.waiterMembershipId}
                                    href={`${basePath}/waiters/${row.waiterMembershipId}`}
                                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/30"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand">
                                            {row.waiterName
                                                .charAt(0)
                                                .toUpperCase()}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-foreground">
                                                {row.waiterName}
                                            </p>
                                            <p className="text-[12px] text-slate-gray">
                                                {row.ordersCreatedCount}{" "}
                                                {t("waiters.orders")} ·{" "}
                                                {row.hoursWorked}h
                                            </p>
                                        </div>
                                    </div>
                                    <p className="shrink-0 font-semibold tabular-nums text-brand">
                                        {formatEtb(
                                            Number(row.netAttributedSales),
                                        )}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

function CancelsReport({
    data,
    t,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["cancels"]>;
    t: TReports;
    basePath: string;
}) {
    return (
        <>
            <StatGrid
                items={[
                    {
                        label: t("cancels.cardCancelled"),
                        value: String(data.cancelledItemsCount),
                        hint: formatEtb(Number(data.cancelledItemsValue)),
                        accent: true,
                    },
                    {
                        label: t("cancels.cardApproved"),
                        value: String(data.approvedCount),
                        hint: `${data.approveRate}%`,
                    },
                    {
                        label: t("cancels.cardRejected"),
                        value: String(data.rejectedCount),
                        hint: `${data.rejectRate}%`,
                    },
                    {
                        label: t("cancels.cardPending"),
                        value: String(data.pendingCount),
                    },
                ]}
            />
            <div className="grid gap-3 lg:grid-cols-2">
                <ApprovalDecisionDonut
                    approved={data.approvedCount}
                    rejected={data.rejectedCount}
                    pending={data.pendingCount}
                    title={t("charts.decisions")}
                    subtitle={t("charts.decisionsDesc")}
                    empty={t("empty")}
                    labels={{
                        approved: t("cancels.cardApproved"),
                        rejected: t("cancels.cardRejected"),
                        pending: t("cancels.cardPending"),
                    }}
                />
                <CancelledItemsBarChart
                    items={data.topCancelledItems}
                    title={t("charts.topCancelled")}
                    subtitle={t("charts.topCancelledDesc")}
                    empty={t("empty")}
                    countLabel={t("cancels.count")}
                />
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
                <section className="rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-[13px] font-medium">
                            {t("cancels.byType")}
                        </h3>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 rounded-full text-[12px]"
                            asChild
                        >
                            <Link href={`${basePath}/approvals`}>
                                {t("openApprovals")}
                                <ChevronRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                    <div className="mt-3 space-y-2">
                        {data.byType.map(row => (
                            <div
                                key={row.type}
                                className="flex items-center justify-between rounded-xl border border-hairline px-3 py-2.5"
                            >
                                <div className="flex items-center gap-2">
                                    {row.type === "CANCELLATION" ? (
                                        <Ban className="size-3.5 text-destructive" />
                                    ) : (
                                        <Replace className="size-3.5 text-amber-600" />
                                    )}
                                    <span className="text-[13px] font-medium">
                                        {row.type === "CANCELLATION"
                                            ? t("cancels.cancellation")
                                            : t("cancels.change")}
                                    </span>
                                </div>
                                <div className="flex gap-2 text-[11px]">
                                    <Badge
                                        variant="success"
                                        className="rounded-full"
                                    >
                                        {row.approved}
                                    </Badge>
                                    <Badge
                                        variant="danger"
                                        className="rounded-full"
                                    >
                                        {row.rejected}
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
                <section className="rounded-2xl border border-hairline bg-card p-4">
                    <h3 className="text-[13px] font-medium">
                        {t("cancels.topItems")}
                    </h3>
                    {data.topCancelledItems.length === 0 ? (
                        <p className="mt-8 text-center text-[13px] text-slate-gray">
                            {t("empty")}
                        </p>
                    ) : (
                        <ul className="mt-3 space-y-2">
                            {data.topCancelledItems.map(item => (
                                <li
                                    key={item.itemName}
                                    className="flex items-center justify-between gap-3 text-[13px]"
                                >
                                    <span className="truncate font-medium">
                                        {item.itemName}
                                    </span>
                                    <span className="shrink-0 text-slate-gray">
                                        ×{item.count} ·{" "}
                                        {formatEtb(Number(item.value))}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

function InventoryReport({
    data,
    t,
    period,
    from,
    to,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["inventory"]>;
    t: TReports;
    period?: ReportsPeriod;
    from?: string;
    to?: string;
    basePath: string;
}) {
    return (
        <>
            <StatGrid
                items={[
                    {
                        label: t("inventory.cardStock"),
                        value: formatEtb(Number(data.totalStockValue)),
                        hint: t("inventory.skus", { count: data.skuCount }),
                        accent: true,
                    },
                    {
                        label: t("inventory.cardWaste"),
                        value: formatEtb(Number(data.wasteValue)),
                        hint: t("inventory.wasteQty", { qty: data.wasteQty }),
                    },
                    {
                        label: t("inventory.cardReceive"),
                        value: formatEtb(Number(data.receiveValue)),
                    },
                    {
                        label: t("inventory.cardLow"),
                        value: String(data.lowStockCount),
                    },
                ]}
            />
            <div className="grid gap-3 lg:grid-cols-2">
                <InventoryMixDonut
                    stockValue={Number(data.totalStockValue)}
                    wasteValue={Number(data.wasteValue)}
                    receiveValue={Number(data.receiveValue)}
                    title={t("charts.inventoryMix")}
                    subtitle={t("charts.inventoryMixDesc")}
                    empty={t("empty")}
                    labels={{
                        stock: t("inventory.cardStock"),
                        waste: t("inventory.cardWaste"),
                        receive: t("inventory.cardReceive"),
                    }}
                />
                <InventoryWasteBarChart
                    items={data.topWaste}
                    title={t("charts.wasteValue")}
                    subtitle={t("charts.wasteValueDesc")}
                    empty={t("inventory.noWaste")}
                    valueLabel={t("inventory.cardWaste")}
                />
            </div>
            <section className="rounded-2xl border border-hairline bg-card p-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-medium">
                        {t("inventory.topWaste")}
                    </h3>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-full text-[12px]"
                        asChild
                    >
                        <Link href={`${basePath}/inventory`}>
                            {t("openInventory")}
                            <ChevronRight className="size-3.5" />
                        </Link>
                    </Button>
                </div>
                {data.topWaste.length === 0 ? (
                    <p className="mt-8 text-center text-[13px] text-slate-gray">
                        {t("inventory.noWaste")}
                    </p>
                ) : (
                    <ul className="mt-3 divide-y divide-hairline">
                        {data.topWaste.map(item => (
                            <li
                                key={item.ingredientId}
                                className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                            >
                                <div>
                                    <p className="font-medium">{item.name}</p>
                                    <p className="text-[11px] text-slate-gray">
                                        {item.qty} {item.unit}
                                    </p>
                                </div>
                                <p className="font-semibold tabular-nums">
                                    {formatEtb(Number(item.value))}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* Ingredient stock drill-down table */}
            <section className="rounded-2xl border border-hairline bg-card p-4">
                <IngredientStockPanel
                    audience="manager"
                    period={
                        period === "day" ||
                        period === "week" ||
                        period === "month"
                            ? period
                            : undefined
                    }
                    {...(from && to ? { from, to } : {})}
                    detailBasePath={`${basePath}/reports/inventory`}
                />
            </section>
        </>
    );
}

function CashReport({
    data,
    period,
    from,
    to,
}: {
    data: NonNullable<ManagerReportsData["cash"]>;
    period?: ReportsPeriod;
    from?: string;
    to?: string;
}) {
    const [selectedChannel, setSelectedChannel] = useState<string>("all");
    const [selectedWaiterId, setSelectedWaiterId] = useState<string>("");
    const [onlyExtra, setOnlyExtra] = useState<boolean>(false);
    const [search, setSearch] = useState<string>("");
    const [page, setPage] = useState<number>(1);

    const { data: detailsRes, isFetching: loadingDetails } =
        usePaymentDetailsQuery({
            period,
            from,
            to,
            channel: selectedChannel,
            waiterId: selectedWaiterId || undefined,
            onlyExtra,
            search: search.trim() || undefined,
            page,
            limit: 15,
        });

    const details = detailsRes?.data;

    return (
        <>
            {data.collectionsByChannel?.length ? (
                <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[13px] font-medium text-slate-gray">
                            Collections by Channel (click a card to view waiters
                            &amp; details)
                        </h3>
                        {selectedChannel !== "all" ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedChannel("all");
                                    setPage(1);
                                }}
                                className="rounded-full border border-hairline bg-card px-3 py-1 text-[12px] font-medium text-foreground hover:bg-secondary/60"
                            >
                                Show all channels
                            </button>
                        ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {data.collectionsByChannel.map(ch => {
                            const active = selectedChannel === ch.channel;
                            return (
                                <button
                                    key={ch.channel}
                                    type="button"
                                    onClick={() => {
                                        setSelectedChannel(prev =>
                                            prev === ch.channel
                                                ? "all"
                                                : ch.channel,
                                        );
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-2xl border p-4 text-left transition-all",
                                        active
                                            ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                                            : "border-hairline bg-card hover:border-foreground/25 hover:bg-secondary/30",
                                    )}
                                >
                                    <p className="text-[10px] font-normal uppercase tracking-wider text-slate-gray sm:text-[11px] sm:font-medium">
                                        {ch.label}
                                    </p>
                                    <p
                                        className={cn(
                                            "mt-0.5 text-[15px] font-normal tabular-nums sm:mt-1 sm:text-[20px] sm:font-semibold",
                                            active || ch.channel === "cash"
                                                ? "text-[#e85d04]"
                                                : "text-foreground",
                                        )}
                                    >
                                        {formatEtb(Number(ch.amount))}
                                    </p>
                                    <p className="mt-0.5 text-[10px] font-normal text-slate-gray sm:mt-1 sm:text-[12px]">
                                        {ch.count} payment
                                        {ch.count === 1 ? "" : "s"}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </section>
            ) : null}

            <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="flex flex-col gap-3 border-b border-hairline px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="text-[12px] font-normal sm:text-[14px] sm:font-medium">
                            {selectedChannel === "all"
                                ? "All Payment Details"
                                : `${
                                      data.collectionsByChannel?.find(
                                          c => c.channel === selectedChannel,
                                      )?.label ?? selectedChannel.toUpperCase()
                                  } — Waiters & Transactions`}
                        </h3>
                        {details ? (
                            <p className="text-[11px] font-normal text-slate-gray sm:text-[12px]">
                                {details.totalCount} payment
                                {details.totalCount === 1 ? "" : "s"} · Total{" "}
                                <span className="font-normal text-foreground sm:font-medium">
                                    {formatEtb(Number(details.totalAmount))}
                                </span>
                                {Number(details.totalExtraGap ?? 0) > 0 ? (
                                    <>
                                        {" · Extra / Gap "}
                                        <span className="font-semibold text-[#e85d04]">
                                            +
                                            {formatEtb(
                                                Number(details.totalExtraGap),
                                            )}
                                        </span>
                                    </>
                                ) : null}
                            </p>
                        ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={selectedWaiterId}
                            onChange={e => {
                                setSelectedWaiterId(e.target.value);
                                setPage(1);
                            }}
                            className="h-9 rounded-lg border border-hairline bg-background px-2.5 text-[12.5px] outline-none focus:border-primary"
                            aria-label="Filter by waiter"
                        >
                            <option value="">All Waiters</option>
                            {(details?.waiterSummary ?? []).map(w => (
                                <option
                                    key={w.waiterMembershipId}
                                    value={w.waiterMembershipId}
                                >
                                    {w.waiterName}
                                    {Number(w.extraGap ?? 0) > 0
                                        ? ` (+${formatEtb(Number(w.extraGap))} extra)`
                                        : ""}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={() => {
                                setOnlyExtra(v => !v);
                                setPage(1);
                            }}
                            className={cn(
                                "h-9 rounded-lg border px-3 text-[12px] font-medium transition-colors cursor-pointer",
                                onlyExtra
                                    ? "border-[#e85d04] bg-[#e85d04]/10 text-[#e85d04]"
                                    : "border-hairline bg-background text-slate-gray hover:text-foreground",
                            )}
                        >
                            With Extra Only
                        </button>
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-gray" />
                            <input
                                type="text"
                                value={search}
                                onChange={e => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search waiter, bill #, table, ref..."
                                className="h-9 w-full rounded-lg border border-hairline bg-background pl-9 pr-3 text-[13px] outline-none focus:border-primary"
                            />
                        </div>
                    </div>
                </div>

                <div className="border-b border-hairline bg-secondary/20 px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { channel: "all", label: "All Channels" },
                            ...(data.collectionsByChannel ?? []).map(c => ({
                                channel: c.channel,
                                label: c.label,
                            })),
                        ].map(opt => {
                            const active = selectedChannel === opt.channel;
                            return (
                                <button
                                    key={opt.channel}
                                    type="button"
                                    onClick={() => {
                                        setSelectedChannel(opt.channel);
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                                        active
                                            ? "border-foreground bg-foreground text-background"
                                            : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {selectedChannel !== "all" && details?.waiterSummary?.length ? (
                    <div className="border-b border-hairline bg-secondary/10 px-4 py-2.5">
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            Waiters Using{" "}
                            {data.collectionsByChannel?.find(
                                c => c.channel === selectedChannel,
                            )?.label ?? selectedChannel.toUpperCase()}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {details.waiterSummary.map(w => (
                                <button
                                    key={w.waiterMembershipId}
                                    type="button"
                                    onClick={() => {
                                        setSearch(prev =>
                                            prev === w.waiterName
                                                ? ""
                                                : w.waiterName,
                                        );
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-xl border px-3 py-1 text-[12px] transition-colors",
                                        search === w.waiterName
                                            ? "border-primary bg-primary/10 text-foreground"
                                            : "border-hairline bg-card hover:bg-secondary/50",
                                    )}
                                >
                                    <span className="font-medium">
                                        {w.waiterName}
                                    </span>
                                    <span className="text-slate-gray">
                                        {w.paymentCount}×
                                    </span>
                                    <span className="font-semibold text-[#e85d04]">
                                        {formatEtb(Number(w.totalAmount))}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}

                {loadingDetails && !details ? (
                    <div className="flex items-center justify-center py-10 text-[13px] text-slate-gray">
                        Loading payments...
                    </div>
                ) : !details?.items?.length ? (
                    <p className="px-4 py-8 text-center text-[11px] font-normal text-slate-gray sm:py-10 sm:text-[13px]">
                        No payments match this filter.
                    </p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[13px]">
                                <thead className="border-b border-hairline bg-secondary/30 text-[11px] uppercase tracking-wider text-slate-gray">
                                    <tr>
                                        <th className="px-4 py-2.5">Time</th>
                                        <th className="px-4 py-2.5">Waiter</th>
                                        <th className="px-4 py-2.5">Table</th>
                                        <th className="px-4 py-2.5">Bill #</th>
                                        <th className="px-4 py-2.5">Channel</th>
                                        <th className="px-4 py-2.5">
                                            Reference
                                        </th>
                                        <th className="px-4 py-2.5 text-right">
                                            Bill Paid
                                        </th>
                                        <th className="px-4 py-2.5 text-right">
                                            Bank Received
                                        </th>
                                        <th className="px-4 py-2.5 text-right">
                                            Extra / Gap
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {details.items.map(item => {
                                        const gap = Number(item.extraGap ?? 0);
                                        return (
                                            <tr
                                                key={item.id}
                                                className="hover:bg-secondary/20"
                                            >
                                                <td className="whitespace-nowrap px-4 py-2.5 text-[12px] text-slate-gray">
                                                    {new Date(
                                                        item.paidAt,
                                                    ).toLocaleString()}
                                                </td>
                                                <td className="px-4 py-2.5 font-medium">
                                                    {item.waiterName}
                                                </td>
                                                <td className="px-4 py-2.5 text-slate-gray">
                                                    {item.tableName}
                                                </td>
                                                <td className="px-4 py-2.5 font-mono text-[12px]">
                                                    {item.billNumber}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <Badge variant="outline">
                                                        {item.channelLabel}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-2.5 font-mono text-[12px] text-slate-gray">
                                                    {item.reference || "—"}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                                                    {formatEtb(
                                                        Number(item.amount),
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-slate-gray">
                                                    {item.verifiedAmount != null
                                                        ? formatEtb(
                                                              Number(
                                                                  item.verifiedAmount,
                                                              ),
                                                          )
                                                        : "—"}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                                                    {gap > 0 ? (
                                                        <span className="text-[#e85d04]">
                                                            +{formatEtb(gap)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-gray">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex items-center justify-between border-t border-hairline px-4 py-2.5 text-[12px] text-slate-gray">
                            <span>
                                Page {details.pagination.page} of{" "}
                                {details.pagination.totalPages} (
                                {details.pagination.total} total)
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        details.pagination.page <= 1 ||
                                        loadingDetails
                                    }
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        details.pagination.page >=
                                            details.pagination.totalPages ||
                                        loadingDetails
                                    }
                                    onClick={() => setPage(p => p + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </>
    );
}

function CashCustodyReport({
    data,
    t,
    from,
    to,
}: {
    data: NonNullable<ManagerReportsData["cash"]>;
    t: TReports;
    from?: string;
    to?: string;
}) {
    return (
        <>
            <StatGrid
                items={[
                    {
                        label: t("cash.cardDropped"),
                        value: formatEtb(Number(data.cashDropped)),
                        hint: t("cash.drops", { count: data.dropCount }),
                        accent: true,
                    },
                    {
                        label: t("cash.cardReceived"),
                        value: formatEtb(Number(data.cashReceived)),
                    },
                    {
                        label: t("cash.cardUndropped"),
                        value: formatEtb(Number(data.undroppedCashTotal)),
                    },
                    {
                        label: t("cash.cardVariance"),
                        value: formatEtb(Number(data.varianceTotal)),
                        hint:
                            Number(data.pendingDropAmount) > 0
                                ? t("cash.pending", {
                                      amount: formatEtb(
                                          Number(data.pendingDropAmount),
                                      ),
                                  })
                                : undefined,
                    },
                ]}
            />
            <CashByWaiterChart
                rows={data.byWaiter}
                title={t("charts.cashByWaiter")}
                subtitle={t("charts.cashByWaiterDesc")}
                empty={t("empty")}
                labels={{
                    dropped: t("cash.cardDropped"),
                    undropped: t("cash.cardUndropped"),
                }}
            />
            <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="border-b border-hairline px-4 py-3">
                    <h3 className="text-[13px] font-medium">
                        {t("cash.byWaiter")}
                    </h3>
                </div>
                {data.byWaiter.length === 0 ? (
                    <p className="px-4 py-10 text-center text-[13px] text-slate-gray">
                        {t("empty")}
                    </p>
                ) : (
                    <div className="divide-y divide-hairline">
                        {data.byWaiter.map(row => (
                            <div
                                key={row.waiterMembershipId}
                                className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                            >
                                <div>
                                    <p className="font-medium">
                                        {row.waiterName}
                                    </p>
                                    <p className="text-[11px] text-slate-gray">
                                        {t("cash.collected")}{" "}
                                        {formatEtb(Number(row.collected))}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold tabular-nums">
                                        {formatEtb(Number(row.dropped))}
                                    </p>
                                    <p
                                        className={cn(
                                            "text-[11px]",
                                            Number(row.undropped) > 0
                                                ? "text-amber-700"
                                                : "text-slate-gray",
                                        )}
                                    >
                                        {t("cash.undropped")}{" "}
                                        {formatEtb(Number(row.undropped))}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
            <ButcheryCashHandoverPanel
                from={from}
                to={to}
                allowSubmit={false}
                hideWhenDisabled
            />
        </>
    );
}

function StationsReport({
    data,
    t,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["stations"]>;
    t: TReports;
    basePath: string;
}) {
    return (
        <>
            <StatGrid
                items={[
                    {
                        label: t("stations.cardAvgPrep"),
                        value: `${data.avgPrepMinutes}m`,
                        accent: true,
                    },
                    {
                        label: t("stations.cardTickets"),
                        value: String(data.ticketsCompleted),
                    },
                    {
                        label: t("stations.cardDelayed"),
                        value: String(data.delayedCount),
                        hint: `${data.delayedRate}%`,
                    },
                    {
                        label: t("stations.cardCannot"),
                        value: String(data.cannotPrepareCount),
                    },
                ]}
            />
            <StationPrepBarChart
                rows={data.rows}
                title={t("charts.stationPrep")}
                subtitle={t("charts.stationPrepDesc")}
                empty={t("empty")}
                labels={{
                    prep: t("stations.cardAvgPrep"),
                    delayed: t("charts.delayedPct"),
                }}
            />
            <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                    <p className="text-[13px] font-medium">
                        {t("stations.tableTitle")}
                    </p>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-full text-[12px]"
                        asChild
                    >
                        <Link href={`${basePath}/stations`}>
                            {t("openStations")}
                            <ChevronRight className="size-3.5" />
                        </Link>
                    </Button>
                </div>
                {data.rows.length === 0 ? (
                    <p className="px-4 py-10 text-center text-[13px] text-slate-gray">
                        {t("empty")}
                    </p>
                ) : (
                    <div className="divide-y divide-hairline">
                        {data.rows.map(row => (
                            <Link
                                key={row.stationId}
                                href={`${basePath}/stations/${row.stationId}`}
                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/30"
                            >
                                <div className="min-w-0">
                                    <p className="font-medium text-foreground">
                                        {row.stationName}
                                    </p>
                                    <p className="text-[12px] text-slate-gray">
                                        {row.ticketsCompleted}{" "}
                                        {t("stations.tickets")} ·{" "}
                                        {row.avgPrepMinutes}m{" "}
                                        {t("stations.avg")}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    {row.delayedCount > 0 ? (
                                        <Badge
                                            variant="warning"
                                            className="rounded-full"
                                        >
                                            <Clock3 className="mr-1 size-3" />
                                            {row.delayedRate}%
                                        </Badge>
                                    ) : (
                                        <Badge
                                            variant="success"
                                            className="rounded-full"
                                        >
                                            {t("stations.onTime")}
                                        </Badge>
                                    )}
                                    <ChevronRight className="size-3.5 text-slate-gray" />
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
