"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Receipt,
    RefreshCw,
    Search,
    Utensils,
    X,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { useCashierLiveTablesQuery } from "@/context/services/billingApi";
import type { CashierLiveTable } from "@/domains/billing/domain/billingApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";

function formatEtb(value: number) {
    return `ETB ${value.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function crossCheckBadge(status: CashierLiveTable["crossCheckStatus"]) {
    if (status === "MATCHED") {
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300";
    }
    if (status === "MISMATCH") {
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300";
    }
    return "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300";
}

export default function CashierLiveTablesPage() {
    const t = useTranslations("cashierTables");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<
        "ALL" | "MISMATCH" | "NO_BILL" | "MATCHED"
    >("ALL");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<CashierLiveTable | null>(null);

    const [term, setTerm] = useState("");
    useEffect(() => {
        const timer = setTimeout(() => {
            setTerm(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);
    const polling = usePollingOptions("live");
    const {
        currentData: data,
        isFetching,
        refetch,
    } = useCashierLiveTablesQuery(
        { page, limit: 25, q: term, filter },
        polling,
    );

    const filteredRows = data?.data ?? [];
    const totalPages = data?.meta?.totalPages;
    useEffect(() => {
        if (totalPages && page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const summary = data?.summary;

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("eyebrow")}
                title={t("title")}
                description={t("description")}
                action={
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
                    >
                        <RefreshCw
                            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
                        />
                        {t("refresh")}
                    </button>
                }
            />

            {/* Summary KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>{t("openTablesKpi")}</span>
                        <Utensils className="h-4 w-4 text-stone-400" />
                    </div>
                    <div className="mt-2 text-2xl font-bold">
                        {summary?.openTablesCount ?? 0}
                    </div>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>{t("runningOrderTotalKpi")}</span>
                        <Receipt className="h-4 w-4 text-stone-400" />
                    </div>
                    <div className="mt-2 text-2xl font-bold">
                        {formatEtb(summary?.totalOrdersValue ?? 0)}
                    </div>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>{t("billMismatchesKpi")}</span>
                        <AlertTriangle className="h-4 w-4 text-rose-500" />
                    </div>
                    <div
                        className={`mt-2 text-2xl font-bold ${
                            (summary?.mismatchCount ?? 0) > 0
                                ? "text-rose-600"
                                : "text-emerald-600"
                        }`}
                    >
                        {summary?.mismatchCount ?? 0}
                    </div>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>{t("unbilledOpenTablesKpi")}</span>
                        <Clock className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-amber-600">
                        {summary?.unbilledCount ?? 0}
                    </div>
                </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
                <div className="relative min-w-[220px] flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-950"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {(
                        [
                            { id: "ALL", label: t("filterAll") },
                            {
                                id: "MISMATCH",
                                label: t("filterMismatch"),
                            },
                            {
                                id: "NO_BILL",
                                label: t("filterNoBill"),
                            },
                            {
                                id: "MATCHED",
                                label: t("filterMatched"),
                            },
                        ] as const
                    ).map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setFilter(tab.id);
                                setPage(1);
                            }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                                filter === tab.id
                                    ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                                    : "border border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Live Tables Table */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                            <tr>
                                <th className="px-4 py-3">{t("colTable")}</th>
                                <th className="px-4 py-3">{t("colWaiter")}</th>
                                <th className="px-4 py-3">{t("colItems")}</th>
                                <th className="px-4 py-3 text-right">
                                    {t("colOrderTotal")}
                                </th>
                                <th className="px-4 py-3 text-right">
                                    {t("colBillTotal")}
                                </th>
                                <th className="px-4 py-3">
                                    {t("colCrossCheck")}
                                </th>
                                <th className="px-4 py-3 text-right">
                                    {t("colAction")}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                            {filteredRows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-10 text-center text-sm text-stone-500"
                                    >
                                        {t("emptyFiltered")}
                                    </td>
                                </tr>
                            ) : (
                                filteredRows.map(row => (
                                    <tr
                                        key={row.tableSessionId}
                                        onClick={() => setSelected(row)}
                                        className="cursor-pointer transition hover:bg-stone-50 dark:hover:bg-stone-800/50"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-stone-900 dark:text-stone-100">
                                                {t("tablePrefix")}{" "}
                                                {row.tableDisplayName}
                                            </div>
                                            <div className="text-xs text-stone-500">
                                                {row.locationName} ·{" "}
                                                {row.status}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-stone-700 dark:text-stone-300">
                                            {row.waiterName}
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <span>
                                                {row.activeItemCount}{" "}
                                                {t("activeSuffix")}
                                            </span>
                                            {row.cancelledItemCount > 0 && (
                                                <span className="ml-1.5 text-stone-400">
                                                    ({row.cancelledItemCount}{" "}
                                                    {t("cancelledSuffix")})
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono font-semibold">
                                            {formatEtb(row.orderTotal)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono">
                                            {row.bill ? (
                                                <div>
                                                    <div className="font-semibold">
                                                        {formatEtb(
                                                            row.bill
                                                                .totalAmount,
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] text-stone-500">
                                                        {row.bill.billNumber}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-stone-400">
                                                    {t("notBilled")}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${crossCheckBadge(row.crossCheckStatus)}`}
                                            >
                                                {row.crossCheckStatus ===
                                                "MATCHED" ? (
                                                    <CheckCircle2 className="h-3 w-3" />
                                                ) : row.crossCheckStatus ===
                                                  "MISMATCH" ? (
                                                    <AlertTriangle className="h-3 w-3" />
                                                ) : null}
                                                {row.crossCheckStatus ===
                                                "MISMATCH"
                                                    ? `${t("diffPrefix")} ${row.difference > 0 ? "+" : ""}${formatEtb(row.difference)}`
                                                    : row.crossCheckStatus ===
                                                        "MATCHED"
                                                      ? t("matchedBadge")
                                                      : t("noBillBadge")}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    setSelected(row);
                                                }}
                                                className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium hover:bg-stone-100 dark:border-stone-700"
                                            >
                                                {t("inspectBtn")}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {data?.meta && data.meta.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                        <span>
                            {t("pageSummary", {
                                page: data.meta.page,
                                totalPages: data.meta.totalPages,
                                total: data.meta.total,
                            })}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="rounded-lg border border-stone-200 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
                            >
                                {t("prevBtn")}
                            </button>
                            <button
                                type="button"
                                disabled={page >= data.meta.totalPages}
                                onClick={() => setPage(p => p + 1)}
                                className="rounded-lg border border-stone-200 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
                            >
                                {t("nextBtn")}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Order vs Bill Cross-Check Side Sheet */}
            {selected && (
                <div
                    className="fixed inset-0 z-50 flex justify-end bg-black/40"
                    onClick={() => setSelected(null)}
                >
                    <div
                        className="flex h-full w-full max-w-xl flex-col border-l border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
                            <div>
                                <h3 className="text-base font-semibold">
                                    {t("drawerTitle", {
                                        name: selected.tableDisplayName,
                                    })}
                                </h3>
                                <p className="text-xs text-stone-500">
                                    {t("drawerMeta", {
                                        waiter: selected.waiterName,
                                        time: new Date(
                                            selected.openedAt,
                                        ).toLocaleTimeString(),
                                    })}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelected(null)}
                                className="rounded-lg p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto p-5">
                            {/* Cross-Check Summary */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-950">
                                    <div className="text-xs text-stone-500">
                                        {t("activeOrdersTotal")}
                                    </div>
                                    <div className="mt-1 font-mono text-lg font-bold">
                                        {formatEtb(selected.orderTotal)}
                                    </div>
                                </div>
                                <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-950">
                                    <div className="text-xs text-stone-500">
                                        {t("generatedBillTotal")}
                                    </div>
                                    <div className="mt-1 font-mono text-lg font-bold">
                                        {selected.bill
                                            ? formatEtb(
                                                  selected.bill.totalAmount,
                                              )
                                            : t("notGenerated")}
                                    </div>
                                    {selected.bill && (
                                        <div className="text-[11px] text-stone-500">
                                            {t("paidLabel")}:{" "}
                                            {formatEtb(
                                                selected.bill.amountPaid,
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-950">
                                    <div className="text-xs text-stone-500">
                                        {t("diffFormula")}
                                    </div>
                                    <div
                                        className={`mt-1 font-mono text-lg font-bold ${
                                            selected.crossCheckStatus ===
                                            "MISMATCH"
                                                ? "text-rose-600"
                                                : "text-emerald-600"
                                        }`}
                                    >
                                        {selected.bill
                                            ? formatEtb(selected.difference)
                                            : "—"}
                                    </div>
                                </div>
                            </div>

                            {/* Ordered Items List */}
                            <div className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-stone-200 bg-stone-50 uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                                        <tr>
                                            <th className="px-3 py-2">
                                                {t("colDishItem")}
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                                {t("colQty")}
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                                {t("colUnitPrice")}
                                            </th>
                                            <th className="px-3 py-2 text-right">
                                                {t("colTotal")}
                                            </th>
                                            <th className="px-3 py-2">
                                                {t("colState")}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                        {selected.items.map(item => {
                                            const imgUrl = filePublicUrl(
                                                item.imageUrl,
                                            );
                                            return (
                                                <tr
                                                    key={item.id}
                                                    className={
                                                        item.cancelled
                                                            ? "opacity-50 line-through"
                                                            : ""
                                                    }
                                                >
                                                    <td className="px-3 py-2 font-medium">
                                                        <div className="flex items-center gap-2.5">
                                                            {imgUrl && (
                                                                <img
                                                                    src={imgUrl}
                                                                    alt={
                                                                        item.name
                                                                    }
                                                                    loading="lazy"
                                                                    decoding="async"
                                                                    className="h-9 w-9 shrink-0 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                                                                />
                                                            )}
                                                            <span>
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono">
                                                        {item.quantity}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono">
                                                        {formatEtb(
                                                            item.unitPrice,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono font-semibold">
                                                        {formatEtb(
                                                            item.lineTotal,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {item.state}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </DashboardFrame>
    );
}
