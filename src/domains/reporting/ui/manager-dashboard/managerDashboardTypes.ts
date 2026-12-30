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
    | "pendingStationTransfers"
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

export const ACT_NOW_ROW_CLASS: Record<ActNowKind, string> = {
    latePrep:
        "group/dish flex w-full items-center justify-between gap-2 rounded-lg border border-destructive-border bg-destructive-soft px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-destructive-soft-hover hover:border-destructive-border cursor-pointer",
    readyTooLong:
        "group/dish flex w-full items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-amber-500/10 hover:border-amber-500/40 cursor-pointer",
    needsAttention:
        "group/req flex w-full items-center justify-between gap-2 rounded-lg border border-primary-border bg-primary-soft px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-primary-soft-hover hover:border-primary-border cursor-pointer",
    stationBacklog:
        "group/st flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-muted/70 cursor-pointer",
    staffOffline:
        "group/staff flex w-full items-center justify-between gap-2 rounded-lg border border-destructive-border bg-destructive-soft px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-destructive-soft-hover hover:border-destructive-border cursor-pointer",
    lowStock:
        "group/ing flex w-full items-center justify-between gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-amber-500/10 hover:border-amber-500/35 cursor-pointer",
    pendingStationTransfers:
        "group/tr flex w-full items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-amber-500/10 hover:border-amber-500/40 cursor-pointer",
    unpaidToday:
        "group/b flex w-full items-center justify-between gap-2 rounded-lg border border-primary-border bg-primary-soft px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-primary-soft-hover hover:border-primary-border cursor-pointer",
};

export const ACT_NOW_CHEVRON_CLASS: Record<ActNowKind, string> = {
    latePrep:
        "size-3 text-muted-foreground group-hover/dish:text-foreground transition-transform group-hover/dish:translate-x-0.5",
    readyTooLong:
        "size-3 text-muted-foreground group-hover/dish:text-foreground transition-transform group-hover/dish:translate-x-0.5",
    needsAttention:
        "size-3 text-muted-foreground group-hover/req:text-foreground transition-transform group-hover/req:translate-x-0.5",
    stationBacklog:
        "size-3 text-muted-foreground group-hover/st:text-foreground transition-transform group-hover/st:translate-x-0.5",
    staffOffline:
        "size-3 text-muted-foreground group-hover/staff:text-foreground transition-transform group-hover/staff:translate-x-0.5",
    lowStock:
        "size-3 text-muted-foreground group-hover/ing:text-foreground transition-transform group-hover/ing:translate-x-0.5",
    pendingStationTransfers:
        "size-3 text-muted-foreground group-hover/tr:text-foreground transition-transform group-hover/tr:translate-x-0.5",
    unpaidToday:
        "size-3 text-muted-foreground group-hover/b:text-foreground transition-transform group-hover/b:translate-x-0.5",
};

export function trendDirection(value?: string): "up" | "down" | "neutral" {
    if (!value || value === "0%") return "neutral";
    if (value.startsWith("-")) return "down";
    if (value.startsWith("+")) return "up";
    return "neutral";
}
