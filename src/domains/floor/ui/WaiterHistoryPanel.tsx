"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import CalendarDateFilter from "@/components/custom/molecules/CalendarDateFilter";
import DataTable, {
    type DataTableColumn,
    type DataTablePagination,
} from "@/components/custom/organisms/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/context/hooks";
import {
    waiterPerformanceApi,
    type WaiterOrderHistoryItem,
} from "@/context/services/waiterPerformanceApi";
import WaiterHistoryDetailSheet from "@/domains/floor/ui/WaiterHistoryDetailSheet";
import { Link, useRouter } from "@/i18n/navigation";
import {
    type CalendarMode,
    formatDateRangeLabel,
    getSavedCalendarMode,
} from "@/lib/ethiopian-calendar";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

type Period = "today" | "yesterday" | "custom";

function localYmd(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

export default function WaiterHistoryPanel() {
    const t = useTranslations("waiter");
    const tCommon = useTranslations("common");
    const isAm = useLocale() === "am";
    const router = useRouter();
    const historyEnabled = useAppSelector(
        state => state.identity.session?.waiterDetailHistoryEnabled !== false,
    );

    const [period, setPeriod] = useState<Period>("today");
    const [pickerOpen, setPickerOpen] = useState(false);
    const [customRange, setCustomRange] = useState<{
        from?: string;
        to?: string;
    }>({});
    const [calendarMode, setCalendarMode] = useState<CalendarMode>("ETHIOPIAN");
    const [page, setPage] = useState(1);
    const [selectedRow, setSelectedRow] =
        useState<WaiterOrderHistoryItem | null>(null);
    const PAGE_SIZE = 20;

    useEffect(() => {
        if (!historyEnabled) {
            router.replace("/waiter/tables");
        }
    }, [historyEnabled, router]);

    useEffect(() => {
        setCalendarMode(getSavedCalendarMode());
        const handleModeChange = (e: Event) => {
            const customEvent = e as CustomEvent<CalendarMode>;
            if (customEvent.detail) setCalendarMode(customEvent.detail);
        };
        window.addEventListener("calendar_mode_changed", handleModeChange);
        return () =>
            window.removeEventListener(
                "calendar_mode_changed",
                handleModeChange,
            );
    }, []);

    const { from, to } = useMemo(() => {
        if (period === "custom" && customRange.from) {
            return {
                from: customRange.from,
                to: customRange.to || customRange.from,
            };
        }
        if (period === "yesterday") {
            const y = localYmd(-1);
            return { from: y, to: y };
        }
        const today = localYmd(0);
        return { from: today, to: today };
    }, [period, customRange]);

    const rangeLabel = formatDateRangeLabel(from, to, calendarMode, isAm);

    const { data, isLoading, isError, isFetching, refetch } =
        waiterPerformanceApi.endpoints.waiterOwnHistory.useQuery(
            { from, to, page, limit: PAGE_SIZE },
            { skip: !historyEnabled },
        );

    const rows = data?.data ?? [];
    const paginationMeta = data?.pagination;
    const totalPages = paginationMeta?.totalPages ?? 1;

    useEffect(() => {
        setPage(1);
    }, [from, to]);

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const columns = useMemo<DataTableColumn<WaiterOrderHistoryItem>[]>(
        () => [
            {
                id: "when",
                header: t("historyColWhen"),
                cell: row => (
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[13px] font-medium">
                            {new Date(row.confirmedAt).toLocaleString(
                                undefined,
                                {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                },
                            )}
                        </span>
                        <span className="text-[11px] text-slate-gray">
                            {row.businessDate}
                        </span>
                    </div>
                ),
            },
            {
                id: "table",
                header: t("historyColTable"),
                cell: row => (
                    <span className="text-[13px] font-medium">
                        {row.tableDisplayNumber
                            ? `#${row.tableDisplayNumber}`
                            : row.tableDisplayName}
                    </span>
                ),
            },
            {
                id: "items",
                header: t("historyColItems"),
                cell: row => (
                    <span className="tabular-nums text-[13px]">
                        {row.itemCount}
                    </span>
                ),
            },
            {
                id: "sales",
                header: t("historyColSales"),
                cell: row => (
                    <span className="font-medium tabular-nums text-brand">
                        {formatEtb(Number(row.netSales))}
                    </span>
                ),
            },
            {
                id: "status",
                header: t("historyColStatus"),
                cell: row => (
                    <Badge
                        variant="secondary"
                        className="rounded-full px-2 py-0 text-[10px] font-normal"
                    >
                        {row.status}
                    </Badge>
                ),
            },
        ],
        [t],
    );

    const pagination: DataTablePagination = useMemo(
        () => ({
            page: paginationMeta?.page ?? page,
            totalPages: Math.max(totalPages, 1),
            total: paginationMeta?.total ?? rows.length,
            limit: paginationMeta?.limit ?? PAGE_SIZE,
            onPageChange: next => setPage(next),
        }),
        [paginationMeta, page, rows.length, totalPages],
    );

    if (!historyEnabled) {
        return (
            <div className="mt-6 rounded-2xl border border-hairline bg-card p-5">
                <p className="text-[14px] font-medium text-foreground">
                    {t("historyUnavailableTitle")}
                </p>
                <p className="mt-1 text-[13px] text-slate-gray">
                    {t("historyUnavailableBody")}
                </p>
                <Link
                    href="/waiter/tables"
                    className="mt-4 inline-flex text-[13px] font-semibold text-brand"
                >
                    {t("historyBackToTables")}
                </Link>
            </div>
        );
    }

    const periods: Array<{ id: Period; label: string }> = [
        { id: "today", label: t("historyPeriodToday") },
        { id: "yesterday", label: t("historyPeriodYesterday") },
        { id: "custom", label: t("historyPeriodCustom") },
    ];

    return (
        <div className="mt-4 space-y-4">
            <p className="text-[12px] text-slate-gray">
                {t("historyReadOnlyHint")}
            </p>
            <div className="relative z-[40] flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-[12px] border border-hairline bg-card p-1">
                        {periods.map(entry => (
                            <button
                                key={entry.id}
                                type="button"
                                onClick={() => {
                                    if (entry.id === "custom") {
                                        setPeriod("custom");
                                        setPickerOpen(open =>
                                            period === "custom" ? !open : true,
                                        );
                                        return;
                                    }
                                    setPeriod(entry.id);
                                    setCustomRange({});
                                    setPickerOpen(false);
                                }}
                                className={cn(
                                    "rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors",
                                    period === entry.id
                                        ? "bg-brand text-white"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {entry.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setPeriod("custom");
                            setPickerOpen(open => !open);
                        }}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                            pickerOpen || period === "custom"
                                ? "border-brand/40 bg-brand/10 text-brand"
                                : "border-hairline bg-card text-slate-gray hover:text-foreground",
                        )}
                    >
                        <CalendarDays className="size-3.5" />
                        {t("historyPickDate")}
                    </button>

                    <p className="text-[12px] text-slate-gray">{rangeLabel}</p>
                    <Button
                        variant="outline"
                        size="sm"
                        className="ml-auto"
                        type="button"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                        />
                        {tCommon("refresh")}
                    </Button>
                </div>

                {pickerOpen ? (
                    <CalendarDateFilter
                        variant="popover"
                        from={customRange.from || from}
                        to={customRange.to || to}
                        defaultSelectionMode="single"
                        applyLabel={t("historyApplyDate")}
                        clearLabel={t("historyClearDate")}
                        onDismiss={() => setPickerOpen(false)}
                        onApply={({ from: nextFrom, to: nextTo }) => {
                            setCustomRange({ from: nextFrom, to: nextTo });
                            setPeriod("custom");
                            setPickerOpen(false);
                        }}
                        onClear={() => {
                            setCustomRange({});
                            setPeriod("today");
                            setPickerOpen(false);
                        }}
                    />
                ) : null}
            </div>

            {isError ? (
                <div className="rounded-2xl border border-destructive-border bg-destructive-soft px-4 py-6 text-center">
                    <p className="text-[13px] text-destructive">
                        {t("historyLoadError")}
                    </p>
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        className="mt-2 text-[12px] underline"
                    >
                        {t("historyTryAgain")}
                    </button>
                </div>
            ) : (
                <DataTable
                    columns={columns}
                    data={rows}
                    rowKey={row => row.orderId}
                    empty={isLoading ? t("historyLoading") : t("historyEmpty")}
                    serverSide
                    pagination={pagination}
                    showColumnToggle={false}
                    className="rounded-2xl"
                    onRowClick={row => setSelectedRow(row)}
                />
            )}

            {selectedRow ? (
                <WaiterHistoryDetailSheet
                    row={selectedRow}
                    onClose={() => setSelectedRow(null)}
                />
            ) : null}
        </div>
    );
}
