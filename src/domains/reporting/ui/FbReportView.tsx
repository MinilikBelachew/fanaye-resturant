"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
    AlertCircle,
    Calendar,
    Clock,
    FileSpreadsheet,
    Layers,
    PieChart,
    Scale,
    Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FbReportData } from "@/context/services/managerReportsApi";
import { cn } from "@/lib/utils";
import { DishDetailView } from "./fb-report/DishDetailView";
import {
    DailyVolumeTabPanel,
    HourlyTabPanel,
    OrderAuditTabPanel,
    SoldItemsTabPanel,
    VarianceTabPanel,
} from "./fb-report/FbDataTabs";
import { FbOverviewTab } from "./fb-report/FbOverviewTab";
import FbReportPdfModal from "./fb-report/FbReportPdfModal";
import {
    buildDailyVolumeColumns,
    buildHourlyColumns,
    buildOrderInstanceColumns,
    buildSoldItemsColumns,
    buildVarianceColumns,
} from "./fb-report/fbReportColumns";
import { useFbReport } from "./fb-report/useFbReport";

interface FbReportViewProps {
    data?: FbReportData;
    isLoading: boolean;
    isError: boolean;
    onRetry?: () => void;
    pdfModalOpen?: boolean;
    onClosePdfModal?: () => void;
}

