"use client";

import { AlertTriangle, CheckCircle2, Radio, Wifi } from "lucide-react";
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    formatOnlineFor,
    socketEventCopy,
    socketRoleLabel,
} from "./monitoringFormatters";
import type { SystemMonitoringState } from "./useSystemMonitoring";

interface MonitoringSocketsSectionProps {
    sockets: NonNullable<SystemMonitoringState["sockets"]>;
    socketsHealthy: boolean;
    sessionSocketConnected: boolean;
    opsOnline: number;
    publicOnline: number;
    onlineClients: SystemMonitoringState["onlineClients"];
    socketHistory: SystemMonitoringState["socketHistory"];
    opsRoles: SystemMonitoringState["opsRoles"];
}

export function MonitoringSocketsSection({
    sockets,
    socketsHealthy,
    sessionSocketConnected,
    opsOnline,
    publicOnline,
    onlineClients,
    socketHistory,
    opsRoles,
}: MonitoringSocketsSectionProps) {
    return (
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
                            The connect / left list below is history. Use “Who
                            is online now” to see the current status.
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
                        {sockets.ops.status === "UP" ? "Running" : "Down"}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                        Orders, kitchen, cashier, and super-admin screens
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
                        {sessionSocketConnected ? "Connected" : "Not connected"}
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
                        Nobody is connected to restaurant live updates right
                        now.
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
                                            <>{client.displayName} &middot; </>
                                        )}
                                        {socketRoleLabel(client.roleCode)}
                                    </div>
                                    <div className="truncate text-stone-500">
                                        Online for{" "}
                                        {formatOnlineFor(client.connectedAt)}
                                        {client.branchName ? (
                                            <> &middot; {client.branchName}</>
                                        ) : client.branchId ? (
                                            <>
                                                {" "}
                                                &middot; Branch{" "}
                                                {client.branchId.slice(0, 8)}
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
                            <dt className="text-stone-500">Updates sent</dt>
                            <dd className="font-semibold tabular-nums">
                                {sockets.ops.emitCount}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                Last restaurant update
                            </dt>
                            <dd className="truncate font-semibold">
                                {sockets.ops.lastEventType ?? "None yet"}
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
                                {sockets.publicFeed.lastEventType ?? "None yet"}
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
                    Joins and leaves from the last few minutes. A leave followed
                    by a connect usually means the page reloaded.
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
                            ...sockets.publicFeed.recentEvents.map(event => ({
                                ...event,
                                source: "public" as const,
                            })),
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
                                                {event.kind === "reject" ||
                                                event.kind === "emit"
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
    );
}
