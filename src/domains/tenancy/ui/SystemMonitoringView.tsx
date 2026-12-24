"use client";

import { RefreshCw, Zap } from "lucide-react";
import {
    MonitoringErrorTrendChart,
    MonitoringInfraSection,
} from "./monitoring/MonitoringInfraSection";
import { MonitoringSocketsSection } from "./monitoring/MonitoringSocketsSection";
import { MonitoringTabsAndModal } from "./monitoring/MonitoringTabsAndModal";
import { useSystemMonitoring } from "./monitoring/useSystemMonitoring";

export function SystemMonitoringView() {
    const m = useSystemMonitoring();

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                        System Health &amp; Error Monitor
                    </h1>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                        Live infrastructure checks, backend/UI error tracking,
                        queues, and cross-tenant data health.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={m.handleProbe}
                        disabled={m.probing}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 shadow-sm hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                    >
                        <Zap className="h-3.5 w-3.5 text-amber-500" />
                        {m.probing ? "Probing..." : "Run Live Probe"}
                    </button>
                    <button
                        type="button"
                        onClick={m.handleRefreshAll}
                        disabled={m.overviewFetching || m.errorsFetching}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white shadow-sm hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
                    >
                        <RefreshCw
                            className={`h-3.5 w-3.5 ${m.overviewFetching || m.errorsFetching ? "animate-spin" : ""}`}
                        />
                        Refresh
                    </button>
                </div>
            </div>

            <MonitoringInfraSection
                effectiveOverview={m.effectiveOverview}
                liveOverview={m.liveOverview}
                resourceHistory={m.resourceHistory}
                host={m.host}
                heapPct={m.heapPct}
                overallTone={m.overallTone}
            />

            {m.sockets && (
                <MonitoringSocketsSection
                    sockets={m.sockets}
                    socketsHealthy={m.socketsHealthy}
                    sessionSocketConnected={m.sessionSocketConnected}
                    opsOnline={m.opsOnline}
                    publicOnline={m.publicOnline}
                    onlineClients={m.onlineClients}
                    socketHistory={m.socketHistory}
                    opsRoles={m.opsRoles}
                />
            )}

            <MonitoringErrorTrendChart
                effectiveOverview={m.effectiveOverview}
            />

            <MonitoringTabsAndModal
                activeTab={m.activeTab}
                setActiveTab={m.setActiveTab}
                search={m.search}
                setSearch={m.setSearch}
                statusFilter={m.statusFilter}
                setStatusFilter={m.setStatusFilter}
                severityFilter={m.severityFilter}
                setSeverityFilter={m.setSeverityFilter}
                sourceFilter={m.sourceFilter}
                setSourceFilter={m.setSourceFilter}
                sortBy={m.sortBy}
                setSortBy={m.setSortBy}
                page={m.page}
                setPage={m.setPage}
                bulkResolving={m.bulkResolving}
                onBulkResolve={() =>
                    void m.bulkResolve({
                        severity: m.severityFilter || undefined,
                        source: m.sourceFilter || undefined,
                    })
                }
                errorsData={m.errorsData}
                effectiveOverview={m.effectiveOverview}
                failedQueuesData={m.failedQueuesData}
                retryingQueue={m.retryingQueue}
                onRetryQueue={() => void m.retryQueue("order-sla")}
                selectedErrorId={m.selectedErrorId}
                setSelectedErrorId={m.setSelectedErrorId}
                selectedDetail={m.selectedDetail}
                copiedStack={m.copiedStack}
                onCopyStack={m.handleCopyStack}
                updatingStatus={m.updatingStatus}
                onUpdateErrorStatus={(id, status) =>
                    void m.updateErrorStatus({ id, status })
                }
            />
        </div>
    );
}
