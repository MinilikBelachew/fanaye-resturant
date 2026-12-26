"use client";

import { useTranslations } from "next-intl";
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
    type MonitoringTranslator,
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
    const t = useTranslations("superAdmin.monitoring");
    const fmtT = t as unknown as MonitoringTranslator;
    const opsVerb =
        opsOnline === 1 ? t("sockets.personIs") : t("sockets.peopleAre");
    const viewerWord =
        publicOnline === 1
            ? t("sockets.viewerSingular")
            : t("sockets.viewerPlural");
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
                                ? t("sockets.downHeadline")
                                : sessionSocketConnected
                                  ? t("sockets.connectedHeadline")
                                  : t("sockets.disconnectedHeadline")}
                        </p>
                        <p className="mt-0.5 text-xs opacity-80">
                            {!socketsHealthy
                                ? t("sockets.downSubtitle")
                                : sessionSocketConnected
                                  ? t("sockets.connectedSubtitle", {
                                        opsCount: opsOnline,
                                        opsVerb,
                                        publicCount: publicOnline,
                                        viewerWord,
                                    })
                                  : t("sockets.disconnectedSubtitle", {
                                        opsCount: opsOnline,
                                        opsVerb,
                                    })}
                        </p>
                        <p className="mt-1 text-[11px] opacity-70">
                            {t("sockets.historyNote")}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                        <span>{t("sockets.opsCardTitle")}</span>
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
                            ? t("sockets.running")
                            : t("sockets.down")}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                        {t("sockets.opsCardHint")}
                    </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                        <span>{t("sockets.publicCardTitle")}</span>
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
                            ? t("sockets.running")
                            : t("sockets.down")}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                        {t("sockets.publicCardHint")}
                    </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="text-xs font-medium text-stone-500">
                        {t("sockets.peopleOnlineNow")}
                    </div>
                    <div className="mt-2 text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-100">
                        {opsOnline + publicOnline}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                        {t("sockets.peopleOnlineSplit", {
                            ops: opsOnline,
                            publicCount: publicOnline,
                        })}
                    </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                    <div className="text-xs font-medium text-stone-500">
                        {t("sockets.yourSession")}
                    </div>
                    <div
                        className={`mt-2 text-xl font-bold ${
                            sessionSocketConnected
                                ? "text-emerald-600"
                                : "text-amber-600"
                        }`}
                    >
                        {sessionSocketConnected
                            ? t("sockets.connected")
                            : t("sockets.notConnected")}
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                        {t("sockets.thisBrowser")}
                    </p>
                </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                        {t("sockets.whoOnlineTitle")}
                    </h2>
                    <span className="text-[11px] text-stone-500">
                        {t("sockets.updatesEvery2s")}
                    </span>
                </div>
                {onlineClients.length === 0 ? (
                    <p className="text-[13px] text-stone-500">
                        {t("sockets.nobodyOnline")}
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
                                        {socketRoleLabel(client.roleCode, fmtT)}
                                    </div>
                                    <div className="truncate text-stone-500">
                                        {t("sockets.onlineForPrefix", {
                                            duration: formatOnlineFor(
                                                client.connectedAt,
                                                fmtT,
                                            ),
                                        })}
                                        {client.branchName ? (
                                            <> &middot; {client.branchName}</>
                                        ) : client.branchId ? (
                                            <>
                                                {" "}
                                                &middot;{" "}
                                                {t("sockets.branchPrefix", {
                                                    id: client.branchId.slice(
                                                        0,
                                                        8,
                                                    ),
                                                })}
                                            </>
                                        ) : null}
                                    </div>
                                </div>
                                <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-medium text-white">
                                    {t("sockets.onlineBadge")}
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
                            {t("sockets.peopleOverTime")}
                        </h2>
                        <span className="text-[11px] text-stone-500">
                            {t("last3Minutes")}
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
                                    name={t("sockets.seriesRestaurantUsers")}
                                    stroke="#0ea5e9"
                                    strokeWidth={2}
                                    dot={false}
                                    isAnimationActive={false}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="publicSockets"
                                    name={t("sockets.seriesPublicViewers")}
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
                        {t("sockets.connectionDetails")}
                    </h2>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.liveChannelsOpen")}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {sockets.ops.rooms}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.fastFallbackLinks")}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {t("sockets.fastFallbackRatio", {
                                    ws: sockets.ops.websocket,
                                    poll: sockets.ops.polling,
                                })}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.allowedBlockedJoins")}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {sockets.ops.acceptedCount} /{" "}
                                {sockets.ops.rejectedCount}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.updatesSent")}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {sockets.ops.emitCount}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.lastRestaurantUpdate")}
                            </dt>
                            <dd className="truncate font-semibold">
                                {sockets.ops.lastEventType ??
                                    t("sockets.noneYet")}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.publicUpdatesSent")}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {sockets.publicFeed.broadcastCount}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.lastPublicUpdate")}
                            </dt>
                            <dd className="truncate font-semibold">
                                {sockets.publicFeed.lastEventType ??
                                    t("sockets.noneYet")}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-stone-500">
                                {t("sockets.publicFastFallback")}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {t("sockets.fastFallbackRatio", {
                                    ws: sockets.publicFeed.websocket,
                                    poll: sockets.publicFeed.polling,
                                })}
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
                                    {t("sockets.roleCountBadge", {
                                        role: socketRoleLabel(role, fmtT),
                                        count,
                                    })}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 text-[12px] text-stone-500">
                            {t("sockets.noRestaurantUsersOnline")}
                        </p>
                    )}
                </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                    {t("sockets.recentActivity")}
                </h2>
                <p className="mb-3 mt-1 text-[12px] text-stone-500">
                    {t("sockets.recentActivityHint")}
                </p>
                {sockets.ops.recentEvents.length === 0 &&
                sockets.publicFeed.recentEvents.length === 0 ? (
                    <p className="text-[12px] text-stone-500">
                        {t("sockets.noLiveActivity")}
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
                                    fmtT,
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
                                                    ? t("sockets.opsCardTitle")
                                                    : t(
                                                          "sockets.publicCardTitle",
                                                      )}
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
