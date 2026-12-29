import {
    getEthiopianDateDetails,
    parseYmdToLocalDate,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import type {
    StoreSheetDayMeta,
    StoreSheetItemRow,
} from "@/context/services/inventoryApi";

export interface StoreSheetPdfPage {
    pageIndex: number;
    totalPages: number;
    daySliceIndex: number;
    totalDaySlices: number;
    rowSliceIndex: number;
    totalRowSlices: number;
    days: StoreSheetDayMeta[];
    dayOffset: number;
    items: StoreSheetItemRow[];
    blankRowsCount: number;
}

/**
 * Formats a YYYY-MM-DD calendar date in `MM/DD/YYYY` for Store Sheet headers.
 * Matches paper form style e.g. `04/01/2019` (Ethiopian) or `12/27/2026` (Gregorian).
 */
export function formatStoreSheetDate(
    ymd: string,
    mode: CalendarMode = "ETHIOPIAN",
): string {
    const date = parseYmdToLocalDate(ymd);
    if (mode === "ETHIOPIAN") {
        const eth = getEthiopianDateDetails(date);
        const mm = String(eth.month).padStart(2, "0");
        const dd = String(eth.date).padStart(2, "0");
        return `${mm}/${dd}/${eth.year}`;
    }
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${mm}/${dd}/${date.getFullYear()}`;
}

/**
 * Formats period code for printable form title, e.g. `2019 04` or `2019 04/01 - 04/07`.
 */
export function formatStoreSheetPeriodCode(
    fromYmd: string,
    toYmd: string,
    mode: CalendarMode = "ETHIOPIAN",
): string {
    const fromDate = parseYmdToLocalDate(fromYmd);
    const toDate = parseYmdToLocalDate(toYmd);

    if (mode === "ETHIOPIAN") {
        const e1 = getEthiopianDateDetails(fromDate);
        const e2 = getEthiopianDateDetails(toDate);
        const m1 = String(e1.month).padStart(2, "0");
        const d1 = String(e1.date).padStart(2, "0");
        const m2 = String(e2.month).padStart(2, "0");
        const d2 = String(e2.date).padStart(2, "0");
        if (e1.year === e2.year && e1.month === e2.month) {
            return e1.date === e2.date
                ? `${e1.year} ${m1}/${d1}`
                : `${e1.year} ${m1} (${m1}/${d1}–${d2})`;
        }
        return `${m1}/${d1}/${e1.year} – ${m2}/${d2}/${e2.year}`;
    }

    const fromFormatted = formatStoreSheetDate(fromYmd, "GREGORIAN");
    const toFormatted = formatStoreSheetDate(toYmd, "GREGORIAN");
    return fromYmd === toYmd
        ? fromFormatted
        : `${fromFormatted} – ${toFormatted}`;
}

/**
 * Formats a sheet cell number cleanly, leaving zero In/Out cells blank like paper forms.
 */
export function formatStoreSheetCell(
    value: number,
    options: { showZero?: boolean; blank?: boolean } = {},
): string {
    if (options.blank) return "";
    if (value === 0 && !options.showZero) return "";
    return Number(value).toLocaleString("en-US", {
        maximumFractionDigits: 3,
    });
}

/**
 * Splits a multi-day, multi-item Store Sheet into printable A4 Landscape pages.
 * Each page holds at most `daysPerPage` date groups and `rowsPerPage` items.
 */
export function paginateStoreSheet(params: {
    days: StoreSheetDayMeta[];
    items: StoreSheetItemRow[];
    daysPerPage?: number;
    rowsPerPage?: number;
    minBlankRows?: number;
}): StoreSheetPdfPage[] {
    const daysPerPage = Math.max(1, Math.min(7, params.daysPerPage ?? 5));
    const rowsPerPage = Math.max(5, Math.min(35, params.rowsPerPage ?? 24));
    const minBlankRows = Math.max(0, params.minBlankRows ?? 0);

    const daySlices: Array<{ days: StoreSheetDayMeta[]; offset: number }> = [];
    for (let i = 0; i < params.days.length; i += daysPerPage) {
        daySlices.push({
            days: params.days.slice(i, i + daysPerPage),
            offset: i,
        });
    }
    if (daySlices.length === 0) {
        daySlices.push({ days: [], offset: 0 });
    }

    const rowSlices: Array<{
        items: StoreSheetItemRow[];
        blankRowsCount: number;
    }> = [];
    if (params.items.length === 0) {
        rowSlices.push({
            items: [],
            blankRowsCount: Math.max(12, minBlankRows),
        });
    } else {
        for (let i = 0; i < params.items.length; i += rowsPerPage) {
            const slice = params.items.slice(i, i + rowsPerPage);
            const deficit =
                slice.length < minBlankRows ? minBlankRows - slice.length : 0;
            rowSlices.push({
                items: slice,
                blankRowsCount: deficit,
            });
        }
    }

    const pages: StoreSheetPdfPage[] = [];
    const totalPages = daySlices.length * rowSlices.length;
    let pageIndex = 0;

    for (let rIdx = 0; rIdx < rowSlices.length; rIdx++) {
        for (let dIdx = 0; dIdx < daySlices.length; dIdx++) {
            pages.push({
                pageIndex,
                totalPages,
                daySliceIndex: dIdx,
                totalDaySlices: daySlices.length,
                rowSliceIndex: rIdx,
                totalRowSlices: rowSlices.length,
                days: daySlices[dIdx].days,
                dayOffset: daySlices[dIdx].offset,
                items: rowSlices[rIdx].items,
                blankRowsCount: rowSlices[rIdx].blankRowsCount,
            });
            pageIndex += 1;
        }
    }

    return pages;
}

export function slugifySheetFilename(name: string): string {
    return (
        name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "store-sheet"
    );
}

/**
 * Opens a real visible A4 Landscape print window from the rendered Store Sheet pages.
 */
export function openStoreSheetPrintWindow(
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
  .store-sheet-print-page {
    width: 100% !important;
    min-height: auto !important;
    box-shadow: none !important;
    border: none !important;
    padding: 4mm !important;
    margin: 0 !important;
    page-break-after: always;
    break-after: page;
  }
  .store-sheet-print-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1px solid #334155; padding: 3px 4px; font-size: 10px; }
  th { background: #f8fafc; font-weight: 700; }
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
