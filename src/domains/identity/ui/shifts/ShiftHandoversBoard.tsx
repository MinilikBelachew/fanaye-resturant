"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    ArrowRightLeft,
    Banknote,
    Calendar,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Search,
    Users,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { useManagerHandoversQuery } from "@/context/services/shiftsApi";
import { formatEtb } from "@/lib/money";

type DatePreset = "TODAY" | "YESTERDAY" | "CUSTOM" | "ALL";
type KindFilter = "ALL" | "CASHIER" | "WAITER";

function localYmd(offsetDays = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

interface ShiftHandoversBoardProps {
    basePath?: string;
}

export default function ShiftHandoversBoard({
    basePath = "/manager/staff",
}: ShiftHandoversBoardProps) {
    const t = useTranslations("shiftHandovers");
    const todayStr = useMemo(() => localYmd(0), []);
    const yesterdayStr = useMemo(() => localYmd(-1), []);

    const [datePreset, setDatePreset] = useState<DatePreset>("TODAY");
    const [customFrom, setCustomFrom] = useState(todayStr);
    const [customTo, setCustomTo] = useState(todayStr);
    const [kind, setKind] = useState<KindFilter>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [page, setPage] = useState(1);
    const limit = 15;

    const queryParams = useMemo(() => {
        let from: string | undefined;
        let to: string | undefined;
        if (datePreset === "TODAY") {
            from = todayStr;
            to = todayStr;
        } else if (datePreset === "YESTERDAY") {
            from = yesterdayStr;
            to = yesterdayStr;
        } else if (datePreset === "CUSTOM") {
            from = customFrom || undefined;
            to = customTo || undefined;
        }
        return {
            from,
            to,
            kind,
            search: searchQuery.trim() || undefined,
            page,
            limit,
        };
    }, [
        datePreset,
        todayStr,
        yesterdayStr,
        customFrom,
        customTo,
        kind,
        searchQuery,
        page,
    ]);

    const { data, isLoading, isFetching, refetch } = useManagerHandoversQuery(
        queryParams,
        {
            pollingInterval: 15000,
            refetchOnFocus: true,
        },
    );

    const items = data?.items ?? [];
    const total = data?.total ?? 0;
    const totalPages = data?.totalPages ?? 1;
    const currentPage = data?.page ?? page;
    const summary = data?.summary ?? {
        totalCount: 0,
        cashierCount: 0,
        waiterCount: 0,
        varianceCount: 0,
    };

    const handlePresetChange = (preset: DatePreset) => {
        setDatePreset(preset);
        setPage(1);
    };

    const handleKindChange = (nextKind: KindFilter) => {
        setKind(nextKind);
        setPage(1);
    };

    const startIdx = total === 0 ? 0 : (currentPage - 1) * limit + 1;
    const endIdx = Math.min(total, currentPage * limit);

    return (
        <DashboardFrame>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <PageHeader
                        compact
                        eyebrow={t("eyebrow")}
                        title={t("title")}
                        description={t("description")}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href={`${basePath}/active-shifts`}>
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-xl text-xs font-semibold"
                            >
                                <ArrowLeft className="mr-1.5 size-3.5" />
                                {t("activeShifts")}
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-xs font-semibold"
                            onClick={() => refetch()}
                            disabled={isFetching}
                        >
                            <RefreshCw
                                className={`mr-1.5 size-3.5 ${isFetching ? "animate-spin text-brand" : ""}`}
                            />
                            {t("refresh")}
                        </Button>
                    </div>
                </div>

                {/* Summary KPI Cards */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3.5 lg:grid-cols-4">
                    <div className="rounded-[18px] border border-hairline bg-card p-3 shadow-subtle sm:p-4">
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-gray sm:text-xs">
                            <span>{t("totalHandovers")}</span>
                            <ArrowRightLeft className="size-4 text-brand" />
                        </div>
                        <div className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
                            {summary.totalCount}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-gray">
                            {t("inSelectedRange")}
                        </p>
                    </div>

                    <div className="rounded-[18px] border border-hairline bg-card p-4 shadow-subtle">
                        <div className="flex items-center justify-between text-xs font-medium text-slate-gray">
                            <span>{t("cashierHandovers")}</span>
                            <Banknote className="size-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="mt-2 text-2xl font-bold text-foreground">
                            {summary.cashierCount}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-gray">
                            {t("drawerCountTransfers")}
                        </p>
                    </div>

                    <div className="rounded-[18px] border border-hairline bg-card p-4 shadow-subtle">
                        <div className="flex items-center justify-between text-xs font-medium text-slate-gray">
                            <span>{t("waiterHandovers")}</span>
                            <Users className="size-4 text-brand" />
                        </div>
                        <div className="mt-2 text-2xl font-bold text-foreground">
                            {summary.waiterCount}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-gray">
                            {t("tableCashTransfers")}
                        </p>
                    </div>

                    <div className="rounded-[18px] border border-hairline bg-card p-4 shadow-subtle">
                        <div className="flex items-center justify-between text-xs font-medium text-slate-gray">
                            <span>{t("flaggedVariances")}</span>
                            <AlertTriangle
                                className={`size-4 ${summary.varianceCount > 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}`}
                            />
                        </div>
                        <div
                            className={`mt-2 text-2xl font-bold ${summary.varianceCount > 0 ? "text-destructive" : "text-foreground"}`}
                        >
                            {summary.varianceCount}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-gray">
                            {t("varianceHint")}
                        </p>
                    </div>
                </div>

                {/* Filters Bar: Date Presets, Custom Range, Kind Tabs, Search */}
                <div className="rounded-[18px] border border-hairline bg-card p-3.5 shadow-subtle space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        {/* Date Filter Pills */}
                        <div className="no-scrollbar scrollbar-none -mx-0.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-0.5 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:flex-wrap lg:overflow-visible [&::-webkit-scrollbar]:hidden">
                            <span className="inline-flex shrink-0 items-center gap-1.5 mr-1 whitespace-nowrap text-xs font-medium text-slate-gray">
                                <Calendar className="size-3.5" />
                                {t("dateLabel")}
                            </span>
                            {(
                                [
                                    { key: "TODAY", label: t("today") },
                                    { key: "YESTERDAY", label: t("yesterday") },
                                    { key: "CUSTOM", label: t("custom") },
                                    { key: "ALL", label: t("allTime") },
                                ] as const
                            ).map(opt => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => handlePresetChange(opt.key)}
                                    className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                                        datePreset === opt.key
                                            ? "bg-brand text-white shadow-xs"
                                            : "bg-secondary/50 text-slate-gray hover:text-foreground hover:bg-secondary"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}

                            {datePreset === "CUSTOM" && (
                                <div className="flex flex-wrap items-center gap-2 ml-1">
                                    <input
                                        type="date"
                                        value={customFrom}
                                        onChange={e => {
                                            setCustomFrom(e.target.value);
                                            setPage(1);
                                        }}
                                        className="h-8 rounded-lg border border-hairline bg-background px-2.5 text-xs text-foreground focus:border-brand focus:outline-none"
                                    />
                                    <span className="text-xs text-slate-gray">
                                        {t("to")}
                                    </span>
                                    <input
                                        type="date"
                                        value={customTo}
                                        onChange={e => {
                                            setCustomTo(e.target.value);
                                            setPage(1);
                                        }}
                                        className="h-8 rounded-lg border border-hairline bg-background px-2.5 text-xs text-foreground focus:border-brand focus:outline-none"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Kind Filter + Search */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                            <div className="no-scrollbar scrollbar-none flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-hairline bg-secondary/30 p-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:max-w-none [&::-webkit-scrollbar]:hidden">
                                {(
                                    [
                                        { key: "ALL", label: t("all") },
                                        { key: "CASHIER", label: t("cashier") },
                                        { key: "WAITER", label: t("waiter") },
                                    ] as const
                                ).map(opt => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() =>
                                            handleKindChange(opt.key)
                                        }
                                        className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                                            kind === opt.key
                                                ? "bg-white dark:bg-card text-foreground shadow-xs"
                                                : "text-slate-gray hover:text-foreground"
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-gray" />
                                <Input
                                    placeholder={t("searchPlaceholder")}
                                    value={searchQuery}
                                    onChange={e => {
                                        setSearchQuery(e.target.value);
                                        setPage(1);
                                    }}
                                    className="h-9 pl-9 text-xs rounded-xl"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Handovers list */}
                <div className="overflow-hidden rounded-[20px] border border-hairline bg-card shadow-subtle">
                    <div className="space-y-2 p-3 md:hidden">
                        {isLoading ? (
                            <div className="py-10 text-center text-xs text-slate-gray">
                                {t("loading")}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="py-10 text-center text-xs text-slate-gray">
                                {t("empty")}
                            </div>
                        ) : (
                            items.map(h => {
                                const varianceNum = Number(
                                    h.varianceAmount ?? 0,
                                );
                                const hasVariance =
                                    h.kind === "CASHIER" &&
                                    Math.abs(varianceNum) > 0.01;
                                return (
                                    <article
                                        key={h.id}
                                        className="rounded-2xl border border-hairline bg-card p-3.5 shadow-xs"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <Badge
                                                variant={
                                                    h.kind === "CASHIER"
                                                        ? "default"
                                                        : "secondary"
                                                }
                                            >
                                                {h.kind === "CASHIER"
                                                    ? t("cashier")
                                                    : t("waiter")}
                                            </Badge>
                                            <span className="text-[11px] font-mono text-slate-gray">
                                                {new Date(
                                                    h.handedOverAt,
                                                ).toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="mt-2 flex flex-wrap items-center gap-1 text-[13px] font-medium text-foreground">
                                            <span>{h.outgoingName}</span>
                                            <ArrowRight className="size-3.5 shrink-0 text-slate-gray" />
                                            <span className="text-brand">
                                                {h.incomingName}
                                            </span>
                                        </p>
                                        <div className="mt-2 space-y-1 text-[12px]">
                                            {h.kind === "CASHIER" ? (
                                                <>
                                                    <p>
                                                        {t("countedPrefix")}
                                                        <strong className="font-mono">
                                                            {formatEtb(
                                                                Number(
                                                                    h.countedAmount ??
                                                                        0,
                                                                ),
                                                            )}
                                                        </strong>
                                                    </p>
                                                    <p className="text-slate-gray">
                                                        {t("floatSafePrefix")}
                                                        <strong className="font-mono text-foreground">
                                                            {formatEtb(
                                                                Number(
                                                                    h.floatForNextCashier ??
                                                                        0,
                                                                ),
                                                            )}
                                                        </strong>
                                                        {" · "}
                                                        {formatEtb(
                                                            Number(
                                                                h.safeDropAmount ??
                                                                    0,
                                                            ),
                                                        )}
                                                    </p>
                                                    {hasVariance ? (
                                                        <span className="inline-flex rounded-full bg-destructive-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-destructive">
                                                            {t(
                                                                "variancePrefix",
                                                            )}
                                                            {varianceNum > 0
                                                                ? "+"
                                                                : ""}
                                                            {formatEtb(
                                                                varianceNum,
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                                            {t("balanced")}
                                                        </span>
                                                    )}
                                                </>
                                            ) : (
                                                <p>
                                                    {t("cashPrefix")}
                                                    <strong className="font-mono">
                                                        {formatEtb(
                                                            Number(
                                                                h.transferredCashAmount ??
                                                                    0,
                                                            ),
                                                        )}
                                                    </strong>
                                                    <span className="text-slate-gray">
                                                        {" "}
                                                        ·{" "}
                                                        {t("tablesUnit", {
                                                            count:
                                                                h.tablesTransferredCount ??
                                                                0,
                                                        })}
                                                    </span>
                                                </p>
                                            )}
                                            {h.notes ? (
                                                <p className="line-clamp-2 text-slate-gray">
                                                    {h.notes}
                                                </p>
                                            ) : null}
                                        </div>
                                        <Link
                                            href={`${basePath}/handovers/${h.id}`}
                                            className="mt-3 block"
                                        >
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 w-full rounded-lg text-xs font-semibold"
                                            >
                                                {t("viewDetails")}
                                                <ArrowRight className="ml-1 size-3" />
                                            </Button>
                                        </Link>
                                    </article>
                                );
                            })
                        )}
                    </div>

                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[840px] text-left text-[13px]">
                            <thead className="border-b border-hairline bg-secondary/40 text-[11px] font-semibold tracking-wider text-slate-gray uppercase">
                                <tr>
                                    <th className="px-5 py-3">
                                        {t("colRole")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colOutgoingIncoming")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colTime")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colCustody")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colNotes")}
                                    </th>
                                    <th className="px-5 py-3 text-right">
                                        {t("colDetails")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-hairline">
                                {isLoading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-xs text-slate-gray"
                                        >
                                            {t("loading")}
                                        </td>
                                    </tr>
                                ) : items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-12 text-center text-xs text-slate-gray"
                                        >
                                            {t("empty")}
                                        </td>
                                    </tr>
                                ) : (
                                    items.map(h => {
                                        const varianceNum = Number(
                                            h.varianceAmount ?? 0,
                                        );
                                        const hasVariance =
                                            h.kind === "CASHIER" &&
                                            Math.abs(varianceNum) > 0.01;
                                        return (
                                            <tr
                                                key={h.id}
                                                className="hover:bg-secondary/20 transition-colors"
                                            >
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <Badge
                                                        variant={
                                                            h.kind === "CASHIER"
                                                                ? "default"
                                                                : "secondary"
                                                        }
                                                    >
                                                        {h.kind === "CASHIER"
                                                            ? t("cashier")
                                                            : t("waiter")}
                                                    </Badge>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                                                        <span>
                                                            {h.outgoingName}
                                                        </span>
                                                        <ArrowRight className="size-3.5 text-slate-gray shrink-0" />
                                                        <span className="text-brand">
                                                            {h.incomingName}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-gray font-mono">
                                                    {new Date(
                                                        h.handedOverAt,
                                                    ).toLocaleString()}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs">
                                                    {h.kind === "CASHIER" ? (
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span>
                                                                {t(
                                                                    "countedPrefix",
                                                                )}
                                                                <strong className="font-mono text-foreground">
                                                                    {formatEtb(
                                                                        Number(
                                                                            h.countedAmount ??
                                                                                0,
                                                                        ),
                                                                    )}
                                                                </strong>
                                                            </span>
                                                            <span className="text-slate-gray">
                                                                {t(
                                                                    "floatMidPrefix",
                                                                )}
                                                                <strong className="font-mono text-foreground">
                                                                    {formatEtb(
                                                                        Number(
                                                                            h.floatForNextCashier ??
                                                                                0,
                                                                        ),
                                                                    )}
                                                                </strong>
                                                            </span>
                                                            <span className="text-slate-gray">
                                                                {t(
                                                                    "safeMidPrefix",
                                                                )}
                                                                <strong className="font-mono text-foreground">
                                                                    {formatEtb(
                                                                        Number(
                                                                            h.safeDropAmount ??
                                                                                0,
                                                                        ),
                                                                    )}
                                                                </strong>
                                                            </span>
                                                            {hasVariance ? (
                                                                <span className="rounded-full bg-destructive-soft px-2 py-0.5 font-mono font-semibold text-destructive">
                                                                    {t(
                                                                        "variancePrefix",
                                                                    )}
                                                                    {varianceNum >
                                                                    0
                                                                        ? "+"
                                                                        : ""}
                                                                    {formatEtb(
                                                                        varianceNum,
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                                                                    {t(
                                                                        "balanced",
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span>
                                                                {t(
                                                                    "cashPrefix",
                                                                )}
                                                                <strong className="font-mono text-foreground">
                                                                    {formatEtb(
                                                                        Number(
                                                                            h.transferredCashAmount ??
                                                                                0,
                                                                        ),
                                                                    )}
                                                                </strong>
                                                            </span>
                                                            <span className="text-slate-gray">
                                                                {t(
                                                                    "tablesMidPrefix",
                                                                )}
                                                                <strong className="text-foreground">
                                                                    {h.tablesTransferredCount ??
                                                                        0}
                                                                </strong>
                                                                {h
                                                                    .tablesTransferredNames
                                                                    ?.length
                                                                    ? ` (${h.tablesTransferredNames.join(", ")})`
                                                                    : ""}
                                                            </span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-gray max-w-[220px] truncate">
                                                    {h.notes || "—"}
                                                </td>
                                                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                                    <Link
                                                        href={`${basePath}/handovers/${h.id}`}
                                                    >
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-7 rounded-lg px-2.5 text-[11px] font-semibold"
                                                        >
                                                            {t("viewDetails")}
                                                            <ArrowRight className="ml-1 size-3" />
                                                        </Button>
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Footer */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-hairline bg-secondary/20 px-5 py-3 text-xs text-slate-gray">
                        <div>
                            {t("showing", {
                                start: startIdx,
                                end: endIdx,
                                total,
                            })}
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-lg px-2.5 text-xs"
                                disabled={currentPage <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                            >
                                <ChevronLeft className="size-3.5 mr-1" />
                                {t("prev")}
                            </Button>
                            <span className="px-2 font-medium text-foreground">
                                {t("pageOf", {
                                    page: currentPage,
                                    totalPages,
                                })}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-lg px-2.5 text-xs"
                                disabled={currentPage >= totalPages}
                                onClick={() =>
                                    setPage(p => Math.min(totalPages, p + 1))
                                }
                            >
                                {t("next")}
                                <ChevronRight className="size-3.5 ml-1" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardFrame>
    );
}
