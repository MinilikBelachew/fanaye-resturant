export type OpsSeverity = "INFO" | "ATTENTION" | "URGENT";

export type OpsNotificationType =
    | "item.ready"
    | "item.delayed"
    | "ticket.queued"
    | "ticket.unacknowledged"
    | "ticket.updated"
    | "branch.rush_mode.toggled"
    | "station.status.changed"
    | "bill.request.created"
    | "bill.ready"
    | "cash_drop.pending"
    | "cash_drop.resolved"
    | "approval.requested"
    | "approval.decided"
    | "production.exception"
    | "guest.order_placed"
    | "guest.service_request"
    | "floor.updated"
    | "leave.request.created"
    | "leave.request.decided"
    | "customer.arrived"
    | string;

export interface OpsNotification {
    id: string | null;
    type: OpsNotificationType;
    tenantId: string;
    branchId: string;
    severity: OpsSeverity;
    title: string;
    body: string | null;
    relatedEntityType: string | null;
    relatedEntityId: string | null;
    payload: Record<string, unknown> | null;
    createdAt: string;
    recipientMembershipId: string | null;
    readAt?: string | null;
}

export function isNotificationVisibleForRole(
    type: string,
    role: string,
): boolean {
    const normalized = type.toUpperCase().replace(/\./g, "_");
    const stationRoles = ["kitchen", "barista", "cakes", "soft_drinks"];

    if (stationRoles.includes(role)) {
        // Stations get new-ticket, unacknowledged warning, delayed items, and exceptions.
        return (
            type === "ticket.queued" ||
            type === "ticket.unacknowledged" ||
            type === "item.delayed" ||
            type === "production.exception" ||
            type === "leave.request.decided" ||
            type === "material.issue.returned" ||
            type === "inventory.transfer.sent" ||
            normalized === "INVENTORY_TRANSFER_SENT" ||
            normalized === "MATERIAL_ISSUE_RETURNED" ||
            normalized === "TICKET_QUEUED" ||
            normalized === "TICKET_UNACKNOWLEDGED" ||
            normalized === "ITEM_DELAYED" ||
            normalized === "PRODUCTION_EXCEPTION" ||
            normalized === "LEAVE_REQUEST_DECIDED"
        );
    }

    if (role === "cashier") {
        return (
            type === "bill.request.created" ||
            type === "cash_drop.pending" ||
            type === "cash_drop.resolved" ||
            type === "leave.request.decided" ||
            type === "material.issue.returned" ||
            normalized === "MATERIAL_ISSUE_RETURNED" ||
            normalized === "BILL_REQUEST_CREATED" ||
            normalized === "CASH_DROP_PENDING" ||
            normalized === "LEAVE_REQUEST_DECIDED" ||
            normalized.includes("BILL_REQUEST")
        );
    }

    if (role === "waiter" || role === "dispatcher") {
        return (
            type === "item.ready" ||
            type === "item.delayed" ||
            type === "bill.ready" ||
            type === "guest.order_placed" ||
            type === "guest.service_request" ||
            type === "approval.decided" ||
            type === "cash_drop.resolved" ||
            type === "production.exception" ||
            type === "menu.item.availability" ||
            type === "leave.request.decided" ||
            type === "material.issue.returned" ||
            normalized === "MATERIAL_ISSUE_RETURNED" ||
            normalized === "BILL_READY" ||
            normalized === "GUEST_ORDER_PLACED" ||
            normalized === "ITEM_READY" ||
            normalized === "ITEM_DELAYED" ||
            normalized === "MENU_ITEM_AVAILABILITY" ||
            normalized === "LEAVE_REQUEST_DECIDED" ||
            [
                "CALL_WAITER",
                "REQUEST_WATER",
                "REQUEST_BILL",
                "EXTRA_NAPKINS",
                "ASSISTANCE",
            ].includes(type) ||
            [
                "CALL_WAITER",
                "REQUEST_WATER",
                "REQUEST_BILL",
                "EXTRA_NAPKINS",
                "ASSISTANCE",
            ].includes(normalized)
        );
    }

    if (role === "store_manager") {
        return (
            type === "leave.request.decided" ||
            type === "material.issue.returned" ||
            type === "inventory.purchase_handover.created" ||
            type === "inventory.supply_request.created" ||
            normalized === "INVENTORY_PURCHASE_HANDOVER_CREATED" ||
            normalized === "INVENTORY_SUPPLY_REQUEST_CREATED" ||
            normalized === "MATERIAL_ISSUE_RETURNED" ||
            normalized === "LEAVE_REQUEST_DECIDED"
        );
    }

    if (role === "manager" || role === "owner" || role === "fnb_manager") {
        const isFnb = role === "fnb_manager";
        return (
            type === "approval.requested" ||
            type === "production.exception" ||
            (!isFnb && type === "inventory.purchase_handover.created") ||
            (!isFnb && type === "inventory.supply_request.created") ||
            (!isFnb && normalized === "INVENTORY_PURCHASE_HANDOVER_CREATED") ||
            (!isFnb && normalized === "INVENTORY_SUPPLY_REQUEST_CREATED") ||
            (!isFnb && type === "cash_drop.pending") ||
            (!isFnb && type === "bill.request.created") ||
            type === "ticket.queued" ||
            type === "ticket.unacknowledged" ||
            type === "item.delayed" ||
            type === "branch.rush_mode.toggled" ||
            type === "menu.item.availability" ||
            (!isFnb && type === "leave.request.created") ||
            (!isFnb && type === "leave.request.decided") ||
            type === "material.issue.returned" ||
            normalized === "MATERIAL_ISSUE_RETURNED" ||
            type.startsWith("approval") ||
            (!isFnb && type.startsWith("cash_drop")) ||
            (!isFnb && type.startsWith("bill.")) ||
            (!isFnb && type.startsWith("leave."))
        );
    }

    return true;
}

