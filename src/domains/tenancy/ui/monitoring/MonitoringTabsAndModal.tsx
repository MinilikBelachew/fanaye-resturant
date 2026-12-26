"use client";

import { useTranslations } from "next-intl";
import type { ActiveTab } from "./monitoringFormatters";
import { MonitoringErrorDetailModal } from "./MonitoringErrorDetailModal";
import { MonitoringErrorsTab } from "./MonitoringErrorsTab";
import {
    MonitoringDataHealthTab,
    MonitoringQueuesTab,
} from "./MonitoringQueuesAndDataTabs";
import type { SystemMonitoringState } from "./useSystemMonitoring";

interface MonitoringTabsAndModalProps {
    activeTab: ActiveTab;
    setActiveTab: (tab: ActiveTab) => void;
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
    effectiveOverview: SystemMonitoringState["effectiveOverview"];
    failedQueuesData: SystemMonitoringState["failedQueuesData"];
    retryingQueue: boolean;
    onRetryQueue: () => void;
    selectedErrorId: string | null;
    setSelectedErrorId: (id: string | null) => void;
    selectedDetail: SystemMonitoringState["selectedDetail"];
    copiedStack: boolean;
    onCopyStack: (text?: string | null) => void;
    updatingStatus: boolean;
    onUpdateErrorStatus: (
        id: string,
        status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED",
    ) => void;
}

export function MonitoringTabsAndModal({
    activeTab,
    setActiveTab,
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
    effectiveOverview,
    failedQueuesData,
    retryingQueue,
    onRetryQueue,
    selectedErrorId,
    setSelectedErrorId,
    selectedDetail,
    copiedStack,
    onCopyStack,
    updatingStatus,
    onUpdateErrorStatus,
}: MonitoringTabsAndModalProps) {
    const t = useTranslations("superAdmin.monitoring");
    return (
        <>
            <div className="flex gap-2 border-b border-stone-200 dark:border-stone-800">
                {(
                    [
                        { id: "errors", label: t("tabs.errors") },
                        { id: "queues", label: t("tabs.queues") },
                        { id: "data", label: t("tabs.data") },
                    ] as const
                ).map(tab => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
                            activeTab === tab.id
                                ? "border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100"
                                : "border-transparent text-stone-500 hover:text-stone-700"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === "errors" && (
                <MonitoringErrorsTab
                    search={search}
                    setSearch={setSearch}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    severityFilter={severityFilter}
                    setSeverityFilter={setSeverityFilter}
                    sourceFilter={sourceFilter}
                    setSourceFilter={setSourceFilter}
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                    page={page}
                    setPage={setPage}
                    bulkResolving={bulkResolving}
                    onBulkResolve={onBulkResolve}
                    errorsData={errorsData}
                    setSelectedErrorId={setSelectedErrorId}
                />
            )}

            {activeTab === "queues" && (
                <MonitoringQueuesTab
                    effectiveOverview={effectiveOverview}
                    failedQueuesData={failedQueuesData}
                    retryingQueue={retryingQueue}
                    onRetryQueue={onRetryQueue}
                />
            )}

            {activeTab === "data" && effectiveOverview && (
                <MonitoringDataHealthTab
                    effectiveOverview={effectiveOverview}
                />
            )}

            {selectedErrorId && selectedDetail && (
                <MonitoringErrorDetailModal
                    selectedDetail={selectedDetail}
                    copiedStack={copiedStack}
                    updatingStatus={updatingStatus}
                    onClose={() => setSelectedErrorId(null)}
                    onCopyStack={onCopyStack}
                    onUpdateErrorStatus={onUpdateErrorStatus}
                />
            )}
        </>
    );
}
