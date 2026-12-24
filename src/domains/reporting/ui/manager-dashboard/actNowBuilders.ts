import type {
    LatePrepItemDetail,
    LowStockItemDetail,
    ManagerDashboardData,
    PendingActionItemDetail,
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
): ManagerInspectItem {
    return {
        kind: "latePrep",
        title: `${dish.quantity}× ${dish.itemName}`,
        badge: dish.tableDisplayName,
        badgeTone: "bad",
        details: [
            { label: "Table", value: dish.tableDisplayName },
            { label: "Station", value: dish.stationName },
            { label: "Assigned Waiter", value: dish.waiterName },
            { label: "State", value: dish.state },
            { label: "Queued Time", value: formatShortTime(dish.queuedAt) },
            ...(dish.modifiersSummary
                ? [{ label: "Modifiers", value: dish.modifiersSummary }]
                : []),
        ],
        notes: dish.specialInstruction,
        alertBox: {
            title: "Preparation Time Delay",
            value: `+${dish.overdueMinutes} min overdue`,
            description: `Target: ${dish.targetMinutes}m · Elapsed: ${dish.elapsedMinutes}m`,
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
): ManagerInspectItem {
    return {
        kind: "readyTooLong",
        title: `${dish.quantity}× ${dish.itemName}`,
        badge: dish.tableDisplayName,
        badgeTone: "warn",
        details: [
            { label: "Table", value: dish.tableDisplayName },
            { label: "Station", value: dish.stationName },
            { label: "Assigned Waiter", value: dish.waiterName },
            { label: "Ready Since", value: formatShortTime(dish.readyAt) },
        ],
        alertBox: {
            title: "Food Sitting on Pass",
            value: `Ready for ${dish.readyMinutes} min`,
            description: "Waiting for pickup / delivery to guest table",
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
): ManagerInspectItem {
    return {
        kind: "needsAttention",
        title: req.title,
        badge: req.kind.replace("_", " "),
        badgeTone: "warn",
        details: [
            { label: "Request Type", value: req.title },
            ...(req.tableDisplayName
                ? [{ label: "Table", value: req.tableDisplayName }]
                : []),
            ...(req.staffName
                ? [{ label: "Requested By", value: req.staffName }]
                : []),
            ...(req.amountFormatted
                ? [{ label: "Amount", value: req.amountFormatted }]
                : []),
            { label: "Time", value: formatShortTime(req.createdAt) },
        ],
        notes: req.description,
        alertBox: {
            title: "Manager Action Required",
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
        title: `${st.stationName} Queue`,
        badge: `${st.queuedCount + st.inPrepCount} Active`,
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
): ManagerInspectItem {
    return {
        kind: "staffOffline",
        title: staff.staffName,
        badge: staff.role,
        badgeTone: "bad",
        details: [
            { label: "Employee", value: staff.staffName },
            { label: "Scheduled Role", value: staff.role },
            { label: "Shift Start", value: staff.shiftStartFormatted },
            { label: "Delay", value: `+${staff.minutesLate} min late` },
        ],
        alertBox: {
            title: "Scheduled Staff Not Clocked In",
            value: `+${staff.minutesLate} min late`,
            description: `Shift was scheduled to begin at ${staff.shiftStartFormatted}`,
        },
    };
}

export function buildLowStockInspect(
    ing: LowStockItemDetail,
): ManagerInspectItem {
    return {
        kind: "lowStock",
        title: ing.ingredientName,
        badge: "Low Stock",
        badgeTone: "warn",
        details: [
            { label: "Ingredient", value: ing.ingredientName },
            {
                label: "Current On Hand",
                value: `${ing.onHandQty} ${ing.unit}`,
            },
            {
                label: "Reorder Par Level",
                value: `${ing.parLevel} ${ing.unit}`,
            },
        ],
        alertBox: {
            title: "Stock At or Below Par Level",
            value: `${ing.onHandQty} ${ing.unit} remaining`,
            description: `Par level is ${ing.parLevel} ${ing.unit}. Consider reordering or prep stock transfer.`,
            progressPercent: Math.min(
                100,
                Math.round((ing.onHandQty / Math.max(0.1, ing.parLevel)) * 100),
            ),
        },
    };
}

export function buildUnpaidBillInspect(
    bill: UnpaidBillItemDetail,
): ManagerInspectItem {
    return {
        kind: "unpaidToday",
        title: `Bill ${bill.tableDisplayName}`,
        badge: "Unpaid Balance",
        badgeTone: "warn",
        details: [
            { label: "Table", value: bill.tableDisplayName },
            { label: "Total Check", value: bill.totalAmountFormatted },
            { label: "Unpaid Gap", value: bill.unpaidAmountFormatted },
            { label: "Billed At", value: formatShortTime(bill.billedAt) },
        ],
        alertBox: {
            title: "Uncollected Bill Amount",
            value: bill.unpaidAmountFormatted,
            description: `Total check amount: ${bill.totalAmountFormatted}`,
        },
    };
}
