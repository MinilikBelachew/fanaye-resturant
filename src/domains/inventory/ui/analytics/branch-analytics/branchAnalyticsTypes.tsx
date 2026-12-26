"use client";

import type { ReactNode } from "react";
import { formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";

export const STATUS_STYLES: Record<
    string,
    { labelKey: string; className: string }
> = {
    SENT: {
        labelKey: "transfers.statusLabels.SENT",
        className: "bg-amber-100 text-amber-800",
    },
    IN_TRANSIT: {
        labelKey: "transfers.statusLabels.IN_TRANSIT",
        className: "bg-cyan-100 text-cyan-800",
    },
    ARRIVED: {
        labelKey: "transfers.statusLabels.ARRIVED",
        className: "bg-emerald-100 text-emerald-800",
    },
    RECEIVED: {
        labelKey: "transfers.statusLabels.RECEIVED",
        className: "bg-slate-200 text-slate-700",
    },
};

export type DayItems = {
    items: {
        ingredientId: string;
        name: string;
        unit: string;
        qty: number;
    }[];
    extra: number;
};

export type MenuRow = {
    key: string;
    menuName: string;
    menuValue: number;
    ingredientId: string;
    ingredientName: string;
    unit: string;
    totalQty: number;
    value: number;
    daily: number[];
};

export function SummaryCard({
    icon,
    title,
    value,
    sub,
}: {
    icon: ReactNode;
    title: string;
    value: string;
    sub?: string | null;
}) {
    return (
        <div className="rounded-2xl border border-hairline bg-surface-card p-4">
            <div className="flex items-center gap-2 text-xs text-slate-gray">
                {icon}
                <span>{title}</span>
            </div>
            <div className="mt-2 text-xl font-semibold text-foreground">
                {value}
            </div>
            {sub ? (
                <div className="mt-0.5 text-xs text-slate-gray">{sub}</div>
            ) : null}
        </div>
    );
}

export function MiniStat({
    label,
    value,
    sub,
}: {
    label: string;
    value: string;
    sub?: string;
}) {
    return (
        <div className="rounded-xl border border-hairline bg-canvas-cream p-3">
            <div className="text-[11px] text-slate-gray">{label}</div>
            <div className="mt-0.5 text-sm font-semibold text-foreground">
                {value}
            </div>
            {sub ? (
                <div className="mt-0.5 text-xs text-slate-gray">{sub}</div>
            ) : null}
        </div>
    );
}

export function ItemSparkline({ values }: { values: number[] }) {
    const max = Math.max(...values, 0);
    if (max <= 0) {
        return <span className="text-slate-gray">—</span>;
    }
    return (
        <div className="flex h-6 w-28 items-end gap-px">
            {values.map((v, i) => (
                <div
                    key={i}
                    title={formatQty(v)}
                    className="flex-1 rounded-t-sm bg-amber-500"
                    style={{
                        height: `${Math.max((v / max) * 100, v > 0 ? 8 : 0)}%`,
                    }}
                />
            ))}
        </div>
    );
}

export function Change24h({ value, unit }: { value: number; unit: string }) {
    if (value === 0) {
        return <span className="text-slate-gray">—</span>;
    }
    const up = value > 0;
    return (
        <span
            className={cn(
                "font-medium",
                up ? "text-emerald-600" : "text-rose-600",
            )}
        >
            {up ? "▲" : "▼"} {formatQty(Math.abs(value))} {unit}
        </span>
    );
}
