"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { severityBadge, statusBadge } from "./monitoringFormatters";
import type { SystemMonitoringState } from "./useSystemMonitoring";

interface MonitoringErrorsTabProps {
    search: string;
    setSearch: (val: string) => void;
    statusFilter: string;
    setStatusFilter: (val: string) => void;
    severityFilter: string;
    setSeverityFilter: (val: string) => void;
    sourceFilter: string;
    setSourceFilter: (val: string) => void;
    sortBy: "lastSeenAt" | "occurrenceCount";
    setSortBy: (val: "lastSeenAt" | "occurrenceCount") => void;
    page: number;
    setPage: (updater: number | ((prev: number) => number)) => void;
    bulkResolving: boolean;
    onBulkResolve: () => void;
    errorsData: SystemMonitoringState["errorsData"];
    setSelectedErrorId: (id: string | null) => void;
}

export function MonitoringErrorsTab({
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    severityFilter,
    setSeverityFilter,
    sourceFilter,
    setSourceFilter,
    sortBy,
    setSortBy,
    page,
    setPage,
    bulkResolving,
    onBulkResolve,
    errorsData,
    setSelectedErrorId,
}: MonitoringErrorsTabProps) {
    const t = useTranslations("superAdmin.monitoring");
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
                <div className="relative min-w-[220px] flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={e => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder={t("errors.searchPlaceholder")}
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-stone-400 dark:border-stone-700 dark:bg-stone-950"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={e => {
                        setStatusFilter(e.target.value);
                        setPage(1);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                >
                    <option value="">{t("errors.allStatuses")}</option>
                    <option value="OPEN">{t("errors.statusOpen")}</option>
                    <option value="ACKNOWLEDGED">
                        {t("errors.statusAcknowledged")}
                    </option>
                    <option value="RESOLVED">
                        {t("errors.statusResolved")}
                    </option>
                </select>
                <select
                    value={severityFilter}
                    onChange={e => {
                        setSeverityFilter(e.target.value);
                        setPage(1);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                >
                    <option value="">{t("errors.allSeverities")}</option>
                    <option value="CRITICAL">{t("severities.CRITICAL")}</option>
                    <option value="ERROR">{t("severities.ERROR")}</option>
                    <option value="WARN">{t("severities.WARN")}</option>
                </select>
                <select
                    value={sourceFilter}
                    onChange={e => {
                        setSourceFilter(e.target.value);
                        setPage(1);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                >
                    <option value="">{t("errors.allSources")}</option>
                    <option value="BACKEND_API">
                        {t("errors.sourceBackendApi")}
                    </option>
                    <option value="BULLMQ_WORKER">
                        {t("errors.sourceBullmq")}
                    </option>
                    <option value="CRON_SYNC">{t("errors.sourceCron")}</option>
                    <option value="FRONTEND_UI">
                        {t("errors.sourceFrontendUi")}
                    </option>
                    <option value="INTEGRATION">
                        {t("errors.sourceIntegration")}
                    </option>
                </select>
                <select
                    value={sortBy}
                    onChange={e => {
                        setSortBy(
                            e.target.value as "lastSeenAt" | "occurrenceCount",
                        );
                        setPage(1);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                >
                    <option value="lastSeenAt">{t("errors.sortLatest")}</option>
                    <option value="occurrenceCount">
                        {t("errors.sortFrequent")}
                    </option>
                </select>
                <button
                    type="button"
                    disabled={bulkResolving}
                    onClick={onBulkResolve}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("errors.resolveAllFiltered")}
                </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                            <tr>
                                <th className="px-4 py-3">
                                    {t("errors.colSeverity")}
                                </th>
                                <th className="px-4 py-3">
                                    {t("errors.colErrorEndpoint")}
                                </th>
                                <th className="px-4 py-3">
                                    {t("errors.colSource")}
                                </th>
                                <th className="px-4 py-3">
                                    {t("errors.colTenant")}
                                </th>
                                <th className="px-4 py-3 text-right">
                                    {t("errors.colCount")}
                                </th>
                                <th className="px-4 py-3">
                                    {t("errors.colLastSeen")}
                                </th>
                                <th className="px-4 py-3">
                                    {t("errors.colStatus")}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                            {(errorsData?.data ?? []).length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-10 text-center text-sm text-stone-500"
                                    >
                                        {t("errors.empty")}
                                    </td>
                                </tr>
                            ) : (
                                errorsData?.data.map(err => (
                                    <tr
                                        key={err.id}
                                        onClick={() =>
                                            setSelectedErrorId(err.id)
                                        }
                                        className="cursor-pointer transition hover:bg-stone-50 dark:hover:bg-stone-800/50"
                                    >
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${severityBadge(err.severity)}`}
                                            >
                                                {err.severity}
                                            </span>
                                        </td>
                                        <td className="max-w-md px-4 py-3">
                                            <div className="truncate font-medium text-stone-900 dark:text-stone-100">
                                                {err.message}
                                            </div>
                                            <div className="mt-0.5 truncate font-mono text-xs text-stone-500">
                                                {err.method
                                                    ? `${err.method} `
                                                    : ""}
                                                {err.path ||
                                                    err.errorCode ||
                                                    "—"}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-stone-600 dark:text-stone-400">
                                            {err.source}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-stone-600 dark:text-stone-400">
                                            {err.tenantName ||
                                                t("errors.globalScope")}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold">
                                            {err.occurrenceCount}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-stone-500">
                                            {new Date(
                                                err.lastSeenAt,
                                            ).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${statusBadge(err.status)}`}
                                            >
                                                {err.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {errorsData && (
                    <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                        <span>
                            {t("errors.showingPageOf", {
                                page: errorsData.meta.page,
                                totalPages: errorsData.meta.totalPages,
                                total: errorsData.meta.total,
                            })}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
                            >
                                <ChevronLeft className="h-3.5 w-3.5" />
                                {t("errors.prev")}
                            </button>
                            <button
                                type="button"
                                disabled={page >= errorsData.meta.totalPages}
                                onClick={() => setPage(p => p + 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
                            >
                                {t("errors.next")}
                                <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
