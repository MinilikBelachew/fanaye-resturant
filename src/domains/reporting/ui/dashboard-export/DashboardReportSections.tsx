"use client";

import type { ReactNode } from "react";
import type {
    DashboardExportDailyRow,
    DashboardExportData,
    DashboardExportOrderRow,
} from "@/context/services/managerDashboardApi";
import type { CalendarMode } from "@/lib/ethiopian-calendar";
import { cn } from "@/lib/utils";
import {
    formatExportCurrency,
    formatExportShortDate,
    formatOrderTimestamp,
} from "./dashboardExportHelpers";

export type DashboardExportTranslate = (
    key: string,
    vars?: Record<string, string | number>,
) => string;

function PageShell({
    report,
    subtitle,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
    pageRef,
    children,
}: {
    report: DashboardExportData;
    subtitle: string;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: DashboardExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
    pageRef?: (el: HTMLDivElement | null) => void;
    children: ReactNode;
}) {
    const dateRangeText =
        report.fromDate === report.toDate
            ? formatExportShortDate(report.fromDate, calendarMode, isAmharic)
            : `${formatExportShortDate(report.fromDate, calendarMode, isAmharic)} – ${formatExportShortDate(report.toDate, calendarMode, isAmharic)}`;

    return (
        <div
            ref={pageRef}
            className="dashboard-print-page flex h-[793px] w-[1122px] shrink-0 flex-col justify-between overflow-hidden rounded-lg border border-slate-300 bg-white px-7 py-5 text-slate-900 shadow-sm"
        >
            <div className="w-full min-w-0">
                <div className="mb-3 flex items-start justify-between border-b-2 border-slate-800 pb-2.5">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                            {(report.restaurantName || "R")
                                .slice(0, 2)
                                .toUpperCase()}
                        </div>
                        <div>
                            <div className="text-[17px] font-bold tracking-tight text-slate-900">
                                {report.restaurantName}
                            </div>
                            <div className="text-[12px] font-semibold text-amber-700">
                                {subtitle}
                            </div>
                        </div>
                    </div>

                    <div className="text-right text-[10.5px] leading-relaxed text-slate-600">
                        <div className="font-semibold text-slate-900">
                            {report.branchName} · {dateRangeText}
                        </div>
                        <div>
                            {t("periodTag")}:{" "}
                            <span className="font-medium text-slate-800">
                                {report.periodLabel}
                            </span>
                            {" · "}
                            {t("preparedBy")}:{" "}
                            <span className="font-medium text-slate-800">
                                {report.preparedBy}
                            </span>
                        </div>
                        {filterSummary ? (
                            <div className="text-[9.5px] text-amber-800">
                                {filterSummary}
                            </div>
                        ) : null}
                    </div>
                </div>

                {children}
            </div>

            <div className="mt-2 border-t border-slate-300 pt-2 text-[9.5px] text-slate-600">
                {showSignatures ? (
                    <div className="mb-1.5 flex items-center justify-between text-slate-800">
                        <span>{t("signPrepared")}: _____________________</span>
                        <span>{t("signChecked")}: _____________________</span>
                        <span>{t("signApproved")}: _____________________</span>
                    </div>
                ) : null}
                <div className="flex items-center justify-between text-[9px] text-slate-500">
                    <span>
                        {report.restaurantName} · {report.branchName}
                    </span>
                    <span>
                        {t("generatedAt")}:{" "}
                        {new Date(report.generatedAt).toLocaleString()}
                    </span>
                    <span className="font-semibold text-slate-700">
                        {t("pageOf", { current: pageNum, total: totalPages })}
                    </span>
                </div>
            </div>
        </div>
    );
}

function MetricTile({
    label,
    value,
    sub,
    tone,
}: {
    label: string;
    value: string;
    sub?: string;
    tone?: "positive" | "negative" | "warn";
}) {
    return (
        <div className="rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                {label}
            </div>
            <div
                className={cn(
                    "mt-0.5 text-[13px] font-bold tabular-nums",
                    tone === "positive"
                        ? "text-emerald-700"
                        : tone === "negative"
                          ? "text-rose-700"
                          : tone === "warn"
                            ? "text-amber-700"
                            : "text-slate-900",
                )}
            >
                {value}
            </div>
            {sub ? (
                <div className="mt-0.5 truncate text-[9px] text-slate-500">
                    {sub}
                </div>
            ) : null}
        </div>
    );
}

