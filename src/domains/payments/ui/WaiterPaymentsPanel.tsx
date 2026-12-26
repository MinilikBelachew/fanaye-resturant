"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, RefreshCw, Wallet } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import CalendarDateFilter from "@/components/custom/molecules/CalendarDateFilter";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/context/hooks";
import { useWaiterPaymentsQuery } from "@/context/services/billingApi";
import { useWaiterCashSummaryQuery } from "@/context/services/cashApi";
import type { CashierPaymentLogItem } from "@/domains/billing/domain/billingApi";
import { Link } from "@/i18n/navigation";
import {
    type CalendarMode,
    formatDateRangeLabel,
    getSavedCalendarMode,
} from "@/lib/ethiopian-calendar";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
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

function formatTime(iso: string | null | undefined, isAm: boolean) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleTimeString(isAm ? "am-ET" : "en-ET", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function WaiterPaymentsPanel({
    forceEnabled = false,
    hideDropLink = false,
}: {
    /** Station Counter / Spot Orders cash tab — show even without waiter bill setting. */
    forceEnabled?: boolean;
    /** Hide the jump-to-waiter-cash CTA when already embedded in a cash tab. */
    hideDropLink?: boolean;
} = {}) {
    const t = useTranslations("waiter");
    const tCommon = useTranslations("common");
    const tBanks = useTranslations("paymentBanks");
    const isAm = useLocale() === "am";
    const waiterCanGenerateBill = useAppSelector(
        state => state.identity.session?.waiterCanGenerateBill === true,
    );
    const paymentsEnabled = forceEnabled || waiterCanGenerateBill;

    const [period, setPeriod] = useState<Period>("today");
    const [pickerOpen, setPickerOpen] = useState(false);
    const [customRange, setCustomRange] = useState<{
        from?: string;
        to?: string;
    }>({});
    const [calendarMode, setCalendarMode] = useState<CalendarMode>("ETHIOPIAN");
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 15;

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

    const polling = usePollingOptions("live");
    const { data, isLoading, isError, isFetching, refetch } =
        useWaiterPaymentsQuery(
            { from, to, page, limit: PAGE_SIZE },
            { skip: !paymentsEnabled, ...polling },
        );
    const { data: cashSummary } = useWaiterCashSummaryQuery(undefined, {
        skip: !paymentsEnabled,
        ...polling,
    });

    const payments = data?.data ?? [];
    const totalCollected = Number(data?.totalCollected ?? 0);
    const totalCash = Number(data?.totalCash ?? 0);
    const totalTransfer = Number(data?.totalTransfer ?? 0);
    const totalPages = data?.pagination?.totalPages ?? 1;
    const totalCount = data?.pagination?.total ?? payments.length;
    const undropped = Number(cashSummary?.undroppedCash ?? 0);

    useEffect(() => {
        setPage(1);
    }, [from, to]);

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const methodLabel = useCallback(
        (
            method: string,
            channel: string | null,
            bankProvider?: string | null,
        ) => {
            if (method === "CASH") return t("paymentsMethodCash");
            const key = (bankProvider || "").toLowerCase();
            if (key) return paymentBankLabel(key, undefined, tBanks);
            if (channel === "TELEBIRR")
                return paymentBankLabel("telebirr", undefined, tBanks);
            return t("paymentsMethodTransfer");
        },
        [t, tBanks],
    );

    const columns = useMemo<DataTableColumn<CashierPaymentLogItem>[]>(
        () => [
            {
                id: "table",
                header: tCommon("table"),
                cell: row => row.tableDisplayName,
                sortValue: row => row.tableDisplayName,
            },
            {
                id: "bill",
                header: tCommon("bill"),
                cell: row => row.billNumber,
                sortValue: row => row.billNumber,
            },
            {
                id: "method",
                header: tCommon("method"),
                cell: row =>
                    methodLabel(
                        row.method,
                        row.transferChannel,
                        row.bankProvider,
                    ),
                sortValue: row =>
                    methodLabel(
                        row.method,
                        row.transferChannel,
                        row.bankProvider,
                    ),
            },
            {
                id: "time",
                header: tCommon("time"),
                cell: row => formatTime(row.settledAt, isAm),
                sortValue: row => row.settledAt || "",
            },
            {
                id: "amount",
                header: tCommon("amount"),
                cell: row => (
                    <span className="tabular-nums font-medium">
                        {formatEtb(Number(row.amount))}
                    </span>
                ),
                sortValue: row => Number(row.amount),
                className: "text-right",
                headerClassName: "text-right",
            },
            {
                id: "status",
                header: tCommon("status"),
                cell: row => {
                    const kind = row.seatingKind ?? "table";
                    if (kind === "outside") {
                        return row.tableClosed
                            ? t("paymentsOutsideClosed")
                            : t("paymentsOutsideOpen");
                    }
                    if (kind === "room") {
                        return row.tableClosed
                            ? t("paymentsRoomClosed")
                            : t("paymentsRoomOpen");
                    }
                    return row.tableClosed
                        ? t("paymentsTableClosed")
                        : t("paymentsTableOpen");
                },
                sortValue: row => (row.tableClosed ? 1 : 0),
            },
        ],
        [isAm, methodLabel, t, tCommon],
    );

    if (!paymentsEnabled) {
        return (
            <div className="mt-6 rounded-2xl border border-hairline bg-card p-5">
                <p className="text-[14px] font-medium text-foreground">
                    {t("paymentsUnavailableTitle")}
                </p>
                <p className="mt-1 text-[13px] text-slate-gray">
                    {t("paymentsUnavailableBody")}
                </p>
                <Link
                    href="/waiter/tables"
                    className="mt-4 inline-flex text-[13px] font-semibold text-brand"
                >
                    {t("paymentsBackToTables")}
                </Link>
            </div>
        );
    }

    const periods: Array<{ id: Period; label: string }> = [
        { id: "today", label: t("paymentsPeriodToday") },
        { id: "yesterday", label: t("paymentsPeriodYesterday") },
        { id: "custom", label: t("paymentsPeriodCustom") },
    ];

    return (
        <div className="mt-4 space-y-4">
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
                        {t("paymentsPickDate")}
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
                        applyLabel={t("paymentsApplyDate")}
                        clearLabel={t("paymentsClearDate")}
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

            <div className="grid gap-3 sm:grid-cols-3">
                <SummaryTile
                    label={t("paymentsTotal")}
                    value={formatEtb(totalCollected)}
                    hint={t("paymentsCount", { count: totalCount })}
                />
                <SummaryTile
                    label={t("paymentsCashTotal")}
                    value={formatEtb(totalCash)}
                    hint={t("paymentsCashHint")}
                />
                <SummaryTile
                    label={t("paymentsTransferTotal")}
                    value={formatEtb(totalTransfer)}
                    hint={t("paymentsTransferHint")}
                />
            </div>

            {undropped > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
                    <div className="flex items-start gap-2.5">
                        <Wallet className="mt-0.5 size-4 shrink-0 text-amber-800 dark:text-amber-200" />
                        <div>
                            <p className="text-[13px] font-semibold text-amber-950 dark:text-amber-100">
                                {t("paymentsStillHolding", {
                                    amount: formatEtb(undropped),
                                })}
                            </p>
                            <p className="text-[12px] text-amber-900/80 dark:text-amber-100/80">
                                {t("paymentsDropHint")}
                            </p>
                        </div>
                    </div>
                    {!hideDropLink ? (
                        <Link
                            href="/waiter/cash"
                            className="inline-flex h-9 items-center rounded-full bg-foreground px-3.5 text-[12px] font-semibold text-background"
                        >
                            {t("paymentsDropCash")}
                        </Link>
                    ) : null}
                </div>
            ) : null}

            {isError ? (
                <p className="text-[13px] text-destructive">
                    {t("paymentsLoadError")}
                </p>
            ) : (
                <DataTable
                    columns={columns}
                    data={payments}
                    rowKey={row => row.paymentId}
                    loading={isLoading}
                    empty={t("paymentsEmptyTitle")}
                    searchPlaceholder={t("paymentsSearch")}
                    searchText={row =>
                        [
                            row.tableDisplayName,
                            row.billNumber,
                            methodLabel(
                                row.method,
                                row.transferChannel,
                                row.bankProvider,
                            ),
                        ].join(" ")
                    }
                    showColumnToggle={false}
                    pagination={{
                        page,
                        totalPages,
                        total: totalCount,
                        onPageChange: setPage,
                    }}
                />
            )}
        </div>
    );
}

function SummaryTile({
    label,
    value,
    hint,
}: {
    label: string;
    value: string;
    hint: string;
}) {
    return (
        <div className="rounded-2xl border border-hairline bg-card px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-gray">
                {label}
            </p>
            <p className="mt-1 text-[18px] font-semibold tabular-nums text-foreground">
                {value}
            </p>
            <p className="mt-0.5 text-[12px] text-slate-gray">{hint}</p>
        </div>
    );
}
