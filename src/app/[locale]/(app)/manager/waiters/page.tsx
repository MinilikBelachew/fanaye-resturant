"use client";

import { useEffect, useMemo, useState } from "react";
import {
    ChevronRight,
    Clock3,
    RefreshCw,
    UserRound,
    Wallet,
    LayoutGrid,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CalendarDateFilter from "@/components/custom/molecules/CalendarDateFilter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    useWaiterPerformanceQuery,
    type WaiterPeriod,
} from "@/context/services/waiterPerformanceApi";
import { Link, usePathname } from "@/i18n/navigation";
import {
    type CalendarMode,
    formatDateRangeLabel,
    getSavedCalendarMode,
} from "@/lib/ethiopian-calendar";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function ManagerWaitersPage() {
    const locale = useLocale();
    const isAmharic = locale === "am";
    const t = useTranslations("managerWaiters");
    const tDetail = useTranslations("managerWaiterDetail");
    const tManager = useTranslations("manager");
    const tCommon = useTranslations("common");
    const pathname = usePathname();
    const basePath = pathname.startsWith("/owner/") ? "/owner" : "/manager";

    const [period, setPeriod] = useState<WaiterPeriod>("day");
    const [customRange, setCustomRange] = useState<{
        from?: string;
        to?: string;
    }>({});
    const [calendarMode, setCalendarMode] = useState<CalendarMode>("ETHIOPIAN");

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

    const queryParams = useMemo(() => {
        if (period === "custom" && customRange.from) {
            return {
                period: "custom" as const,
                from: customRange.from,
                to: customRange.to || customRange.from,
            };
        }
        return { period };
    }, [period, customRange]);

    const { data, isLoading, isFetching, isError, refetch } =
        useWaiterPerformanceQuery(queryParams, {
            pollingInterval: 20_000,
            skipPollingIfUnfocused: true,
            refetchOnFocus: true,
        });

    const periods: Array<{ id: WaiterPeriod; label: string }> = [
        { id: "day", label: t("periodDay") },
        { id: "week", label: t("periodWeek") },
        { id: "month", label: t("periodMonth") },
        { id: "custom", label: tManager("periodCustom") },
    ];

    const rows = useMemo(() => data?.data ?? [], [data?.data]);
    const summary = data?.summary;
    const _candidateWaiters = useMemo(() => {
        return rows.map(r => ({
            staffMembershipId: r.waiterMembershipId,
            name: r.waiterName,
        }));
    }, [rows]);

    const sorted = useMemo(
        () =>
            [...rows].sort((a, b) => {
                if (a.clockedIn !== b.clockedIn) return a.clockedIn ? -1 : 1;
                return (
                    Number(b.netAttributedSales) - Number(a.netAttributedSales)
                );
            }),
        [rows],
    );

    const headerDescription = useMemo(() => {
        if (!data) return t("defaultDesc");
        const rangeText = formatDateRangeLabel(
            data.from,
            data.to,
            calendarMode,
            isAmharic,
        );
        return `${rangeText} · ${isAmharic ? "የሽፍት ሽፋን፣ የሰዓት ስራ እና ገንዘብ" : "shift coverage, hours, and money"}`;
    }, [data, calendarMode, isAmharic, t]);

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <PageHeader
                    compact
                    eyebrow="House"
                    title="Waiters"
                    description={headerDescription}
                />
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-[12px] border border-hairline bg-card p-1">
                        {periods.map(entry => (
                            <button
                                key={entry.id}
                                type="button"
                                onClick={() => {
                                    setPeriod(entry.id);
                                    if (entry.id !== "custom") {
                                        setCustomRange({});
                                    }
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

                    <Button
                        variant="outline"
                        size="sm"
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
            </div>

            {/* Inline Dashboard-style Date Selector when Custom is selected */}
            {period === "custom" ? (
                <div className="mt-4">
                    <CalendarDateFilter
                        from={customRange.from}
                        to={customRange.to}
                        onApply={({ from, to }) => {
                            setCustomRange({ from, to });
                        }}
                        onClear={() => {
                            setCustomRange({});
                            setPeriod("day");
                        }}
                    />
                </div>
            ) : null}

            {isLoading ? (
                <p className="mt-6 text-slate-gray">{t("loading")}</p>
            ) : isError ? (
                <p className="mt-6 text-slate-gray">{t("error")}</p>
            ) : (
                <div className="mt-6 space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <SummaryCard
                            label={t("cardWaiters")}
                            value={String(summary?.waiterCount ?? 0)}
                            hint={t("clockedInHint", {
                                count: summary?.clockedInCount ?? 0,
                            })}
                            icon={UserRound}
                        />
                        <SummaryCard
                            label={t("cardHours")}
                            value={formatHours(summary?.totalHoursWorked ?? 0)}
                            hint={t("hoursHint")}
                            icon={Clock3}
                        />
                        <SummaryCard
                            label={t("cardSales")}
                            value={formatEtb(
                                Number(summary?.totalNetSales ?? 0),
                            )}
                            hint={t("salesHint")}
                            icon={Wallet}
                            accent
                        />
                        <SummaryCard
                            label={t("cardUndropped")}
                            value={formatEtb(
                                Number(summary?.totalUndroppedCash ?? 0),
                            )}
                            hint={t("collectedHint", {
                                amount: formatEtb(
                                    Number(summary?.totalCashCollected ?? 0),
                                ),
                            })}
                            icon={LayoutGrid}
                        />
                    </div>

                    {/* Mobile waiter cards */}
                    <div className="space-y-2 md:hidden">
                        {sorted.length === 0 ? (
                            <div className="rounded-xl border border-hairline bg-card px-4 py-10 text-center text-[12px] text-slate-gray">
                                {t("empty")}
                            </div>
                        ) : (
                            sorted.map(row => (
                                <article
                                    key={row.waiterMembershipId}
                                    className="rounded-xl border border-hairline bg-card p-3"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-medium text-brand">
                                            {row.waiterName
                                                .charAt(0)
                                                .toUpperCase()}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <Link
                                                        href={`${basePath}/waiters/${row.waiterMembershipId}`}
                                                        className="text-[13px] font-medium text-foreground hover:underline"
                                                    >
                                                        {row.waiterName}
                                                    </Link>
                                                    <p className="truncate text-[11px] text-slate-gray">
                                                        {row.phone ||
                                                            t("ordersTables", {
                                                                orders: row.ordersCreatedCount,
                                                                tables: row.tablesServedCount,
                                                            })}
                                                    </p>
                                                </div>
                                                <Badge
                                                    variant={
                                                        row.clockedIn
                                                            ? "success"
                                                            : "secondary"
                                                    }
                                                    className="shrink-0 text-[10px]"
                                                >
                                                    {row.clockedIn
                                                        ? t("clockedIn")
                                                        : t("offClock")}
                                                </Badge>
                                            </div>

                                            {row.assignedShifts.length > 0 ? (
                                                <div className="mt-2 space-y-1">
                                                    {row.assignedShifts.map(
                                                        shift => (
                                                            <p
                                                                key={
                                                                    shift.shiftDefinitionId
                                                                }
                                                                className="text-[11px] text-slate-gray"
                                                            >
                                                                <span className="font-medium text-foreground">
                                                                    {
                                                                        shift.shiftName
                                                                    }
                                                                </span>{" "}
                                                                ·{" "}
                                                                {
                                                                    shift.startLocalTime
                                                                }
                                                                –
                                                                {
                                                                    shift.endLocalTime
                                                                }
                                                                {shift.tableCount
                                                                    ? ` · ${shift.tableCount} tbl`
                                                                    : ""}
                                                            </p>
                                                        ),
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="mt-2 text-[11px] text-slate-gray">
                                                    {t("noCoverage")}
                                                </p>
                                            )}

                                            <dl className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
                                                <div>
                                                    <dt className="text-slate-gray">
                                                        {t("colHours")}
                                                    </dt>
                                                    <dd className="font-medium tabular-nums text-foreground">
                                                        {formatHours(
                                                            row.hoursWorked,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-slate-gray">
                                                        {t("colSales")}
                                                    </dt>
                                                    <dd className="font-medium tabular-nums text-brand">
                                                        {formatEtb(
                                                            Number(
                                                                row.netAttributedSales,
                                                            ),
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-slate-gray">
                                                        {t("colUndropped")}
                                                    </dt>
                                                    <dd
                                                        className={cn(
                                                            "font-medium tabular-nums",
                                                            Number(
                                                                row.undroppedCash,
                                                            ) > 0
                                                                ? "text-amber-700 dark:text-amber-400"
                                                                : "text-foreground",
                                                        )}
                                                    >
                                                        {formatEtb(
                                                            Number(
                                                                row.undroppedCash,
                                                            ),
                                                        )}
                                                    </dd>
                                                </div>
                                            </dl>
                                        </div>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>

                    <div className="hidden overflow-hidden rounded-[20px] border border-hairline bg-card shadow-subtle md:block">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[920px] text-left text-[13px]">
                                <thead className="border-b border-hairline bg-secondary/40 text-[11px] font-semibold tracking-[0.06em] text-slate-gray uppercase">
                                    <tr>
                                        <th className="px-5 py-3">
                                            {t("colWaiter")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colShifts")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colStatus")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colHours")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colSales")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colCash")}
                                        </th>
                                        <th className="px-5 py-3">
                                            {t("colUndropped")}
                                        </th>
                                        <th className="px-5 py-3 text-right">
                                            {tDetail("colActions")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {sorted.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-5 py-12 text-center text-slate-gray"
                                            >
                                                {t("empty")}
                                            </td>
                                        </tr>
                                    ) : (
                                        sorted.map(row => (
                                            <tr
                                                key={row.waiterMembershipId}
                                                className="align-top hover:bg-secondary/30"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand">
                                                            {row.waiterName
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </span>
                                                        <div>
                                                            <Link
                                                                href={`${basePath}/waiters/${row.waiterMembershipId}`}
                                                                className="font-semibold text-foreground hover:underline"
                                                            >
                                                                {row.waiterName}
                                                            </Link>
                                                            <p className="text-[12px] text-slate-gray">
                                                                {row.phone ||
                                                                    t(
                                                                        "ordersTables",
                                                                        {
                                                                            orders: row.ordersCreatedCount,
                                                                            tables: row.tablesServedCount,
                                                                        },
                                                                    )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4">
                                                    {row.assignedShifts
                                                        .length === 0 ? (
                                                        <span className="text-slate-gray">
                                                            {t("noCoverage")}
                                                        </span>
                                                    ) : (
                                                        <div className="space-y-1.5">
                                                            {row.assignedShifts.map(
                                                                shift => (
                                                                    <div
                                                                        key={
                                                                            shift.shiftDefinitionId
                                                                        }
                                                                    >
                                                                        <p className="font-medium text-foreground">
                                                                            {
                                                                                shift.shiftName
                                                                            }
                                                                        </p>
                                                                        <p className="text-[12px] text-slate-gray">
                                                                            {t(
                                                                                "shiftTables",
                                                                                {
                                                                                    start: shift.startLocalTime,
                                                                                    end: shift.endLocalTime,
                                                                                    count: shift.tableCount,
                                                                                },
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <Badge
                                                        variant={
                                                            row.clockedIn
                                                                ? "success"
                                                                : "secondary"
                                                        }
                                                    >
                                                        {row.clockedIn
                                                            ? t("clockedIn")
                                                            : t("offClock")}
                                                    </Badge>
                                                    {row.clockedIn ? (
                                                        <p className="mt-1.5 text-[12px] text-slate-gray">
                                                            {t("since", {
                                                                time: formatClock(
                                                                    row.clockInAt,
                                                                ),
                                                            })}
                                                        </p>
                                                    ) : null}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold">
                                                        {formatHours(
                                                            row.hoursWorked,
                                                        )}
                                                    </p>
                                                    <p className="text-[12px] text-slate-gray">
                                                        {t("sessions", {
                                                            count: row.sessionsCount,
                                                        })}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4 font-semibold text-brand">
                                                    {formatEtb(
                                                        Number(
                                                            row.netAttributedSales,
                                                        ),
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="font-medium">
                                                        {formatEtb(
                                                            Number(
                                                                row.cashCollected,
                                                            ),
                                                        )}
                                                    </p>
                                                    <p className="text-[12px] text-slate-gray">
                                                        {t("dropped", {
                                                            amount: formatEtb(
                                                                Number(
                                                                    row.cashDropped,
                                                                ),
                                                            ),
                                                        })}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span
                                                        className={cn(
                                                            "font-semibold",
                                                            Number(
                                                                row.undroppedCash,
                                                            ) > 0
                                                                ? "text-amber-700 dark:text-amber-400"
                                                                : "text-foreground",
                                                        )}
                                                    >
                                                        {formatEtb(
                                                            Number(
                                                                row.undroppedCash,
                                                            ),
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 rounded-full text-[12px]"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={`${basePath}/waiters/${row.waiterMembershipId}`}
                                                        >
                                                            {tDetail(
                                                                "viewDetail",
                                                            )}
                                                            <ChevronRight className="size-3.5" />
                                                        </Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </DashboardFrame>
    );
}

function formatClock(value?: string | null) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatHours(value: number) {
    if (!value) return "0h";
    const hours = Math.floor(value);
    const minutes = Math.round((value - hours) * 60);
    if (minutes <= 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
}

function SummaryCard({
    label,
    value,
    hint,
    icon: Icon,
    accent = false,
}: {
    label: string;
    value: string;
    hint: string;
    icon: typeof UserRound;
    accent?: boolean;
}) {
    return (
        <div className="rounded-xl border border-hairline bg-card p-2.5 shadow-subtle sm:rounded-[18px] sm:p-4">
            <div className="flex items-center justify-between gap-2 sm:gap-3">
                <p className="text-[11px] font-normal text-slate-gray sm:text-[12px] sm:font-medium">
                    {label}
                </p>
                <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-slate-gray sm:size-8">
                    <Icon className="size-3.5 sm:size-4" />
                </span>
            </div>
            <p
                className={cn(
                    "mt-1.5 text-[16px] font-normal leading-none tracking-tight sm:mt-3 sm:text-[24px] sm:font-semibold",
                    accent ? "text-brand" : "text-foreground",
                )}
            >
                {value}
            </p>
            <p className="mt-1 text-[10px] text-slate-gray sm:mt-2 sm:text-[12px]">
                {hint}
            </p>
        </div>
    );
}
