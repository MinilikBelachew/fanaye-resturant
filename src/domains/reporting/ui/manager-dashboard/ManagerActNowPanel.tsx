"use client";

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import type { ActNowInsight } from "@/context/services/managerDashboardApi";
import { cn } from "@/lib/utils";
import {
    buildLatePrepInspect,
    buildLowStockInspect,
    buildPendingActionInspect,
    buildReadyTooLongInspect,
    buildStaffOfflineInspect,
    buildStationBacklogInspect,
    buildUnpaidBillInspect,
    pendingKindShortLabel,
    type ManagerTranslateFn,
} from "./actNowBuilders";
import {
    buildLatePrepTooltip,
    buildLowStockTooltip,
    buildPendingActionTooltip,
    buildReadyTooLongTooltip,
    buildStaffOfflineTooltip,
    buildStationBacklogTooltip,
    buildUnpaidBillTooltip,
} from "./actNowTooltips";
import {
    TONE_CLASS,
    type ActNowKind,
    type ManagerHoverTooltipPayload,
    type ManagerInspectItem,
    type ManagerStatusItem,
} from "./managerDashboardTypes";

const ROW_CLASS_BY_KIND: Record<ActNowKind, string> = {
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
    unpaidToday:
        "group/b flex w-full items-center justify-between gap-2 rounded-lg border border-primary-border bg-primary-soft px-2.5 py-1.5 text-left text-[11px] transition-all hover:bg-primary-soft-hover hover:border-primary-border cursor-pointer",
};

const CHEVRON_CLASS_BY_KIND: Record<ActNowKind, string> = {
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
    unpaidToday:
        "size-3 text-muted-foreground group-hover/b:text-foreground transition-transform group-hover/b:translate-x-0.5",
};

function ActNowActionButton({
    kind,
    inspectPayload,
    tooltipPayload,
    onInspect,
    onShowTooltip,
    onClearTooltip,
    left,
    right,
}: {
    kind: ActNowKind;
    inspectPayload: ManagerInspectItem;
    tooltipPayload: ManagerHoverTooltipPayload;
    onInspect: (item: ManagerInspectItem) => void;
    onShowTooltip: (
        payload: ManagerHoverTooltipPayload,
        element: HTMLElement,
    ) => void;
    onClearTooltip: () => void;
    left: ReactNode;
    right: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={() => onInspect(inspectPayload)}
            onMouseEnter={e => onShowTooltip(tooltipPayload, e.currentTarget)}
            onMouseLeave={onClearTooltip}
            className={ROW_CLASS_BY_KIND[kind]}
        >
            <div className="flex min-w-0 items-center gap-1.5">{left}</div>
            <div className="flex shrink-0 items-center gap-1">
                {right}
                <ChevronRight className={CHEVRON_CLASS_BY_KIND[kind]} />
            </div>
        </button>
    );
}

