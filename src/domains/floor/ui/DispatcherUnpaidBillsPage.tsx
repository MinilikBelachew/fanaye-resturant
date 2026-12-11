"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import CalendarDateFilter from "@/components/custom/molecules/CalendarDateFilter";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/context/hooks";
import { useDispatcherUnpaidBillsQuery } from "@/context/services/floorApi";
import type { DispatcherUnpaidBill } from "@/domains/floor/domain/floorApi";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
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

function formatWhen(iso: string | null | undefined, isAm: boolean) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString(isAm ? "am-ET" : "en-ET", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function DispatcherUnpaidBillsPage() {
    const t = useTranslations("dispatcher");
    const tCommon = useTranslations("common");
    const isAm = useLocale() === "am";
    const router = useRouter();
    const clockedIn = Boolean(
        useAppSelector(state => state.identity.session?.shiftSessionId),
    );

    const [period, setPeriod] = useState<Period>("today");
    const [pickerOpen, setPickerOpen] = useState(false);
    const [customRange, setCustomRange] = useState<{
        from?: string;
        to?: string;
    }>({});
    const [calendarMode, setCalendarMode] = useState<CalendarMode>("ETHIOPIAN");
    const pollMs = useRealtimePollMs(12_000);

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
        useDispatcherUnpaidBillsQuery(
            { from, to },
            {
                pollingInterval: pollMs,
                skip: !clockedIn,
            },
        );

    const unpaid = data?.data ?? [];
    const totalDue = unpaid.reduce(
        (sum, row) => sum + Number(row.totalAmount || 0),
        0,
    );

    const columns = useMemo<DataTableColumn<DispatcherUnpaidBill>[]>(
        () => [
            {
                id: "guest",
                header: t("guestName"),
                sortValue: row => row.customerName,
                className: "text-[12px]",
                headerClassName: "text-[11px]",
                cell: row => (
                    <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium leading-tight">
                            {row.customerName}
                        </p>
                        <p className="truncate text-[10.5px] text-slate-gray">
                            {row.customerPhone || t("noPhone")}
                        </p>
                    </div>
                ),
            },
            {
                id: "bill",
                header: t("bill"),
                sortValue: row => row.billNumber,
                className: "text-[12px]",
                headerClassName: "text-[11px]",
                cell: row => (
                    <span className="font-mono text-[11.5px]">
                        #{row.billNumber}
                    </span>
                ),
            },
            {
                id: "when",
                header: tCommon("date"),
                sortValue: row => row.generatedAt,
                className: "text-[11.5px] text-slate-gray",
                headerClassName: "text-[11px]",
                cell: row => formatWhen(row.generatedAt, isAm),
            },
            {
                id: "status",
                header: tCommon("status"),
                sortValue: row => (row.callClosed ? 1 : 0),
                headerClassName: "text-[11px]",
                cell: row => (
                    <span
                        className={cn(
                            "inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            row.callClosed
                                ? "bg-secondary text-slate-gray"
                                : "bg-amber-500/15 text-amber-800 dark:text-amber-200",
                        )}
                    >
                        {row.callClosed
                            ? t("unpaidCallClosed")
                            : t("unpaidCallOpen")}
                    </span>
                ),
            },
            {
                id: "amount",
                header: tCommon("amount"),
                sortValue: row => Number(row.totalAmount),
                className: "text-right text-[12px] font-semibold",
                headerClassName: "text-right text-[11px]",
                cell: row => formatEtb(Number(row.totalAmount)),
            },
        ],
        [isAm, t, tCommon],
    );

    return (
        <section className="space-y-3.5">
            <PageHeader
                eyebrow={t("callPickup")}
                title={t("unpaidSheetTitle")}
                description={t("unpaidSheetHint")}
            />

            {!clockedIn ? (
                <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-[13px] font-semibold">
                            {t("clockInRequired")}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-slate-gray">
                            {t("clockInHint")}
                        </p>
                    </div>
                    <Link
                        href="/dispatcher/shift"
                        className="inline-flex h-8 shrink-0 items-center rounded-xl bg-foreground px-3.5 text-[12px] font-semibold text-background hover:opacity-90"
                    >
                        {t("goToShift")}
                    </Link>
                </div>
            ) : (
                <>
                    <div className="relative z-[40] flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex rounded-[12px] border border-hairline bg-card p-0.5">
                                {(
                                    [
                                        {
                                            id: "today" as const,
                                            label: t("unpaidPeriodToday"),
                                        },
                                        {
                                            id: "yesterday" as const,
                                            label: t("unpaidPeriodYesterday"),
                                        },
                                        {
                                            id: "custom" as const,
                                            label: t("unpaidPeriodCustom"),
                                        },
                                    ] as const
                                ).map(entry => (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        onClick={() => {
                                            if (entry.id === "custom") {
                                                setPeriod("custom");
                                                setPickerOpen(true);
                                                return;
                                            }
                                            setPeriod(entry.id);
                                            setCustomRange({});
                                            setPickerOpen(false);
                                        }}
                                        className={cn(
                                            "rounded-[10px] px-2.5 py-1 text-[12px] font-medium transition-colors",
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
                                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                                    pickerOpen || period === "custom"
                                        ? "border-brand/40 bg-brand/10 text-brand"
                                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                )}
                            >
                                <CalendarDays className="size-3.5" />
                                {t("unpaidPickDate")}
                            </button>

                            <p className="text-[11.5px] text-slate-gray">
                                {rangeLabel}
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                className="ml-auto h-8 text-[12px]"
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
                                applyLabel={t("unpaidApplyDate")}
                                clearLabel={t("unpaidClearDate")}
                                onDismiss={() => setPickerOpen(false)}
                                onApply={({ from: nextFrom, to: nextTo }) => {
                                    setCustomRange({
                                        from: nextFrom,
                                        to: nextTo,
                                    });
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

                    <div className="grid grid-cols-2 gap-2 sm:max-w-md">
                        <div className="rounded-xl border border-hairline bg-card px-3 py-2.5">
                            <p className="text-[10.5px] text-slate-gray">
                                {t("unpaidCountLabel")}
                            </p>
                            <p className="mt-0.5 text-[18px] font-semibold tracking-tight">
                                {unpaid.length}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-card px-3 py-2.5">
                            <p className="text-[10.5px] text-slate-gray">
                                {t("unpaidTotalDue")}
                            </p>
                            <p className="mt-0.5 text-[18px] font-semibold tracking-tight">
                                {formatEtb(totalDue)}
                            </p>
                        </div>
                    </div>

                    {isError ? (
                        <p className="text-[12px] text-destructive">
                            {t("couldNotLoadCalls")}{" "}
                            <button
                                type="button"
                                className="font-semibold underline"
                                onClick={() => refetch()}
                            >
                                {t("retry")}
                            </button>
                        </p>
                    ) : (
                        <DataTable
                            columns={columns}
                            data={unpaid}
                            rowKey={row => row.billId}
                            loading={isLoading}
                            empty={t("unpaidEmptyTitle")}
                            searchPlaceholder={t("unpaidSearch")}
                            searchText={row =>
                                [
                                    row.customerName,
                                    row.customerPhone,
                                    row.billNumber,
                                ]
                                    .filter(Boolean)
                                    .join(" ")
                            }
                            showColumnToggle={false}
                            onRowClick={row =>
                                router.push(
                                    `/dispatcher/calls/${row.outsideOrderId}`,
                                )
                            }
                            className="text-[12px]"
                        />
                    )}
                </>
            )}
        </section>
    );
}