export default function FbReportView({
    data,
    isLoading,
    isError,
    onRetry,
    pdfModalOpen = false,
    onClosePdfModal,
}: FbReportViewProps) {
    const t = useTranslations("fbReport");
    const state = useFbReport(data);
    const { onInspectDish, onViewDateOrders } = state;

    const varianceColumns = useMemo(() => buildVarianceColumns(t), [t]);
    const hourlyColumns = useMemo(() => buildHourlyColumns(t), [t]);
    const orderInstanceColumns = useMemo(
        () => buildOrderInstanceColumns(t),
        [t],
    );
    const soldItemsColumns = useMemo(
        () => buildSoldItemsColumns(onInspectDish, t),
        [onInspectDish, t],
    );
    const dailyVolumeColumns = useMemo(
        () => buildDailyVolumeColumns(onViewDateOrders, t),
        [onViewDateOrders, t],
    );

    if (isLoading) {
        return (
            <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-hairline bg-card/60 p-8 text-center backdrop-blur-sm">
                <div className="relative flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <Utensils className="size-5 animate-pulse" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                        {t("loadingTitle")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {t("loadingDesc")}
                    </p>
                </div>
            </div>
        );
    }

    if (isError || !data) {
        return (
            <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-destructive-border bg-destructive-soft p-8 text-center">
                <AlertCircle className="size-7 text-destructive" />
                <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                        {t("loadErrorTitle")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {t("loadErrorDesc")}
                    </p>
                </div>
                {onRetry && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onRetry}
                        className="mt-2 h-8 text-xs"
                    >
                        {t("tryAgain")}
                    </Button>
                )}
            </div>
        );
    }

    const {
        dailyVolumes = [],
        stockVariance = [],
        hourlyBreakdown = [],
    } = data;

    // =========================================================================
    // DEDICATED DETAIL PAGE (NOT A MODAL) - CLEAN & MINIMAL
    // =========================================================================
    if (state.selectedDish) {
        return (
            <DishDetailView
                from={data.from}
                to={data.to}
                selectedDish={state.selectedDish}
                dishOrders={state.dishOrders}
                dishDetailPage={state.dishDetailPage}
                onPageChange={p => state.setDishDetailPage(p)}
                onBack={() => state.setSelectedDish(null)}
                orderInstanceColumns={orderInstanceColumns}
            />
        );
    }

    // =========================================================================
    // MAIN F&B REPORT VIEW (CLEAN, MINIMAL & MODERN TABS)
    // =========================================================================
    const fbTabBtn = (active: boolean) =>
        cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-normal transition-all cursor-pointer whitespace-nowrap sm:gap-2 sm:px-3.5 sm:text-[13px] sm:font-medium",
            active
                ? "bg-card text-foreground font-medium shadow-2xs border border-hairline/80 sm:font-semibold"
                : "text-muted-foreground hover:text-foreground border border-transparent",
        );

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* CLEAN, MINIMAL & MODERN SEGMENTED TABS BAR */}
            <div className="flex flex-col gap-2 border-b border-hairline/80 pb-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pb-3">
                <nav
                    className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-hairline/60 bg-secondary/50 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    aria-label={t("sectionsAria")}
                >
                    <button
                        type="button"
                        onClick={() => state.setSubTab("overview")}
                        className={fbTabBtn(state.subTab === "overview")}
                    >
                        <PieChart className="size-3 sm:size-3.5" />
                        <span>{t("tabOverview")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => state.setSubTab("sold-items")}
                        className={fbTabBtn(state.subTab === "sold-items")}
                    >
                        <Layers className="size-3 sm:size-3.5" />
                        <span>{t("tabCategorySales")}</span>
                        <span className="rounded-full bg-secondary px-1.5 py-0.2 text-[10px] font-mono text-muted-foreground sm:text-[10.5px]">
                            {state.soldItems.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => state.setSubTab("daily-volume")}
                        className={fbTabBtn(state.subTab === "daily-volume")}
                    >
                        <Calendar className="size-3 sm:size-3.5" />
                        <span>{t("tabDailyVolume")}</span>
                        <span className="rounded-full bg-secondary px-1.5 py-0.2 text-[10px] font-mono text-muted-foreground sm:text-[10.5px]">
                            {t("daysBadge", { count: dailyVolumes.length })}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => state.setSubTab("order-audit")}
                        className={fbTabBtn(state.subTab === "order-audit")}
                    >
                        <FileSpreadsheet className="size-3 sm:size-3.5" />
                        <span>{t("tabOrderAudit")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => state.setSubTab("hourly")}
                        className={fbTabBtn(state.subTab === "hourly")}
                    >
                        <Clock className="size-3 sm:size-3.5" />
                        <span>{t("tabPeakHours")}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => state.setSubTab("variance")}
                        className={fbTabBtn(state.subTab === "variance")}
                    >
                        <Scale className="size-3 sm:size-3.5" />
                        <span>{t("tabStockVariance")}</span>
                        {stockVariance.length > 0 ? (
                            <span className="rounded-full bg-secondary px-1.5 py-0.2 text-[10px] font-mono text-muted-foreground sm:text-[10.5px]">
                                {stockVariance.length}
                            </span>
                        ) : null}
                    </button>
                </nav>

                <div className="flex items-center gap-1.5 text-[10px] font-normal text-muted-foreground font-mono sm:gap-2 sm:text-xs">
                    <span>{t("rangePrefix")}</span>
                    <span className="rounded-md border border-hairline bg-secondary/60 px-2 py-0.5 font-normal text-foreground sm:font-medium">
                        {data.from} → {data.to}
                    </span>
                </div>
            </div>

            {state.subTab === "overview" && (
                <FbOverviewTab
                    data={data}
                    soldItems={state.soldItems}
                    onBrowseAllSoldItems={() => state.setSubTab("sold-items")}
                    onSelectDish={dish => state.setSelectedDish(dish)}
                />
            )}

            {state.subTab === "sold-items" && (
                <SoldItemsTabPanel
                    from={data.from}
                    to={data.to}
                    soldItems={state.soldItems}
                    allCategoriesList={state.allCategoriesList}
                    selectedCategory={state.selectedCategory}
                    onSelectCategory={cat => {
                        state.setSelectedCategory(cat);
                        state.setSoldItemsPage(1);
                    }}
                    filteredSoldItems={state.filteredSoldItems}
                    columns={soldItemsColumns}
                    page={state.soldItemsPage}
                    onPageChange={p => state.setSoldItemsPage(p)}
                />
            )}

            {state.subTab === "daily-volume" && (
                <DailyVolumeTabPanel
                    dailyVolumes={dailyVolumes}
                    columns={dailyVolumeColumns}
                    page={state.dailyPage}
                    onPageChange={p => state.setDailyPage(p)}
                />
            )}

            {state.subTab === "order-audit" && (
                <OrderAuditTabPanel
                    from={data.from}
                    to={data.to}
                    selectedDateFilter={state.selectedDateFilter}
                    onClearDateFilter={() => state.setSelectedDateFilter(null)}
                    filteredOrderInstances={state.filteredOrderInstances}
                    columns={orderInstanceColumns}
                    page={state.auditPage}
                    onPageChange={p => state.setAuditPage(p)}
                />
            )}

            {state.subTab === "hourly" && (
                <HourlyTabPanel
                    from={data.from}
                    to={data.to}
                    hourlyBreakdown={hourlyBreakdown}
                    columns={hourlyColumns}
                    page={state.hourlyPage}
                    onPageChange={p => state.setHourlyPage(p)}
                />
            )}

            {state.subTab === "variance" && (
                <VarianceTabPanel
                    from={data.from}
                    to={data.to}
                    stockVariance={stockVariance}
                    columns={varianceColumns}
                    page={state.variancePage}
                    onPageChange={p => state.setVariancePage(p)}
                />
            )}

            {pdfModalOpen ? (
                <FbReportPdfModal
                    open={pdfModalOpen}
                    onClose={() => onClosePdfModal?.()}
                    data={data}
                    allCategories={state.allCategoriesList}
                    initialCategory={state.selectedCategory}
                    initialDateFilter={state.selectedDateFilter || ""}
                />
            ) : null}
        </div>
    );
}
