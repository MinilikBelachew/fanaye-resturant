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

export function roleAllowsPath(role: Role, pathname: string): boolean {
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
    if (role === "butcher") {
        return rest.startsWith("/butchery");
    }
    if (role === "super_admin") {
        return rest.startsWith("/super-admin");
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
    if (role === "super_admin") return "/super-admin";
    return `${homePathForRole(role)}/notifications`;
}
