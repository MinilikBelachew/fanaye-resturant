import type {
    LatePrepItemDetail,
    LowStockItemDetail,
    PendingActionItemDetail,
    PendingStationTransferItemDetail,
    ReadyTooLongItemDetail,
    StaffOfflineItemDetail,
    StationBacklogItemDetail,
    UnpaidBillItemDetail,
} from "@/context/services/managerDashboardApi";
import type { ManagerHoverTooltipPayload } from "./managerDashboardTypes";

export type ManagerTranslateFn = (
    key: string,
    values?: Record<string, string | number | Date>,
) => string;

export function formatShortTime(iso: string): string {
    return new Date(iso).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function buildLatePrepTooltip(
    dish: LatePrepItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: tManager("hoverLateTitle", { minutes: dish.overdueMinutes }),
        badge: dish.state,
        badgeTone: "bad",
        rows: [
            {
                label: tManager("hoverDish"),
                value: `${dish.quantity}× ${dish.itemName}`,
            },
            { label: tManager("hoverTable"), value: dish.tableDisplayName },
            { label: tManager("hoverStation"), value: dish.stationName },
            { label: tManager("hoverWaiter"), value: dish.waiterName },
            {
                label: tManager("hoverTiming"),
                value: tManager("hoverTargetElapsed", {
                    target: dish.targetMinutes,
                    elapsed: dish.elapsedMinutes,
                }),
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
        hint: tManager("hoverInspectTicket"),
    };
}

export function buildReadyTooLongTooltip(
    dish: ReadyTooLongItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: tManager("hoverReadyWaitingTitle", {
            minutes: dish.readyMinutes,
        }),
        badge: "READY",
        badgeTone: "warn",
        rows: [
            {
                label: tManager("hoverDish"),
                value: `${dish.quantity}× ${dish.itemName}`,
            },
            { label: tManager("hoverTable"), value: dish.tableDisplayName },
            { label: tManager("hoverStation"), value: dish.stationName },
            { label: tManager("hoverWaiter"), value: dish.waiterName },
            {
                label: tManager("hoverReadyTime"),
                value: formatShortTime(dish.readyAt),
            },
        ],
        hint: tManager("hoverInspectTicket"),
    };
}

export function buildPendingActionTooltip(
    req: PendingActionItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: req.title,
        badge: req.kind,
        badgeTone: "warn",
        rows: [
            { label: tManager("hoverDetails"), value: req.description },
            ...(req.tableDisplayName
                ? [
                      {
                          label: tManager("hoverTable"),
                          value: req.tableDisplayName,
                      },
                  ]
                : []),
            ...(req.staffName
                ? [{ label: tManager("hoverStaff"), value: req.staffName }]
                : []),
            ...(req.amountFormatted
                ? [
                      {
                          label: tManager("hoverAmount"),
                          value: req.amountFormatted,
                      },
                  ]
                : []),
        ],
        hint: tManager("hoverInspectRequest"),
    };
}

export function buildStationBacklogTooltip(
    st: StationBacklogItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: tManager("hoverStationBacklogTitle", {
            station: st.stationName,
        }),
        badge: tManager("hoverTickets", {
            count: st.queuedCount + st.inPrepCount,
        }),
        badgeTone: "warn",
        rows: [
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
        hint: tManager("hoverInspectStation"),
    };
}

export function buildStaffOfflineTooltip(
    staff: StaffOfflineItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: tManager("hoverStaffOfflineTitle", {
            name: staff.staffName,
        }),
        badge: staff.role,
        badgeTone: "bad",
        rows: [
            {
                label: tManager("hoverScheduledStart"),
                value: staff.shiftStartFormatted,
            },
            {
                label: tManager("hoverDelay"),
                value: tManager("hoverMinutesLate", {
                    minutes: staff.minutesLate,
                }),
            },
        ],
        hint: tManager("hoverInspectAttendance"),
    };
}

export function buildLowStockTooltip(
    ing: LowStockItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    const isNeg = Boolean(ing.isNegative);
    return {
        title: `${isNeg ? tManager("lowStockNegativeBadge") : tManager("lowStock")}: ${ing.ingredientName}`,
        badge: isNeg ? tManager("lowStockNegativeBadge") : tManager("lowStock"),
        badgeTone: isNeg ? "bad" : "warn",
        rows: [
            ...(ing.locationName
                ? [
                      {
                          label: tManager("lowStockLocation"),
                          value: ing.locationName,
                      },
                  ]
                : []),
            {
                label: tManager("hoverOnHand"),
                value: `${ing.onHandQty} ${ing.unit}`,
                highlight: isNeg,
            },
            {
                label: tManager("hoverPar"),
                value: `${ing.parLevel} ${ing.unit}`,
            },
        ],
        hint: tManager("hoverInspectIngredient"),
    };
}

export function buildPendingStationTransferTooltip(
    tr: PendingStationTransferItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: tr.toLocationName,
        badge: tr.status,
        badgeTone: "warn",
        rows: [
            { label: tManager("actTransferStatus"), value: tr.status },
            {
                label: tManager("actTransferItems"),
                value: String(tr.itemCount),
            },
            { label: tManager("hoverTime"), value: formatShortTime(tr.sentAt) },
        ],
        hint: tManager("hoverPendingStationTransfer"),
    };
}

export function buildUnpaidBillTooltip(
    bill: UnpaidBillItemDetail,
    tManager: ManagerTranslateFn,
): ManagerHoverTooltipPayload {
    return {
        title: tManager("hoverUnpaidCheckTitle", {
            table: bill.tableDisplayName,
        }),
        badge: tManager("hoverDue"),
        badgeTone: "warn",
        rows: [
            {
                label: tManager("hoverUnpaidDue"),
                value: bill.unpaidAmountFormatted,
            },
            {
                label: tManager("hoverTotalBill"),
                value: bill.totalAmountFormatted,
            },
            {
                label: tManager("hoverTime"),
                value: formatShortTime(bill.billedAt),
            },
        ],
        hint: tManager("hoverInspectCheck"),
    };
}
