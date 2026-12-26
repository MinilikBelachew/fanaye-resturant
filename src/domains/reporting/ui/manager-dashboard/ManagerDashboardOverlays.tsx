"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle, Clock3, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ManagerTranslateFn } from "./actNowBuilders";
import type {
    ManagerHoverTooltipState,
    ManagerInspectItem,
} from "./managerDashboardTypes";

export function ManagerHoverTooltip({
    hoverTooltip,
}: {
    hoverTooltip: ManagerHoverTooltipState | null;
}) {
    const tManager = useTranslations("manager");
    if (!hoverTooltip) return null;

    return (
        <div
            className="fixed z-[90] pointer-events-none -translate-x-2 w-72 rounded-xl border border-border bg-popover/95 p-3 text-popover-foreground shadow-2xl backdrop-blur-md text-xs animate-in fade-in duration-150"
            style={{
                top: Math.min(
                    hoverTooltip.y,
                    typeof window !== "undefined"
                        ? window.innerHeight - 240
                        : 300,
                ),
                left: Math.max(
                    12,
                    Math.min(
                        hoverTooltip.x,
                        typeof window !== "undefined"
                            ? window.innerWidth - 300
                            : 200,
                    ),
                ),
            }}
        >
            <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5 mb-2">
                <span
                    className={cn(
                        "font-semibold flex items-center gap-1.5 truncate text-xs",
                        hoverTooltip.badgeTone === "bad"
                            ? "text-destructive"
                            : hoverTooltip.badgeTone === "warn"
                              ? "text-amber-700 dark:text-amber-400"
                              : "text-foreground",
                    )}
                >
                    <Clock3 className="size-3.5 shrink-0" />
                    <span className="truncate">{hoverTooltip.title}</span>
                </span>
                {hoverTooltip.badge && (
                    <span
                        className={cn(
                            "text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded shrink-0",
                            hoverTooltip.badgeTone === "bad"
                                ? "bg-destructive-soft text-destructive"
                                : hoverTooltip.badgeTone === "warn"
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                  : "bg-muted text-muted-foreground",
                        )}
                    >
                        {hoverTooltip.badge}
                    </span>
                )}
            </div>
            <div className="space-y-1 text-muted-foreground text-[11px]">
                {hoverTooltip.rows.map((row, idx) => (
                    <div
                        key={idx}
                        className="flex justify-between items-center gap-2"
                    >
                        <span className="shrink-0">{row.label}:</span>
                        <span
                            className={cn(
                                "font-medium truncate text-right",
                                row.highlight
                                    ? "text-primary font-semibold"
                                    : "text-foreground",
                            )}
                        >
                            {row.value}
                        </span>
                    </div>
                ))}
            </div>
            <p className="mt-2 pt-1.5 border-t border-border/40 text-[10px] text-muted-foreground text-center font-medium">
                {hoverTooltip.hint ?? tManager("clickToInspect")}
            </p>
        </div>
    );
}

