"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FileDown, Printer, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    getSavedCalendarMode,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import { downloadBackendPdf } from "@/lib/backendPdfDownload";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type {
    StoreSheetDayMeta,
    StoreSheetItemRow,
    StoreSheetQuery,
} from "@/context/services/inventoryApi";
import {
    formatStoreSheetCell,
    formatStoreSheetDate,
    formatStoreSheetPeriodCode,
    openStoreSheetPrintWindow,
    paginateStoreSheet,
    slugifySheetFilename,
} from "./storeSheetHelpers";

type Props = {
    open: boolean;
    onClose: () => void;
    restaurantName: string;
    storeName: string;
    categoryLabel?: string | null;
    fromYmd: string;
    toYmd: string;
    days: StoreSheetDayMeta[];
    items: StoreSheetItemRow[];
    pdfQuery?: StoreSheetQuery;
};

export default function StoreSheetPdfModal({
    open,
    onClose,
    restaurantName,
    storeName,
    categoryLabel,
    fromYmd,
    toYmd,
    days,
    items,
    pdfQuery,
}: Props) {
    const t = useTranslations("inventory");
    const locale = useLocale();
    const [fillMode, setFillMode] = useState<"filled" | "blank">("filled");
    const [calendarMode, setCalendarMode] = useState<CalendarMode>(() =>
        getSavedCalendarMode(),
    );
    const [headerScript, setHeaderScript] = useState<"am" | "en">("am");
    const [daysPerPage, setDaysPerPage] = useState<4 | 5 | 6>(4);
    const [exporting, setExporting] = useState(false);

    const printAreaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    const pages = useMemo(
        () =>
            paginateStoreSheet({
                days,
                items,
                daysPerPage,
                rowsPerPage: 25,
                minBlankRows: fillMode === "blank" ? 22 : 10,
            }),
        [days, items, daysPerPage, fillMode],
    );

    if (!open) return null;

    const periodCode = formatStoreSheetPeriodCode(fromYmd, toYmd, calendarMode);
    const formTitle = `${storeName}  ${periodCode}  FORM`;

    const colLabels =
        headerScript === "am"
            ? {
                  item: "ዝርዝር",
                  inStore: "እስቶር ያለ",
                  inQty: "ወደ እስቶር የገባ",
                  outQty: "ከእስቶር የወጣ",
              }
            : {
                  item: t("storeSheetColItem"),
                  inStore: t("storeSheetColInStore"),
                  inQty: t("storeSheetColIn"),
                  outQty: t("storeSheetColOut"),
              };

    const handleDownloadPdf = async () => {
        setExporting(true);
        try {
            const filename = `${slugifySheetFilename(storeName)}-${fromYmd}-to-${toYmd}.pdf`;
            await downloadBackendPdf({
                path: "/inventory/analytics/store-sheet/pdf",
                params: {
                    range: pdfQuery?.range,
                    from: pdfQuery?.from ?? fromYmd,
                    to: pdfQuery?.to ?? toYmd,
                    locationId: pdfQuery?.locationId,
                    q: pdfQuery?.q,
                    categoryId: pdfQuery?.categoryId,
                    itemKind: pdfQuery?.itemKind,
                    onlyActive: pdfQuery?.onlyActive,
                    calendar: calendarMode,
                    fillMode,
                    headerScript,
                    daysPerPage,
                    locale,
                },
                fallbackFilename: filename,
                loadingMessage: t("storeSheetDownloadingBtn"),
                errorMessage: t("analyticsError"),
            });
        } finally {
            setExporting(false);
        }
    };

    const handlePrint = () => {
        if (!printAreaRef.current) return;
        const ok = openStoreSheetPrintWindow(
            formTitle,
            printAreaRef.current.innerHTML,
        );
        if (!ok) {
            toast.info(t("storeSheetPrintPopupBlocked"));
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-6">
            <div className="flex max-h-[94vh] w-full max-w-[1220px] flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
                    <div>
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {t("storeSheetPdfTitle")}
                        </h3>
                        <p className="text-[12px] text-muted-foreground">
                            {storeName} ·{" "}
                            {t("storeSheetPdfMeta", {
                                items: items.length,
                                days: days.length,
                                pages: pages.length,
                            })}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-lg border border-hairline p-0.5 text-[11px]">
                            {(["filled", "blank"] as const).map(mode => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => setFillMode(mode)}
                                    className={cn(
                                        "cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors",
                                        fillMode === mode
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {mode === "filled"
                                        ? t("storeSheetPdfFilled")
                                        : t("storeSheetPdfBlank")}
                                </button>
                            ))}
                        </div>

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
                                        ? t("storeSheetCalEth")
                                        : t("storeSheetCalGreg")}
                                </button>
                            ))}
                        </div>

                        <div className="flex rounded-lg border border-hairline p-0.5 text-[11px]">
                            {(["am", "en"] as const).map(script => (
                                <button
                                    key={script}
                                    type="button"
                                    onClick={() => setHeaderScript(script)}
                                    className={cn(
                                        "cursor-pointer rounded-md px-2 py-1 font-medium transition-colors",
                                        headerScript === script
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {script === "am" ? "አማ" : "EN"}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-0.5 rounded-lg border border-hairline p-0.5 text-[11px]">
                            <span className="px-1.5 text-[10px] text-muted-foreground">
                                {t("storeSheetDaysPerPage")}
                            </span>
                            {([4, 5, 6] as const).map(n => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => setDaysPerPage(n)}
                                    className={cn(
                                        "cursor-pointer rounded-md px-2 py-1 font-semibold tabular-nums transition-colors",
                                        daysPerPage === n
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {n}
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
                            {t("storeSheetPrintBtn")}
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={exporting}
                            onClick={() => void handleDownloadPdf()}
                            className="h-9 gap-1.5 bg-amber-600 text-white hover:bg-amber-700"
                        >
                            {exporting ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : (
                                <FileDown className="size-3.5" />
                            )}
                            {exporting
                                ? t("storeSheetDownloadingBtn")
                                : t("storeSheetExportPdf")}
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

                <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950/60 sm:p-6">
                    <div
                        ref={printAreaRef}
                        className="mx-auto flex flex-col items-center gap-6"
                    >
                        {pages.map(page => (
                            <div
                                key={`${page.rowSliceIndex}-${page.daySliceIndex}`}
                                className="store-sheet-print-page flex h-[793px] w-[1122px] shrink-0 flex-col justify-between overflow-hidden rounded-lg border border-slate-300 bg-white px-6 py-5 text-slate-900 shadow-sm"
                            >
                                <div>
                                    <div className="relative mb-2.5 text-center">
                                        {restaurantName ? (
                                            <div className="text-[16px] font-bold tracking-tight text-slate-900">
                                                {restaurantName}
                                            </div>
                                        ) : null}
                                        <div className="text-[13px] font-semibold tracking-wide text-slate-800">
                                            {formTitle}
                                        </div>
                                        <div className="absolute right-0 top-0 text-right text-[10px] text-slate-500">
                                            {categoryLabel ? (
                                                <div className="font-medium text-slate-700">
                                                    {categoryLabel}
                                                </div>
                                            ) : null}
                                            <div>
                                                {t("storeSheetPdfPageOf", {
                                                    current: page.pageIndex + 1,
                                                    total: page.totalPages,
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    <table className="w-full table-fixed border-collapse border border-slate-700 text-[10px]">
                                        <thead>
                                            <tr className="bg-slate-100 text-slate-900">
                                                <th
                                                    rowSpan={2}
                                                    className="w-[178px] border border-slate-700 px-2 py-1 text-left text-[10px] font-bold"
                                                >
                                                    {colLabels.item}
                                                </th>
                                                {page.days.map(day => (
                                                    <th
                                                        key={day.date}
                                                        colSpan={3}
                                                        className="border border-slate-700 px-1 py-1 text-center text-[10.5px] font-bold tracking-wide"
                                                    >
                                                        {formatStoreSheetDate(
                                                            day.date,
                                                            calendarMode,
                                                        )}
                                                    </th>
                                                ))}
                                            </tr>
                                            <tr className="bg-slate-50 text-slate-800">
                                                {page.days.map(day => (
                                                    <DaySubHeaders
                                                        key={`${day.date}-sub`}
                                                        inStore={
                                                            colLabels.inStore
                                                        }
                                                        inQty={colLabels.inQty}
                                                        outQty={
                                                            colLabels.outQty
                                                        }
                                                    />
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {page.items.map((item, rIdx) => (
                                                <tr
                                                    key={item.ingredientId}
                                                    className={cn(
                                                        rIdx % 2 === 1 &&
                                                            "bg-slate-50/40",
                                                    )}
                                                >
                                                    <td className="h-[22px] truncate border border-slate-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-900">
                                                        <span>{item.name}</span>
                                                        <span className="ml-1 text-[8px] font-normal text-slate-500">
                                                            ({item.unit})
                                                        </span>
                                                    </td>
                                                    {page.days.map(
                                                        (day, dIdx) => {
                                                            const cell =
                                                                item.days[
                                                                    page.dayOffset +
                                                                        dIdx
                                                                ];
                                                            const blank =
                                                                fillMode ===
                                                                    "blank" ||
                                                                day.isFuture ||
                                                                !cell;
                                                            return (
                                                                <DayValueCells
                                                                    key={`${item.ingredientId}-${day.date}`}
                                                                    inStore={formatStoreSheetCell(
                                                                        cell?.inStore ??
                                                                            0,
                                                                        {
                                                                            blank,
                                                                            showZero: false,
                                                                        },
                                                                    )}
                                                                    inQty={formatStoreSheetCell(
                                                                        cell?.inQty ??
                                                                            0,
                                                                        {
                                                                            blank,
                                                                            showZero: false,
                                                                        },
                                                                    )}
                                                                    outQty={formatStoreSheetCell(
                                                                        cell?.outQty ??
                                                                            0,
                                                                        {
                                                                            blank,
                                                                            showZero: false,
                                                                        },
                                                                    )}
                                                                />
                                                            );
                                                        },
                                                    )}
                                                </tr>
                                            ))}
                                            {Array.from({
                                                length: page.blankRowsCount,
                                            }).map((_, bIdx) => (
                                                <tr key={`blank-${bIdx}`}>
                                                    <td className="h-[22px] border border-slate-500 px-1.5 py-0.5">
                                                        &nbsp;
                                                    </td>
                                                    {page.days.map(day => (
                                                        <DayValueCells
                                                            key={`blank-${bIdx}-${day.date}`}
                                                            inStore=""
                                                            inQty=""
                                                            outQty=""
                                                        />
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-3 flex items-center justify-between border-t border-slate-300 pt-2 text-[10px] text-slate-700">
                                    <span>
                                        {t("storeSheetSignPrepared")}:
                                        _______________________
                                    </span>
                                    <span>
                                        {t("storeSheetSignStorekeeper")}:
                                        _______________________
                                    </span>
                                    <span>
                                        {t("storeSheetSignApproved")}:
                                        _______________________ (
                                        {locale === "am" ? "ቀን" : "Date"}:
                                        ______)
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function DaySubHeaders({
    inStore,
    inQty,
    outQty,
}: {
    inStore: string;
    inQty: string;
    outQty: string;
}) {
    return (
        <>
            <th className="border border-slate-700 px-0.5 py-1 text-center text-[8.5px] font-semibold leading-tight">
                {inStore}
            </th>
            <th className="border border-slate-700 px-0.5 py-1 text-center text-[8.5px] font-semibold leading-tight">
                {inQty}
            </th>
            <th className="border border-slate-700 px-0.5 py-1 text-center text-[8.5px] font-semibold leading-tight">
                {outQty}
            </th>
        </>
    );
}

function DayValueCells({
    inStore,
    inQty,
    outQty,
}: {
    inStore: string;
    inQty: string;
    outQty: string;
}) {
    return (
        <>
            <td className="h-[22px] border border-slate-600 px-1 py-0.5 text-center text-[9.5px] font-medium tabular-nums text-slate-900">
                {inStore || "\u00A0"}
            </td>
            <td className="h-[22px] border border-slate-600 px-1 py-0.5 text-center text-[9.5px] tabular-nums text-emerald-800">
                {inQty || "\u00A0"}
            </td>
            <td className="h-[22px] border border-slate-600 px-1 py-0.5 text-center text-[9.5px] tabular-nums text-rose-800">
                {outQty || "\u00A0"}
            </td>
        </>
    );
}
