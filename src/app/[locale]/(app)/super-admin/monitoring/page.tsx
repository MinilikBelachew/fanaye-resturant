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
    Search,
    Server,
    ShieldCheck,
    X,
    Zap,
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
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

type ActiveTab = "errors" | "queues" | "data";

function formatUptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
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
    } = useGetSystemMonitoringOverviewQuery();
    const [triggerProbe, { data: probedOverview, isFetching: probing }] =
        useLazyGetSystemMonitoringOverviewQuery();

    const effectiveOverview = probedOverview ?? overview;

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
        void triggerProbe({ probe: true });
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
                            ? `${effectiveOverview.infrastructure.process.memoryRssMb} MB`
                            : "—"}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500">
                        {effectiveOverview
                            ? `Up ${formatUptime(effectiveOverview.infrastructure.process.uptimeSec)} · Load ${effectiveOverview.infrastructure.process.cpuLoad1m}`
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
