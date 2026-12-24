import type { DailyNetworkPoint } from "@/context/services/superAdminApi";

export const QUANTRO_GOLD = "#f0b429";

export const TOP_SALES_COLORS = [
    "#f0b429",
    "#046645",
    "#42b4e6",
    "#e85d04",
    "#7c6cf0",
    "#ef6f91",
    "#5b8c5a",
];

export function compactAxisValue(value: number, money: boolean) {
    if (!money) return String(Math.round(value));
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) {
        return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
    }
    return String(Math.round(value));
}

export function sparklinePath(points: number[]) {
    if (points.length < 2) return "";
    const max = Math.max(...points, 1);
    const min = Math.min(...points, 0);
    const span = Math.max(max - min, 1);
    return points
        .map((value, index) => {
            const x = (index / (points.length - 1)) * 100;
            const y = 28 - ((value - min) / span) * 22;
            return `${index === 0 ? "M" : "L"}${x},${y}`;
        })
        .join(" ");
}

export function cashAmount(point: DailyNetworkPoint) {
    if (typeof point.cash === "number") return point.cash;
    return Math.max(0, point.gmv - point.digital);
}

export function seriesTrend(points: number[]) {
    if (points.length < 2) return null;
    const last = points[points.length - 1] ?? 0;
    const prev = points[points.length - 2] ?? 0;
    if (prev === 0) {
        return {
            value: last > 0 ? "+100%" : "0%",
            up: last >= prev,
        };
    }
    const pct = ((last - prev) / prev) * 100;
    return {
        value: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
        up: pct >= 0,
    };
}
