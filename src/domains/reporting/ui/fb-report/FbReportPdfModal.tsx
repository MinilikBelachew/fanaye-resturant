"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FileDown, Printer, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import type { FbReportData } from "@/context/services/managerReportsApi";
import { downloadBackendPdf } from "@/lib/backendPdfDownload";
import {
    getSavedCalendarMode,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    formatExportShortDate,
    openDashboardReportPrintWindow,
    slugifyReportFilename,
} from "../dashboard-export/dashboardExportHelpers";
import {
    FbAuditPage,
    FbOverviewPage,
    FbSoldItemsPage,
    FbVariancePage,
    FbVolumesPage,
    type FbExportTranslate,
} from "./FbReportPdfSections";
import {
    buildFbReportPages,
    filterFbReportData,
    type FbPdfSectionKey,
} from "./fbReportExportHelpers";

type Props = {
    open: boolean;
    onClose: () => void;
    data: FbReportData;
    allCategories: string[];
    initialCategory: string;
    initialDateFilter: string;
};

export default function FbReportPdfModal({
    open,
    onClose,
    data,
    allCategories,
    initialCategory,
    initialDateFilter,
}: Props) {
    const tRaw = useTranslations("fbReport.exportModal");
    const t = tRaw as unknown as FbExportTranslate;
    const locale = useLocale();
    const isAmharic = locale === "am";

    const [calendarMode, setCalendarMode] = useState<CalendarMode>(() =>
        getSavedCalendarMode(),
    );
    const [category, setCategory] = useState(initialCategory || "all");
    const [dateFilter, setDateFilter] = useState(initialDateFilter || "");
    const [sections, setSections] = useState<Record<FbPdfSectionKey, boolean>>({
        overview: true,
        variance: true,
        items: true,
        volumes: true,
        audit: true,
    });
    const [exporting, setExporting] = useState(false);

    const printAreaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    const availableDates = useMemo(() => {
        const set = new Set<string>();
        for (const dv of data.dailyVolumes ?? []) {
            if (dv.date) set.add(dv.date);
        }
        return Array.from(set).sort().reverse();
    }, [data.dailyVolumes]);

    const { soldItems: filteredSoldItems, orderInstances: filteredOrders } =
        useMemo(
            () => filterFbReportData(data, category, dateFilter),
            [data, category, dateFilter],
        );

    const pages = useMemo(
        () =>
            buildFbReportPages({
                data,
                sections,
                filteredSoldItems,
                filteredOrders,
            }),
        [data, sections, filteredSoldItems, filteredOrders],
    );

    if (!open) return null;

    const filterParts: string[] = [];
    if (category && category.toLowerCase() !== "all") {
        filterParts.push(`${t("filterCategoryLabel")}: ${category}`);
    }
    if (dateFilter) {
        filterParts.push(
            `${t("filterDateLabel")}: ${formatExportShortDate(dateFilter, calendarMode, isAmharic)}`,
        );
    }
    const filterSummary = filterParts.length ? filterParts.join(" · ") : null;

    const toggleSection = (key: FbPdfSectionKey) => {
        setSections(prev => {
            const next = { ...prev, [key]: !prev[key] };
            const anySelected = Object.values(next).some(Boolean);
            return anySelected ? next : prev;
        });
    };

    const handleDownloadPdf = async () => {
        setExporting(true);
        try {
            const slug = slugifyReportFilename(
                data.restaurantName || data.branchName || "restaurant",
            );
            const filename = `${slug}-fb-report-${data.from}-to-${data.to}.pdf`;
            const enabledSections = (
                ["overview", "variance", "items", "volumes", "audit"] as const
            )
                .filter(k => sections[k])
                .join(",");

            await downloadBackendPdf({
                path: "/manager/reports/fb/pdf",
                params: {
                    period: data.period,
                    from: data.from,
                    to: data.to,
                    category: category !== "all" ? category : undefined,
                    dateFilter: dateFilter || undefined,
                    sections: enabledSections,
                    calendar: calendarMode,
                    locale: isAmharic ? "am" : "en",
                },
                fallbackFilename: filename,
                loadingMessage: t("downloadingBtn"),
                errorMessage: t("loadError"),
            });
        } finally {
            setExporting(false);
        }
    };

    const handlePrint = () => {
        if (!printAreaRef.current) return;
        const ok = openDashboardReportPrintWindow(
            `${data.restaurantName || data.branchName} - ${data.from} to ${data.to}`,
            printAreaRef.current.innerHTML,
        );
        if (!ok) {
            toast.info(t("printPopupBlocked"));
        }
    };

    const rangeLabel =
        data.from === data.to
            ? formatExportShortDate(data.from, calendarMode, isAmharic)
            : `${formatExportShortDate(data.from, calendarMode, isAmharic)} – ${formatExportShortDate(data.to, calendarMode, isAmharic)}`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-6">
            <div className="flex max-h-[94vh] w-full max-w-[1240px] flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
                    <div>
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {t("title")}
                        </h3>
                        <p className="text-[12px] text-muted-foreground">
                            {data.restaurantName
                                ? `${data.restaurantName} · ${data.branchName}`
                                : data.branchName}{" "}
                            · {rangeLabel} ({pages.length} {t("pagesWord")})
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-lg border border-hairline p-0.5 text-[11px]">
                            {(["ETHIOPIAN", "GREGORIAN"] as const).map(mode => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => setCalendarMode(mode)}
                                    className={cn(
                                        "cursor-pointer rounded-md px-2 py-1 font-medium transition-colors",
                                        calendarMode === mode
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {mode === "ETHIOPIAN"
                                        ? t("calEth")
                                        : t("calGreg")}
                                </button>
                            ))}
                        </div>

                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handlePrint}
                            className="h-9 gap-1.5"
                        >
                            <Printer className="size-3.5" />
                            {t("printBtn")}
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={exporting}
                            onClick={() => void handleDownloadPdf()}
                            className="h-9 gap-1.5 bg-brand text-white hover:bg-brand/90"
                        >
                            {exporting ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : (
                                <FileDown className="size-3.5" />
                            )}
                            {exporting
                                ? t("downloadingBtn")
                                : t("downloadPdfBtn")}
                        </Button>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={t("closeLabel")}
                            className="cursor-pointer rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-secondary/20 px-5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={category}
                            onChange={e => setCategory(e.target.value)}
                            className="h-8 rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none"
                        >
                            <option value="all">{t("allCategories")}</option>
                            {allCategories.map(catName => (
                                <option key={catName} value={catName}>
                                    {catName}
                                </option>
                            ))}
                        </select>

                        <select
                            value={dateFilter}
                            onChange={e => setDateFilter(e.target.value)}
                            className="h-8 rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none"
                        >
                            <option value="">{t("allDates")}</option>
                            {availableDates.map(d => (
                                <option key={d} value={d}>
                                    {formatExportShortDate(
                                        d,
                                        calendarMode,
                                        isAmharic,
                                    )}
                                </option>
                            ))}
                        </select>

                        <span className="text-[11px] text-muted-foreground">
                            {t("matchingItemsLabel")}:{" "}
                            <strong className="font-mono text-foreground">
                                {filteredSoldItems.length}
                            </strong>
                            {" · "}
                            {t("matchingOrdersLabel")}:{" "}
                            <strong className="font-mono text-foreground">
                                {filteredOrders.length}
                            </strong>
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {(
                            [
                                ["overview", t("secOverview")],
                                ["variance", t("secVariance")],
                                ["items", t("secItems")],
                                ["volumes", t("secVolumes")],
                                ["audit", t("secAudit")],
                            ] as const
                        ).map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => toggleSection(key)}
                                className={cn(
                                    "cursor-pointer rounded-md border px-2.5 py-1 font-medium transition-colors",
                                    sections[key]
                                        ? "border-brand/40 bg-brand/10 text-brand"
                                        : "border-hairline bg-card text-muted-foreground",
                                )}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950/60 sm:p-6">
                    <div
                        ref={printAreaRef}
                        className="mx-auto flex flex-col items-center gap-6"
                    >
                        {pages.map((desc, idx) => {
                            const pageNum = idx + 1;
                            const isFinalPage = pageNum === pages.length;

                            if (desc.kind === "overview") {
                                return (
                                    <FbOverviewPage
                                        key="overview"
                                        data={data}
                                        pageNum={pageNum}
                                        totalPages={pages.length}
                                        calendarMode={calendarMode}
                                        isAmharic={isAmharic}
                                        t={t}
                                        filterSummary={filterSummary}
                                        showSignatures={isFinalPage}
                                    />
                                );
                            }
                            if (desc.kind === "variance") {
                                return (
                                    <FbVariancePage
                                        key={`variance-${desc.chunkIndex}`}
                                        data={data}
                                        rows={desc.rows}
                                        startOffset={desc.startOffset}
                                        showDriversAndWaste={
                                            desc.showDriversAndWaste
                                        }
                                        pageNum={pageNum}
                                        totalPages={pages.length}
                                        calendarMode={calendarMode}
                                        isAmharic={isAmharic}
                                        t={t}
                                        filterSummary={filterSummary}
                                        showSignatures={isFinalPage}
                                    />
                                );
                            }
                            if (desc.kind === "items") {
                                return (
                                    <FbSoldItemsPage
                                        key={`items-${desc.chunkIndex}`}
                                        data={data}
                                        rows={desc.rows}
                                        totalCount={filteredSoldItems.length}
                                        startOffset={desc.startOffset}
                                        pageNum={pageNum}
                                        totalPages={pages.length}
                                        calendarMode={calendarMode}
                                        isAmharic={isAmharic}
                                        t={t}
                                        filterSummary={filterSummary}
                                        showSignatures={isFinalPage}
                                    />
                                );
                            }
                            if (desc.kind === "volumes") {
                                return (
                                    <FbVolumesPage
                                        key="volumes"
                                        data={data}
                                        pageNum={pageNum}
                                        totalPages={pages.length}
                                        calendarMode={calendarMode}
                                        isAmharic={isAmharic}
                                        t={t}
                                        filterSummary={filterSummary}
                                        showSignatures={isFinalPage}
                                    />
                                );
                            }
                            return (
                                <FbAuditPage
                                    key={`audit-${desc.chunkIndex}`}
                                    data={data}
                                    rows={desc.rows}
                                    totalCount={filteredOrders.length}
                                    startOffset={desc.startOffset}
                                    pageNum={pageNum}
                                    totalPages={pages.length}
                                    calendarMode={calendarMode}
                                    isAmharic={isAmharic}
                                    t={t}
                                    filterSummary={filterSummary}
                                    showSignatures={isFinalPage}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
