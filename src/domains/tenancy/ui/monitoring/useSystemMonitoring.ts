"use client";

import { useState } from "react";
import { useAppSelector } from "@/context/hooks";
import {
    useBulkResolveSystemErrorsMutation,
    useGetSystemErrorDetailQuery,
    useGetSystemErrorsQuery,
    useGetSystemFailedQueueJobsQuery,
    useGetSystemMonitoringOverviewQuery,
    useLazyGetSystemMonitoringOverviewQuery,
    useRetrySystemFailedQueueJobsMutation,
    useUpdateSystemErrorStatusMutation,
} from "@/context/services/superAdminApi";
import type { ActiveTab } from "./monitoringFormatters";

export function useSystemMonitoring() {
    const [activeTab, setActiveTab] = useState<ActiveTab>("errors");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("OPEN");
    const [severityFilter, setSeverityFilter] = useState<string>("");
    const [sourceFilter, setSourceFilter] = useState<string>("");
    const [sortBy, setSortBy] = useState<"lastSeenAt" | "occurrenceCount">(
        "lastSeenAt",
    );
    const [page, setPage] = useState(1);
    const [selectedErrorId, setSelectedErrorId] = useState<string | null>(null);
    const [copiedStack, setCopiedStack] = useState(false);

    const {
        data: overview,
        isFetching: overviewFetching,
        refetch: refetchOverview,
    } = useGetSystemMonitoringOverviewQuery(undefined, {
        pollingInterval: 2000,
        skipPollingIfUnfocused: true,
        refetchOnFocus: true,
    });
    const [triggerProbe, { data: probedOverview, isFetching: probing }] =
        useLazyGetSystemMonitoringOverviewQuery();

    const effectiveOverview = probedOverview ?? overview;
    const liveOverview = overview ?? probedOverview;
    const resourceHistory = liveOverview?.resourceHistory ?? [];
    const host = liveOverview?.infrastructure.host;
    const heapPct =
        liveOverview && liveOverview.infrastructure.process.heapTotalMb > 0
            ? Math.round(
                  (liveOverview.infrastructure.process.heapUsedMb /
                      liveOverview.infrastructure.process.heapTotalMb) *
                      100,
              )
            : 0;
    const sockets = liveOverview?.sockets;
    const sessionSocketConnected = useAppSelector(
        state => state.notifications.connected,
    );
    const socketHistory = resourceHistory.map(point => ({
        label: point.label,
        opsSockets: point.opsSockets ?? 0,
        publicSockets: point.publicSockets ?? 0,
    }));
    const opsRoles = Object.entries(sockets?.ops.roles ?? {}).sort(
        (a, b) => b[1] - a[1],
    );
    const onlineClients = sockets?.ops.clients ?? [];
    const opsOnline = sockets?.ops.connected ?? 0;
    const publicOnline = sockets?.publicFeed.connected ?? 0;
    const socketsHealthy =
        sockets?.ops.status === "UP" && sockets?.publicFeed.status === "UP";

    const {
        data: errorsData,
        isFetching: errorsFetching,
        refetch: refetchErrors,
    } = useGetSystemErrorsQuery({
        page,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        severity: severityFilter || undefined,
        source: sourceFilter || undefined,
        sortBy,
    });

    const { data: selectedDetail } = useGetSystemErrorDetailQuery(
        selectedErrorId ?? "",
        { skip: !selectedErrorId },
    );

    const { data: failedQueuesData, refetch: refetchQueues } =
        useGetSystemFailedQueueJobsQuery(undefined, {
            skip: activeTab !== "queues",
        });

    const [updateErrorStatus, { isLoading: updatingStatus }] =
        useUpdateSystemErrorStatusMutation();
    const [bulkResolve, { isLoading: bulkResolving }] =
        useBulkResolveSystemErrorsMutation();
    const [retryQueue, { isLoading: retryingQueue }] =
        useRetrySystemFailedQueueJobsMutation();

    const handleRefreshAll = () => {
        void refetchOverview();
        void refetchErrors();
        if (activeTab === "queues") void refetchQueues();
    };

    const handleProbe = () => {
        void triggerProbe({ probe: true }).then(() => {
            void refetchOverview();
        });
    };

    const handleCopyStack = (text?: string | null) => {
        if (!text) return;
        void navigator.clipboard.writeText(text);
        setCopiedStack(true);
        setTimeout(() => setCopiedStack(false), 1800);
    };

    const overallTone =
        effectiveOverview?.overallStatus === "CRITICAL"
            ? "border-rose-300 bg-rose-50/70 text-rose-900 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200"
            : effectiveOverview?.overallStatus === "DEGRADED"
              ? "border-amber-300 bg-amber-50/70 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              : "border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200";

    return {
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
        selectedErrorId,
        setSelectedErrorId,
        copiedStack,
        overviewFetching,
        probing,
        effectiveOverview,
        liveOverview,
        resourceHistory,
        host,
        heapPct,
        sockets,
        sessionSocketConnected,
        socketHistory,
        opsRoles,
        onlineClients,
        opsOnline,
        publicOnline,
        socketsHealthy,
        errorsData,
        errorsFetching,
        selectedDetail,
        failedQueuesData,
        updatingStatus,
        bulkResolving,
        retryingQueue,
        overallTone,
        updateErrorStatus,
        bulkResolve,
        retryQueue,
        handleRefreshAll,
        handleProbe,
        handleCopyStack,
    };
}

export type SystemMonitoringState = ReturnType<typeof useSystemMonitoring>;
