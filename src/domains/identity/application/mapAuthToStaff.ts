import type { Role } from "../domain/role";
import type { AuthContext } from "../domain/authContext";
import type { Staff } from "../domain/staff";

const STATION_CODE_TO_ROLE: Record<string, Role> = {
    KITCHEN: "kitchen",
    BARISTA: "barista",
    CAKES: "cakes",
    SOFT_DRINKS: "soft_drinks",
};

export function mapRoleCodeToRole(
    roleCode: string,
    stationCode?: string | null,
): Role {
    switch (roleCode) {
        case "PLATFORM_SUPER_ADMIN":
            return "super_admin";
        case "MARKET_REPORTER":
            return "market_reporter";
        case "OWNER_ADMIN":
            return "owner";
        case "MANAGER":
            return "manager";
        case "SUPERVISOR":
            return "supervisor";
        case "FNB_MANAGER":
            return "fnb_manager";
        case "STORE_MANAGER":
            return "store_manager";
        case "CASHIER":
            return "cashier";
        case "WAITER":
            return "waiter";
        case "DISPATCHER":
            return "dispatcher";
        case "RECEPTIONIST":
            return "receptionist";
        case "DRIVER":
            return "driver";
        case "PURCHASER":
            return "purchaser";
        case "BUTCHER":
            return "butcher";
        case "STATION_OPERATOR": {
            const mapped = stationCode
                ? STATION_CODE_TO_ROLE[stationCode.toUpperCase()]
                : undefined;
            return mapped ?? "kitchen";
        }
        case "NONE":
            return "none";
        default:
            // Unknown roles must not inherit waiter access.
            return "none";
    }
}

export function mapAuthContextToStaff(context: AuthContext): Staff {
    const role = mapRoleCodeToRole(context.roleCode, context.stationCode);

    return {
        id: context.staffMembershipId ?? context.userId,
        name: context.displayName,
        role,
        pinHint: "",
        phone: context.phone ?? undefined,
        email: context.email ?? undefined,
        stationId: context.stationId ?? undefined,
        stationRole:
            role === "kitchen" ||
            role === "barista" ||
            role === "cakes" ||
            role === "soft_drinks"
                ? role
                : undefined,
        active: true,
        assignedTableIds: [],
        shiftStatus: context.shiftSessionId ? "on_duty" : "off_duty",
    };
}
