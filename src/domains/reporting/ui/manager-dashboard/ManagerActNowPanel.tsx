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

function ActNowList<T>({
    items,
    kind,
    onInspect,
    onShowTooltip,
    onClearTooltip,
    mapRow,
}: {
    items: T[] | undefined;
    kind: ActNowKind;
    onInspect: (item: ManagerInspectItem) => void;
    onShowTooltip: (
        payload: ManagerHoverTooltipPayload,
        element: HTMLElement,
    ) => void;
    onClearTooltip: () => void;
    mapRow: (row: T) => {
        key: string;
        inspectPayload: ManagerInspectItem;
        tooltipPayload: ManagerHoverTooltipPayload;
        left: ReactNode;
        right: ReactNode;
    };
}) {
    if (!items || items.length === 0) return null;
    return (
        <div className="mt-2.5 space-y-1.5 border-t border-border/60 pt-2">
            {items.map(row => {
                const mapped = mapRow(row);
                return (
                    <ActNowActionButton
                        key={mapped.key}
                        kind={kind}
                        inspectPayload={mapped.inspectPayload}
                        tooltipPayload={mapped.tooltipPayload}
                        onInspect={onInspect}
                        onShowTooltip={onShowTooltip}
                        onClearTooltip={onClearTooltip}
                        left={mapped.left}
                        right={mapped.right}
                    />
                );
            })}
        </div>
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
    const shared = { onInspect, onShowTooltip, onClearTooltip };

    if (kind === "latePrep") {
        return (
            <ActNowList
                {...shared}
                kind="latePrep"
                items={actNow?.latePrepItems}
                mapRow={dish => ({
                    key: dish.orderItemId,
                    inspectPayload: buildLatePrepInspect(dish, tManager),
                    tooltipPayload: buildLatePrepTooltip(dish, tManager),
                    left: (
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
                    ),
                    right: (
                        <span className="rounded-full bg-destructive-soft px-1.5 py-0.5 font-semibold text-destructive text-[10px]">
                            +{dish.overdueMinutes}m
                        </span>
                    ),
                })}
            />
        );
    }

    if (kind === "readyTooLong") {
        return (
            <ActNowList
                {...shared}
                kind="readyTooLong"
                items={actNow?.readyTooLongItems}
                mapRow={dish => ({
                    key: dish.orderItemId,
                    inspectPayload: buildReadyTooLongInspect(dish, tManager),
                    tooltipPayload: buildReadyTooLongTooltip(dish, tManager),
                    left: (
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
                    ),
                    right: (
                        <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-400 text-[10px]">
                            {tManager("actBadgeReady", {
                                minutes: dish.readyMinutes,
                            })}
                        </span>
                    ),
                })}
            />
        );
    }

    if (kind === "needsAttention") {
        return (
            <ActNowList
                {...shared}
                kind="needsAttention"
                items={actNow?.pendingActionItems}
                mapRow={req => ({
                    key: req.id,
                    inspectPayload: buildPendingActionInspect(req, tManager),
                    tooltipPayload: buildPendingActionTooltip(req, tManager),
                    left: (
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
                    ),
                    right: req.amountFormatted ? (
                        <span className="text-[10px] font-semibold text-primary">
                            {req.amountFormatted}
                        </span>
                    ) : null,
                })}
            />
        );
    }

    if (kind === "stationBacklog") {
        return (
            <ActNowList
                {...shared}
                kind="stationBacklog"
                items={actNow?.stationBacklogItems}
                mapRow={st => ({
                    key: st.stationName,
                    inspectPayload: buildStationBacklogInspect(st, tManager),
                    tooltipPayload: buildStationBacklogTooltip(st, tManager),
                    left: (
                        <>
                            <span className="font-semibold text-foreground">
                                {st.stationName}
                            </span>
                            <span className="text-[10px] text-muted-foreground truncate">
                                {tManager("actQueueSummary", {
                                    queued: st.queuedCount,
                                    prep: st.inPrepCount,
                                })}
                            </span>
                        </>
                    ),
                    right: (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-semibold text-muted-foreground text-[10px]">
                            {tManager("actOldestShort", {
                                minutes: st.oldestWaitMinutes,
                            })}
                        </span>
                    ),
                })}
            />
        );
    }

    if (kind === "staffOffline") {
        return (
            <ActNowList
                {...shared}
                kind="staffOffline"
                items={actNow?.staffOfflineItems}
                mapRow={staff => ({
                    key: staff.staffMembershipId,
                    inspectPayload: buildStaffOfflineInspect(staff, tManager),
                    tooltipPayload: buildStaffOfflineTooltip(staff, tManager),
                    left: (
                        <>
                            <span className="font-semibold text-foreground truncate">
                                {staff.staffName}
                            </span>
                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground uppercase">
                                {staff.role}
                            </span>
                        </>
                    ),
                    right: (
                        <span className="rounded-full bg-destructive-soft px-1.5 py-0.5 font-semibold text-destructive text-[10px]">
                            {tManager("actLateShort", {
                                minutes: staff.minutesLate,
                            })}
                        </span>
                    ),
                })}
            />
        );
    }

    if (kind === "lowStock") {
        return (
            <ActNowList
                {...shared}
                kind="lowStock"
                items={actNow?.lowStockItems}
                mapRow={ing => ({
                    key: ing.ingredientId,
                    inspectPayload: buildLowStockInspect(ing, tManager),
                    tooltipPayload: buildLowStockTooltip(ing, tManager),
                    left: (
                        <span className="font-semibold text-foreground truncate">
                            {ing.ingredientName}
                        </span>
                    ),
                    right: (
                        <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-400 text-[10px]">
                            {ing.onHandQty}/{ing.parLevel} {ing.unit}
                        </span>
                    ),
                })}
            />
        );
    }

    if (kind === "unpaidToday") {
        return (
            <ActNowList
                {...shared}
                kind="unpaidToday"
                items={actNow?.unpaidBillItems}
                mapRow={bill => ({
                    key: bill.billId,
                    inspectPayload: buildUnpaidBillInspect(bill, tManager),
                    tooltipPayload: buildUnpaidBillTooltip(bill, tManager),
                    left: (
                        <>
                            <span className="font-semibold text-foreground truncate">
                                {bill.tableDisplayName}
                            </span>
                            <span className="text-[10px] text-muted-foreground truncate">
                                {tManager("actTotalShort", {
                                    amount: bill.totalAmountFormatted,
                                })}
                            </span>
                        </>
                    ),
                    right: (
                        <span className="rounded-full bg-primary-soft px-1.5 py-0.5 font-semibold text-primary text-[10px]">
                            {tManager("actDueShort", {
                                amount: bill.unpaidAmountFormatted,
                            })}
                        </span>
                    ),
                })}
            />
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
