"use client";

import { useState } from "react";
import {
    Activity,
    AlertOctagon,
    AlertTriangle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Copy,
    Database,
    RefreshCw,
    RotateCcw,
    Radio,
    Search,
    Server,
    ShieldCheck,
    Wifi,
    X,
    Zap,
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    useBulkResolveSystemErrorsMutation,
    useGetSystemErrorDetailQuery,
    useGetSystemErrorsQuery,
    useGetSystemFailedQueueJobsQuery,
    useGetSystemMonitoringOverviewQuery,
    useLazyGetSystemMonitoringOverviewQuery,
    useRetrySystemFailedQueueJobsMutation,
    useUpdateSystemErrorStatusMutation,
    type SystemErrorItem,
} from "@/context/services/superAdminApi";
import { useAppSelector } from "@/context/hooks";

type ActiveTab = "errors" | "queues" | "data";

function formatUptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
}

function socketRoleLabel(roleCode: string): string {
    const labels: Record<string, string> = {
        PLATFORM_SUPER_ADMIN: "Super admin",
        PLATFORM_ADMIN: "Platform admin",
        SUPER_ADMIN: "Super admin",
        OWNER_ADMIN: "Owner",
        MANAGER: "Manager",
        FNB_MANAGER: "F&B manager",
        CASHIER: "Cashier",
        WAITER: "Waiter",
        FLOOR_KIOSK: "Floor kiosk",
        UNKNOWN: "Unknown user",
    };
    return labels[roleCode] ?? roleCode.replaceAll("_", " ").toLowerCase();
}

function formatOnlineFor(connectedAt: string | null | undefined): string {
    if (!connectedAt) return "just now";
    const seconds = Math.max(
        0,
        Math.round((Date.now() - new Date(connectedAt).getTime()) / 1000),
    );
    if (seconds < 10) return "just now";
    if (seconds < 60) return `${seconds}s`;
    return formatUptime(seconds);
}

function socketEventCopy(
    source: "ops" | "public",
    kind: string,
    detail: string,
): { title: string; tone: string } {
    const channel =
        source === "ops" ? "Restaurant live updates" : "Public feed";
    if (kind === "connect") {
        const role = socketRoleLabel(detail.split(" · ")[0] || "UNKNOWN");
        return {
            title: `${role} connected`,
            tone: "text-emerald-700 dark:text-emerald-300",
        };
    }
    if (kind === "disconnect") {
        const role = socketRoleLabel(detail.split(" · ")[0] || "UNKNOWN");
        return {
            title: `${role} left`,
            tone: "text-stone-700 dark:text-stone-200",
        };
    }
    if (kind === "reject") {
        return {
            title: "Connection blocked",
            tone: "text-rose-700 dark:text-rose-300",
        };
    }
    if (kind === "emit") {
        return {
            title: source === "ops" ? "Live update sent" : "Public update sent",
            tone: "text-sky-700 dark:text-sky-300",
        };
    }
    return {
        title: `${channel}: ${kind}`,
        tone: "text-stone-700 dark:text-stone-200",
    };
}

function severityBadge(severity: SystemErrorItem["severity"]) {
    if (severity === "CRITICAL") {
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800";
    }
    if (severity === "WARN") {
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800";
    }
    return "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800";
}

function statusBadge(status: SystemErrorItem["status"]) {
    if (status === "RESOLVED") {
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "ACKNOWLEDGED") {
        return "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300";
    }
    return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
}