function ActNowSectionItems({
    kind,
    actNow,
    tManager,
    onInspect,
    onShowTooltip,
    onClearTooltip,
}: {
    kind: ActNowKind;
    actNow: ActNowInsight | undefined;
    tManager: ManagerTranslateFn;
    onInspect: (item: ManagerInspectItem) => void;
    onShowTooltip: (
        payload: ManagerHoverTooltipPayload,
        element: HTMLElement,
    ) => void;
    onClearTooltip: () => void;
}) {
    if (
        kind === "latePrep" &&
        actNow?.latePrepItems &&
        actNow.latePrepItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.latePrepItems.map(dish => (
                    <ActNowActionButton
                        key={dish.orderItemId}
                        kind="latePrep"
                        inspectPayload={buildLatePrepInspect(dish)}
                        tooltipPayload={buildLatePrepTooltip(dish, tManager)}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <>
                                <span className="shrink-0 rounded bg-destructive-soft px-1.5 py-0.5 font-bold text-destructive text-[10px]">
                                    {dish.tableDisplayName}
                                </span>
                                <span className="truncate font-medium text-foreground">
                                    {dish.quantity}× {dish.itemName}
                                </span>
                                <span className="hidden sm:inline-block text-[10px] text-muted-foreground truncate">
                                    · {dish.stationName}
                                </span>
                            </>
                        }
                        right={
                            <span className="rounded-full bg-destructive-soft px-1.5 py-0.5 font-semibold text-destructive text-[10px]">
                                +{dish.overdueMinutes}m
                            </span>
                        }
                    />
                ))}
            </div>
        );
    }

    if (
        kind === "readyTooLong" &&
        actNow?.readyTooLongItems &&
        actNow.readyTooLongItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.readyTooLongItems.map(dish => (
                    <ActNowActionButton
                        key={dish.orderItemId}
                        kind="readyTooLong"
                        inspectPayload={buildReadyTooLongInspect(dish)}
                        tooltipPayload={buildReadyTooLongTooltip(
                            dish,
                            tManager,
                        )}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <>
                                <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 font-bold text-amber-700 dark:text-amber-400 text-[10px]">
                                    {dish.tableDisplayName}
                                </span>
                                <span className="truncate font-medium text-foreground">
                                    {dish.quantity}× {dish.itemName}
                                </span>
                                <span className="hidden sm:inline-block text-[10px] text-muted-foreground truncate">
                                    · {dish.stationName}
                                </span>
                            </>
                        }
                        right={
                            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-400 text-[10px]">
                                Ready {dish.readyMinutes}m
                            </span>
                        }
                    />
                ))}
            </div>
        );
    }

    if (
        kind === "needsAttention" &&
        actNow?.pendingActionItems &&
        actNow.pendingActionItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.pendingActionItems.map(req => (
                    <ActNowActionButton
                        key={req.id}
                        kind="needsAttention"
                        inspectPayload={buildPendingActionInspect(req)}
                        tooltipPayload={buildPendingActionTooltip(
                            req,
                            tManager,
                        )}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <>
                                <span className="shrink-0 rounded bg-primary-soft px-1.5 py-0.5 font-bold text-primary text-[10px] uppercase">
                                    {pendingKindShortLabel(req.kind, tManager)}
                                </span>
                                <span className="truncate font-medium text-foreground">
                                    {req.tableDisplayName
                                        ? `${req.tableDisplayName} · `
                                        : ""}
                                    {req.description}
                                </span>
                            </>
                        }
                        right={
                            req.amountFormatted ? (
                                <span className="text-[10px] font-semibold text-primary">
                                    {req.amountFormatted}
                                </span>
                            ) : null
                        }
                    />
                ))}
            </div>
        );
    }

    if (
        kind === "stationBacklog" &&
        actNow?.stationBacklogItems &&
        actNow.stationBacklogItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.stationBacklogItems.map(st => (
                    <ActNowActionButton
                        key={st.stationName}
                        kind="stationBacklog"
                        inspectPayload={buildStationBacklogInspect(
                            st,
                            tManager,
                        )}
                        tooltipPayload={buildStationBacklogTooltip(
                            st,
                            tManager,
                        )}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <>
                                <span className="font-semibold text-foreground">
                                    {st.stationName}
                                </span>
                                <span className="text-[10px] text-muted-foreground truncate">
                                    ({st.queuedCount} queued, {st.inPrepCount}{" "}
                                    prep)
                                </span>
                            </>
                        }
                        right={
                            <span className="rounded bg-muted px-1.5 py-0.5 font-semibold text-muted-foreground text-[10px]">
                                Oldest {st.oldestWaitMinutes}m
                            </span>
                        }
                    />
                ))}
            </div>
        );
    }

    if (
        kind === "staffOffline" &&
        actNow?.staffOfflineItems &&
        actNow.staffOfflineItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.staffOfflineItems.map(staff => (
                    <ActNowActionButton
                        key={staff.staffMembershipId}
                        kind="staffOffline"
                        inspectPayload={buildStaffOfflineInspect(staff)}
                        tooltipPayload={buildStaffOfflineTooltip(
                            staff,
                            tManager,
                        )}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <>
                                <span className="font-semibold text-foreground truncate">
                                    {staff.staffName}
                                </span>
                                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground uppercase">
                                    {staff.role}
                                </span>
                            </>
                        }
                        right={
                            <span className="rounded-full bg-destructive-soft px-1.5 py-0.5 font-semibold text-destructive text-[10px]">
                                +{staff.minutesLate}m late
                            </span>
                        }
                    />
                ))}
            </div>
        );
    }

    if (
        kind === "lowStock" &&
        actNow?.lowStockItems &&
        actNow.lowStockItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.lowStockItems.map(ing => (
                    <ActNowActionButton
                        key={ing.ingredientId}
                        kind="lowStock"
                        inspectPayload={buildLowStockInspect(ing)}
                        tooltipPayload={buildLowStockTooltip(ing, tManager)}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <span className="font-semibold text-foreground truncate">
                                {ing.ingredientName}
                            </span>
                        }
                        right={
                            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-400 text-[10px]">
                                {ing.onHandQty}/{ing.parLevel} {ing.unit}
                            </span>
                        }
                    />
                ))}
            </div>
        );
    }

    if (
        kind === "unpaidToday" &&
        actNow?.unpaidBillItems &&
        actNow.unpaidBillItems.length > 0
    ) {
        return (
            <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
                {actNow.unpaidBillItems.map(bill => (
                    <ActNowActionButton
                        key={bill.billId}
                        kind="unpaidToday"
                        inspectPayload={buildUnpaidBillInspect(bill)}
                        tooltipPayload={buildUnpaidBillTooltip(bill, tManager)}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={
                            <>
                                <span className="font-semibold text-foreground truncate">
                                    {bill.tableDisplayName}
                                </span>
                                <span className="text-[10px] text-muted-foreground truncate">
                                    (Total: {bill.totalAmountFormatted})
                                </span>
                            </>
                        }
                        right={
                            <span className="rounded-full bg-primary-soft px-1.5 py-0.5 font-semibold text-primary text-[10px]">
                                Due {bill.unpaidAmountFormatted}
                            </span>
                        }
                    />
                ))}
            </div>
        );
    }

    return null;
}

