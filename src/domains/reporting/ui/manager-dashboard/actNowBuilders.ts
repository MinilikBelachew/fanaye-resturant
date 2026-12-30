import type {
    LatePrepItemDetail,
    LowStockItemDetail,
    ManagerDashboardData,
    PendingActionItemDetail,
    PendingStationTransferItemDetail,
    ReadyTooLongItemDetail,
    StaffOfflineItemDetail,
    StationBacklogItemDetail,
    UnpaidBillItemDetail,
} from "@/context/services/managerDashboardApi";
import { formatShortTime, type ManagerTranslateFn } from "./actNowTooltips";
import type {
    ManagerInspectItem,
    ManagerStatusItem,
} from "./managerDashboardTypes";

export type { ManagerTranslateFn };

export function buildManagerStatusItems(
    dash: ManagerDashboardData | undefined,
    tManager: ManagerTranslateFn,
): ManagerStatusItem[] {
    const kpis = dash?.kpis;
    const actNow = dash?.actNow;
    const pendingCount =
        actNow?.pendingActionItems?.length ??
        (Number(kpis?.pendingActionsFormatted ?? "0") || 0);
    const backlogCount = Number(kpis?.stationBacklogFormatted ?? "0") || 0;

    return [
        {
            id: "needsAttention",
            title: tManager("needsAttention"),
            count: pendingCount,
            meta:
                pendingCount > 0
                    ? (kpis?.pendingActionsHint ?? tManager("nothingWaiting"))
                    : tManager("nothingWaiting"),
            tone: pendingCount > 0 ? "warn" : "ok",
            href: "/manager/approvals",
        },
        {
            id: "stationBacklog",
            title: tManager("stationBacklog"),
            count: backlogCount,
            meta: kpis?.stationBacklogHint ?? tManager("stationsClear"),
            tone: backlogCount > 0 ? "warn" : "ok",
            href: "/manager/stations",
        },
        {
            id: "readyTooLong",
            title: tManager("readyTooLong"),
            count: actNow?.readyTooLongCount ?? 0,
            meta: actNow?.readyTooLongHint ?? tManager("readyTooLongOk"),
            tone: (actNow?.readyTooLongCount ?? 0) > 0 ? "warn" : "ok",
            href: "/manager/live",
        },
        {
            id: "latePrep",
            title: tManager("latePrep"),
            count: actNow?.latePrepCount ?? 0,
            meta: actNow?.latePrepHint ?? tManager("latePrepOk"),
            tone: (actNow?.latePrepCount ?? 0) > 0 ? "warn" : "ok",
            href: "/manager/stations",
        },
        {
            id: "staffOffline",
            title: tManager("staffOffline"),
            count: actNow?.staffOfflineCount ?? 0,
            meta: actNow?.staffOfflineHint ?? tManager("staffOfflineOk"),
            tone: (actNow?.staffOfflineCount ?? 0) > 0 ? "warn" : "ok",
            href: "/manager/staff",
        },
        {
            id: "lowStock",
            title: tManager("lowStock"),
            count: actNow?.lowStockCount ?? 0,
            meta: actNow?.lowStockHint ?? tManager("lowStockOk"),
            tone: (actNow?.lowStockCount ?? 0) > 0 ? "warn" : "ok",
            href: "/manager/inventory",
        },
        {
            id: "pendingStationTransfers",
            title: tManager("pendingStationTransfers"),
            count: actNow?.pendingStationTransfersCount ?? 0,
            meta:
                actNow?.pendingStationTransfersHint ??
                tManager("pendingStationTransfersOk"),
            tone:
                (actNow?.pendingStationTransfersCount ?? 0) > 0 ? "warn" : "ok",
            href: "/manager/inventory/receiving?tab=station-issue",
        },
        {
            id: "unpaidToday",
            title: tManager("unpaidToday"),
            count: actNow?.unpaidBillsCount ?? 0,
            meta:
                actNow && (actNow.unpaidBillsCount ?? 0) > 0
                    ? `${actNow.unpaidGapFormatted} · ${actNow.unpaidGapHint}`
                    : (actNow?.unpaidGapHint ?? tManager("unpaidTodayOk")),
            tone: (actNow?.unpaidGapValue ?? 0) > 0 ? "warn" : "ok",
            href: "/manager/live",
        },
    ];
}

