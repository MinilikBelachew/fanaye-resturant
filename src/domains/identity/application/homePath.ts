import type { AbilityRule } from "../domain/authContext";
import { canDo, canDoAny } from "../domain/ability";
import type { Role } from "../domain/role";

export function homePathForRole(role: Role): string {
    switch (role) {
        case "super_admin":
            return "/super-admin";
        case "market_reporter":
            return "/super-admin/market-prices";
        case "owner":
            return "/owner";
        case "manager":
            return "/manager";
        case "supervisor":
            return "/manager/live";
        case "fnb_manager":
            return "/manager/reports";
        case "store_manager":
            return "/store";
        case "cashier":
            return "/cashier";
        case "waiter":
            return "/waiter/tables";
        case "dispatcher":
            return "/dispatcher";
        case "receptionist":
            return "/receptionist";
        case "driver":
            return "/driver";
        case "purchaser":
            return "/purchaser";
        case "butcher":
            return "/butchery";
        case "kitchen":
            return "/kitchen";
        case "barista":
            return "/barista";
        case "cakes":
            return "/cakes";
        case "soft_drinks":
            return "/soft-drinks";
        default:
            return "/sign-in";
    }
}

const FNB_MANAGER_ALLOWED_PREFIXES = [
    "/manager/menu",
    "/manager/menu-engineering",
    "/manager/qr-menu",
    "/manager/print-menu",
    "/manager/stations",
    "/manager/reports",
    "/manager/notifications",
    "/manager/profile",
    "/manager/menu/timed-pricing",
    "/manager/menu/vip-pricing",
] as const;

const SUPERVISOR_BASE_PREFIXES = [
    "/manager/notifications",
    "/manager/profile",
    "/manager/live",
    "/manager/waiters",
] as const;

export type PathGrantOptions = {
    cashierMayAssignTables?: boolean | null;
    cashierMayDecideBillCancellations?: boolean | null;
    cashierMayFinance?: boolean | null;
    cashierMayInventory?: boolean | null;
    cashierMayMenu?: boolean | null;
    cashierMayReports?: boolean | null;
    cashierMayPayroll?: boolean | null;
    cashierMaySettings?: boolean | null;
    cashierMayStaffHr?: boolean | null;
    cashierMayScheduling?: boolean | null;
    cashierMayStations?: boolean | null;
    cashierMayReservations?: boolean | null;
    cashierMayPromotions?: boolean | null;
    cashierMayAudit?: boolean | null;
    cashierMayMultiBranch?: boolean | null;
    supervisorMayAssignTables?: boolean | null;
    supervisorMayManageFloor?: boolean | null;
    supervisorMayFinance?: boolean | null;
    supervisorMayInventory?: boolean | null;
    supervisorMayMenu?: boolean | null;
    supervisorMayReports?: boolean | null;
    supervisorMayPayroll?: boolean | null;
    supervisorMaySettings?: boolean | null;
    supervisorMayStaffHr?: boolean | null;
    supervisorMayScheduling?: boolean | null;
    supervisorMayStations?: boolean | null;
    supervisorMayApprovals?: boolean | null;
    supervisorMayReservations?: boolean | null;
    supervisorMayPromotions?: boolean | null;
    supervisorMayAudit?: boolean | null;
    supervisorMayMultiBranch?: boolean | null;
};

function prefixesFromGrants(
    grants: PathGrantOptions | null | undefined,
    map: Partial<Record<keyof PathGrantOptions, readonly string[]>>,
): string[] {
    const out: string[] = [];
    if (!grants) return out;
    for (const [key, prefixes] of Object.entries(map)) {
        if (
            (grants as Record<string, boolean | null | undefined>)[key] !== true
        )
            continue;
        out.push(...(prefixes ?? []));
    }
    return out;
}

const SUPERVISOR_GRANT_PREFIX_MAP: Partial<
    Record<keyof PathGrantOptions, readonly string[]>
> = {
    supervisorMayAssignTables: ["/manager/staff"],
    supervisorMayManageFloor: ["/manager/tables"],
    supervisorMayApprovals: ["/manager/approvals"],
    supervisorMayFinance: ["/manager/finance"],
    supervisorMayInventory: ["/manager/inventory"],
    supervisorMayMenu: [
        "/manager/menu",
        "/manager/qr-menu",
        "/manager/print-menu",
        "/manager/menu-engineering",
    ],
    supervisorMayReports: ["/manager/reports"],
    supervisorMayPayroll: ["/manager/finance/payroll"],
    supervisorMaySettings: ["/manager/settings"],
    supervisorMayStaffHr: ["/manager/talent"],
    supervisorMayScheduling: [
        "/manager/staff/schedule",
        "/manager/staff/shifts",
        "/manager/staff/attendance",
        "/manager/staff/leave",
        "/manager/staff/active-shifts",
        "/manager/staff/handovers",
    ],
    supervisorMayStations: ["/manager/stations"],
    supervisorMayReservations: ["/manager/front-desk", "/manager/rooms"],
    supervisorMayPromotions: ["/manager/marketing"],
    supervisorMayAudit: ["/manager/audit"],
};

const CASHIER_GRANT_PREFIX_MAP: Partial<
    Record<keyof PathGrantOptions, readonly string[]>