export default function SuperAdminMonitoringPage() {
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

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
            {/* Header */}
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
                        onClick={handleProbe}
                        disabled={probing}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 shadow-sm hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                    >
                        <Zap className="h-3.5 w-3.5 text-amber-500" />
                        {probing ? "Probing..." : "Run Live Probe"}
                    </button>
                    <button
                        type="button"
                        onClick={handleRefreshAll}
                        disabled={overviewFetching || errorsFetching}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white shadow-sm hover:bg-stone-800 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900"
                    >
                        <RefreshCw
                            className={`h-3.5 w-3.5 ${overviewFetching || errorsFetching ? "animate-spin" : ""}`}
                        />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Overall Status Banner */}
            {effectiveOverview && (
                <div
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${overallTone}`}
                >
                    <div className="flex items-center gap-2.5">
                        {effectiveOverview.overallStatus === "HEALTHY" ? (
                            <ShieldCheck className="h-5 w-5" />
                        ) : effectiveOverview.overallStatus === "CRITICAL" ? (
                            <AlertOctagon className="h-5 w-5" />
                        ) : (
                            <AlertTriangle className="h-5 w-5" />
                        )}
                        <span className="text-sm font-semibold">
                            System Status: {effectiveOverview.overallStatus}
                        </span>
                        <span className="text-xs opacity-75">
                            Checked{" "}
                            {new Date(
                                effectiveOverview.checkedAt,
                            ).toLocaleTimeString()}
                        </span>
                    </div>
                    {effectiveOverview.infrastructure.process.dockerImage && (
                        <span className="rounded-md bg-black/5 px-2 py-0.5 font-mono text-xs dark:bg-white/10">
                            {
                                effectiveOverview.infrastructure.process
                                    .dockerImage
                            }
                        </span>
                    )}
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                        <span>PostgreSQL</span>
                        <Database className="h-4 w-4 text-stone-400" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span
                            className={`text-xl font-bold ${
                                effectiveOverview?.infrastructure.postgres
                                    .status === "UP"
                                    ? "text-emerald-600"
                                    : "text-rose-600"
                            }`}
                        >
                            {effectiveOverview?.infrastructure.postgres
                                .status ?? "—"}
                        </span>
                        {effectiveOverview?.infrastructure.postgres.latencyMs !=
                            null && (
                            <span className="text-xs text-stone-500">
                                {
                                    effectiveOverview.infrastructure.postgres
                                        .latencyMs
                                }
                                ms
                            </span>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                        <span>Redis &amp; Queues</span>
                        <Activity className="h-4 w-4 text-stone-400" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span
                            className={`text-xl font-bold ${
                                effectiveOverview?.infrastructure.redis
                                    .status === "UP"
                                    ? "text-emerald-600"
                                    : effectiveOverview?.infrastructure.redis
                                            .status === "DISABLED"
                                      ? "text-stone-500"
                                      : "text-rose-600"
                            }`}
                        >
                            {effectiveOverview?.infrastructure.redis.status ??
                                "—"}
                        </span>
                        {effectiveOverview?.infrastructure.redis.latencyMs !=
                            null && (
                            <span className="text-xs text-stone-500">
                                {
                                    effectiveOverview.infrastructure.redis
                                        .latencyMs
                                }
                                ms
                            </span>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                        <span>API Process</span>
                        <Server className="h-4 w-4 text-stone-400" />
                    </div>
                    <div className="mt-2 text-xl font-bold text-stone-900 dark:text-stone-100">
                        {effectiveOverview
                            ? `${effectiveOverview.infrastructure.process.cpuPct ?? 0}% CPU`
                            : "—"}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500">
                        {effectiveOverview
                            ? `${effectiveOverview.infrastructure.process.memoryRssMb} MB RSS · Up ${formatUptime(effectiveOverview.infrastructure.process.uptimeSec)}`
                            : "Loading..."}
                    </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                        <span>Open Errors</span>
                        <AlertTriangle className="h-4 w-4 text-rose-500" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-xl font-bold text-rose-600">
                            {effectiveOverview?.errorsSummary.open ?? 0}
                        </span>
                        <span className="text-xs text-stone-500">
                            ({effectiveOverview?.errorsSummary.critical ?? 0}{" "}
                            critical ·{" "}
                            {effectiveOverview?.errorsSummary.resolved ?? 0}{" "}
                            resolved)
                        </span>
                    </div>
                </div>
            </div>

            {liveOverview && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="text-xs font-medium text-stone-500">
                                Host CPU
                            </div>
                            <div className="mt-2 text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100">
                                {host?.cpuPct ?? 0}%
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                                <div
                                    className="h-full rounded-full bg-sky-500"
                                    style={{
                                        width: `${Math.min(100, host?.cpuPct ?? 0)}%`,
                                    }}
                                />
                            </div>
                            <p className="mt-2 truncate text-[11px] text-stone-500">
                                {host
                                    ? `${host.cpuCount} cores · ${host.cpuModel}`
                                    : "Waiting for samples"}
                            </p>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="text-xs font-medium text-stone-500">
                                Host memory
                            </div>
                            <div className="mt-2 text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100">
                                {host?.memPct ?? 0}%
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                                <div
                                    className="h-full rounded-full bg-violet-500"
                                    style={{
                                        width: `${Math.min(100, host?.memPct ?? 0)}%`,
                                    }}
                                />
                            </div>
                            <p className="mt-2 text-[11px] text-stone-500">
                                {host
                                    ? `${host.memUsedMb} / ${host.memTotalMb} MB · ${host.memFreeMb} MB free`
                                    : "Waiting for samples"}
                            </p>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="text-xs font-medium text-stone-500">
                                API heap
                            </div>
                            <div className="mt-2 text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100">
                                {heapPct}%
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                                <div
                                    className="h-full rounded-full bg-amber-500"
                                    style={{
                                        width: `${Math.min(100, heapPct)}%`,
                                    }}
                                />
                            </div>
                            <p className="mt-2 text-[11px] text-stone-500">
                                {liveOverview.infrastructure.process.heapUsedMb}{" "}
                                /{" "}
                                {
                                    liveOverview.infrastructure.process
                                        .heapTotalMb
                                }{" "}
                                MB heap
                            </p>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="text-xs font-medium text-stone-500">
                                Server
                            </div>
                            <div className="mt-2 truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                                {host?.hostname ?? "—"}
                            </div>
                            <p className="mt-2 text-[11px] text-stone-500">
                                {host?.platform ?? "—"}
                            </p>
                            <p className="mt-1 text-[11px] text-stone-500">
                                Node{" "}
                                {
                                    liveOverview.infrastructure.process
                                        .nodeVersion
                                }
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="mb-3 flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                                    CPU usage
                                </h2>
                                <span className="text-[11px] text-stone-500">
                                    Last 3 minutes
                                </span>
                            </div>
                            <div className="h-52 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={resourceHistory}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="#e7e5e4"
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fontSize: 10 }}
                                            minTickGap={24}
                                        />
                                        <YAxis
                                            domain={[0, 100]}
                                            tick={{ fontSize: 11 }}
                                            tickFormatter={value => `${value}%`}
                                        />
                                        <Tooltip
                                            formatter={(value, name) => [
                                                `${value}%`,
                                                name,
                                            ]}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="hostCpuPct"
                                            name="Host CPU"
                                            stroke="#0ea5e9"
                                            strokeWidth={2}
                                            dot={false}
                                            isAnimationActive={false}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="processCpuPct"
                                            name="API process"
                                            stroke="#f59e0b"
                                            strokeWidth={2}
                                            dot={false}
                                            isAnimationActive={false}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="mb-3 flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                                    Memory usage
                                </h2>
                                <span className="text-[11px] text-stone-500">
                                    Last 3 minutes
                                </span>
                            </div>
                            <div className="h-52 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart
                                        data={resourceHistory.map(point => ({
                                            ...point,
                                            heapPct:
                                                point.heapTotalMb > 0
                                                    ? Number(
                                                          (
                                                              (point.heapUsedMb /
                                                                  point.heapTotalMb) *
                                                              100
                                                          ).toFixed(1),
                                                      )
                                                    : 0,
                                        }))}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="#e7e5e4"
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fontSize: 10 }}
                                            minTickGap={24}
                                        />
                                        <YAxis
                                            domain={[0, 100]}
                                            tick={{ fontSize: 11 }}
                                            tickFormatter={value => `${value}%`}
                                        />
                                        <Tooltip
                                            formatter={(value, name) => [
                                                `${value}%`,
                                                name,
                                            ]}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="hostMemPct"
                                            name="Host RAM"
                                            stroke="#8b5cf6"
                                            strokeWidth={2}
                                            dot={false}
                                            isAnimationActive={false}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="heapPct"
                                            name="API heap"
                                            stroke="#f59e0b"
                                            strokeWidth={2}
                                            dot={false}
                                            isAnimationActive={false}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {sockets && (
                <div className="space-y-4">
                    <div
                        className={`rounded-xl border px-4 py-3 ${
                            !socketsHealthy
                                ? "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-100"
                                : sessionSocketConnected
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100"
                                  : "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
                        }`}
                    >
                        <div className="flex items-start gap-2.5">
                            {sessionSocketConnected && socketsHealthy ? (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                            ) : (
                                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                            )}
                            <div>
                                <p className="text-sm font-semibold">
                                    {!socketsHealthy
                                        ? "Live updates are down"
                                        : sessionSocketConnected
                                          ? "You are connected"
                                          : "This browser is not connected"}
                                </p>
                                <p className="mt-0.5 text-xs opacity-80">
                                    {!socketsHealthy
                                        ? "The live update server is not running. Screens will not refresh by themselves."
                                        : sessionSocketConnected
                                          ? `${opsOnline} ${opsOnline === 1 ? "person is" : "people are"} online for restaurant live updates. Public feed has ${publicOnline} ${publicOnline === 1 ? "viewer" : "viewers"}.`
                                          : `${opsOnline} ${opsOnline === 1 ? "person is" : "people are"} still online, but this browser is not receiving live updates. Reload the page.`}
                                </p>
                                <p className="mt-1 text-[11px] opacity-70">
                                    The connect / left list below is history.
                                    Use “Who is online now” to see the current
                                    status.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                                <span>Restaurant live updates</span>
                                <Wifi className="h-4 w-4 text-stone-400" />
                            </div>
                            <div
                                className={`mt-2 text-xl font-bold ${
                                    sockets.ops.status === "UP"
                                        ? "text-emerald-600"
                                        : "text-rose-600"
                                }`}
                            >
                                {sockets.ops.status === "UP"
                                    ? "Running"
                                    : "Down"}
                            </div>
                            <p className="mt-1 text-xs text-stone-500">
                                Orders, kitchen, cashier, and super-admin
                                screens
                            </p>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                                <span>Public website feed</span>
                                <Radio className="h-4 w-4 text-stone-400" />
                            </div>
                            <div
                                className={`mt-2 text-xl font-bold ${
                                    sockets.publicFeed.status === "UP"
                                        ? "text-emerald-600"
                                        : "text-rose-600"
                                }`}
                            >
                                {sockets.publicFeed.status === "UP"
                                    ? "Running"
                                    : "Down"}
                            </div>
                            <p className="mt-1 text-xs text-stone-500">
                                Customer-facing live updates
                            </p>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="text-xs font-medium text-stone-500">
                                People online now
                            </div>
                            <div className="mt-2 text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100">
                                {opsOnline + publicOnline}
                            </div>
                            <p className="mt-1 text-xs text-stone-500">
                                {opsOnline} restaurant · {publicOnline} public
                            </p>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="text-xs font-medium text-stone-500">
                                Your session
                            </div>
                            <div
                                className={`mt-2 text-xl font-bold ${
                                    sessionSocketConnected
                                        ? "text-emerald-600"
                                        : "text-amber-600"
                                }`}
                            >
                                {sessionSocketConnected
                                    ? "Connected"
                                    : "Not connected"}
                            </div>
                            <p className="mt-1 text-xs text-stone-500">
                                This super-admin browser
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                                Who is online now
                            </h2>
                            <span className="text-[11px] text-stone-500">
                                Updates every 2 seconds
                            </span>
                        </div>
                        {onlineClients.length === 0 ? (
                            <p className="text-[13px] text-stone-500">
                                Nobody is connected to restaurant live updates
                                right now.
                            </p>
                        ) : (
                            <div className="space-y-1.5">
                                {onlineClients.map(client => (
                                    <div
                                        key={client.id}
                                        className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50/80 px-3 py-2 text-[12px] dark:bg-emerald-950/30"
                                    >
                                        <div className="min-w-0">
                                            <div className="font-medium text-stone-800 dark:text-stone-100">
                                                {client.displayName && (
                                                    <>
                                                        {client.displayName}{" "}
                                                        &middot;{" "}
                                                    </>
                                                )}
                                                {socketRoleLabel(
                                                    client.roleCode,
                                                )}
                                            </div>
                                            <div className="truncate text-stone-500">
                                                Online for{" "}
                                                {formatOnlineFor(
                                                    client.connectedAt,
                                                )}
                                                {client.branchName ? (
                                                    <>
                                                        {" "}
                                                        &middot;{" "}
                                                        {client.branchName}
                                                    </>
                                                ) : client.branchId ? (
                                                    <>
                                                        {" "}
                                                        &middot; Branch{" "}
                                                        {client.branchId.slice(
                                                            0,
                                                            8,
                                                        )}
                                                    </>
                                                ) : null}
                                            </div>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-medium text-white">
                                            Online
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <div className="mb-3 flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                                    People online over time
                                </h2>
                                <span className="text-[11px] text-stone-500">
                                    Last 3 minutes
                                </span>
                            </div>
                            <div className="h-52 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={socketHistory}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="#e7e5e4"
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tick={{ fontSize: 10 }}
                                            minTickGap={24}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fontSize: 11 }}
                                        />
                                        <Tooltip />
                                        <Line
                                            type="monotone"
                                            dataKey="opsSockets"
                                            name="Restaurant users"
                                            stroke="#0ea5e9"
                                            strokeWidth={2}
                                            dot={false}
                                            isAnimationActive={false}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="publicSockets"
                                            name="Public viewers"
                                            stroke="#8b5cf6"
                                            strokeWidth={2}
                                            dot={false}
                                            isAnimationActive={false}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                            <h2 className="mb-3 text-sm font-semibold text-stone-800 dark:text-stone-200">
                                Connection details
                            </h2>
                            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                                <div>
                                    <dt className="text-stone-500">
                                        Live channels open
                                    </dt>
                                    <dd className="font-semibold tabular-nums">
                                        {sockets.ops.rooms}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Fast / fallback links
                                    </dt>
                                    <dd className="font-semibold tabular-nums">
                                        {sockets.ops.websocket} fast ·{" "}
                                        {sockets.ops.polling} fallback
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Allowed / blocked joins
                                    </dt>
                                    <dd className="font-semibold tabular-nums">
                                        {sockets.ops.acceptedCount} /{" "}
                                        {sockets.ops.rejectedCount}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Updates sent
                                    </dt>
                                    <dd className="font-semibold tabular-nums">
                                        {sockets.ops.emitCount}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Last restaurant update
                                    </dt>
                                    <dd className="truncate font-semibold">
                                        {sockets.ops.lastEventType ??
                                            "None yet"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Public updates sent
                                    </dt>
                                    <dd className="font-semibold tabular-nums">
                                        {sockets.publicFeed.broadcastCount}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Last public update
                                    </dt>
                                    <dd className="truncate font-semibold">
                                        {sockets.publicFeed.lastEventType ??
                                            "None yet"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-stone-500">
                                        Public fast / fallback
                                    </dt>
                                    <dd className="font-semibold tabular-nums">
                                        {sockets.publicFeed.websocket} fast ·{" "}
                                        {sockets.publicFeed.polling} fallback
                                    </dd>
                                </div>
                            </dl>
                            {opsRoles.length > 0 ? (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {opsRoles.map(([role, count]) => (
                                        <span
                                            key={role}
                                            className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-200"
                                        >
                                            {socketRoleLabel(role)} · {count}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-3 text-[12px] text-stone-500">
                                    No restaurant users are online
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                            Recent activity
                        </h2>
                        <p className="mb-3 mt-1 text-[12px] text-stone-500">
                            Joins and leaves from the last few minutes. A leave
                            followed by a connect usually means the page
                            reloaded.
                        </p>
                        {sockets.ops.recentEvents.length === 0 &&
                        sockets.publicFeed.recentEvents.length === 0 ? (
                            <p className="text-[12px] text-stone-500">
                                No live-update activity since the API started
                            </p>
                        ) : (
                            <div className="max-h-56 space-y-1.5 overflow-y-auto">
                                {[
                                    ...sockets.ops.recentEvents.map(event => ({
                                        ...event,
                                        source: "ops" as const,
                                    })),
                                    ...sockets.publicFeed.recentEvents.map(
                                        event => ({
                                            ...event,
                                            source: "public" as const,
                                        }),
                                    ),
                                ]
                                    .sort(
                                        (a, b) =>
                                            new Date(b.at).getTime() -
                                            new Date(a.at).getTime(),
                                    )
                                    .slice(0, 16)
                                    .map((event, index) => {
                                        const copy = socketEventCopy(
                                            event.source,
                                            event.kind,
                                            event.detail,
                                        );
                                        return (
                                            <div
                                                key={`${event.source}-${event.at}-${index}`}
                                                className="flex items-start justify-between gap-3 rounded-lg bg-stone-50 px-3 py-2 text-[12px] dark:bg-stone-800/70"
                                            >
                                                <div className="min-w-0">
                                                    <div
                                                        className={`font-medium ${copy.tone}`}
                                                    >
                                                        {copy.title}
                                                    </div>
                                                    <div className="truncate text-stone-500">
                                                        {event.source === "ops"
                                                            ? "Restaurant live updates"
                                                            : "Public website feed"}
                                                        {event.kind === "reject"
                                                            ? ` · ${event.detail}`
                                                            : event.kind ===
                                                                "emit"
                                                              ? ` · ${event.detail}`
                                                              : ""}
                                                    </div>
                                                </div>
                                                <span className="shrink-0 tabular-nums text-stone-400">
                                                    {new Date(
                                                        event.at,
                                                    ).toLocaleTimeString()}
                                                </span>
                                            </div>
                                        );
                                    })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* 7-Day Error Trend */}
            {effectiveOverview && effectiveOverview.trend.length > 0 && (
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <h2 className="mb-3 text-sm font-semibold text-stone-800 dark:text-stone-200">
                        7-Day Error Occurrences
                    </h2>
                    <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={effectiveOverview.trend}>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e7e5e4"
                                />
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                <YAxis
                                    allowDecimals={false}
                                    tick={{ fontSize: 11 }}
                                />
                                <Tooltip />
                                <Bar
                                    dataKey="critical"
                                    stackId="a"
                                    fill="#e11d48"
                                    name="Critical"
                                    radius={[2, 2, 0, 0]}
                                />
                                <Bar
                                    dataKey="error"
                                    stackId="a"
                                    fill="#f97316"
                                    name="Error"
                                />
                                <Bar
                                    dataKey="warn"
                                    stackId="a"
                                    fill="#f59e0b"
                                    name="Warn"
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Tabs */}
            <div className="flex gap-2 border-b border-stone-200 dark:border-stone-800">
                {(
                    [
                        { id: "errors", label: "Errors & Bugs" },
                        { id: "queues", label: "Queues & Integrations" },
                        { id: "data", label: "Data Health" },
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

            {/* Tab 1: Errors & Bugs */}
            {activeTab === "errors" && (
                <div className="space-y-4">
                    {/* Search & Filters */}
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
                                placeholder="Search message, endpoint, error code, stack..."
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
                            <option value="">All Statuses</option>
                            <option value="OPEN">Open</option>
                            <option value="ACKNOWLEDGED">Acknowledged</option>
                            <option value="RESOLVED">Resolved</option>
                        </select>
                        <select
                            value={severityFilter}
                            onChange={e => {
                                setSeverityFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                        >
                            <option value="">All Severities</option>
                            <option value="CRITICAL">Critical</option>
                            <option value="ERROR">Error</option>
                            <option value="WARN">Warn</option>
                        </select>
                        <select
                            value={sourceFilter}
                            onChange={e => {
                                setSourceFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                        >
                            <option value="">All Sources</option>
                            <option value="BACKEND_API">Backend API</option>
                            <option value="BULLMQ_WORKER">BullMQ Worker</option>
                            <option value="CRON_SYNC">Cron / Sync</option>
                            <option value="FRONTEND_UI">Frontend UI</option>
                            <option value="INTEGRATION">Integration</option>
                        </select>
                        <select
                            value={sortBy}
                            onChange={e => {
                                setSortBy(
                                    e.target.value as
                                        | "lastSeenAt"
                                        | "occurrenceCount",
                                );
                                setPage(1);
                            }}
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                        >
                            <option value="lastSeenAt">Sort: Latest</option>
                            <option value="occurrenceCount">
                                Sort: Most Frequent
                            </option>
                        </select>
                        <button
                            type="button"
                            disabled={bulkResolving}
                            onClick={() =>
                                void bulkResolve({
                                    severity: severityFilter || undefined,
                                    source: sourceFilter || undefined,
                                })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Resolve All Filtered
                        </button>
                    </div>

                    {/* Paginated Error Table */}
                    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                                    <tr>
                                        <th className="px-4 py-3">Severity</th>
                                        <th className="px-4 py-3">
                                            Error &amp; Endpoint
                                        </th>
                                        <th className="px-4 py-3">Source</th>
                                        <th className="px-4 py-3">Tenant</th>
                                        <th className="px-4 py-3 text-right">
                                            Count
                                        </th>
                                        <th className="px-4 py-3">Last Seen</th>
                                        <th className="px-4 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                                    {(errorsData?.data ?? []).length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-10 text-center text-sm text-stone-500"
                                            >
                                                No errors match the current
                                                filters.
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
                                                    {err.tenantName || "Global"}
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

                        {/* Pagination */}
                        {errorsData && (
                            <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                                <span>
                                    Showing page {errorsData.meta.page} of{" "}
                                    {errorsData.meta.totalPages} (
                                    {errorsData.meta.total} total)
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() =>
                                            setPage(p => Math.max(1, p - 1))
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" />
                                        Prev
                                    </button>
                                    <button
                                        type="button"
                                        disabled={
                                            page >= errorsData.meta.totalPages
                                        }
                                        onClick={() => setPage(p => p + 1)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 disabled:opacity-40 dark:border-stone-700"
                                    >
                                        Next
                                        <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Tab 2: Queues & Integrations */}
            {activeTab === "queues" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-semibold">
                                BullMQ Queues &amp; Failed Jobs
                            </h3>
                            <button
                                type="button"
                                disabled={retryingQueue}
                                onClick={() => void retryQueue("order-sla")}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium hover:bg-stone-50 disabled:opacity-50 dark:border-stone-700"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Retry Failed
                            </button>
                        </div>
                        {(effectiveOverview?.queues ?? []).length === 0 ? (
                            <p className="text-xs text-stone-500">
                                Redis queues disabled or unavailable.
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
                                            <span>Wait: {q.waiting}</span>
                                            <span>Active: {q.active}</span>
                                            <span className="font-semibold text-rose-600">
                                                Failed: {q.failed}
                                            </span>
                                            <span>Delayed: {q.delayed}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        {(failedQueuesData?.jobs ?? []).length > 0 && (
                            <div className="mt-4 space-y-2">
                                <h4 className="text-xs font-semibold uppercase text-stone-500">
                                    Recent Failed Jobs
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
                            External Integrations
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
            )}

            {/* Tab 3: Data Health */}
            {activeTab === "data" && effectiveOverview && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <div className="text-xs text-stone-500">
                            Pending Sync Outbox
                        </div>
                        <div className="mt-2 text-2xl font-bold">
                            {effectiveOverview.sync.pendingOutboxCount}
                        </div>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <div className="text-xs text-stone-500">
                            Stale Open Past-Day Shifts
                        </div>
                        <div className="mt-2 text-2xl font-bold text-amber-600">
                            {effectiveOverview.dataHealth.staleOpenShifts}
                        </div>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <div className="text-xs text-stone-500">
                            Past-Day Unpaid Open Tables
                        </div>
                        <div className="mt-2 text-2xl font-bold text-amber-600">
                            {effectiveOverview.dataHealth.staleUnpaidTables}
                        </div>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                        <div className="text-xs text-stone-500">
                            Unverified Transfer Payments
                        </div>
                        <div className="mt-2 text-2xl font-bold text-stone-800 dark:text-stone-100">
                            {effectiveOverview.dataHealth.unverifiedTransfers}
                        </div>
                    </div>
                </div>
            )}

            {/* Error Detail Modal */}
            {selectedErrorId && selectedDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl dark:border-stone-800 dark:bg-stone-900">
                        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
                            <div className="flex items-center gap-2">
                                <span
                                    className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${severityBadge(selectedDetail.severity)}`}
                                >
                                    {selectedDetail.severity}
                                </span>
                                <span className="font-mono text-xs text-stone-500">
                                    {selectedDetail.source} ·{" "}
                                    {selectedDetail.occurrenceCount}x
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedErrorId(null)}
                                className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-5 text-sm">
                            <div>
                                <div className="text-xs uppercase text-stone-500">
                                    Message
                                </div>
                                <div className="mt-1 font-medium text-stone-900 dark:text-stone-100">
                                    {selectedDetail.message}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-3 text-xs dark:bg-stone-950">
                                <div>
                                    <span className="text-stone-500">
                                        Endpoint:{" "}
                                    </span>
                                    <span className="font-mono">
                                        {selectedDetail.method}{" "}
                                        {selectedDetail.path || "—"}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-stone-500">
                                        Code:{" "}
                                    </span>
                                    <span className="font-mono">
                                        {selectedDetail.errorCode || "—"} (
                                        {selectedDetail.statusCode ?? "—"})
                                    </span>
                                </div>
                                <div>
                                    <span className="text-stone-500">
                                        Tenant:{" "}
                                    </span>
                                    <span>
                                        {selectedDetail.tenantName || "Global"}
                                        {selectedDetail.branchName
                                            ? ` · ${selectedDetail.branchName}`
                                            : ""}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-stone-500">
                                        User:{" "}
                                    </span>
                                    <span>
                                        {selectedDetail.userDisplayName ||
                                            selectedDetail.userContact ||
                                            "—"}
                                    </span>
                                </div>
                            </div>

                            {selectedDetail.stackTrace && (
                                <div>
                                    <div className="mb-1 flex items-center justify-between">
                                        <span className="text-xs uppercase text-stone-500">
                                            Stack Trace
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleCopyStack(
                                                    selectedDetail.stackTrace,
                                                )
                                            }
                                            className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-stone-900 dark:text-stone-400"
                                        >
                                            <Copy className="h-3 w-3" />
                                            {copiedStack ? "Copied!" : "Copy"}
                                        </button>
                                    </div>
                                    <pre className="max-h-64 overflow-auto rounded-xl bg-stone-950 p-3 font-mono text-xs text-stone-100">
                                        {selectedDetail.stackTrace}
                                    </pre>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-stone-200 px-5 py-3 dark:border-stone-800">
                            {selectedDetail.status !== "ACKNOWLEDGED" && (
                                <button
                                    type="button"
                                    disabled={updatingStatus}
                                    onClick={() =>
                                        void updateErrorStatus({
                                            id: selectedDetail.id,
                                            status: "ACKNOWLEDGED",
                                        })
                                    }
                                    className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100"
                                >
                                    Acknowledge
                                </button>
                            )}
                            {selectedDetail.status !== "RESOLVED" ? (
                                <button
                                    type="button"
                                    disabled={updatingStatus}
                                    onClick={() =>
                                        void updateErrorStatus({
                                            id: selectedDetail.id,
                                            status: "RESOLVED",
                                        })
                                    }
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                                >
                                    Mark Resolved
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={updatingStatus}
                                    onClick={() =>
                                        void updateErrorStatus({
                                            id: selectedDetail.id,
                                            status: "OPEN",
                                        })
                                    }
                                    className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium"
                                >
                                    Reopen
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
