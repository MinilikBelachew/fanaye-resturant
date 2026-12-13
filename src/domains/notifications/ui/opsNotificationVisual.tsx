"use client";

import {
    AlertTriangle,
    Bell,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Package,
    Truck,
    Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { OpsNotification } from "@/domains/notifications/domain/opsNotification";

export type NotificationVisual = {
    Icon: LucideIcon;
    ring: string;
    icon: string;
};

/** Map notification type/severity → circle icon style (UI only). */
export function notificationVisual(note: OpsNotification): NotificationVisual {
    const t = note.type.toLowerCase();

    if (
        t.includes("suspend") ||
        t.includes("urgent") ||
        note.severity === "URGENT"
    ) {
        return {
            Icon: AlertTriangle,
            ring: "border-amber-300 bg-amber-50",
            icon: "text-amber-600",
        };
    }
    if (
        t.includes("ready") ||
        t.includes("resolved") ||
        t.includes("decided") ||
        t.includes("completed") ||
        t.includes("accepted")
    ) {
        return {
            Icon: CheckCircle2,
            ring: "border-emerald-300 bg-emerald-50",
            icon: "text-emerald-600",
        };
    }
    if (
        t.includes("leave") ||
        t.includes("schedule") ||
        t.includes("event") ||
        t.includes("arrived")
    ) {
        return {
            Icon: CalendarDays,
            ring: "border-sky-300 bg-sky-50",
            icon: "text-sky-600",
        };
    }
    if (
        t.includes("transfer") ||
        t.includes("delivery") ||
        t.includes("supply") ||
        t.includes("handover")
    ) {
        return {
            Icon: Truck,
            ring: "border-sky-300 bg-sky-50",
            icon: "text-sky-600",
        };
    }
    if (
        t.includes("cash") ||
        t.includes("bill") ||
        t.includes("payment") ||
        t.includes("wallet")
    ) {
        return {
            Icon: Wallet,
            ring: "border-violet-300 bg-violet-50",
            icon: "text-violet-600",
        };
    }
    if (
        t.includes("inventory") ||
        t.includes("stock") ||
        t.includes("material") ||
        t.includes("package")
    ) {
        return {
            Icon: Package,
            ring: "border-orange-300 bg-orange-50",
            icon: "text-orange-600",
        };
    }
    if (
        t.includes("ticket") ||
        t.includes("approval") ||
        t.includes("request")
    ) {
        return {
            Icon: ClipboardList,
            ring: "border-sky-300 bg-sky-50",
            icon: "text-sky-600",
        };
    }
    if (note.severity === "ATTENTION") {
        return {
            Icon: AlertTriangle,
            ring: "border-amber-300 bg-amber-50",
            icon: "text-amber-600",
        };
    }
    return {
        Icon: Bell,
        ring: "border-orange-300 bg-orange-50",
        icon: "text-orange-600",
    };
}
