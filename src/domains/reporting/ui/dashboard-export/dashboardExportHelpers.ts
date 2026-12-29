import type {
    DashboardExportDailyRow,
    DashboardExportData,
    DashboardExportOrderRow,
} from "@/context/services/managerDashboardApi";
import {
    getEthiopianDateDetails,
    parseYmdToLocalDate,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";

export const EXPORT_ORDERS_PER_PAGE = 18;
export const EXPORT_DAILY_ROWS_PER_PAGE = 18;

export function formatExportCurrency(
    value: number,
    currencyCode = "ETB",
): string {
    const num = Number(value || 0);
    const formatted = num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return `${currencyCode} ${formatted}`;
}

export function formatExportShortDate(
    ymd: string,
    mode: CalendarMode,
    isAmharic: boolean,
): string {
    if (!ymd) return "";
    const date = parseYmdToLocalDate(ymd);
    if (mode === "ETHIOPIAN") {
        const eth = getEthiopianDateDetails(date);
        return isAmharic
            ? `${eth.monthNameAm} ${eth.date}፣ ${eth.year}`
            : `${eth.monthNameEn} ${eth.date}, ${eth.year}`;
    }
    return date.toLocaleDateString(isAmharic ? "am-ET" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export function formatOrderTimestamp(
    iso: string,
    mode: CalendarMode,
    isAmharic: boolean,
): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const timeStr = date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
    if (mode === "ETHIOPIAN") {
        const eth = getEthiopianDateDetails(date);
        const mm = String(eth.month).padStart(2, "0");
        const dd = String(eth.date).padStart(2, "0");
        return `${mm}/${dd} ${timeStr}`;
    }
    const dayStr = date.toLocaleDateString(isAmharic ? "am-ET" : "en-US", {
        month: "short",
        day: "numeric",
    });
    return `${dayStr} ${timeStr}`;
}

export interface DashboardReportSectionFlags {
    summary: boolean;
    operations: boolean;
    orders: boolean;
}

export type DashboardReportPageDescriptor =
    | { kind: "summary" }
    | { kind: "operations-main" }
    | {
          kind: "daily-breakdown";
          rows: DashboardExportDailyRow[];
          chunkIndex: number;
      }
    | {
          kind: "orders";
          rows: DashboardExportOrderRow[];
          startOffset: number;
          isLastOrdersPage: boolean;
          chunkIndex: number;
      };

export function buildDashboardReportPages(
    report: DashboardExportData,
    sections: DashboardReportSectionFlags,
): DashboardReportPageDescriptor[] {
    const pages: DashboardReportPageDescriptor[] = [];

    if (sections.summary) {
        pages.push({ kind: "summary" });
    }

    if (sections.operations) {
        pages.push({ kind: "operations-main" });
        if (report.dailyBreakdown.length > 0) {
            for (
                let i = 0;
                i < report.dailyBreakdown.length;
                i += EXPORT_DAILY_ROWS_PER_PAGE
            ) {
                pages.push({
                    kind: "daily-breakdown",
                    rows: report.dailyBreakdown.slice(
                        i,
                        i + EXPORT_DAILY_ROWS_PER_PAGE,
                    ),
                    chunkIndex: i,
                });
            }
        }
    }

    if (sections.orders) {
        const orders = report.orders;
        if (orders.length === 0) {
            pages.push({
                kind: "orders",
                rows: [],
                startOffset: 0,
                isLastOrdersPage: true,
                chunkIndex: 0,
            });
        } else {
            for (let i = 0; i < orders.length; i += EXPORT_ORDERS_PER_PAGE) {
                const slice = orders.slice(i, i + EXPORT_ORDERS_PER_PAGE);
                const isLast = i + EXPORT_ORDERS_PER_PAGE >= orders.length;
                pages.push({
                    kind: "orders",
                    rows: slice,
                    startOffset: i,
                    isLastOrdersPage: isLast,
                    chunkIndex: i,
                });
            }
        }
    }

    return pages;
}

export function slugifyReportFilename(name: string): string {
    return (
        name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "dashboard-report"
    );
}

export function openDashboardReportPrintWindow(
    title: string,
    innerHtml: string,
): boolean {
    const win = window.open("", "_blank", "width=1180,height=820");
    if (!win) return false;

    const safeTitle = title
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  @page { size: A4 landscape; margin: 7mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: "Noto Sans Ethiopic", "Nyala", "Segoe UI", system-ui, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .dashboard-print-page {
    width: 100% !important;
    height: auto !important;
    min-height: auto !important;
    box-shadow: none !important;
    border: none !important;
    padding: 4mm !important;
    margin: 0 !important;
    page-break-after: always;
    break-after: page;
  }
  .dashboard-print-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  table { width: 100%; border-collapse: collapse; }
</style>
</head>
<body>${innerHtml}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
        win.print();
    }, 250);
    return true;
}