export function ExecutiveSummaryPage({
    report,
    audience,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
    pageRef,
}: {
    report: DashboardExportData;
    audience: "manager" | "owner";
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: DashboardExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
    pageRef?: (el: HTMLDivElement | null) => void;
}) {
    const c = report.currencyCode;
    const k = report.kpis;
    const f = report.finance;
    const title =
        audience === "owner" ? t("ownerReportTitle") : t("managerReportTitle");

    return (
        <PageShell
            report={report}
            subtitle={title}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
            pageRef={pageRef}
        >
            <div
                className="grid w-full grid-cols-4 gap-2"
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                    gap: "8px",
                }}
            >
                <MetricTile
                    label={t("kpiBilled")}
                    value={formatExportCurrency(k.billedRevenue, c)}
                    sub={`${k.ordersCount} ${t("ordersWord")} · ${k.coversCount} ${t("coversWord")}`}
                />
                <MetricTile
                    label={t("kpiCollections")}
                    value={formatExportCurrency(k.collections, c)}
                    sub={`${t("cashLabel")}: ${formatExportCurrency(k.cashCollected, c)}`}
                    tone="positive"
                />
                <MetricTile
                    label={t("kpiCollectionGap")}
                    value={formatExportCurrency(k.collectionGap, c)}
                    sub={`${t("cancelledWord")}: ${formatExportCurrency(k.cancelledAmount, c)}`}
                    tone={k.collectionGap > 0 ? "warn" : undefined}
                />
                <MetricTile
                    label={t("kpiAvgCheck")}
                    value={formatExportCurrency(k.avgCheck, c)}
                    sub={`${t("avgPrepWord")}: ${k.avgPrepMinutes} min`}
                />
                <MetricTile
                    label={t("kpiMaterialCost")}
                    value={formatExportCurrency(f.materialCost, c)}
                    sub={`${t("foodCostPct")}: ${f.foodCostPct}% · ${t("wasteWord")}: ${formatExportCurrency(f.wasteCost, c)}`}
                />
                <MetricTile
                    label={t("kpiPayrollAndExp")}
                    value={formatExportCurrency(
                        f.payrollCost + f.manualExpenses,
                        c,
                    )}
                    sub={`${t("payrollWord")}: ${formatExportCurrency(f.payrollCost, c)}`}
                />
                <MetricTile
                    label={t("kpiGrossProfit")}
                    value={formatExportCurrency(f.grossProfit, c)}
                    sub={`${t("marginWord")}: ${f.grossMarginPct}%`}
                    tone={f.grossProfit >= 0 ? "positive" : "negative"}
                />
                <MetricTile
                    label={t("kpiNetProfit")}
                    value={formatExportCurrency(f.netProfit, c)}
                    sub={`${t("marginWord")}: ${f.netMarginPct}%`}
                    tone={f.netProfit >= 0 ? "positive" : "negative"}
                />
            </div>

            <div
                className="mt-3.5 grid w-full grid-cols-2 gap-3.5"
                style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                    gap: "14px",
                }}
            >
                <div className="min-w-0 rounded-md border border-slate-200 p-3">
                    <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-800">
                        {t("pnlSectionTitle")}
                    </h4>
                    <table className="w-full text-[10px]">
                        <tbody className="divide-y divide-slate-200">
                            <PnlRow
                                label={t("pnlBilledSales")}
                                value={formatExportCurrency(k.billedRevenue, c)}
                            />
                            <PnlRow
                                label={t("pnlOtherIncome")}
                                value={formatExportCurrency(k.otherIncome, c)}
                            />
                            <PnlRow
                                label={t("pnlCogs")}
                                value={`-${formatExportCurrency(f.cogsCost, c)}`}
                            />
                            <PnlRow
                                label={t("pnlWaste")}
                                value={`-${formatExportCurrency(f.wasteCost, c)}`}
                            />
                            <PnlRow
                                label={`${t("kpiGrossProfit")} (${f.grossMarginPct}%)`}
                                value={formatExportCurrency(f.grossProfit, c)}
                                bold
                            />
                            <PnlRow
                                label={`${t("pnlPayroll")} (${f.payrollRunsCount})`}
                                value={`-${formatExportCurrency(f.payrollCost, c)}`}
                            />
                            <PnlRow
                                label={t("pnlManualExpenses")}
                                value={`-${formatExportCurrency(f.manualExpenses, c)}`}
                            />
                            <PnlRow
                                label={`${t("kpiNetProfit")} (${f.netMarginPct}%)`}
                                value={formatExportCurrency(f.netProfit, c)}
                                bold
                                highlight
                            />
                        </tbody>
                    </table>

                    <div
                        className="mt-2.5 grid w-full grid-cols-3 gap-2 rounded bg-slate-50 px-2.5 py-2 text-[9.5px]"
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                            gap: "8px",
                        }}
                    >
                        <div className="min-w-0">
                            <div className="text-[8.5px] uppercase tracking-wide text-slate-500">
                                {t("stockOnHand")}
                            </div>
                            <div className="mt-0.5 truncate font-bold tabular-nums text-slate-800">
                                {formatExportCurrency(f.stockOnHandValue, c)}
                            </div>
                        </div>
                        <div className="min-w-0">
                            <div className="text-[8.5px] uppercase tracking-wide text-slate-500">
                                {t("purchasesWord")}
                            </div>
                            <div className="mt-0.5 truncate font-bold tabular-nums text-slate-800">
                                {formatExportCurrency(f.purchasesCost, c)}
                            </div>
                        </div>
                        <div className="min-w-0">
                            <div className="text-[8.5px] uppercase tracking-wide text-slate-500">
                                {t("lowStockWord")}
                            </div>
                            <div className="mt-0.5 font-bold tabular-nums text-amber-700">
                                {f.lowStockCount}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex min-w-0 flex-col gap-3">
                    <div className="rounded-md border border-slate-200 p-3">
                        <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-800">
                            {t("channelsSectionTitle")}
                        </h4>
                        <table className="w-full text-[10px]">
                            <thead>
                                <tr className="border-b border-slate-300 text-left text-[9px] uppercase text-slate-500">
                                    <th className="py-1">{t("colChannel")}</th>
                                    <th className="py-1 text-right">
                                        {t("colShare")}
                                    </th>
                                    <th className="py-1 text-right">
                                        {t("colAmount")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {report.channels.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={3}
                                            className="py-3 text-center text-slate-400"
                                        >
                                            {t("noData")}
                                        </td>
                                    </tr>
                                ) : (
                                    report.channels.slice(0, 6).map(ch => (
                                        <tr key={ch.name}>
                                            <td className="py-1 font-medium">
                                                {ch.name}
                                            </td>
                                            <td className="py-1 text-right tabular-nums text-slate-600">
                                                {ch.sharePct}%
                                            </td>
                                            <td className="py-1 text-right font-semibold tabular-nums">
                                                {formatExportCurrency(
                                                    ch.amount,
                                                    c,
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="rounded-md border border-slate-200 p-3">
                        <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-800">
                            {t("expensesSectionTitle")}
                        </h4>
                        <table className="w-full text-[10px]">
                            <thead>
                                <tr className="border-b border-slate-300 text-left text-[9px] uppercase text-slate-500">
                                    <th className="py-1">{t("colCategory")}</th>
                                    <th className="py-1 text-right">
                                        {t("colShare")}
                                    </th>
                                    <th className="py-1 text-right">
                                        {t("colAmount")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {f.expensesByCategory.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={3}
                                            className="py-3 text-center text-slate-400"
                                        >
                                            {t("noManualExpenses")}
                                        </td>
                                    </tr>
                                ) : (
                                    f.expensesByCategory
                                        .slice(0, 6)
                                        .map(cat => (
                                            <tr key={cat.name}>
                                                <td className="py-1 font-medium">
                                                    {cat.name}
                                                </td>
                                                <td className="py-1 text-right tabular-nums text-slate-600">
                                                    {cat.sharePct}%
                                                </td>
                                                <td className="py-1 text-right font-semibold tabular-nums">
                                                    {formatExportCurrency(
                                                        cat.amount,
                                                        c,
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </PageShell>
    );
}

function PnlRow({
    label,
    value,
    bold,
    highlight,
}: {
    label: string;
    value: string;
    bold?: boolean;
    highlight?: boolean;
}) {
    return (
        <tr className={highlight ? "bg-slate-100/80" : undefined}>
            <td className={cn("py-1.5", bold && "font-bold text-slate-900")}>
                {label}
            </td>
            <td
                className={cn(
                    "py-1.5 text-right tabular-nums",
                    bold ? "font-bold text-slate-900" : "text-slate-700",
                )}
            >
                {value}
            </td>
        </tr>
    );
}

export function OperationsBreakdownPage({
    report,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
    pageRef,
}: {
    report: DashboardExportData;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: DashboardExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
    pageRef?: (el: HTMLDivElement | null) => void;
}) {
    const c = report.currencyCode;

    return (
        <PageShell
            report={report}
            subtitle={t("operationsPageTitle")}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
            pageRef={pageRef}
        >
            <div className="space-y-3">
                {report.branchBreakdown.length > 1 || report.scope === "all" ? (
                    <div className="rounded-md border border-slate-200 p-2.5">
                        <h4 className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-800">
                            {t("branchComparisonTitle")}
                        </h4>
                        <table className="w-full text-[9.5px]">
                            <thead>
                                <tr className="border-b border-slate-300 bg-slate-50 text-left text-[9px] uppercase text-slate-600">
                                    <th className="px-2 py-1">
                                        {t("colBranch")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("ordersWord")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("kpiBilled")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("kpiCollections")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("kpiMaterialCost")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("payrollWord")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("pnlManualExpenses")}
                                    </th>
                                    <th className="px-2 py-1 text-right">
                                        {t("kpiNetProfit")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {report.branchBreakdown.slice(0, 8).map(b => (
                                    <tr key={b.branchId}>
                                        <td className="px-2 py-1 font-semibold">
                                            {b.branchName}
                                        </td>
                                        <td className="px-2 py-1 text-right tabular-nums">
                                            {b.ordersCount}
                                        </td>
                                        <td className="px-2 py-1 text-right tabular-nums">
                                            {formatExportCurrency(
                                                b.billedRevenue,
                                                c,
                                            )}
                                        </td>
                                        <td className="px-2 py-1 text-right tabular-nums text-emerald-700">
                                            {formatExportCurrency(
                                                b.collections,
                                                c,
                                            )}
                                        </td>
                                        <td className="px-2 py-1 text-right tabular-nums">
                                            {formatExportCurrency(
                                                b.materialCost,
                                                c,
                                            )}
                                        </td>
                                        <td className="px-2 py-1 text-right tabular-nums">
                                            {formatExportCurrency(
                                                b.payrollCost,
                                                c,
                                            )}
                                        </td>
                                        <td className="px-2 py-1 text-right tabular-nums">
                                            {formatExportCurrency(
                                                b.manualExpenses,
                                                c,
                                            )}
                                        </td>
                                        <td className="px-2 py-1 text-right font-bold tabular-nums">
                                            {formatExportCurrency(
                                                b.netProfit,
                                                c,
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : null}

                <div
                    className="grid w-full gap-3"
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 7fr) minmax(0, 5fr)",
                        gap: "12px",
                    }}
                >
                    <div className="min-w-0 rounded-md border border-slate-200 p-2.5">
                        <h4 className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-800">
                            {t("waiterSummaryTitle")}
                        </h4>
                        <table className="w-full text-[9.5px]">
                            <thead>
                                <tr className="border-b border-slate-300 bg-slate-50 text-left text-[9px] uppercase text-slate-600">
                                    <th className="px-1.5 py-1">
                                        {t("colWaiter")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("ordersWord")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("netSalesWord")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("cashLabel")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("droppedLabel")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("undroppedLabel")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {report.waiterSummary.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-4 text-center text-slate-400"
                                        >
                                            {t("noData")}
                                        </td>
                                    </tr>
                                ) : (
                                    report.waiterSummary.slice(0, 12).map(w => (
                                        <tr key={w.waiterId}>
                                            <td className="truncate px-1.5 py-1 font-semibold">
                                                {w.waiterName}
                                            </td>
                                            <td className="px-1.5 py-1 text-right tabular-nums">
                                                {w.ordersCount}
                                            </td>
                                            <td className="px-1.5 py-1 text-right font-semibold tabular-nums">
                                                {formatExportCurrency(
                                                    w.netSales,
                                                    c,
                                                )}
                                            </td>
                                            <td className="px-1.5 py-1 text-right tabular-nums">
                                                {formatExportCurrency(
                                                    w.cashCollected,
                                                    c,
                                                )}
                                            </td>
                                            <td className="px-1.5 py-1 text-right tabular-nums text-emerald-700">
                                                {formatExportCurrency(
                                                    w.cashDropped,
                                                    c,
                                                )}
                                            </td>
                                            <td className="px-1.5 py-1 text-right tabular-nums text-amber-700">
                                                {formatExportCurrency(
                                                    w.undroppedCash,
                                                    c,
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex min-w-0 flex-col gap-3">
                        <div className="rounded-md border border-slate-200 p-2.5">
                            <h4 className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-800">
                                {t("topDishesTitle")}
                            </h4>
                            <table className="w-full text-[9.5px]">
                                <thead>
                                    <tr className="border-b border-slate-300 bg-slate-50 text-left text-[9px] uppercase text-slate-600">
                                        <th className="px-1.5 py-1">
                                            {t("colDish")}
                                        </th>
                                        <th className="px-1.5 py-1 text-right">
                                            {t("ordersWord")}
                                        </th>
                                        <th className="px-1.5 py-1 text-right">
                                            {t("colAmount")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {report.topDishes.slice(0, 7).map(d => (
                                        <tr key={d.name}>
                                            <td className="truncate px-1.5 py-1 font-medium">
                                                {d.name}
                                            </td>
                                            <td className="px-1.5 py-1 text-right tabular-nums">
                                                {d.orders}
                                            </td>
                                            <td className="px-1.5 py-1 text-right font-semibold tabular-nums">
                                                {formatExportCurrency(
                                                    d.revenue,
                                                    c,
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="rounded-md border border-slate-200 p-2.5">
                            <h4 className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-800">
                                {t("stationsTitle")}
                            </h4>
                            <table className="w-full text-[9.5px]">
                                <thead>
                                    <tr className="border-b border-slate-300 bg-slate-50 text-left text-[9px] uppercase text-slate-600">
                                        <th className="px-1.5 py-1">
                                            {t("colStation")}
                                        </th>
                                        <th className="px-1.5 py-1 text-right">
                                            {t("servedWord")}
                                        </th>
                                        <th className="px-1.5 py-1 text-right">
                                            {t("cancelledWord")}
                                        </th>
                                        <th className="px-1.5 py-1 text-right">
                                            {t("backlogWord")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {report.stationThroughput
                                        .slice(0, 5)
                                        .map(st => (
                                            <tr key={st.station}>
                                                <td className="px-1.5 py-1 font-medium">
                                                    {st.station}
                                                </td>
                                                <td className="px-1.5 py-1 text-right tabular-nums text-emerald-700">
                                                    {st.served}
                                                </td>
                                                <td className="px-1.5 py-1 text-right tabular-nums text-rose-700">
                                                    {st.cancelled}
                                                </td>
                                                <td className="px-1.5 py-1 text-right tabular-nums">
                                                    {st.queued +
                                                        st.inPrep +
                                                        st.ready}
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </PageShell>
    );
}

export function DailyBreakdownPage({
    report,
    rows,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
    pageRef,
}: {
    report: DashboardExportData;
    rows: DashboardExportDailyRow[];
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: DashboardExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
    pageRef?: (el: HTMLDivElement | null) => void;
}) {
    const c = report.currencyCode;

    return (
        <PageShell
            report={report}
            subtitle={t("dailyBreakdownTitle")}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
            pageRef={pageRef}
        >
            <table className="w-full table-fixed border-collapse border border-slate-300 text-[10px]">
                <thead>
                    <tr className="bg-slate-100 text-left text-[9.5px] font-bold uppercase text-slate-700">
                        <th className="w-[160px] border border-slate-300 px-2.5 py-1.5">
                            {t("colDate")}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                            {t("ordersWord")}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                            {t("itemsWord")}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                            {t("grossWord")}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                            {t("cancelledWord")}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                            {t("netSalesWord")}
                        </th>
                        <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                            {t("kpiCollections")}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr key={row.date}>
                            <td className="border border-slate-200 px-2.5 py-1 font-medium">
                                {formatExportShortDate(
                                    row.date,
                                    calendarMode,
                                    isAmharic,
                                )}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-1 text-right tabular-nums">
                                {row.ordersCount}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-1 text-right tabular-nums">
                                {row.itemsCount}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-1 text-right tabular-nums">
                                {formatExportCurrency(row.grossSales, c)}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-1 text-right tabular-nums text-rose-700">
                                {formatExportCurrency(row.cancelledAmount, c)}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-1 text-right font-semibold tabular-nums">
                                {formatExportCurrency(row.netSales, c)}
                            </td>
                            <td className="border border-slate-200 px-2.5 py-1 text-right font-semibold tabular-nums text-emerald-700">
                                {formatExportCurrency(row.collections, c)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </PageShell>
    );
}

export function OrdersDetailPage({
    report,
    rows,
    startOffset,
    isLastOrdersPage,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    pageRef,
}: {
    report: DashboardExportData;
    rows: DashboardExportOrderRow[];
    startOffset: number;
    isLastOrdersPage: boolean;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: DashboardExportTranslate;
    filterSummary?: string | null;
    pageRef?: (el: HTMLDivElement | null) => void;
}) {
    const c = report.currencyCode;
    const showBranch =
        report.scope === "all" && report.filterOptions.branches.length > 1;
    const sum = report.ordersSummary;

    return (
        <PageShell
            report={report}
            subtitle={`${t("ordersLogTitle")} (${report.totalMatchingOrders})`}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={isLastOrdersPage}
            pageRef={pageRef}
        >
            <table className="w-full table-fixed border-collapse border border-slate-300 text-[9.5px]">
                <thead>
                    <tr className="bg-slate-100 text-left text-[8.5px] font-bold uppercase text-slate-700">
                        <th className="w-[30px] border border-slate-300 px-1 py-1 text-center">
                            #
                        </th>
                        <th className="w-[84px] border border-slate-300 px-1.5 py-1">
                            {t("colTime")}
                        </th>
                        {showBranch ? (
                            <th className="w-[84px] border border-slate-300 px-1.5 py-1">
                                {t("colBranch")}
                            </th>
                        ) : null}
                        <th className="w-[126px] border border-slate-300 px-1.5 py-1">
                            {t("colSourceBill")}
                        </th>
                        <th className="w-[96px] border border-slate-300 px-1.5 py-1">
                            {t("colWaiter")}
                        </th>
                        <th className="border border-slate-300 px-1.5 py-1">
                            {t("colItems")}
                        </th>
                        <th className="w-[74px] border border-slate-300 px-1.5 py-1 text-right">
                            {t("grossWord")}
                        </th>
                        <th className="w-[62px] border border-slate-300 px-1.5 py-1 text-right">
                            {t("cancelShort")}
                        </th>
                        <th className="w-[78px] border border-slate-300 px-1.5 py-1 text-right">
                            {t("netWord")}
                        </th>
                        <th className="w-[106px] border border-slate-300 px-1.5 py-1 text-right">
                            {t("colPaymentStatus")}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={showBranch ? 10 : 9}
                                className="border border-slate-200 py-8 text-center text-slate-400"
                            >
                                {t("noOrdersMatchingFilter")}
                            </td>
                        </tr>
                    ) : (
                        rows.map((ord, idx) => (
                            <tr
                                key={ord.id}
                                className={
                                    idx % 2 === 1 ? "bg-slate-50/50" : ""
                                }
                            >
                                <td className="h-[24px] border border-slate-200 px-1 text-center tabular-nums text-slate-500">
                                    {startOffset + idx + 1}
                                </td>
                                <td className="h-[24px] truncate border border-slate-200 px-1.5 tabular-nums text-slate-700">
                                    {formatOrderTimestamp(
                                        ord.confirmedAt,
                                        calendarMode,
                                        isAmharic,
                                    )}
                                </td>
                                {showBranch ? (
                                    <td className="h-[24px] truncate border border-slate-200 px-1.5 font-medium">
                                        {ord.branchName}
                                    </td>
                                ) : null}
                                <td className="h-[24px] truncate border border-slate-200 px-1.5">
                                    <span className="font-semibold text-slate-900">
                                        {ord.sourceLabel}
                                    </span>
                                    {ord.billNumber ? (
                                        <span className="ml-1 text-[8.5px] text-slate-500">
                                            · {ord.billNumber}
                                        </span>
                                    ) : null}
                                </td>
                                <td className="h-[24px] truncate border border-slate-200 px-1.5 font-medium text-slate-800">
                                    {ord.waiterName}
                                </td>
                                <td className="h-[24px] truncate border border-slate-200 px-1.5 text-slate-700">
                                    {ord.itemsSummary || "—"}
                                </td>
                                <td className="h-[24px] border border-slate-200 px-1.5 text-right tabular-nums text-slate-600">
                                    {ord.grossAmount.toLocaleString("en-US", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                </td>
                                <td className="h-[24px] border border-slate-200 px-1.5 text-right tabular-nums text-rose-700">
                                    {ord.cancelledAmount > 0
                                        ? ord.cancelledAmount.toLocaleString(
                                              "en-US",
                                              {
                                                  minimumFractionDigits: 2,
                                                  maximumFractionDigits: 2,
                                              },
                                          )
                                        : "—"}
                                </td>
                                <td className="h-[24px] border border-slate-200 px-1.5 text-right font-semibold tabular-nums text-slate-900">
                                    {ord.netAmount.toLocaleString("en-US", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                    })}
                                </td>
                                <td className="h-[24px] truncate border border-slate-200 px-1.5 text-right text-[8.5px]">
                                    <span
                                        className={cn(
                                            "font-semibold",
                                            ord.billStatus === "PAID"
                                                ? "text-emerald-700"
                                                : ord.billStatus === "CANCELLED"
                                                  ? "text-rose-700"
                                                  : "text-amber-700",
                                        )}
                                    >
                                        {ord.paymentMethods.length > 0
                                            ? `${ord.paymentMethods.join("+")} · `
                                            : ""}
                                        {ord.billStatus}
                                    </span>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>

            {isLastOrdersPage ? (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-[9.5px]">
                    <div className="flex flex-wrap items-center gap-4">
                        <span>
                            {t("ordersWord")}:{" "}
                            <strong>{sum.ordersCount}</strong>
                        </span>
                        <span>
                            {t("grossWord")}:{" "}
                            <strong>
                                {formatExportCurrency(sum.grossAmount, c)}
                            </strong>
                        </span>
                        <span className="text-rose-700">
                            {t("cancelledWord")}:{" "}
                            <strong>
                                {formatExportCurrency(sum.cancelledAmount, c)}
                            </strong>
                        </span>
                        <span>
                            {t("netSalesWord")}:{" "}
                            <strong>
                                {formatExportCurrency(sum.netAmount, c)}
                            </strong>
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                        <span>
                            {t("billsTotalWord")}:{" "}
                            <strong>
                                {formatExportCurrency(sum.distinctBillTotal, c)}
                            </strong>
                        </span>
                        <span className="text-emerald-700">
                            {t("paidWord")}:{" "}
                            <strong>
                                {formatExportCurrency(sum.distinctBillPaid, c)}
                            </strong>
                        </span>
                        <span className="text-amber-700">
                            {t("unpaidWord")}:{" "}
                            <strong>
                                {formatExportCurrency(sum.distinctUnpaidGap, c)}
                            </strong>
                        </span>
                    </div>
                    {report.ordersTruncated ? (
                        <div className="w-full text-[8.5px] text-amber-800">
                            {t("ordersTruncatedHint", {
                                shown: report.orders.length,
                                total: report.totalMatchingOrders,
                            })}
                        </div>
                    ) : null}
                </div>
            ) : null}
        </PageShell>
    );
}
