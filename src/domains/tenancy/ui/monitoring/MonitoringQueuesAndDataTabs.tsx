"use client";

import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import type { SystemMonitoringState } from "./useSystemMonitoring";

interface MonitoringQueuesTabProps {
    effectiveOverview: SystemMonitoringState["effectiveOverview"];
    failedQueuesData: SystemMonitoringState["failedQueuesData"];
    retryingQueue: boolean;
    onRetryQueue: () => void;
}

export function MonitoringQueuesTab({
    effectiveOverview,
    failedQueuesData,
    retryingQueue,
    onRetryQueue,
}: MonitoringQueuesTabProps) {
    const t = useTranslations("superAdmin.monitoring");
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                        {t("queuesTab.title")}
                    </h3>
                    <button
                        type="button"
                        disabled={retryingQueue}
                        onClick={onRetryQueue}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t("queuesTab.retryFailed")}
                    </button>
                </div>
                {(effectiveOverview?.queues ?? []).length === 0 ? (
                    <p className="text-xs text-stone-500">
                        {t("queuesTab.disabled")}
                    </p>
                ) : (
                    <div className="space-y-2">
                        {effectiveOverview?.queues.map(q => (
                            <div
                                key={q.name}
                                className="flex items-center justify-between rounded-lg border border-stone-100 p-3 text-xs dark:border-stone-800"
                            >
                                <span className="font-mono font-semibold">
                                    {q.name}
                                </span>
                                <div className="flex gap-3">
                                    <span>
                                        {t("queuesTab.waitCount", {
                                            count: q.waiting,
                                        })}
                                    </span>
                                    <span>
                                        {t("queuesTab.activeCount", {
                                            count: q.active,
                                        })}
                                    </span>
                                    <span className="font-semibold text-rose-600">
                                        {t("queuesTab.failedCount", {
                                            count: q.failed,
                                        })}
                                    </span>
                                    <span>
                                        {t("queuesTab.delayedCount", {
                                            count: q.delayed,
                                        })}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                {(failedQueuesData?.jobs ?? []).length > 0 && (
                    <div className="mt-4 space-y-2">
                        <h4 className="text-xs font-semibold uppercase text-stone-500">
                            {t("queuesTab.recentFailedJobs")}
                        </h4>
                        {failedQueuesData?.jobs.map(job => (
                            <div
                                key={job.id}
                                className="rounded-lg border border-rose-200 bg-rose-50/50 p-2.5 text-xs dark:border-rose-900 dark:bg-rose-950/20"
                            >
                                <div className="font-mono font-medium">
                                    {job.name} (#{job.id})
                                </div>
                                <div className="mt-0.5 text-rose-700 dark:text-rose-300">
                                    {job.failedReason}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <h3 className="mb-3 text-sm font-semibold">
                    {t("queuesTab.integrationsTitle")}
                </h3>
                <div className="space-y-2.5">
                    {effectiveOverview?.integrations.map(intg => (
                        <div
                            key={intg.name}
                            className="flex items-center justify-between rounded-lg border border-stone-100 p-3 dark:border-stone-800"
                        >
                            <div>
                                <div className="text-sm font-medium">
                                    {intg.name}
                                </div>
                                <div className="text-xs text-stone-500">
                                    {intg.detail}
                                </div>
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    intg.status === "UP"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : intg.status === "DOWN"
                                          ? "bg-rose-100 text-rose-800"
                                          : "bg-stone-100 text-stone-700"
                                }`}
                            >
                                {intg.status}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function MonitoringDataHealthTab({
    effectiveOverview,
}: {
    effectiveOverview: NonNullable<SystemMonitoringState["effectiveOverview"]>;
}) {
    const t = useTranslations("superAdmin.monitoring");
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <div className="text-xs text-stone-500">
                    {t("dataTab.pendingOutbox")}
                </div>
                <div className="mt-2 text-2xl font-bold">
                    {effectiveOverview.sync.pendingOutboxCount}
                </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <div className="text-xs text-stone-500">
                    {t("dataTab.staleShifts")}
                </div>
                <div className="mt-2 text-2xl font-bold text-amber-600">
                    {effectiveOverview.dataHealth.staleOpenShifts}
                </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <div className="text-xs text-stone-500">
                    {t("dataTab.staleTables")}
                </div>
                <div className="mt-2 text-2xl font-bold text-amber-600">
                    {effectiveOverview.dataHealth.staleUnpaidTables}
                </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <div className="text-xs text-stone-500">
                    {t("dataTab.unverifiedTransfers")}
                </div>
                <div className="mt-2 text-2xl font-bold text-stone-800 dark:text-stone-100">
                    {effectiveOverview.dataHealth.unverifiedTransfers}
                </div>
            </div>
        </div>
    );
}
