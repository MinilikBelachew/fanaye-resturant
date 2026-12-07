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
    "/manager/approvals",
    "/manager/feedback",
    "/manager/reports",
    "/manager/notifications",
] as const;

export function roleAllowsPath(
    role: Role,
    pathname: string,
    abilityRules?: readonly AbilityRule[] | null,
): boolean {
    const rest = pathname.replace(/^\/(en|ru|uz|am)/, "") || "/";
    if (rest === "/" || rest === "") return true;
    if (
        rest.startsWith("/sign-in") ||
        rest.startsWith("/sign-up") ||
        rest.startsWith("/forgot-password") ||
        rest.startsWith("/r/") ||
        rest.startsWith("/market-prices")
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
        return rest.startsWith("/super-admin/market-prices");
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
    if (role === "fnb_manager") return "/manager/notifications";
    if (role === "super_admin") return "/super-admin";
    return `${homePathForRole(role)}/notifications`;
}