export function buildLatePrepInspect(
    dish: LatePrepItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "latePrep",
        title: `${dish.quantity}× ${dish.itemName}`,
        badge: dish.tableDisplayName,
        badgeTone: "bad",
        details: [
            { label: tManager("hoverTable"), value: dish.tableDisplayName },
            { label: tManager("hoverStation"), value: dish.stationName },
            { label: tManager("hoverWaiter"), value: dish.waiterName },
            { label: tManager("actState"), value: dish.state },
            {
                label: tManager("actQueuedTime"),
                value: formatShortTime(dish.queuedAt),
            },
            ...(dish.modifiersSummary
                ? [
                      {
                          label: tManager("hoverModifiers"),
                          value: dish.modifiersSummary,
                      },
                  ]
                : []),
        ],
        notes: dish.specialInstruction,
        alertBox: {
            title: tManager("actPrepDelay"),
            value: tManager("actOverdueMin", { minutes: dish.overdueMinutes }),
            description: tManager("actTargetElapsedDesc", {
                target: dish.targetMinutes,
                elapsed: dish.elapsedMinutes,
            }),
            progressPercent: Math.min(
                100,
                Math.round(
                    (dish.elapsedMinutes / Math.max(1, dish.targetMinutes)) *
                        100,
                ),
            ),
        },
    };
}

export function buildReadyTooLongInspect(
    dish: ReadyTooLongItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "readyTooLong",
        title: `${dish.quantity}× ${dish.itemName}`,
        badge: dish.tableDisplayName,
        badgeTone: "warn",
        details: [
            { label: tManager("hoverTable"), value: dish.tableDisplayName },
            { label: tManager("hoverStation"), value: dish.stationName },
            { label: tManager("hoverWaiter"), value: dish.waiterName },
            {
                label: tManager("actReadySince"),
                value: formatShortTime(dish.readyAt),
            },
        ],
        alertBox: {
            title: tManager("actFoodOnPass"),
            value: tManager("actReadyForMin", { minutes: dish.readyMinutes }),
            description: tManager("actWaitingPickup"),
        },
    };
}

export function pendingKindShortLabel(
    kind: string,
    tManager: ManagerTranslateFn,
): string {
    if (kind === "BILL_REQUEST") return tManager("hoverKindBill");
    if (kind === "CASH_DROP") return tManager("hoverKindCash");
    if (kind === "CANCELLATION") return tManager("hoverKindVoid");
    if (kind === "PRODUCTION_EXCEPTION") return tManager("hoverKind86");
    return tManager("hoverKindEdit");
}

export function buildPendingActionInspect(
    req: PendingActionItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "needsAttention",
        title: req.title,
        badge: req.kind.replace("_", " "),
        badgeTone: "warn",
        details: [
            { label: tManager("actRequestType"), value: req.title },
            ...(req.tableDisplayName
                ? [
                      {
                          label: tManager("hoverTable"),
                          value: req.tableDisplayName,
                      },
                  ]
                : []),
            ...(req.staffName
                ? [
                      {
                          label: tManager("actRequestedBy"),
                          value: req.staffName,
                      },
                  ]
                : []),
            ...(req.amountFormatted
                ? [
                      {
                          label: tManager("hoverAmount"),
                          value: req.amountFormatted,
                      },
                  ]
                : []),
            {
                label: tManager("hoverTime"),
                value: formatShortTime(req.createdAt),
            },
        ],
        notes: req.description,
        alertBox: {
            title: tManager("actActionRequired"),
            value: req.title,
            description: req.description,
        },
    };
}

export function buildStationBacklogInspect(
    st: StationBacklogItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "stationBacklog",
        title: tManager("actQueueTitle", { station: st.stationName }),
        badge: tManager("actActiveBadge", {
            count: st.queuedCount + st.inPrepCount,
        }),
        badgeTone: "warn",
        details: [
            { label: tManager("hoverStation"), value: st.stationName },
            {
                label: tManager("hoverQueued"),
                value: tManager("hoverTicketsQueued", {
                    count: st.queuedCount,
                }),
            },
            {
                label: tManager("hoverInPrep"),
                value: tManager("hoverTicketsQueued", {
                    count: st.inPrepCount,
                }),
            },
            {
                label: tManager("hoverOldestWait"),
                value: tManager("hoverMinutesShort", {
                    count: st.oldestWaitMinutes,
                }),
            },
        ],
        alertBox: {
            title: tManager("stationLoadLevel"),
            value: tManager("hoverTicketsWaiting", {
                count: st.queuedCount + st.inPrepCount,
            }),
            description: tManager("stationLoadDesc", {
                queued: st.queuedCount,
                prep: st.inPrepCount,
            }),
        },
        ticketLines: (st.tickets ?? []).map(t => ({
            id: t.orderItemId,
            itemName: t.itemName,
            quantity: t.quantity,
            tableDisplayName: t.tableDisplayName,
            waiterName: t.waiterName,
            state: t.state,
            waitMinutes: t.waitMinutes,
        })),
    };
}

