import type { PathGrantOptions } from "./homePath";
import type { NavOptions } from "./nav";

type ChefSettingsLike = Partial<PathGrantOptions> & {
    cashierMayDecideBillCancellations?: boolean | null;
};

function bool(v: boolean | null | undefined): boolean {
    return v === true;
}

/** Flatten chef-settings role-access flags for nav + path gates. */
export function pickRoleAccessNavOptions(
    chefSettings: ChefSettingsLike | null | undefined,
): Pick<
    NavOptions,
    | "cashierApprovalsEnabled"
    | "cashierMayAssignTables"
    | "cashierMayFinance"
    | "cashierMayInventory"
    | "cashierMayMenu"
    | "cashierMayReports"
    | "cashierMayPayroll"
    | "cashierMaySettings"
    | "cashierMayStaffHr"
    | "cashierMayScheduling"
    | "cashierMayStations"
    | "cashierMayReservations"
    | "cashierMayPromotions"
    | "cashierMayAudit"
    | "cashierMayMultiBranch"
    | "supervisorMayAssignTables"
    | "supervisorMayManageFloor"
    | "supervisorMayFinance"
    | "supervisorMayInventory"
    | "supervisorMayMenu"
    | "supervisorMayReports"
    | "supervisorMayPayroll"
    | "supervisorMaySettings"
    | "supervisorMayStaffHr"
    | "supervisorMayScheduling"
    | "supervisorMayStations"
    | "supervisorMayApprovals"
    | "supervisorMayReservations"
    | "supervisorMayPromotions"
    | "supervisorMayAudit"
    | "supervisorMayMultiBranch"
> {
    return {
        cashierApprovalsEnabled: bool(
            chefSettings?.cashierMayDecideBillCancellations,
        ),
        cashierMayAssignTables: bool(chefSettings?.cashierMayAssignTables),
        cashierMayFinance: bool(chefSettings?.cashierMayFinance),
        cashierMayInventory: bool(chefSettings?.cashierMayInventory),
        cashierMayMenu: bool(chefSettings?.cashierMayMenu),
        cashierMayReports: bool(chefSettings?.cashierMayReports),
        cashierMayPayroll: bool(chefSettings?.cashierMayPayroll),
        cashierMaySettings: bool(chefSettings?.cashierMaySettings),
        cashierMayStaffHr: bool(chefSettings?.cashierMayStaffHr),
        cashierMayScheduling: bool(chefSettings?.cashierMayScheduling),
        cashierMayStations: bool(chefSettings?.cashierMayStations),
        cashierMayReservations: bool(chefSettings?.cashierMayReservations),
        cashierMayPromotions: bool(chefSettings?.cashierMayPromotions),
        cashierMayAudit: bool(chefSettings?.cashierMayAudit),
        cashierMayMultiBranch: bool(chefSettings?.cashierMayMultiBranch),
        supervisorMayAssignTables: bool(
            chefSettings?.supervisorMayAssignTables,
        ),
        supervisorMayManageFloor: bool(chefSettings?.supervisorMayManageFloor),
        supervisorMayFinance: bool(chefSettings?.supervisorMayFinance),
        supervisorMayInventory: bool(chefSettings?.supervisorMayInventory),
        supervisorMayMenu: bool(chefSettings?.supervisorMayMenu),
        supervisorMayReports: bool(chefSettings?.supervisorMayReports),
        supervisorMayPayroll: bool(chefSettings?.supervisorMayPayroll),
        supervisorMaySettings: bool(chefSettings?.supervisorMaySettings),
        supervisorMayStaffHr: bool(chefSettings?.supervisorMayStaffHr),
        supervisorMayScheduling: bool(chefSettings?.supervisorMayScheduling),
        supervisorMayStations: bool(chefSettings?.supervisorMayStations),
        supervisorMayApprovals: bool(chefSettings?.supervisorMayApprovals),
        supervisorMayReservations: bool(
            chefSettings?.supervisorMayReservations,
        ),
        supervisorMayPromotions: bool(chefSettings?.supervisorMayPromotions),
        supervisorMayAudit: bool(chefSettings?.supervisorMayAudit),
        supervisorMayMultiBranch: bool(chefSettings?.supervisorMayMultiBranch),
    };
}

export function pickRoleAccessPathGrants(
    chefSettings: ChefSettingsLike | null | undefined,
): PathGrantOptions {
    const nav = pickRoleAccessNavOptions(chefSettings);
    return {
        ...nav,
        cashierMayDecideBillCancellations: nav.cashierApprovalsEnabled,
    };
}
