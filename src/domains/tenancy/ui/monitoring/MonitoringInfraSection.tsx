"use client";

import {
    Activity,
    AlertOctagon,
    AlertTriangle,
    Database,
    Server,
    ShieldCheck,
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
import { formatUptime } from "./monitoringFormatters";
import type { SystemMonitoringState } from "./useSystemMonitoring";

interface MonitoringInfraSectionProps {
    effectiveOverview: SystemMonitoringState["effectiveOverview"];
    liveOverview: SystemMonitoringState["liveOverview"];
    resourceHistory: SystemMonitoringState["resourceHistory"];
    host: SystemMonitoringState["host"];
    heapPct: number;
    overallTone: string;
}

export function MonitoringInfraSection({
    effectiveOverview,
    liveOverview,
    resourceHistory,
    host,
    heapPct,
    overallTone,
}: MonitoringInfraSectionProps) {
    return (
        <>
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
        </>
    );
}

export function MonitoringErrorTrendChart({
    effectiveOverview,
}: {
    effectiveOverview: SystemMonitoringState["effectiveOverview"];
}) {
    if (!effectiveOverview || effectiveOverview.trend.length === 0) {
        return null;
    }

    return (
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
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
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
    );
}
