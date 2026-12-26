import type { TenantActivityMovementItem } from "@/context/services/superAdminApi";

export function toYmd(d: Date): string {
    return d.toISOString().slice(0, 10);
}

export function daysAgoYmd(days: number): string {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - days);
    return toYmd(d);
}

export const MOVEMENT_CATEGORY_IDS = [
    "ALL",
    "SALES",
    "TABLES",
    "CASH",
    "INVENTORY",
    "SHIFTS",
    "AUDIT",
] as const;

export function categoryBadgeClass(
    cat: TenantActivityMovementItem["category"],
) {
    switch (cat) {
        case "SALES":
            return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
        case "TABLES":
            return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
        case "CASH":
            return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
        case "INVENTORY":
            return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
        case "SHIFTS":
            return "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20";
        case "AUDIT":
        default:
            return "bg-secondary text-muted-foreground border-border";
    }
}