export function buildStaffOfflineInspect(
    staff: StaffOfflineItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "staffOffline",
        title: staff.staffName,
        badge: staff.role,
        badgeTone: "bad",
        details: [
            { label: tManager("actEmployee"), value: staff.staffName },
            { label: tManager("actScheduledRole"), value: staff.role },
            {
                label: tManager("actShiftStart"),
                value: staff.shiftStartFormatted,
            },
            {
                label: tManager("hoverDelay"),
                value: tManager("hoverMinutesLate", {
                    minutes: staff.minutesLate,
                }),
            },
        ],
        alertBox: {
            title: tManager("actNotClockedIn"),
            value: tManager("hoverMinutesLate", { minutes: staff.minutesLate }),
            description: tManager("actScheduledAt", {
                time: staff.shiftStartFormatted,
            }),
        },
    };
}

export function buildLowStockInspect(
    ing: LowStockItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    const isNeg = Boolean(ing.isNegative);
    return {
        kind: "lowStock",
        title: ing.ingredientName,
        badge: isNeg ? tManager("lowStockNegativeBadge") : tManager("lowStock"),
        badgeTone: isNeg ? "bad" : "warn",
        details: [
            { label: tManager("actIngredient"), value: ing.ingredientName },
            ...(ing.locationName
                ? [
                      {
                          label: tManager("lowStockLocation"),
                          value: ing.locationName,
                      },
                  ]
                : []),
            {
                label: tManager("actCurrentOnHand"),
                value: `${ing.onHandQty} ${ing.unit}`,
                highlight: isNeg,
            },
            {
                label: tManager("actReorderPar"),
                value: `${ing.parLevel} ${ing.unit}`,
            },
        ],
        alertBox: {
            title: isNeg
                ? tManager("actNegativeStockBox")
                : tManager("actAtBelowPar"),
            value: tManager("actRemainingUnit", {
                qty: ing.onHandQty,
                unit: ing.unit,
            }),
            description: ing.locationName
                ? `${ing.locationName} · ${tManager("actParSuggestion", {
                      par: ing.parLevel,
                      unit: ing.unit,
                  })}`
                : tManager("actParSuggestion", {
                      par: ing.parLevel,
                      unit: ing.unit,
                  }),
            progressPercent: isNeg
                ? 0
                : Math.min(
                      100,
                      Math.round(
                          (ing.onHandQty / Math.max(0.1, ing.parLevel)) * 100,
                      ),
                  ),
        },
    };
}

export function buildPendingStationTransferInspect(
    tr: PendingStationTransferItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "pendingStationTransfers",
        title: tr.toLocationName,
        badge: tr.status,
        badgeTone: "warn",
        details: [
            { label: tManager("hoverStation"), value: tr.toLocationName },
            { label: tManager("actTransferStatus"), value: tr.status },
            {
                label: tManager("actTransferItems"),
                value: String(tr.itemCount),
            },
            { label: tManager("hoverTime"), value: formatShortTime(tr.sentAt) },
        ],
        alertBox: {
            title: tManager("pendingStationTransfers"),
            value: `${tr.itemCount}`,
            description: tManager("hoverPendingStationTransfer"),
        },
    };
}

export function buildUnpaidBillInspect(
    bill: UnpaidBillItemDetail,
    tManager: ManagerTranslateFn,
): ManagerInspectItem {
    return {
        kind: "unpaidToday",
        title: tManager("actBillTitle", { table: bill.tableDisplayName }),
        badge: tManager("actUnpaidBalance"),
        badgeTone: "warn",
        details: [
            { label: tManager("hoverTable"), value: bill.tableDisplayName },
            {
                label: tManager("actTotalCheck"),
                value: bill.totalAmountFormatted,
            },
            {
                label: tManager("actUnpaidGap"),
                value: bill.unpaidAmountFormatted,
            },
            {
                label: tManager("actBilledAt"),
                value: formatShortTime(bill.billedAt),
            },
        ],
        alertBox: {
            title: tManager("actUncollectedAmount"),
            value: bill.unpaidAmountFormatted,
            description: tManager("actTotalCheckDesc", {
                amount: bill.totalAmountFormatted,
            }),
        },
    };
}
