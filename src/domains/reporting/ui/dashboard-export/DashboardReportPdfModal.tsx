"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FileDown, Printer, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    useExportDashboardReportQuery,
    type ManagerDashboardPeriod,
} from "@/context/services/managerDashboardApi";
import {
    getSavedCalendarMode,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import { downloadBackendPdf } from "@/lib/backendPdfDownload";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    DailyBreakdownPage,
    ExecutiveSummaryPage,
    OperationsBreakdownPage,
    OrdersDetailPage,
    type DashboardExportTranslate,
} from "./DashboardReportSections";
import {
    buildDashboardReportPages,
    formatExportShortDate,
    openDashboardReportPrintWindow,
    slugifyReportFilename,
    type DashboardReportSectionFlags,
} from "./dashboardExportHelpers";

type Props = {
    open: boolean;
    onClose: () => void;
    audience: "manager" | "owner";
    period: ManagerDashboardPeriod;
    fromDate?: string;
    toDate?: string;
    scope?: "branch" | "all";
};

export default function DashboardReportPdfModal({
    open,
    onClose,
    audience,
    period,
    fromDate,
    toDate,
    scope = "branch",
}: Props) {
    const tRaw = useTranslations("dashboardExport");
    const t = tRaw as unknown as DashboardExportTranslate;
    const locale = useLocale();
    const isAmharic = locale === "am";

    const [branchId, setBranchId] = useState("");
    const [waiterId, setWaiterId] = useState("");
    const [source, setSource] = useState("ALL");
    const [status, setStatus] = useState("ALL");
    const [calendarMode, setCalendarMode] = useState<CalendarMode>(() =>
        getSavedCalendarMode(),
    );
    const [sections, setSections] = useState<DashboardReportSectionFlags>({
        summary: true,
        operations: true,
        orders: true,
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

    const queryParams = useMemo(
        () => ({
            period,
            ...(period === "custom" && fromDate && toDate
                ? { fromDate, toDate }
                : {}),
            scope,
            ...(branchId ? { branchId } : {}),
            ...(waiterId ? { waiterId } : {}),
            ...(source !== "ALL" ? { source } : {}),
            ...(status !== "ALL" ? { status } : {}),
        }),
        [period, fromDate, toDate, scope, branchId, waiterId, source, status],
    );

    const { data, isLoading, isFetching, isError } =
        useExportDashboardReportQuery(queryParams, { skip: !open });

    const report = data?.data;

    const pages = useMemo(
        () => (report ? buildDashboardReportPages(report, sections) : []),
        [report, sections],
    );

    if (!open) return null;

    const filterParts: string[] = [];
    if (waiterId && report) {
        const w = report.filterOptions.waiters.find(x => x.id === waiterId);
        if (w) filterParts.push(`${t("colWaiter")}: ${w.name}`);
    }
    if (source !== "ALL") filterParts.push(`${t("sourceLabel")}: ${source}`);
    if (status !== "ALL") filterParts.push(`${t("statusLabel")}: ${status}`);
    const filterSummary = filterParts.length ? filterParts.join(" · ") : null;

    const toggleSection = (key: keyof DashboardReportSectionFlags) => {
        setSections(prev => {
            const next = { ...prev, [key]: !prev[key] };
            if (!next.summary && !next.operations && !next.orders) {
                return prev;
            }
            return next;
        });
    };

    const handleDownloadPdf = async () => {
        if (!report) return;
        setExporting(true);
        try {
            const filename = `${slugifyReportFilename(report.restaurantName)}-${audience}-report-${report.fromDate}-to-${report.toDate}.pdf`;
            const enabledSections = (
                ["summary", "operations", "orders"] as const
            )
                .filter(k => sections[k])
                .join(",");

            await downloadBackendPdf({
                path: "/manager/dashboard/export/pdf",
                params: {
                    period,
                    ...(period === "custom" && fromDate && toDate
                        ? { fromDate, toDate }
                        : {}),
                    scope,
                    branchId: branchId || undefined,
                    waiterId: waiterId || undefined,
                    source: source !== "ALL" ? source : undefined,
                    status: status !== "ALL" ? status : undefined,
                    sections: enabledSections,
                    calendar: calendarMode,
                    locale: isAmharic ? "am" : "en",
                    audience,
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
        if (!printAreaRef.current || !report) return;
        const ok = openDashboardReportPrintWindow(
            `${report.restaurantName} - ${report.periodLabel}`,
            printAreaRef.current.innerHTML,
        );
        if (!ok) {
            toast.info(t("printPopupBlocked"));
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-6">
            <div className="flex max-h-[94vh] w-full max-w-[1240px] flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
                    <div>
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {audience === "owner"
                                ? t("ownerModalTitle")
                                : t("managerModalTitle")}
                        </h3>
                        <p className="text-[12px] text-muted-foreground">
                            {report
                                ? `${report.restaurantName} · ${report.branchName} · ${formatExportShortDate(report.fromDate, calendarMode, isAmharic)} – ${formatExportShortDate(report.toDate, calendarMode, isAmharic)} (${pages.length} ${t("pagesWord")})`
                                : t("loadingReport")}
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
                            disabled={isLoading || !report}
                            onClick={handlePrint}
                            className="h-9 gap-1.5"
                        >
                            <Printer className="size-3.5" />
                            {t("printBtn")}
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={exporting || isLoading || !report}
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
                            className="cursor-pointer rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary"
                            aria-label="Close"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-secondary/20 px-5 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        {scope === "all" &&
                        (report?.filterOptions.branches.length ?? 0) > 1 ? (
                            <select
                                value={branchId}
                                onChange={e => setBranchId(e.target.value)}
                                className="h-8 rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none"
                            >
                                <option value="">{t("allBranches")}</option>
                                {report?.filterOptions.branches.map(b => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        ) : null}

                        <select
                            value={waiterId}
                            onChange={e => setWaiterId(e.target.value)}
                            className="h-8 rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none"
                        >
                            <option value="">{t("allWaiters")}</option>
                            {(report?.filterOptions.waiters ?? []).map(w => (
                                <option key={w.id} value={w.id}>
                                    {w.name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={source}
                            onChange={e => setSource(e.target.value)}
                            className="h-8 rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none"
                        >
                            <option value="ALL">{t("allSources")}</option>
                            <option value="DINE_IN">{t("sourceDineIn")}</option>
                            <option value="CALL_PICKUP">
                                {t("sourcePickup")}
                            </option>
                            <option value="ROOM">{t("sourceRoom")}</option>
                            <option value="OUTSIDE">
                                {t("sourceOutside")}
                            </option>
                        </select>

                        <select
                            value={status}
                            onChange={e => setStatus(e.target.value)}
                            className="h-8 rounded-lg border border-hairline bg-card px-2 text-xs text-foreground outline-none"
                        >
                            <option value="ALL">{t("allStatuses")}</option>
                            <option value="PAID">{t("statusPaid")}</option>
                            <option value="UNPAID">{t("statusUnpaid")}</option>
                            <option value="HAS_CANCELLED">
                                {t("statusCancelled")}
                            </option>
                        </select>

                        {isFetching ? (
                            <RestorchSpinner className="size-3.5 text-brand" />
                        ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {(
                            [
                                ["summary", t("secSummary")],
                                ["operations", t("secOperations")],
                                ["orders", t("secOrders")],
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
                    {isLoading ? (
                        <div className="flex min-h-[300px] items-center justify-center gap-2 text-sm text-muted-foreground">
                            <RestorchSpinner className="size-5" />
                            {t("loadingReport")}
                        </div>
                    ) : isError || !report ? (
                        <div className="py-16 text-center text-sm text-destructive">
                            {t("loadError")}
                        </div>
                    ) : (
                        <div
                            ref={printAreaRef}
                            className="mx-auto flex flex-col items-center gap-6"
                        >
                            {pages.map((desc, idx) => {
                                const pageNum = idx + 1;
                                const isFinalPage = pageNum === pages.length;

                                if (desc.kind === "summary") {
                                    return (
                                        <ExecutiveSummaryPage
                                            key="summary"
                                            report={report}
                                            audience={audience}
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
                                if (desc.kind === "operations-main") {
                                    return (
                                        <OperationsBreakdownPage
                                            key="operations-main"
                                            report={report}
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
                                if (desc.kind === "daily-breakdown") {
                                    return (
                                        <DailyBreakdownPage
                                            key={`daily-${desc.chunkIndex}`}
                                            report={report}
                                            rows={desc.rows}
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
                                    <OrdersDetailPage
                                        key={`orders-${desc.chunkIndex}`}
                                        report={report}
                                        rows={desc.rows}
                                        startOffset={desc.startOffset}
                                        isLastOrdersPage={desc.isLastOrdersPage}
                                        pageNum={pageNum}
                                        totalPages={pages.length}
                                        calendarMode={calendarMode}
                                        isAmharic={isAmharic}
                                        t={t}
                                        filterSummary={filterSummary}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
