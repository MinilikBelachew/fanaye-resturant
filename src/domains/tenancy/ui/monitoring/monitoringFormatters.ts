import type { SystemErrorItem } from "@/context/services/superAdminApi";

export type ActiveTab = "errors" | "queues" | "data";

export type MonitoringTranslator = (
    key: string,
    values?: Record<string, string | number>,
) => string;

const KNOWN_SOCKET_ROLES = new Set([
    "PLATFORM_SUPER_ADMIN",
    "PLATFORM_ADMIN",
    "SUPER_ADMIN",
    "OWNER_ADMIN",
    "MANAGER",
    "FNB_MANAGER",
    "CASHIER",
    "WAITER",
    "FLOOR_KIOSK",
    "UNKNOWN",
]);

export function formatUptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
}

export function socketRoleLabel(
    roleCode: string,
    t: MonitoringTranslator,
): string {
    if (KNOWN_SOCKET_ROLES.has(roleCode)) {
        return t(`sockets.roles.${roleCode}`);
    }
    return roleCode.replaceAll("_", " ").toLowerCase();
}

export function formatOnlineFor(
    connectedAt: string | null | undefined,
    t: MonitoringTranslator,
): string {
    if (!connectedAt) return t("sockets.justNow");
    const seconds = Math.max(
        0,
        Math.round((Date.now() - new Date(connectedAt).getTime()) / 1000),
    );
    if (seconds < 10) return t("sockets.justNow");
    if (seconds < 60) return `${seconds}s`;
    return formatUptime(seconds);
}

export function socketEventCopy(
    source: "ops" | "public",
    kind: string,
    detail: string,
    t: MonitoringTranslator,
): { title: string; tone: string } {
    const channel =
        source === "ops" ? t("sockets.channelOps") : t("sockets.channelPublic");
    if (kind === "connect") {
        const role = socketRoleLabel(detail.split(" · ")[0] || "UNKNOWN", t);
        return {
            title: t("sockets.roleConnected", { role }),
            tone: "text-emerald-700 dark:text-emerald-300",
        };
    }
    if (kind === "disconnect") {
        const role = socketRoleLabel(detail.split(" · ")[0] || "UNKNOWN", t);
        return {
            title: t("sockets.roleLeft", { role }),
            tone: "text-stone-700 dark:text-stone-200",
        };
    }
    if (kind === "reject") {
        return {
            title: t("sockets.connectionBlocked"),
            tone: "text-rose-700 dark:text-rose-300",
        };
    }
    if (kind === "emit") {
        return {
            title:
                source === "ops"
                    ? t("sockets.liveUpdateSent")
                    : t("sockets.publicUpdateSent"),
            tone: "text-sky-700 dark:text-sky-300",
        };
    }
    return {
        title: t("sockets.channelEvent", { channel, kind }),
        tone: "text-stone-700 dark:text-stone-200",
    };
}

export function severityBadge(severity: SystemErrorItem["severity"]) {
    if (severity === "CRITICAL") {
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800";
    }
    if (severity === "WARN") {
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800";
    }
    return "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800";
}

export function statusBadge(status: SystemErrorItem["status"]) {
    if (status === "RESOLVED") {
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "ACKNOWLEDGED") {
        return "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300";
    }
    return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
}
