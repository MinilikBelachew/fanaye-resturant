"use client";

import {
    Banknote,
    CalendarRange,
    ChefHat,
    FileDown,
    RefreshCw,
    X,
} from "lucide-react";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import { Button } from "@/components/ui/button";
import type {
    ManagerReportsData,
    ReportsPeriod,
} from "@/context/services/managerReportsApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ReportTab, SECTIONS, TReports } from "./ReportStatGrid";

export function ManagerReportsHeaderBar({
    t,
    refreshLabel,
    report,
    periods,
    period,
    fromDate,
    toDate,
    isCustomRange,
    rangeLabel,
    datePickerOpen,
    setDatePickerOpen,
    activeFetching,
    onRefresh,
    visibleSections,
    section,
    chefEnabled,
    pendingButcheryCash,
    onUpdateUrl,
    onExportFbPdf,
    fbExportLabel,
}: {
    t: TReports;
    refreshLabel: string;
    report: ManagerReportsData | undefined;
    periods: Array<{ id: ReportsPeriod; label: string }>;
    period: ReportsPeriod;
    fromDate: string;
    toDate: string;
    isCustomRange: boolean;
    rangeLabel: string | null;
    datePickerOpen: boolean;
    setDatePickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
    activeFetching: boolean;
    onRefresh: () => void;
    visibleSections: typeof SECTIONS;
    section: ReportTab;
    chefEnabled: boolean;
    pendingButcheryCash: number;
    onUpdateUrl: (updates: {
        section?: ReportTab;
        period?: ReportsPeriod;
        from?: string;
        to?: string;
    }) => void;
    onExportFbPdf?: () => void;
    fbExportLabel?: string;
}) {
    return (
        <>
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
                                    onUpdateUrl({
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
                                <span>{rangeLabel ?? t("customRange")}</span>
                                {isCustomRange ? (
                                    <span
                                        role="button"
                                        tabIndex={0}
                                        aria-label={t("clearRange")}
                                        onClick={e => {
                                            e.stopPropagation();
                                            onUpdateUrl({ from: "", to: "" });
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
                                    applyLabel={t("applyRange")}
                                    onDismiss={() => setDatePickerOpen(false)}
                                    onApply={({ from, to }) => {
                                        onUpdateUrl({ from, to });
                                        setDatePickerOpen(false);
                                    }}
                                    onClear={() => {
                                        onUpdateUrl({ from: "", to: "" });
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
                        onClick={onRefresh}
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                activeFetching && "animate-spin",
                            )}
                        />
                        <span className="hidden sm:inline">{refreshLabel}</span>
                    </Button>

                    {section === "fb" && onExportFbPdf ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 rounded-xl px-2.5 text-[12px]"
                            onClick={onExportFbPdf}
                        >
                            <FileDown className="size-3.5 text-brand" />
                            <span>{fbExportLabel ?? "Export PDF"}</span>
                        </Button>
                    ) : null}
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
                            onClick={() => onUpdateUrl({ section: entry.id })}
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
                        onClick={() => onUpdateUrl({ section: "chefs" })}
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
                        <span>{t("chefsTab")}</span>
                    </button>
                ) : null}
            </div>

            {pendingButcheryCash > 0 && section !== "custody" && (
                <button
                    type="button"
                    onClick={() => onUpdateUrl({ section: "custody" })}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 px-4 py-2.5 text-left text-[12px] text-amber-950 transition-colors hover:bg-amber-50 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-100"
                >
                    <span className="inline-flex items-center gap-2 font-medium">
                        <Banknote className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                            {t("pendingButcheryHandover")}{" "}
                            <strong className="tabular-nums">
                                {formatEtb(pendingButcheryCash)}
                            </strong>{" "}
                            {t("waitingForConfirmation")}
                        </span>
                    </span>
                    <span className="shrink-0 font-semibold underline">
                        {t("reviewConfirm")}
                    </span>
                </button>
            )}
        </>
    );
}
