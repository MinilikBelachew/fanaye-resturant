"use client";

import type { ReactNode } from "react";
import type {
    FbReportData,
    FbReportItemOrderInstance,
    FbReportSoldItem,
    FbReportStockVarianceRow,
} from "@/context/services/managerReportsApi";
import type { CalendarMode } from "@/lib/ethiopian-calendar";
import { cn } from "@/lib/utils";
import {
    formatExportShortDate,
    formatOrderTimestamp,
} from "../dashboard-export/dashboardExportHelpers";
import { formatFbMoney, formatFbNum } from "./fbReportExportHelpers";

export type FbExportTranslate = (
    key: string,
    vars?: Record<string, string | number>,
) => string;

function FbPageShell({
    data,
    subtitle,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
    children,
}: {
    data: FbReportData;
    subtitle: string;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: FbExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
    children: ReactNode;
}) {
    const restaurant = data.restaurantName || data.branchName || "Restaurant";
    const dateRangeText =
        data.from === data.to
            ? formatExportShortDate(data.from, calendarMode, isAmharic)
            : `${formatExportShortDate(data.from, calendarMode, isAmharic)} – ${formatExportShortDate(data.to, calendarMode, isAmharic)}`;

    const periodLabel =
        data.period === "month"
            ? t("periodMonth")
            : data.period === "week"
              ? t("periodWeek")
              : t("periodDay");

    return (
        <div className="dashboard-print-page flex h-[793px] w-[1122px] shrink-0 flex-col justify-between overflow-hidden rounded-lg border border-slate-300 bg-white px-7 py-5 text-slate-900 shadow-sm">
            <div className="w-full min-w-0">
                <div className="mb-3 flex items-start justify-between border-b-2 border-slate-800 pb-2.5">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                            {restaurant.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <div className="text-[17px] font-bold tracking-tight text-slate-900">
                                {restaurant}
                            </div>
                            <div className="text-[12px] font-semibold text-amber-700">
                                {subtitle}
                            </div>
                        </div>
                    </div>

                    <div className="text-right text-[10.5px] leading-relaxed text-slate-600">
                        <div className="font-semibold text-slate-900">
                            {data.branchName} · {dateRangeText}
                        </div>
                        <div>
                            {t("periodTag")}:{" "}
                            <span className="font-medium text-slate-800">
                                {periodLabel}
                            </span>
                            {" · "}
                            {t("currencyTag")}:{" "}
                            <span className="font-medium text-slate-800">
                                {data.currencyCode}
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
                        {restaurant} · {data.branchName}
                    </span>
                    <span>
                        {t("pageOf", { page: pageNum, total: totalPages })}
                    </span>
                </div>
            </div>
        </div>
    );
}

export function FbOverviewPage({
    data,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
}: {
    data: FbReportData;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: FbExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
}) {
    const c = data.currencyCode;
    const profitNum = Number(data.grossProfit || 0);
    const wasteNum = Number(data.totalWasteCost || 0);
    const foodTarget = data.targets?.foodCostPctTarget ?? 32;
    const bevTarget = data.targets?.beverageCostPctTarget ?? 22;

    const kpis = [
        {
            label: t("kpiRevenue"),
            val: formatFbMoney(data.totalRevenue, c),
            sub: `${t("foodShort")} ${data.food.sharePct}% · ${t("bevShort")} ${data.beverage.sharePct}%`,
            tone: "text-slate-900",
        },
        {
            label: t("kpiCost"),
            val: formatFbMoney(data.totalCost, c),
            sub: `${data.overallCostPct}%`,
            tone: "text-slate-900",
        },
        {
            label: t("kpiMargin"),
            val: formatFbMoney(data.grossProfit, c),
            sub: `${data.overallMarginPct}%`,
            tone: profitNum >= 0 ? "text-emerald-700" : "text-rose-700",
        },
        {
            label: t("kpiWaste"),
            val: formatFbMoney(data.totalWasteCost, c),
            sub: `${data.topWasteItems.length} ${t("itemsWord")}`,
            tone: wasteNum > 0 ? "text-amber-700" : "text-slate-900",
        },
    ];

    const splits = [
        {
            title: t("foodPerformance"),
            split: data.food,
            target: foodTarget,
            onTarget: data.food.costPct <= foodTarget,
        },
        {
            title: t("beveragePerformance"),
            split: data.beverage,
            target: bevTarget,
            onTarget: data.beverage.costPct <= bevTarget,
        },
    ];

    return (
        <FbPageShell
            data={data}
            subtitle={t("overviewSubtitle")}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
        >
            <div className="grid grid-cols-4 gap-2.5">
                {kpis.map(tile => (
                    <div
                        key={tile.label}
                        className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2"
                    >
                        <div className="text-[9px] font-bold uppercase tracking-wide text-slate-500">
                            {tile.label}
                        </div>
                        <div
                            className={cn(
                                "mt-0.5 font-mono text-[14px] font-bold tabular-nums",
                                tile.tone,
                            )}
                        >
                            {tile.val}
                        </div>
                        <div className="mt-0.5 text-[9.5px] text-slate-600">
                            {tile.sub}
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-3">
                {splits.map(sp => (
                    <div
                        key={sp.title}
                        className="rounded-md border border-slate-200 px-3 py-2"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate-900">
                                {sp.title}
                            </span>
                            <span
                                className={cn(
                                    "rounded px-1.5 py-0.5 text-[9px] font-semibold",
                                    sp.onTarget
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-rose-50 text-rose-700",
                                )}
                            >
                                {sp.split.costPct}% ({t("targetWord")} ≤{" "}
                                {sp.target}%) ·{" "}
                                {sp.onTarget ? t("onTarget") : t("overTarget")}
                            </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-600">
                            <span>
                                {t("colRevenue")}:{" "}
                                <strong className="font-mono text-slate-900">
                                    {formatFbMoney(sp.split.revenue, c)}
                                </strong>
                            </span>
                            <span>
                                {t("colCost")}:{" "}
                                <strong className="font-mono text-slate-900">
                                    {formatFbMoney(sp.split.cost, c)}
                                </strong>
                            </span>
                            <span>
                                {t("colMargin")}:{" "}
                                <strong
                                    className={cn(
                                        "font-mono",
                                        Number(sp.split.margin) >= 0
                                            ? "text-emerald-700"
                                            : "text-rose-700",
                                    )}
                                >
                                    {formatFbMoney(sp.split.margin, c)} (
                                    {sp.split.marginPct}%)
                                </strong>
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3.5">
                <div className="rounded-md border border-slate-200 p-2.5">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                        {t("categoryBreakdown")}
                    </div>
                    <table className="w-full text-[9.5px]">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="px-1.5 py-1 text-left">
                                    {t("colCategory")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colQty")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colRevenue")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colCost")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colCostPct")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.categories.slice(0, 10).map(cat => (
                                <tr
                                    key={cat.categoryName}
                                    className="border-b border-slate-100"
                                >
                                    <td className="px-1.5 py-1 font-medium text-slate-900">
                                        {cat.categoryName}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {cat.quantitySold}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {formatFbNum(cat.revenue)}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {formatFbNum(cat.cost)}
                                    </td>
                                    <td
                                        className={cn(
                                            "px-1.5 py-1 text-right font-mono font-semibold",
                                            cat.costPct <= 35
                                                ? "text-emerald-700"
                                                : "text-rose-700",
                                        )}
                                    >
                                        {cat.costPct}%
                                    </td>
                                </tr>
                            ))}
                            {data.categories.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-4 text-center text-slate-400"
                                    >
                                        {t("noData")}
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>
                </div>

                <div className="rounded-md border border-slate-200 p-2.5">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                        {t("stationBreakdown")}
                    </div>
                    <table className="w-full text-[9.5px]">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="px-1.5 py-1 text-left">
                                    {t("colStation")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colQty")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colRevenue")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colCost")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colCostPct")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.stations.slice(0, 10).map(st => (
                                <tr
                                    key={st.stationName}
                                    className="border-b border-slate-100"
                                >
                                    <td className="px-1.5 py-1 font-medium text-slate-900">
                                        {st.stationName}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {st.itemsPrepared}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {formatFbNum(st.revenue)}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {formatFbNum(st.cost)}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono font-semibold text-slate-800">
                                        {st.costPct}%
                                    </td>
                                </tr>
                            ))}
                            {data.stations.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-4 text-center text-slate-400"
                                    >
                                        {t("noData")}
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>
                </div>
            </div>
        </FbPageShell>
    );
}

export function FbVariancePage({
    data,
    rows,
    startOffset,
    showDriversAndWaste,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
}: {
    data: FbReportData;
    rows: FbReportStockVarianceRow[];
    startOffset: number;
    showDriversAndWaste: boolean;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: FbExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
}) {
    const c = data.currencyCode;
    return (
        <FbPageShell
            data={data}
            subtitle={t("varianceSubtitle")}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
        >
            {showDriversAndWaste ? (
                <div className="mb-3 grid grid-cols-2 gap-3.5">
                    <div className="rounded-md border border-slate-200 p-2.5">
                        <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                            {t("topCostDrivers")}
                        </div>
                        <table className="w-full text-[9px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                    <th className="px-1.5 py-1 text-left">
                                        {t("colIngredient")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("colQty")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("colCost")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("colShare")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.topCostDrivers.slice(0, 6).map(d => (
                                    <tr
                                        key={d.name}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="px-1.5 py-0.5 font-medium text-slate-900">
                                            {d.name}
                                        </td>
                                        <td className="px-1.5 py-0.5 text-right font-mono">
                                            {formatFbNum(d.quantityConsumed)}{" "}
                                            {d.unit}
                                        </td>
                                        <td className="px-1.5 py-0.5 text-right font-mono">
                                            {formatFbMoney(d.totalCost, c)}
                                        </td>
                                        <td className="px-1.5 py-0.5 text-right font-mono">
                                            {d.costSharePct}%
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="rounded-md border border-slate-200 p-2.5">
                        <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                            {t("topWasteItems")}
                        </div>
                        <table className="w-full text-[9px]">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                    <th className="px-1.5 py-1 text-left">
                                        {t("colIngredient")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("colQty")}
                                    </th>
                                    <th className="px-1.5 py-1 text-left">
                                        {t("colReason")}
                                    </th>
                                    <th className="px-1.5 py-1 text-right">
                                        {t("kpiWaste")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.topWasteItems.slice(0, 6).map(w => (
                                    <tr
                                        key={`${w.name}-${w.reason}`}
                                        className="border-b border-slate-100"
                                    >
                                        <td className="px-1.5 py-0.5 font-medium text-slate-900">
                                            {w.name}
                                        </td>
                                        <td className="px-1.5 py-0.5 text-right font-mono">
                                            {formatFbNum(w.quantityWasted)}{" "}
                                            {w.unit}
                                        </td>
                                        <td className="px-1.5 py-0.5 text-slate-600">
                                            {w.reason}
                                        </td>
                                        <td className="px-1.5 py-0.5 text-right font-mono font-semibold text-rose-700">
                                            {formatFbMoney(w.wasteCost, c)}
                                        </td>
                                    </tr>
                                ))}
                                {data.topWasteItems.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="py-3 text-center text-slate-400"
                                        >
                                            {t("noData")}
                                        </td>
                                    </tr>
                                ) : null}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : null}

            <div className="rounded-md border border-slate-200 p-2.5">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                    {t("stockVariance")}
                </div>
                <table className="w-full text-[9.5px]">
                    <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                            <th className="px-1.5 py-1 text-center">#</th>
                            <th className="px-1.5 py-1 text-left">
                                {t("colIngredient")}
                            </th>
                            <th className="px-1.5 py-1 text-right">
                                {t("colTheo")}
                            </th>
                            <th className="px-1.5 py-1 text-right">
                                {t("colWaste")}
                            </th>
                            <th className="px-1.5 py-1 text-right">
                                {t("colCountAdj")}
                            </th>
                            <th className="px-1.5 py-1 text-right">
                                {t("colActual")}
                            </th>
                            <th className="px-1.5 py-1 text-right">
                                {t("colVariance")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r, i) => (
                            <tr
                                key={r.ingredientId}
                                className="border-b border-slate-100"
                            >
                                <td className="px-1.5 py-1 text-center font-mono text-slate-400">
                                    {startOffset + i + 1}
                                </td>
                                <td className="px-1.5 py-1 font-medium text-slate-900">
                                    {r.name} ({r.unit})
                                </td>
                                <td className="px-1.5 py-1 text-right font-mono">
                                    {formatFbNum(r.theoreticalQty)}
                                </td>
                                <td className="px-1.5 py-1 text-right font-mono">
                                    {formatFbNum(r.wasteQty)}
                                </td>
                                <td className="px-1.5 py-1 text-right font-mono">
                                    {formatFbNum(r.countAdjustQty)}
                                </td>
                                <td className="px-1.5 py-1 text-right font-mono">
                                    {formatFbNum(r.actualQty)}
                                </td>
                                <td
                                    className={cn(
                                        "px-1.5 py-1 text-right font-mono font-semibold",
                                        Math.abs(r.varianceQty) < 0.01
                                            ? "text-slate-500"
                                            : r.varianceQty > 0
                                              ? "text-rose-700"
                                              : "text-amber-700",
                                    )}
                                >
                                    {r.varianceQty > 0 ? "+" : ""}
                                    {formatFbNum(r.varianceQty)} (
                                    {formatFbMoney(r.varianceCost, c)})
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="py-4 text-center text-slate-400"
                                >
                                    {t("noData")}
                                </td>
                            </tr>
                        ) : null}
                    </tbody>
                </table>
            </div>
        </FbPageShell>
    );
}

export function FbSoldItemsPage({
    data,
    rows,
    totalCount,
    startOffset,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
}: {
    data: FbReportData;
    rows: FbReportSoldItem[];
    totalCount: number;
    startOffset: number;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: FbExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
}) {
    return (
        <FbPageShell
            data={data}
            subtitle={`${t("itemsSubtitle")} (${totalCount})`}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
        >
            <table className="w-full text-[9.5px]">
                <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-slate-600">
                        <th className="px-2 py-1.5 text-center">#</th>
                        <th className="px-2 py-1.5 text-left">
                            {t("colItemName")}
                        </th>
                        <th className="px-2 py-1.5 text-left">
                            {t("colCategory")}
                        </th>
                        <th className="px-2 py-1.5 text-left">
                            {t("colStation")}
                        </th>
                        <th className="px-2 py-1.5 text-right">
                            {t("colQty")}
                        </th>
                        <th className="px-2 py-1.5 text-right">
                            {t("colOrders")}
                        </th>
                        <th className="px-2 py-1.5 text-right">
                            {t("colUnitPrice")}
                        </th>
                        <th className="px-2 py-1.5 text-right">
                            {t("colRevenue")}
                        </th>
                        <th className="px-2 py-1.5 text-right">
                            {t("colCost")}
                        </th>
                        <th className="px-2 py-1.5 text-right">
                            {t("colProfitMargin")}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((item, idx) => (
                        <tr
                            key={item.id}
                            className="border-b border-slate-100 odd:bg-white even:bg-slate-50/40"
                        >
                            <td className="px-2 py-1 text-center font-mono text-slate-400">
                                {startOffset + idx + 1}
                            </td>
                            <td className="px-2 py-1 font-medium text-slate-900">
                                {item.name}
                            </td>
                            <td className="px-2 py-1 text-slate-600">
                                {item.categoryName}
                            </td>
                            <td className="px-2 py-1 text-slate-600">
                                {item.station}
                            </td>
                            <td className="px-2 py-1 text-right font-mono font-semibold">
                                {item.quantitySold}
                            </td>
                            <td className="px-2 py-1 text-right font-mono">
                                {item.orderCount}
                            </td>
                            <td className="px-2 py-1 text-right font-mono">
                                {formatFbNum(item.unitPrice)}
                            </td>
                            <td className="px-2 py-1 text-right font-mono">
                                {formatFbNum(item.revenue)}
                            </td>
                            <td className="px-2 py-1 text-right font-mono">
                                {formatFbNum(item.cost)}
                            </td>
                            <td
                                className={cn(
                                    "px-2 py-1 text-right font-mono font-semibold",
                                    Number(item.profit) >= 0
                                        ? "text-emerald-700"
                                        : "text-rose-700",
                                )}
                            >
                                {formatFbNum(item.profit)} ({item.marginPct}%)
                            </td>
                        </tr>
                    ))}
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={10}
                                className="py-8 text-center text-slate-400"
                            >
                                {t("noData")}
                            </td>
                        </tr>
                    ) : null}
                </tbody>
            </table>
        </FbPageShell>
    );
}

export function FbVolumesPage({
    data,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
}: {
    data: FbReportData;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: FbExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
}) {
    const c = data.currencyCode;
    const dailyRows = data.dailyVolumes ?? [];
    const hourRows = data.hourlyBreakdown ?? [];

    return (
        <FbPageShell
            data={data}
            subtitle={t("volumesSubtitle")}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
        >
            <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-md border border-slate-200 p-2.5">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                        {t("dailyVolumes")}
                    </div>
                    <table className="w-full text-[9.5px]">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="px-1.5 py-1 text-left">
                                    {t("colDate")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colQty")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("foodShort")} / {t("bevShort")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colRevenue")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {dailyRows.slice(0, 20).map(dv => (
                                <tr
                                    key={dv.date}
                                    className="border-b border-slate-100"
                                >
                                    <td className="px-1.5 py-1 font-medium text-slate-900">
                                        {formatExportShortDate(
                                            dv.date,
                                            calendarMode,
                                            isAmharic,
                                        )}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {dv.totalItems}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {dv.foodCount} / {dv.beverageCount}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono font-semibold text-slate-900">
                                        {formatFbMoney(dv.totalRevenue, c)}
                                    </td>
                                </tr>
                            ))}
                            {dailyRows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="py-4 text-center text-slate-400"
                                    >
                                        {t("noData")}
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>
                </div>

                <div className="rounded-md border border-slate-200 p-2.5">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-800">
                        {t("peakHours")}
                    </div>
                    <table className="w-full text-[9.5px]">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="px-1.5 py-1 text-left">
                                    {t("colHour")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colQty")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colDelayed")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colAvgPrep")}
                                </th>
                                <th className="px-1.5 py-1 text-right">
                                    {t("colRevenue")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {hourRows.slice(0, 20).map(hr => (
                                <tr
                                    key={hr.hourLabel}
                                    className="border-b border-slate-100"
                                >
                                    <td className="px-1.5 py-1 font-mono font-medium text-slate-900">
                                        {hr.hourLabel}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {hr.itemCount}
                                    </td>
                                    <td
                                        className={cn(
                                            "px-1.5 py-1 text-right font-mono",
                                            hr.delayedCount > 0
                                                ? "font-semibold text-rose-700"
                                                : "text-slate-500",
                                        )}
                                    >
                                        {hr.delayedCount}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono">
                                        {hr.avgPrepMinutes != null
                                            ? `${hr.avgPrepMinutes}m`
                                            : "—"}
                                    </td>
                                    <td className="px-1.5 py-1 text-right font-mono font-semibold">
                                        {formatFbMoney(hr.revenue, c)}
                                    </td>
                                </tr>
                            ))}
                            {hourRows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-4 text-center text-slate-400"
                                    >
                                        {t("noData")}
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>
                </div>
            </div>
        </FbPageShell>
    );
}

export function FbAuditPage({
    data,
    rows,
    totalCount,
    startOffset,
    pageNum,
    totalPages,
    calendarMode,
    isAmharic,
    t,
    filterSummary,
    showSignatures,
}: {
    data: FbReportData;
    rows: FbReportItemOrderInstance[];
    totalCount: number;
    startOffset: number;
    pageNum: number;
    totalPages: number;
    calendarMode: CalendarMode;
    isAmharic: boolean;
    t: FbExportTranslate;
    filterSummary?: string | null;
    showSignatures?: boolean;
}) {
    return (
        <FbPageShell
            data={data}
            subtitle={`${t("auditSubtitle")} (${totalCount})`}
            pageNum={pageNum}
            totalPages={totalPages}
            calendarMode={calendarMode}
            isAmharic={isAmharic}
            t={t}
            filterSummary={filterSummary}
            showSignatures={showSignatures}
        >
            <table className="w-full text-[9px]">
                <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-slate-600">
                        <th className="px-1.5 py-1.5 text-center">#</th>
                        <th className="px-1.5 py-1.5 text-left">
                            {t("colTime")}
                        </th>
                        <th className="px-1.5 py-1.5 text-left">
                            {t("colTableBill")}
                        </th>
                        <th className="px-1.5 py-1.5 text-left">
                            {t("colWaiter")}
                        </th>
                        <th className="px-1.5 py-1.5 text-left">
                            {t("colItemMods")}
                        </th>
                        <th className="px-1.5 py-1.5 text-left">
                            {t("colCategory")}
                        </th>
                        <th className="px-1.5 py-1.5 text-right">
                            {t("colQty")}
                        </th>
                        <th className="px-1.5 py-1.5 text-right">
                            {t("colTotal")}
                        </th>
                        <th className="px-1.5 py-1.5 text-right">
                            {t("colStatePay")}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((ord, idx) => {
                        const mods = ord.modifiers?.length
                            ? ` (${ord.modifiers.join(", ")})`
                            : "";
                        const note = ord.specialInstruction
                            ? ` [${ord.specialInstruction}]`
                            : "";
                        return (
                            <tr
                                key={ord.id}
                                className="border-b border-slate-100 odd:bg-white even:bg-slate-50/40"
                            >
                                <td className="px-1.5 py-1 text-center font-mono text-slate-400">
                                    {startOffset + idx + 1}
                                </td>
                                <td className="px-1.5 py-1 font-mono text-slate-600">
                                    {formatOrderTimestamp(
                                        ord.confirmedAt,
                                        calendarMode,
                                        isAmharic,
                                    )}
                                </td>
                                <td className="px-1.5 py-1 font-medium text-slate-900">
                                    {ord.billNumber
                                        ? `${ord.tableLabel} · ${ord.billNumber}`
                                        : ord.tableLabel}
                                </td>
                                <td className="px-1.5 py-1 text-slate-700">
                                    {ord.waiterName}
                                </td>
                                <td className="px-1.5 py-1 text-slate-900">
                                    {ord.itemName}
                                    {mods}
                                    {note}
                                </td>
                                <td className="px-1.5 py-1 text-slate-600">
                                    {ord.categoryName}
                                </td>
                                <td className="px-1.5 py-1 text-right font-mono">
                                    {ord.quantity}
                                </td>
                                <td className="px-1.5 py-1 text-right font-mono font-semibold text-slate-900">
                                    {formatFbNum(ord.totalPrice)}
                                </td>
                                <td
                                    className={cn(
                                        "px-1.5 py-1 text-right font-mono font-semibold",
                                        ord.paymentStatus === "PAID"
                                            ? "text-emerald-700"
                                            : ord.paymentStatus === "CANCELLED"
                                              ? "text-rose-700"
                                              : "text-amber-700",
                                    )}
                                >
                                    {ord.paymentMethods?.length
                                        ? `${ord.paymentMethods.join("+")} · ${ord.paymentStatus}`
                                        : `${ord.state} · ${ord.paymentStatus ?? ""}`}
                                </td>
                            </tr>
                        );
                    })}
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={9}
                                className="py-8 text-center text-slate-400"
                            >
                                {t("noData")}
                            </td>
                        </tr>
                    ) : null}
                </tbody>
            </table>
        </FbPageShell>
    );
}