export function ManagerInspectModal({
    inspectItem,
    tManager,
    onClose,
}: {
    inspectItem: ManagerInspectItem | null;
    tManager: ManagerTranslateFn;
    onClose: () => void;
}) {
    const tCommon = useTranslations("common");
    if (!inspectItem) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
        >
            <div className="fixed inset-0" onClick={onClose} />
            <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-4">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                    inspectItem.badgeTone === "bad"
                                        ? "bg-destructive-soft text-destructive"
                                        : inspectItem.badgeTone === "warn"
                                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                          : "bg-primary-soft text-primary",
                                )}
                            >
                                <AlertTriangle className="size-3.5" />
                                {inspectItem.badge}
                            </span>
                        </div>
                        <h3 className="mt-2 text-lg font-bold tracking-tight text-foreground truncate">
                            {inspectItem.title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                        aria-label={tCommon("close")}
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {/* Content Details */}
                <div className="mt-4 space-y-4 text-xs">
                    {/* Alert Box (if present) */}
                    {inspectItem.alertBox && (
                        <div
                            className={cn(
                                "rounded-xl border p-4",
                                inspectItem.badgeTone === "bad"
                                    ? "border-destructive-border bg-destructive-soft"
                                    : "border-amber-500/20 bg-amber-500/5",
                            )}
                        >
                            <div className="flex items-center justify-between">
                                <span
                                    className={cn(
                                        "font-semibold flex items-center gap-1.5",
                                        inspectItem.badgeTone === "bad"
                                            ? "text-destructive"
                                            : "text-amber-700 dark:text-amber-400",
                                    )}
                                >
                                    <Clock3 className="size-4" />
                                    {inspectItem.alertBox.title}
                                </span>
                                <span
                                    className={cn(
                                        "font-bold text-sm",
                                        inspectItem.badgeTone === "bad"
                                            ? "text-destructive"
                                            : "text-amber-700 dark:text-amber-400",
                                    )}
                                >
                                    {inspectItem.alertBox.value}
                                </span>
                            </div>

                            {inspectItem.alertBox.description && (
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    {inspectItem.alertBox.description}
                                </p>
                            )}

                            {inspectItem.alertBox.progressPercent !==
                                undefined && (
                                <div className="mt-3">
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                                        <div
                                            className={cn(
                                                "h-full rounded-full transition-all",
                                                inspectItem.badgeTone === "bad"
                                                    ? "bg-destructive"
                                                    : "bg-amber-500",
                                            )}
                                            style={{
                                                width: `${Math.min(100, inspectItem.alertBox.progressPercent)}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Key-Value Details Grid */}
                    <div className="grid grid-cols-2 gap-2.5">
                        {inspectItem.details.map((detail, idx) => (
                            <div
                                key={idx}
                                className="rounded-xl border border-border bg-muted/30 p-2.5"
                            >
                                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                                    {detail.label}
                                </p>
                                <p
                                    className={cn(
                                        "mt-0.5 font-semibold truncate text-[12px]",
                                        detail.highlight
                                            ? "text-primary"
                                            : "text-foreground",
                                    )}
                                >
                                    {detail.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Notes / Special Instructions (if present) */}
                    {inspectItem.notes && (
                        <div className="space-y-1 rounded-xl border border-border bg-muted/20 p-3">
                            <span className="text-[11px] font-medium text-muted-foreground">
                                {tManager("notesDescriptionLabel")}{" "}
                            </span>
                            <p className="text-[11px] italic text-foreground mt-0.5">
                                &ldquo;{inspectItem.notes}&rdquo;
                            </p>
                        </div>
                    )}

                    {inspectItem.ticketLines &&
                    inspectItem.ticketLines.length > 0 ? (
                        <div className="space-y-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                {tManager("backlogTickets")}
                            </p>
                            <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-0.5">
                                {inspectItem.ticketLines.map(line => (
                                    <li
                                        key={line.id}
                                        className="rounded-lg border border-border bg-muted/25 px-2.5 py-2"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-[12px] font-semibold text-foreground">
                                                    {line.quantity}×{" "}
                                                    {line.itemName}
                                                </p>
                                                <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                                                    {line.tableDisplayName} ·{" "}
                                                    {line.waiterName}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 flex-col items-end gap-0.5">
                                                <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] font-medium uppercase text-muted-foreground">
                                                    {line.state ===
                                                    "IN_PREPARATION"
                                                        ? tManager(
                                                              "hoverInPrep",
                                                          )
                                                        : tManager(
                                                              "hoverQueued",
                                                          )}
                                                </span>
                                                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                                    {tManager(
                                                        "hoverMinutesShort",
                                                        {
                                                            count: line.waitMinutes,
                                                        },
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                </div>

                {/* Actions: Strictly in-place close without page redirect */}
                <div className="mt-6 flex items-center justify-end gap-2 border-t border-border/60 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
                    >
                        {tCommon("close")}
                    </button>
                </div>
            </div>
        </div>
    );
}