export function ManagerActNowPanel({
    branchName,
    hasLivePressure,
    statusItems,
    actNow,
    tManager,
    onInspect,
    onShowTooltip,
    onClearTooltip,
}: {
    branchName?: string;
    hasLivePressure: boolean;
    statusItems: ManagerStatusItem[];
    actNow: ActNowInsight | undefined;
    tManager: ManagerTranslateFn;
    onInspect: (item: ManagerInspectItem) => void;
    onShowTooltip: (
        payload: ManagerHoverTooltipPayload,
        element: HTMLElement,
    ) => void;
    onClearTooltip: () => void;
}) {
    return (
        <section className="flex h-[338px] flex-col rounded-2xl border border-border bg-background p-5 lg:col-span-4">
            <div className="mb-3 shrink-0">
                <h3 className="text-[15px] font-medium">
                    {tManager("liveFloor")}
                </h3>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {tManager("liveFloorDesc", {
                        branch: branchName ?? tManager("thisBranch"),
                    })}
                </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {!hasLivePressure ? (
                    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border px-4 py-6 text-center text-[12px] text-muted-foreground">
                        {tManager("actNowEmpty")}
                    </div>
                ) : (
                    <ul className="space-y-2">
                        {statusItems
                            .filter(item => item.tone !== "ok")
                            .map(item => (
                                <li key={item.title}>
                                    <div className="rounded-xl border border-border p-3 transition-colors hover:border-primary-border">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-[13px] font-medium text-foreground">
                                                    {item.title}
                                                    <span className="ml-1.5 tabular-nums text-muted-foreground">
                                                        ({item.count})
                                                    </span>
                                                </p>
                                            </div>
                                            <span
                                                className={cn(
                                                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                                    TONE_CLASS[item.tone],
                                                )}
                                            >
                                                {tManager("insightWatch")}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                            {item.meta}
                                        </p>

                                        <ActNowSectionItems
                                            kind={item.id}
                                            actNow={actNow}
                                            tManager={tManager}
                                            onInspect={onInspect}
                                            onShowTooltip={onShowTooltip}
                                            onClearTooltip={onClearTooltip}
                                        />
                                    </div>
                                </li>
                            ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
