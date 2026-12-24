"use client";

import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export const HEALTH_COLORS = {
    ok: "#10b981",
    low: "#f59e0b",
    out: "#f43f5e",
};

export type MovementRow = {
    label: string;
    received: number;
    sent?: number;
    used?: number;
    waste?: number;
};

export type ActivityRow = {
    id: string;
    kind: "handover" | "station" | "branch";
    title: string;
    meta: string;
    status: string;
    when: string;
    href: string;
};

export function statusTone(status: string) {
    const s = status.toUpperCase();
    if (s === "PENDING" || s === "SUBMITTED") {
        return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    }
    if (s === "REJECTED") {
        return "bg-rose-500/10 text-rose-700 dark:text-rose-400";
    }
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
}

export function KpiCard({
    href,
    label,
    value,
    sub,
    icon,
    valueClassName,
}: {
    href: string;
    label: string;
    value: string | number;
    sub: string;
    icon: ReactNode;
    valueClassName?: string;
}) {
    return (
        <Link
            href={href}
            className="group rounded-2xl border border-hairline bg-card p-4 shadow-2xs transition-colors hover:border-foreground/20 hover:bg-surface-ivory"
        >
            <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-slate-gray">
                    {label}
                </span>
                {icon}
            </div>
            <p
                className={cn(
                    "mt-2 text-[26px] font-bold tabular-nums tracking-tight text-foreground",
                    valueClassName,
                )}
            >
                {value}
            </p>
            <p className="mt-1 text-[12px] text-slate-gray">{sub}</p>
        </Link>
    );
}

export function ActionRow({
    href,
    icon,
    title,
    hint,
}: {
    href: string;
    icon: ReactNode;
    title: string;
    hint: string;
}) {
    return (
        <Link
            href={href}
            className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-3.5 transition-colors hover:bg-surface-ivory"
        >
            <div className="flex items-center gap-3">
                {icon}
                <div>
                    <p className="text-[13px] font-semibold text-foreground">
                        {title}
                    </p>
                    <p className="text-[12px] text-slate-gray">{hint}</p>
                </div>
            </div>
            <ArrowRight className="size-4 text-slate-gray" />
        </Link>
    );
}