> = {
    cashierMayAssignTables: ["/cashier/staff"],
    cashierMayDecideBillCancellations: ["/cashier/approvals"],
    cashierMayFinance: ["/manager/finance"],
    cashierMayInventory: ["/manager/inventory"],
    cashierMayMenu: [
        "/manager/menu",
        "/manager/qr-menu",
        "/manager/print-menu",
        "/manager/menu-engineering",
    ],
    cashierMayReports: ["/manager/reports"],
    cashierMayPayroll: ["/manager/finance/payroll"],
    cashierMaySettings: ["/manager/settings"],
    cashierMayStaffHr: ["/manager/staff", "/manager/talent"],
    cashierMayScheduling: [
        "/manager/staff/schedule",
        "/manager/staff/shifts",
        "/manager/staff/attendance",
        "/manager/staff/leave",
    ],
    cashierMayStations: ["/manager/stations"],
    cashierMayReservations: ["/manager/front-desk", "/manager/rooms"],
    cashierMayPromotions: ["/manager/marketing"],
    cashierMayAudit: ["/manager/audit"],
};

export function roleAllowsPath(
    role: Role,
    pathname: string,
    abilityRules?: readonly AbilityRule[] | null,
    grants?: PathGrantOptions | null,
): boolean {
    const rest = pathname.replace(/^\/(en|ru|uz|am)/, "") || "/";
    if (rest === "/" || rest === "") return true;
    if (
        rest.startsWith("/sign-in") ||
        rest.startsWith("/sign-up") ||
        rest.startsWith("/forgot-password") ||
        rest.startsWith("/r/") ||
        rest.startsWith("/market-prices") ||
        rest === "/help" ||
        rest.startsWith("/help/")
    ) {
        return true;
    }
    if (role === "waiter") {
        return rest.startsWith("/waiter");
    }
    if (role === "dispatcher") {
        return rest.startsWith("/dispatcher");
    }
    if (role === "receptionist") {
        return rest.startsWith("/receptionist");
    }
    if (role === "driver") {
        return rest.startsWith("/driver");
    }
    if (role === "purchaser") {
        return rest.startsWith("/purchaser");
    }
    if (role === "butcher") {
        return rest.startsWith("/butchery");
    }
    if (role === "super_admin") {
        return rest.startsWith("/super-admin");
    }
    if (role === "supervisor") {
        if (rest === "/manager") return true;
        const allowed = [
            ...SUPERVISOR_BASE_PREFIXES,
            ...prefixesFromGrants(grants, SUPERVISOR_GRANT_PREFIX_MAP),
        ];
        return allowed.some(
            prefix => rest === prefix || rest.startsWith(`${prefix}/`),
        );
    }
    if (role === "cashier") {
        const granted = prefixesFromGrants(grants, CASHIER_GRANT_PREFIX_MAP);
        if (
            granted.some(
                prefix => rest === prefix || rest.startsWith(`${prefix}/`),
            )
        ) {
            return true;
        }
        if (rest.startsWith("/cashier/staff")) {
            return grants?.cashierMayAssignTables === true;
        }
        if (rest.startsWith("/cashier/approvals")) {
            return grants?.cashierMayDecideBillCancellations === true;
        }
        const home = homePathForRole(role);
        return rest === home || rest.startsWith(`${home}/`);
    }
    if (role === "fnb_manager") {
        if (
            rest === "/manager/inventory" ||
            rest.startsWith("/manager/inventory/")
        ) {
            if (rest.startsWith("/manager/inventory/materials")) {
                return canDoAny(abilityRules, [
                    ["read", "InventoryMaterial"],
                    ["issue", "InventoryMaterial"],
                    ["return", "InventoryMaterial"],
                    ["approve", "InventoryMaterial"],
                ]);
            }
            if (rest.startsWith("/manager/inventory/transfers")) {
                return canDoAny(abilityRules, [
                    ["request", "Inventory"],
                    ["initiate", "Inventory"],
                    ["receive", "Inventory"],
                    ["approve", "Inventory"],
                ]);
            }
            if (rest.startsWith("/manager/inventory/receiving")) {
                return canDoAny(abilityRules, [
                    ["receive", "Inventory"],
                    ["count", "Inventory"],
                    ["waste", "Inventory"],
                ]);
            }
            if (rest.startsWith("/manager/inventory/prep")) {
                return canDo(abilityRules, "create", "Inventory");
            }
            return canDo(abilityRules, "read", "Inventory");
        }
        return FNB_MANAGER_ALLOWED_PREFIXES.some(
            prefix => rest === prefix || rest.startsWith(`${prefix}/`),
        );
    }
    if (role === "market_reporter") {
        return (
            rest.startsWith("/super-admin/market-prices") ||
            rest.startsWith("/super-admin/testimonials") ||
            rest === "/super-admin/account" ||
            rest.startsWith("/super-admin/account/")
        );
    }
    const home = homePathForRole(role);
    return rest === home || rest.startsWith(`${home}/`);
}

export function stationOrderPath(role: Role, itemId: string): string {
    return `${homePathForRole(role)}/orders/${itemId}`;
}

/** Full inbox page for the signed-in role. */
export function notificationsPathForRole(role: Role): string {
    if (role === "waiter") return "/waiter/notifications";
    if (role === "dispatcher") return "/dispatcher/notifications";
    if (role === "fnb_manager" || role === "supervisor")
        return "/manager/notifications";
    if (role === "super_admin") return "/super-admin";
    return `${homePathForRole(role)}/notifications`;
}