export function notificationHref(
    note: OpsNotification,
    role: string,
): string | null {
    const payload = note.payload ?? {};
    const tableSessionId =
        typeof payload.tableSessionId === "string"
            ? payload.tableSessionId
            : null;
    const outsideOrderId =
        typeof payload.outsideOrderId === "string"
            ? payload.outsideOrderId
            : null;
    const callId = outsideOrderId || tableSessionId;
    const tableId =
        typeof payload.tableId === "string" ? payload.tableId : null;

    switch (note.type) {
        case "customer.arrived":
            return "/manager/customers";
        case "item.ready":
        case "guest.order_placed":
        case "guest.service_request":
        case "bill.ready":
            if (role === "waiter") {
                if (tableId) return `/waiter/tables/${tableId}`;
                return "/waiter/ready";
            }
            if (role === "dispatcher") {
                if (callId) {
                    return `/dispatcher/calls/${callId}`;
                }
                return "/dispatcher";
            }
            return null;
        case "ticket.queued":
        case "ticket.unacknowledged":
            if (
                role === "kitchen" ||
                role === "barista" ||
                role === "cakes" ||
                role === "soft_drinks"
            ) {
                if (role === "soft_drinks") return "/soft-drinks";
                return `/${role}`;
            }
            if (
                role === "manager" ||
                role === "owner" ||
                role === "fnb_manager"
            )
                return "/manager/live";
            return null;
        case "item.delayed":
            if (role === "waiter") {
                if (tableId) return `/waiter/tables/${tableId}`;
                return "/waiter/tables";
            }
            if (
                role === "kitchen" ||
                role === "barista" ||
                role === "cakes" ||
                role === "soft_drinks"
            ) {
                if (role === "soft_drinks") return "/soft-drinks";
                return `/${role}`;
            }
            if (
                role === "manager" ||
                role === "owner" ||
                role === "fnb_manager"
            )
                return "/manager/live";
            return null;
        case "branch.rush_mode.toggled":
            if (role === "manager" || role === "owner")
                return "/owner/settings";
            return null;
        case "ticket.updated":
            return null;
        case "bill.request.created":
            return role === "cashier" ? "/cashier/bills" : null;
        case "cash_drop.pending":
            return role === "cashier" ? "/cashier/cash-drops" : null;
        case "cash_drop.resolved":
            if (role === "waiter") return "/waiter/cash";
            if (role === "dispatcher") return "/dispatcher/cash";
            return null;
        case "approval.requested": {
            if (
                role !== "manager" &&
                role !== "owner" &&
                role !== "fnb_manager"
            )
                return null;
            const requestType =
                typeof payload.requestType === "string"
                    ? payload.requestType.toUpperCase()
                    : "";
            const requestId =
                typeof payload.requestId === "string"
                    ? payload.requestId
                    : note.relatedEntityId;
            if (
                requestId &&
                (requestType === "CANCELLATION" || requestType === "CHANGE")
            ) {
                const kind =
                    requestType === "CANCELLATION" ? "cancellation" : "change";
                return `/manager/approvals/${kind}/${requestId}`;
            }
            if (
                requestId &&
                (note.relatedEntityType === "CancellationRequest" ||
                    note.relatedEntityType === "OrderChangeRequest")
            ) {
                const kind =
                    note.relatedEntityType === "CancellationRequest"
                        ? "cancellation"
                        : "change";
                return `/manager/approvals/${kind}/${requestId}`;
            }
            return "/manager/approvals";
        }
        case "approval.decided":
            if (role === "waiter") {
                return tableId ? `/waiter/tables/${tableId}` : "/waiter/tables";
            }
            if (role === "dispatcher") {
                return callId ? `/dispatcher/calls/${callId}` : "/dispatcher";
            }
            return null;
        case "production.exception":
            if (
                role === "manager" ||
                role === "owner" ||
                role === "fnb_manager"
            ) {
                return "/manager/approvals";
            }
            if (role === "waiter" && tableId) {
                return `/waiter/tables/${tableId}`;
            }
            if (role === "dispatcher" && callId) {
                return `/dispatcher/calls/${callId}`;
            }
            return null;
        case "leave.request.created":
            if (role === "owner") return "/owner/staff/leave";
            if (role === "manager") return "/manager/staff/leave";
            return null;
        case "material.issue.returned":
        case "MATERIAL_ISSUE_RETURNED":
            if (
                role === "kitchen" ||
                role === "barista" ||
                role === "cakes" ||
                role === "soft_drinks"
            ) {
                return role === "soft_drinks"
                    ? "/soft-drinks/materials"
                    : `/${role}/materials`;
            }
            if (
                role === "manager" ||
                role === "owner" ||
                role === "fnb_manager"
            )
                return "/manager/outside";
            return null;
        case "leave.request.decided":
            if (role === "waiter") return "/waiter/leave";
            if (role === "cashier") return "/cashier/leave";
            if (role === "dispatcher") return "/dispatcher/leave";
            if (role === "store_manager") return "/store/leave";
            if (role === "kitchen") return "/kitchen/leave";
            if (role === "barista") return "/barista/leave";
            if (role === "cakes") return "/cakes/leave";
            if (role === "soft_drinks") return "/soft-drinks/leave";
            if (role === "manager") return "/manager/staff/leave";
            if (role === "owner") return "/owner/staff/leave";
            return null;
        case "inventory.purchase_handover.created":
        case "INVENTORY_PURCHASE_HANDOVER_CREATED":
            if (role === "store_manager")
                return "/store/inventory/receiving?tab=handovers";
            if (role === "manager")
                return "/manager/inventory/receiving?tab=handovers";
            if (role === "owner")
                return "/owner/inventory/receiving?tab=handovers";
            return null;
        case "inventory.supply_request.created":
        case "INVENTORY_SUPPLY_REQUEST_CREATED":
            if (payload.isStationRequest) {
                if (role === "store_manager")
                    return "/store/inventory/receiving?tab=station-issue";
                if (role === "manager")
                    return "/manager/inventory/receiving?tab=station-issue";
                if (role === "owner")
                    return "/owner/inventory/receiving?tab=station-issue";
                return null;
            }
            if (role === "manager") return "/manager/inventory/transfers";
            if (role === "owner") return "/owner/inventory/transfers";
            return null;
        case "inventory.transfer.sent":
        case "INVENTORY_TRANSFER_SENT":
            if (
                role === "kitchen" ||
                role === "barista" ||
                role === "cakes" ||
                role === "soft_drinks"
            ) {
                return role === "soft_drinks"
                    ? "/soft-drinks/inventory"
                    : `/${role}/inventory`;
            }
            return null;
        default:
            return tableSessionId || tableId ? null : null;
    }
}
