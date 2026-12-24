import type { ManagerDashboardPeriod } from "@/context/services/managerDashboardApi";

export const POLL_DASH_FALLBACK = 20_000;
export const POLL_AUDIT_FALLBACK = 30_000;

export const PERIODS: ManagerDashboardPeriod[] = [
    "today",
    "week",
    "month",
    "quarter",
    "year",
    "custom",
];

export type ActNowKind =
    | "latePrep"
    | "readyTooLong"
    | "needsAttention"
    | "stationBacklog"
    | "staffOffline"
    | "lowStock"
    | "unpaidToday";

export interface ManagerInspectItem {
    kind: ActNowKind;
    title: string;
    badge: string;
    badgeTone: "warn" | "bad" | "info";
    details: { label: string; value: string; highlight?: boolean }[];
    notes?: string | null;
    alertBox?: {
        title: string;
        value: string;
        description?: string;
        progressPercent?: number;
    };
    ticketLines?: Array<{
        id: string;
        itemName: string;
        quantity: number;
        tableDisplayName: string;
        waiterName: string;
        state: string;
        waitMinutes: number;
    }>;
}

export interface ManagerHoverTooltipPayload {
    title: string;
    badge?: string;
    badgeTone?: "warn" | "bad" | "info";
    rows: { label: string; value: string; highlight?: boolean }[];
    hint?: string;
}

export interface ManagerHoverTooltipState extends ManagerHoverTooltipPayload {
    x: number;
    y: number;
}

export interface ManagerStatusItem {
    id: ActNowKind;
    title: string;
    count: number;
    meta: string;
    tone: "warn" | "ok";
    href: string;
}

export const TONE_CLASS: Record<"ok" | "warn" | "bad", string> = {
    ok: "border-border text-muted-foreground bg-muted/40",
    warn: "border-amber-500/25 text-amber-800 bg-amber-500/10",
    bad: "border-destructive-border text-destructive bg-destructive-soft",
};

export function trendDirection(value?: string): "up" | "down" | "neutral" {
    if (!value || value === "0%") return "neutral";
    if (value.startsWith("-")) return "down";
    if (value.startsWith("+")) return "up";
    return "neutral";
}
