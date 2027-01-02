export type AuthWorkspace = {
    workspace: string;
    roleCode: string;
    tenantId: string | null;
    branchId: string | null;
    staffMembershipId: string | null;
};

export type AuthContext = {
    userId: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    tenantId: string | null;
    tenantName?: string | null;
    impersonatedBy?: string | null;
    branchId: string | null;
    branchName: string | null;
    serviceMode: string | null;
    /** Branch has hotel rooms — waiters only see Rooms nav when true. */
    roomsEnabled?: boolean;
    /** Branch lets waiters generate table bills directly without a cashier queue. */
    waiterCanGenerateBill?: boolean;
    waiterDetailHistoryEnabled?: boolean;
    customerCreditEnabled?: boolean;
    dispatcherCanGenerateBill?: boolean;
    /** Tenant has active main warehouse configured — drives multi-branch inventory nav. */
    hasMainWarehouse?: boolean;
    featureInventory?: boolean;
    featureCentralWarehouse?: boolean;
    featureTelegramBackup?: boolean;
    featureAiAdvisor?: boolean;
    featureOutsideOrders?: boolean;
    stationInventoryEnabled?: boolean;
    abilityRules?: AbilityRule[];
    staffMembershipId: string | null;
    roleCode: string;
    stationId: string | null;
    stationCode: string | null;
    stationName: string | null;
    shiftSessionId: string | null;
    /** SHIFT = clock-in required. ROSTER = no clock-in; daily table assign. */
    waiterFloorMode?: "SHIFT" | "ROSTER";
    /** Local hour (0–23) when business day rolls. 0 = midnight. */
    businessDayCutoffHour?: number;
    permissions: string[];
    workspaces: AuthWorkspace[];
};

export type AuthUserSummary = {
    id: string | number;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
};

export type LoginResponse = {
    token: string;
    tokenExpires: number;
    user: AuthUserSummary;
    context: AuthContext;
};

export type AbilityRule = {
    action: string | string[];
    subject?: string | string[];
    inverted?: boolean;
};

export type AuthAbilityResponse = {
    data: {
        roleCode: string;
        rules: AbilityRule[];
    };
};

export type AuthMeResponse = {
    user: AuthUserSummary;
    context: AuthContext;
};
