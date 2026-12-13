/** Branch manager toggles for Cashier / Supervisor (mirrors backend RoleAccessGrants). */
export type RoleAccessGrants = {
    cashierMayDecideBillCancellations: boolean;
    cashierMayAssignTables: boolean;
    cashierMayFinance: boolean;
    cashierMayInventory: boolean;
    cashierMayMenu: boolean;
    cashierMayReports: boolean;
    cashierMayPayroll: boolean;
    cashierMaySettings: boolean;
    cashierMayStaffHr: boolean;
    cashierMayScheduling: boolean;
    cashierMayStations: boolean;
    cashierMayReservations: boolean;
    cashierMayPromotions: boolean;
    cashierMayAudit: boolean;
    cashierMayMultiBranch: boolean;
    supervisorMayAssignTables: boolean;
    supervisorMayManageFloor: boolean;
    supervisorMayFinance: boolean;
    supervisorMayInventory: boolean;
    supervisorMayMenu: boolean;
    supervisorMayReports: boolean;
    supervisorMayPayroll: boolean;
    supervisorMaySettings: boolean;
    supervisorMayStaffHr: boolean;
    supervisorMayScheduling: boolean;
    supervisorMayStations: boolean;
    supervisorMayApprovals: boolean;
    supervisorMayReservations: boolean;
    supervisorMayPromotions: boolean;
    supervisorMayAudit: boolean;
    supervisorMayMultiBranch: boolean;
    fnbMayViewInventoryCost: boolean;
    storekeeperMayViewInventoryCost: boolean;
};

export type RoleAccessGrantKey = keyof RoleAccessGrants;

export const CASHIER_GRANT_KEYS: RoleAccessGrantKey[] = [
    "cashierMayDecideBillCancellations",
    "cashierMayAssignTables",
    "cashierMayFinance",
    "cashierMayInventory",
    "cashierMayMenu",
    "cashierMayReports",
    "cashierMayPayroll",
    "cashierMaySettings",
    "cashierMayStaffHr",
    "cashierMayScheduling",
    "cashierMayStations",
    "cashierMayReservations",
    "cashierMayPromotions",
    "cashierMayAudit",
    "cashierMayMultiBranch",
];

export const SUPERVISOR_GRANT_KEYS: RoleAccessGrantKey[] = [
    "supervisorMayAssignTables",
    "supervisorMayManageFloor",
    "supervisorMayApprovals",
    "supervisorMayFinance",
    "supervisorMayInventory",
    "supervisorMayMenu",
    "supervisorMayReports",
    "supervisorMayPayroll",
    "supervisorMaySettings",
    "supervisorMayStaffHr",
    "supervisorMayScheduling",
    "supervisorMayStations",
    "supervisorMayReservations",
    "supervisorMayPromotions",
    "supervisorMayAudit",
    "supervisorMayMultiBranch",
];

export const FNB_GRANT_KEYS: RoleAccessGrantKey[] = ["fnbMayViewInventoryCost"];

export const STOREKEEPER_GRANT_KEYS: RoleAccessGrantKey[] = [
    "storekeeperMayViewInventoryCost",
];

/** Path prefixes unlocked for supervisor when each grant is on. */
export const SUPERVISOR_GRANT_PATHS: Partial<
    Record<RoleAccessGrantKey, readonly string[]>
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
    supervisorMayStaffHr: ["/manager/staff", "/manager/talent"],
    supervisorMayScheduling: [
        "/manager/staff/schedule",
        "/manager/staff/shifts",
        "/manager/staff/attendance",
        "/manager/staff/leave",
    ],
    supervisorMayStations: ["/manager/stations"],
    supervisorMayReservations: ["/manager/front-desk", "/manager/rooms"],
    supervisorMayPromotions: ["/manager/marketing"],
    supervisorMayAudit: ["/manager/audit"],
};

/** Manager-route prefixes unlocked for cashier when each grant is on. */
export const CASHIER_GRANT_PATHS: Partial<
    Record<RoleAccessGrantKey, readonly string[]>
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
