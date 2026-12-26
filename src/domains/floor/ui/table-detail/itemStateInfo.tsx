import {
    AlertTriangle,
    BellRing,
    CheckCircle2,
    ChefHat,
    Clock,
} from "lucide-react";

export interface ItemStateLabels {
    cannotPrepare?: string;
    overdueLabel?: string;
}

export function itemStateInfo(
    state: string,
    tWaiter?: (key: string) => string,
    delayed?: boolean,
    labels?: boolean | ItemStateLabels,
) {
    const labelObj =
        typeof labels === "object" && labels !== null ? labels : undefined;
    if (state === "CANNOT_PREPARE") {
        return {
            label: labelObj?.cannotPrepare ?? "Cannot prepare",
            icon: <AlertTriangle className="size-3 text-destructive" />,
            badgeClass:
                "bg-destructive-soft text-destructive border-destructive-border font-bold",
        };
    }
    if (
        delayed &&
        state !== "READY" &&
        state !== "SERVED" &&
        state !== "CANCELLED" &&
        state !== "VOIDED"
    ) {
        return {
            label: `${labelObj?.overdueLabel ?? "Overdue"} · ${state === "QUEUED" ? (tWaiter ? tWaiter("queued") : "Queued") : tWaiter ? tWaiter("cooking") : "Cooking"}`,
            icon: (
                <AlertTriangle className="size-3 text-destructive animate-pulse" />
            ),
            badgeClass:
                "bg-destructive-soft text-destructive border-destructive-border font-bold",
        };
    }
    if (state === "CONFIRMED") {
        return {
            label: tWaiter
                ? tWaiter("needsSendToKitchen")
                : "Needs send to stations",
            icon: <ChefHat className="size-3 text-amber-500 animate-pulse" />,
            badgeClass:
                "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 font-bold",
        };
    }
    if (state === "READY") {
        return {
            label: tWaiter ? tWaiter("readyToServe") : "Ready to serve",
            icon: (
                <BellRing className="size-3 animate-bounce text-emerald-500" />
            ),
            badgeClass:
                "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
        };
    }
    if (state === "IN_PREPARATION" || state === "COOKING") {
        return {
            label: tWaiter ? tWaiter("cooking") : "Cooking in station",
            icon: <ChefHat className="size-3 text-amber-500" />,
            badgeClass:
                "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        };
    }
    if (state === "QUEUED") {
        return {
            label: tWaiter ? tWaiter("queued") : "Queued",
            icon: <Clock className="size-3 text-sky-500" />,
            badgeClass:
                "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
        };
    }
    if (state === "SERVED") {
        return {
            label: tWaiter ? tWaiter("served") : "Served",
            icon: <CheckCircle2 className="size-3 text-slate-gray" />,
            badgeClass: "bg-secondary text-slate-gray border-hairline",
        };
    }
    return {
        label: state.replaceAll("_", " "),
        icon: <Clock className="size-3 text-slate-gray" />,
        badgeClass: "bg-secondary text-slate-gray border-hairline",
    };
}
