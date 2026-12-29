"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    ChevronLeft,
    ChevronRight,
    FileDown,
    FilterX,
    RotateCcw,
    Search,
    Store,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import EmptyState from "@/components/custom/molecules/EmptyState";
import { Button } from "@/components/ui/button";
import {
    useGetInventoryStoreSheetQuery,
    useListInventoryLocationsQuery,
} from "@/context/services/inventoryApi";
import {
    getSavedCalendarMode,
    type CalendarMode,
} from "@/lib/ethiopian-calendar";
import { cn } from "@/lib/utils";
import InventoryAnalyticsRangePicker, {
    toAnalyticsQuery,
    type AnalyticsRangeState,
} from "./InventoryAnalyticsRangePicker";
import StoreSheetPdfModal from "./StoreSheetPdfModal";
import {
    formatStoreSheetCell,
    formatStoreSheetDate,
} from "./storeSheetHelpers";

const SHEET_PAGE_SIZE = 20;

type Props = {
    rangeState: AnalyticsRangeState;
    initialLocationId?: string;
    className?: string;
};

export default function InventoryStoreSheetPanel({
    rangeState,
    initialLocationId,
    className,
}: Props) {
    const t = useTranslations("inventory");
    const [overrideRange, setOverrideRange] =
        useState<AnalyticsRangeState | null>(null);
    const effectiveRange = overrideRange ?? rangeState;
    const analyticsQuery = useMemo(
        () => toAnalyticsQuery(effectiveRange),
        [effectiveRange],
    );

    const [locationId, setLocationId] = useState<string>(
        initialLocationId ?? "",
    );
    const [search, setSearch] = useState("");
    const [kindFilter, setKindFilter] = useState("ALL");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [onlyActive, setOnlyActive] = useState(true);
    const [page, setPage] = useState(1);
    const [pdfOpen, setPdfOpen] = useState(false);
    const [calendarMode, setCalendarMode] = useState<CalendarMode>(() =>
        getSavedCalendarMode(),
    );

    useEffect(() => {
        const handler = (e: Event) => {
            const next = (e as CustomEvent<CalendarMode>).detail;
            if (next === "ETHIOPIAN" || next === "GREGORIAN") {
                setCalendarMode(next);
            }
        };
        window.addEventListener("calendar_mode_changed", handler);
        return () =>
            window.removeEventListener("calendar_mode_changed", handler);
    }, []);

    const { data: locRes } = useListInventoryLocationsQuery();
    const locations = useMemo(() => locRes?.data ?? [], [locRes?.data]);

    const {
        data: sheetRes,
        isLoading,
        isFetching,
        isError,
    } = useGetInventoryStoreSheetQuery({
        ...analyticsQuery,
        locationId: locationId || undefined,
    });

    const sheet = sheetRes?.data;

    const effectiveLocationId =
        locationId || sheet?.location?.id || locations[0]?.id || "";
    const selectedLocation = useMemo(
        () =>
            locations.find(l => l.id === effectiveLocationId) ??
            (sheet?.location
                ? {
                      id: sheet.location.id,
                      name: sheet.location.name,
                      code: sheet.location.code,
                      type: sheet.location.type,
                  }
                : null),
        [locations, effectiveLocationId, sheet?.location],
    );

    const categoryOptions = useMemo(() => {
        const map = new Map<string, string>();
        for (const item of sheet?.items ?? []) {
            if (item.categoryId && item.categoryName) {
                map.set(item.categoryId, item.categoryName);
            }
        }
        return Array.from(map.entries())
            .map(([id, name]) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [sheet?.items]);

    const filteredItems = useMemo(() => {
        const raw = sheet?.items ?? [];
        const needle = search.trim().toLowerCase();
        return raw.filter(item => {
            if (onlyActive && !item.hasActivity) return false;
            if (kindFilter !== "ALL" && item.itemKind !== kindFilter) {
                return false;
            }
            if (categoryFilter === "NONE") {
                if (item.categoryId) return false;
            } else if (
                categoryFilter !== "ALL" &&
                item.categoryId !== categoryFilter
            ) {
                return false;
            }
            if (needle) {
                const hay =
                    `${item.name} ${item.unit} ${item.categoryName ?? ""}`.toLowerCase();
                if (!hay.includes(needle)) return false;
            }
            return true;
        });
    }, [sheet?.items, search, kindFilter, categoryFilter, onlyActive]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredItems.length / SHEET_PAGE_SIZE),
    );
    const safePage = Math.min(page, totalPages);
    const pageItems = useMemo(
        () =>
            filteredItems.slice(
                (safePage - 1) * SHEET_PAGE_SIZE,
                safePage * SHEET_PAGE_SIZE,
            ),
        [filteredItems, safePage],
    );

    const activeCategoryLabel =
        categoryFilter === "ALL"
            ? null
            : categoryFilter === "NONE"
              ? t("analyticsFilterUncategorized")
              : (categoryOptions.find(c => c.id === categoryFilter)?.name ??
                null);

    const hasFilters =
        Boolean(search.trim()) ||
        kindFilter !== "ALL" ||
        categoryFilter !== "ALL";

    const resetFilters = () => {
        setSearch("");
        setKindFilter("ALL");
        setCategoryFilter("ALL");
        setPage(1);
    };

    const kindLabel = (kind: string) => {
        if (kind === "RAW") return t("itemKindRaw");
        if (kind === "PRODUCED") return t("itemKindProduced");
        if (kind === "FINISHED") return t("itemKindFinished");
        return kind;
    };

    const storeDisplayName =
        selectedLocation?.name || t("storeSheetDefaultStore");

    if (isLoading && !sheet) {
        return (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-gray">
                <RestorchSpinner className="size-4" />
                {t("analyticsLoading")}
            </div>
        );
    }

    if (isError || !sheet) {
        return (
            <div className="py-12 text-center text-sm text-slate-gray">
                {t("analyticsError")}
            </div>
        );
    }

    const inheritedPresetLabel =
        overrideRange === null &&
        (rangeState.preset === "week" || rangeState.preset === "month")
            ? rangeState.preset === "week"
                ? t("analyticsRangeWeek")
                : t("analyticsRangeMonth")
            : null;

    return (
        <div className={cn("space-y-4", className)}>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <InventoryAnalyticsRangePicker
                        value={effectiveRange}
                        onChange={next => {
                            setOverrideRange(next);
                            setPage(1);
                        }}
                        presets={["today"]}
                        accent="amber"
                        onClearRange={() => {
                            setOverrideRange(null);
                            setPage(1);
                        }}
                    />
                    {inheritedPresetLabel ? (
                        <span className="inline-flex items-center rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                            {t("storeSheetUsingGlobal", {
                                label: inheritedPresetLabel,
                            })}
                        </span>
                    ) : null}
                    {overrideRange ? (
                        <button
                            type="button"
                            onClick={() => {
                                setOverrideRange(null);
                                setPage(1);
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-hairline bg-card px-2.5 text-[11px] font-medium text-slate-gray transition-colors hover:border-amber-500/40 hover:text-amber-700"
                        >
                            <RotateCcw className="size-3" />
                            {t("storeSheetResetToGlobal")}
                        </button>
                    ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl border border-hairline bg-canvas-cream p-0.5 text-xs">
                        <button
                            type="button"
                            onClick={() => {
                                setOnlyActive(true);
                                setPage(1);
                            }}
                            className={cn(
                                "rounded-lg px-2.5 py-1 font-medium transition-colors",
                                onlyActive
                                    ? "bg-card text-foreground shadow-2xs"
                                    : "text-slate-gray hover:text-foreground",
                            )}
                        >
                            {t("storeSheetActiveOnly", {
                                count: sheet.summary.activeItems,
                            })}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setOnlyActive(false);
                                setPage(1);
                            }}
                            className={cn(
                                "rounded-lg px-2.5 py-1 font-medium transition-colors",
                                !onlyActive
                                    ? "bg-card text-foreground shadow-2xs"
                                    : "text-slate-gray hover:text-foreground",
                            )}
                        >
                            {t("storeSheetAllItems", {
                                count: sheet.items.length,
                            })}
                        </button>
                    </div>

                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setPdfOpen(true)}
                        className="h-9 gap-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700"
                    >
                        <FileDown className="size-3.5" />
                        {t("storeSheetExportPdf")}
                    </Button>
                </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-end gap-2">
                    {locations.length > 1 ? (
                        <label className="flex flex-col gap-1">
                            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                {t("storeSheetLocationLabel")}
                            </span>
                            <select
                                value={effectiveLocationId}
                                onChange={e => {
                                    setLocationId(e.target.value);
                                    setPage(1);
                                }}
                                className="h-9 min-w-[10rem] max-w-[15rem] rounded-xl border border-hairline bg-canvas-cream px-2.5 text-xs font-medium text-foreground outline-none transition-colors focus:border-amber-500"
                            >
                                {locations.map(loc => (
                                    <option key={loc.id} value={loc.id}>
                                        {loc.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    ) : selectedLocation ? (
                        <div className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-canvas-cream px-3 text-xs font-semibold text-foreground">
                            <Store className="size-3.5 text-amber-600" />
                            <span>{selectedLocation.name}</span>
                        </div>
                    ) : null}

                    <label className="relative flex flex-col gap-1">
                        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                            {t("storeSheetSearchLabel")}
                        </span>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                            <input
                                type="text"
                                value={search}
                                onChange={e => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder={t("analyticsSearchItems")}
                                className="h-9 w-44 rounded-xl border border-hairline bg-canvas-cream pl-8 pr-2.5 text-xs text-foreground placeholder:text-slate-gray/70 outline-none transition-colors focus:border-amber-500"
                            />
                        </div>
                    </label>

                    <label className="flex flex-col gap-1">
                        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                            {t("analyticsFilterByCategory")}
                        </span>
                        <select
                            value={categoryFilter}
                            onChange={e => {
                                setCategoryFilter(e.target.value);
                                setPage(1);
                            }}
                            className="h-9 min-w-[8rem] max-w-[12rem] rounded-xl border border-hairline bg-canvas-cream px-2.5 text-xs font-medium text-foreground outline-none transition-colors focus:border-amber-500"
                        >
                            <option value="ALL">
                                {t("analyticsFilterAll")}
                            </option>
                            <option value="NONE">
                                {t("analyticsFilterUncategorized")}
                            </option>
                            {categoryOptions.map(cat => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1">
                        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                            {t("analyticsFilterByKind")}
                        </span>
                        <select
                            value={kindFilter}
                            onChange={e => {
                                setKindFilter(e.target.value);
                                setPage(1);
                            }}
                            className="h-9 min-w-[7.5rem] rounded-xl border border-hairline bg-canvas-cream px-2.5 text-xs font-medium text-foreground outline-none transition-colors focus:border-amber-500"
                        >
                            <option value="ALL">
                                {t("analyticsFilterAll")}
                            </option>
                            <option value="RAW">{kindLabel("RAW")}</option>
                            <option value="PRODUCED">
                                {kindLabel("PRODUCED")}
                            </option>
                            <option value="FINISHED">
                                {kindLabel("FINISHED")}
                            </option>
                        </select>
                    </label>

                    {hasFilters ? (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex h-9 items-center gap-1 rounded-xl border border-hairline bg-card px-2.5 text-xs font-medium text-slate-gray transition-colors hover:border-amber-500/40 hover:text-amber-700"
                        >
                            <FilterX className="size-3.5" />
                            {t("analyticsClearFilters")}
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas-cream px-3.5 py-2 text-xs text-slate-gray">
                <div className="flex flex-wrap items-center gap-3">
                    <span>
                        <strong className="text-foreground">
                            {filteredItems.length}
                        </strong>{" "}
                        {t("storeSheetItemsCount")}
                    </span>
                    <span>·</span>
                    <span>
                        {t("storeSheetDaysCount", {
                            count: sheet.days.length,
                        })}
                    </span>
                    {isFetching ? (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                            <RestorchSpinner className="size-3" />
                        </span>
                    ) : null}
                </div>
                <span className="text-[11px] text-slate-gray">
                    {t("storeSheetFormulaHint")}
                </span>
            </div>

            {pageItems.length === 0 ? (
                <div className="rounded-xl border border-hairline bg-card py-10">
                    <EmptyState
                        compact
                        icon={Store}
                        title={t("storeSheetEmptyTitle")}
                        description={t("storeSheetEmptyDesc")}
                        action={
                            onlyActive && sheet.items.length > 0 ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                        setOnlyActive(false);
                                        setPage(1);
                                    }}
                                >
                                    {t("storeSheetAllItems", {
                                        count: sheet.items.length,
                                    })}
                                </Button>
                            ) : undefined
                        }
                    />
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-hairline bg-card">
                    <table className="w-max min-w-full border-collapse text-xs">
                        <thead>
                            <tr className="border-b border-hairline bg-canvas-cream text-foreground">
                                <th
                                    rowSpan={2}
                                    className="sticky left-0 z-20 min-w-[180px] max-w-[240px] border-r border-hairline bg-canvas-cream px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide"
                                >
                                    {t("storeSheetColItem")}
                                </th>
                                {sheet.days.map(day => (
                                    <th
                                        key={day.date}
                                        colSpan={3}
                                        className="border-r border-hairline px-2 py-1.5 text-center text-[11px] font-semibold tabular-nums"
                                    >
                                        {formatStoreSheetDate(
                                            day.date,
                                            calendarMode,
                                        )}
                                    </th>
                                ))}
                                <th
                                    rowSpan={2}
                                    className="min-w-[80px] bg-canvas-cream px-2.5 py-2 text-right text-[11px] font-semibold uppercase tracking-wide"
                                >
                                    {t("storeSheetColClosing")}
                                </th>
                            </tr>
                            <tr className="border-b border-hairline bg-surface-card text-[10px] font-medium text-slate-gray">
                                {sheet.days.map(day => (
                                    <SheetDaySubHeaders
                                        key={`${day.date}-sub`}
                                        inStoreLabel={t("storeSheetColInStore")}
                                        inLabel={t("storeSheetColIn")}
                                        outLabel={t("storeSheetColOut")}
                                    />
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            {pageItems.map(item => (
                                <tr
                                    key={item.ingredientId}
                                    className="group transition-colors hover:bg-canvas-cream/50"
                                >
                                    <td className="sticky left-0 z-10 min-w-[180px] max-w-[240px] border-r border-hairline bg-card px-3 py-2 group-hover:bg-canvas-cream">
                                        <div className="truncate font-medium text-foreground">
                                            {item.name}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[10px] text-slate-gray">
                                            <span>{item.unit}</span>
                                            {item.categoryName ? (
                                                <>
                                                    <span>·</span>
                                                    <span className="truncate">
                                                        {item.categoryName}
                                                    </span>
                                                </>
                                            ) : null}
                                        </div>
                                    </td>
                                    {sheet.days.map((day, dIdx) => {
                                        const cell = item.days[dIdx];
                                        const inStoreStr = formatStoreSheetCell(
                                            cell?.inStore ?? 0,
                                            {
                                                blank: day.isFuture,
                                                showZero:
                                                    !day.isFuture &&
                                                    item.hasActivity,
                                            },
                                        );
                                        const inStr = formatStoreSheetCell(
                                            cell?.inQty ?? 0,
                                            {
                                                blank: day.isFuture,
                                                showZero: false,
                                            },
                                        );
                                        const outStr = formatStoreSheetCell(
                                            cell?.outQty ?? 0,
                                            {
                                                blank: day.isFuture,
                                                showZero: false,
                                            },
                                        );
                                        return (
                                            <SheetDayCells
                                                key={`${item.ingredientId}-${day.date}`}
                                                inStore={inStoreStr}
                                                inQty={inStr}
                                                outQty={outStr}
                                            />
                                        );
                                    })}
                                    <td className="px-2.5 py-2 text-right font-semibold tabular-nums text-foreground">
                                        {formatStoreSheetCell(item.closingQty, {
                                            showZero: true,
                                        })}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {totalPages > 1 ? (
                <div className="flex items-center justify-between text-xs text-slate-gray">
                    <span>
                        {t("storeSheetPdfPageOf", {
                            current: safePage,
                            total: totalPages,
                        })}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={safePage <= 1}
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            className="h-8 px-2"
                        >
                            <ChevronLeft className="size-3.5" />
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={safePage >= totalPages}
                            onClick={() =>
                                setPage(p => Math.min(totalPages, p + 1))
                            }
                            className="h-8 px-2"
                        >
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            ) : null}

            <StoreSheetPdfModal
                open={pdfOpen}
                onClose={() => setPdfOpen(false)}
                restaurantName={sheet.restaurantName}
                storeName={storeDisplayName}
                categoryLabel={activeCategoryLabel}
                fromYmd={sheet.from}
                toYmd={sheet.to}
                days={sheet.days}
                items={filteredItems}
                pdfQuery={{
                    ...analyticsQuery,
                    locationId: locationId || undefined,
                    q: search.trim() || undefined,
                    categoryId:
                        categoryFilter !== "ALL" ? categoryFilter : undefined,
                    itemKind: kindFilter !== "ALL" ? kindFilter : undefined,
                    onlyActive: onlyActive ? "true" : "false",
                }}
            />
        </div>
    );
}

function SheetDaySubHeaders({
    inStoreLabel,
    inLabel,
    outLabel,
}: {
    inStoreLabel: string;
    inLabel: string;
    outLabel: string;
}) {
    return (
        <>
            <th className="min-w-[60px] border-r border-hairline/70 px-1.5 py-1 text-center whitespace-nowrap">
                {inStoreLabel}
            </th>
            <th className="min-w-[54px] border-r border-hairline/70 px-1.5 py-1 text-center whitespace-nowrap text-emerald-700 dark:text-emerald-400">
                {inLabel}
            </th>
            <th className="min-w-[54px] border-r border-hairline px-1.5 py-1 text-center whitespace-nowrap text-rose-700 dark:text-rose-400">
                {outLabel}
            </th>
        </>
    );
}

function SheetDayCells({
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
            <td className="border-r border-hairline/60 px-2 py-2 text-center font-medium tabular-nums text-foreground">
                {inStore || "—"}
            </td>
            <td className="border-r border-hairline/60 px-2 py-2 text-center tabular-nums text-emerald-700 dark:text-emerald-400">
                {inQty || "—"}
            </td>
            <td className="border-r border-hairline px-2 py-2 text-center tabular-nums text-rose-700 dark:text-rose-400">
                {outQty || "—"}
            </td>
        </>
    );
}
