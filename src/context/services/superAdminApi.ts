import { api } from "./index";
import type { AuthContext } from "@/domains/identity/domain/authContext";

export interface ImpersonateSessionPayload {
    membershipId?: string;
    tenantId?: string;
    targetRole?: "OWNER_ADMIN" | "MANAGER";
    branchId?: string;
}

export interface ImpersonateSessionResponse {
    token: string;
    tokenExpires: number;
    context: AuthContext;
}

export interface TenantActivitySummary {
    totalGmv: number;
    avgDailyGmv: number;
    cashVolume: number;
    digitalVolume: number;
    totalBills: number;
    paidBills: number;
    unpaidBills: number;
    totalOrders: number;
    totalTableSessions: number;
    activeTablesCount: number;
    totalTablesCount: number;
    openTableSessionsCount: number;
    activeStaffShiftsCount: number;
    totalStaffShiftsCount: number;
    cashDropsVolume: number;
    expensesVolume: number;
    dailyRowsCount?: number;
}

export interface TenantActivityBranchItem {
    id: string;
    name: string;
    displayCode: string;
    serviceMode: string;
    tenantId: string;
    tenantName: string;
    totalTables: number;
    activeTables: number;
    openSessions: number;
    periodGmv: number;
}

export interface TenantActivityDailyRow {
    date: string;
    branchId: string;
    branchName: string;
    tenantId: string;
    tenantName: string;
    totalGmv: number;
    cashSales: number;
    digitalSales: number;
    billsCount: number;
    paidBillsCount: number;
    ordersCount: number;
    tableSessionsCount: number;
    shiftsCount: number;
    cashDropsTotal: number;
    expensesTotal: number;
    dailyCloseStatus: string;
    cashVariance: number;
}

export interface TenantActivityTableItem {
    tableId: string;
    tableName: string;
    tableNumber: string;
    isVip: boolean;
    branchId: string;
    branchName: string;
    tenantId: string;
    tenantName: string;
    status: string;
    isOccupied: boolean;
    sessionId: string | null;
    waiterName: string | null;
    guestCount: number | null;
    openedAt: string | null;
    runningBillTotal: number;
    billStatus: string | null;
    ordersCount: number;
}

export interface TenantActivityMovementItem {
    id: string;
    timestamp: string;
    category: "SALES" | "TABLES" | "CASH" | "INVENTORY" | "SHIFTS" | "AUDIT";
    title: string;
    subtitle: string;
    amount: number | null;
    status: string;
    actorName: string;
    branchName: string;
    tenantName: string;
}

export interface TenantActivityResponse {
    summary: TenantActivitySummary;
    branches: TenantActivityBranchItem[];
    dailyBreakdown: TenantActivityDailyRow[];
    dailyPagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    activeTables: TenantActivityTableItem[];
    tablePagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    movements: TenantActivityMovementItem[];
    movementPagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface TenantActivityQuery {
    tenantId?: string;
    branchId?: string;
    startDate?: string;
    endDate?: string;
    dailyPage?: number;
    dailyLimit?: number;
    dailySearch?: string;
    dailySortBy?: string;
    dailySortDir?: string;
    movementType?: string;
    tablePage?: number;
    tableFilter?: string;
    tableLimit?: number;
    tableSearch?: string;
    movementPage?: number;
    movementLimit?: number;
    movementSearch?: string;
}

export interface PlatformTransactionItem {
    id: string;
    paidAt: string;
    businessDate: string;
    tenantId: string;
    tenantName: string;
    branchId: string;
    branchName: string;
    method: string;
    transferChannel?: string | null;
    bankProvider?: string | null;
    amount: number;
    currencyCode: string;
    status: string;
    billNumber?: string | null;
    billId?: string | null;
    collectorName?: string | null;
    reference?: string | null;
}

export interface PlatformTransactionsResponse {
    data: PlatformTransactionItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    summary: {
        totalAmount: number;
        cashAmount: number;
        transferAmount: number;
        count: number;
    };
    paymentMix?: PaymentMixItem[];
    channels?: Array<{ key: string; label: string }>;
}

export interface PlatformTransactionsQuery {
    tenantId?: string;
    branchId?: string;
    startDate?: string;
    endDate?: string;
    method?: string;
    channel?: string;
    search?: string;
    status?: string;
    minAmount?: number;
    maxAmount?: number;
    sortBy?: "paidAt" | "amount";
    sortDir?: "asc" | "desc";
    page?: number;
    limit?: number;
}

export interface SuperAdminKpis {
    liveTenantsCount: number;
    provisionedTenantsCount: number;
    tenantGrowthRate: string;
    networkGmvTodayFormatted: string;
    networkGmvTodayValue: number;
    networkGmvTrend: string;
    networkGmvTrendLabel: string;
    activeBranchesCount: number;
    citiesCount: number;
    branchesLocationSummary: string;
    digitalSettlementPercentage: string;
    digitalSettlementValue: number;
    digitalSettlementTrend: string;
    platformMrrFormatted: string;
    platformMrrValue: number;
    systemUptimePercentage: string;
    ordersTodayCount: number;
    staffCount: number;
}

export interface DailyNetworkPoint {
    period: string;
    gmv: number;
    digital: number;
    cash?: number;
    orders: number;
}

export interface PaymentMixItem {
    id: string;
    name: string;
    amountValue: number;
    sharePercentage: number;
    color: string;
}

export interface NetworkGmvTrendPoint {
    period: string;
    networkGmv: number;
    digitalVolume: number;
    subscriptionInflow: number;
}

export interface PlatformHealthRadarPoint {
    dimension: string;
    score: number;
    benchmark: number;
}

export interface OpsHealth {
    dailyCloseCompliancePct: number;
    branchesClosedToday: number;
    activeBranches: number;
    offlineStations: number;
    totalStations: number;
    stationAvailabilityPct: number;
    pendingCashDrops: number;
    openProductionExceptions: number;
    unpaidBills: number;
    openSessions: number;
    cashVarianceAbsTotal: number;
    cashVarianceBranches: number;
    cashHealthPct: number;
    digitalSettlementPct: number;
}

export interface PlanDistributionItem {
    planCode: string;
    name: string;
    tenantCount: number;
    percentage: number;
    color: string;
}

export interface CityDistributionItem {
    city: string;
    branchCount: number;
    percentage: number;
}

export interface TenantFleetItem {
    id: string;
    name: string;
    slug: string;
    plan: string;
    city: string;
    branchCount: number;
    gmvTodayValue: number;
    gmvTodayFormatted: string;
    activeTablesCount: number;
    status: string;
    active: boolean;
}

export interface BranchSalesItem {
    id: string;
    name: string;
    tenantId: string;
    tenantName: string;
    gmvValue: number;
    gmvFormatted: string;
}

export interface PlatformAuditEvent {
    id: string;
    action: string;
    entityName: string;
    description: string;
    occurredAt: string;
    severity: string;
}

export interface SuperAdminDashboardData {
    kpis: SuperAdminKpis;
    gmvTrend: NetworkGmvTrendPoint[];
    dailyTrend: DailyNetworkPoint[];
    paymentMix: PaymentMixItem[];
    paymentMixPeriod?: "today" | "week" | "custom";
    period?: "today" | "week" | "custom";
    fromDate?: string;
    toDate?: string;
    periodLabel?: string;
    chartGranularity?: "hour" | "day";
    healthRadar: PlatformHealthRadarPoint[];
    opsHealth: OpsHealth;
    planDistribution: PlanDistributionItem[];
    cityDistribution: CityDistributionItem[];
    tenants: TenantFleetItem[];
    branchSales?: BranchSalesItem[];
    recentAuditEvents: PlatformAuditEvent[];
    businessDate: string;
}

export interface SuperAdminDashboardResponse {
    data: SuperAdminDashboardData;
}

export interface TenantBranchSummary {
    id: string;
    name: string;
    displayCode: string;
    status: string;
    timezone: string;
    tablesCount: number;
    staffCount: number;
}

export interface TenantDetail {
    id: string;
    name: string;
    legalName?: string;
    slug: string;
    plan: string;
    city: string;
    area: string;
    address: string;
    phone: string;
    email: string;
    manager: string;
    managerEmail?: string;
    managerPhone?: string;
    owner?: string;
    ownerEmail?: string;
    ownerPhone?: string;
    hours: string;
    concept: string;
    branches: number;
    tableCount: number;
    staffCount: number;
    gmvToday: number;
    gmvTodayFormatted: string;
    status: string;
    active: boolean;
    provisionedAt: string;
    branchesList?: TenantBranchSummary[];
    featureInventory?: boolean;
    featureCentralWarehouse?: boolean;
    featureTelegramBackup?: boolean;
    featureAiAdvisor?: boolean;
    featureOutsideOrders?: boolean;
    enabledPaymentBankKeys?: string[];
}

export interface TenantListResponse {
    data: TenantDetail[];
    pagination?: PaginationMeta;
}

export interface TenantOption {
    id: string;
    name: string;
    city?: string;
    status?: string;
    branchesList: Array<{ id: string; name: string; displayCode?: string }>;
}

export interface TenantOptionsResponse {
    data: TenantOption[];
}

export interface TenantListQuery {
    page?: number;
    limit?: number;
    search?: string;
}

export interface TenantDetailResponse {
    data: TenantDetail;
}

export interface CreateTenantPayload {
    name: string;
    legalName?: string;
    concept?: string;
    planCode?: string;
    city: string;
    area: string;
    address: string;
    phone: string;
    email: string;
    ownerName: string;
    ownerEmail?: string;
    ownerPhone?: string;
    ownerPassword?: string;
    managerName: string;
    managerPhone?: string;
    managerEmail?: string;
    managerPassword?: string;
    branchName: string;
    branchCode?: string;
    hours?: string;
    serviceMode?: string;
    tableCount?: number;
    activeStations?: string[];
    customStations?: { code: string; name: string }[];
    enabledPaymentBankKeys?: string[];
}

export interface DeleteTenantResponse {
    ok: boolean;
    deletedTenantId: string;
}

export interface UpdateTenantPayload {
    name?: string;
    legalName?: string;
    concept?: string;
    planCode?: string;
    city?: string;
    area?: string;
    address?: string;
    phone?: string;
    email?: string;
    managerName?: string;
    managerPhone?: string;
    managerEmail?: string;
    managerPassword?: string;
    removeManager?: boolean;
    ownerName?: string;
    ownerPhone?: string;
    ownerEmail?: string;
    enabledPaymentBankKeys?: string[];
    ownerPassword?: string;
    removeOwner?: boolean;
    branchName?: string;
    branchCode?: string;
    hours?: string;
    featureInventory?: boolean;
    featureCentralWarehouse?: boolean;
    featureTelegramBackup?: boolean;
    featureAiAdvisor?: boolean;
    featureOutsideOrders?: boolean;
}

export interface SubscriptionPlan {
    id: string;
    code: string;
    name: string;
    status: string;
    maxBranches: number;
    tenantCount: number;
}

export interface SubscriptionPlanListResponse {
    data: SubscriptionPlan[];
}

export interface PlatformAuditEvent {
    id: string;
    action: string;
    category?: string;
    entityName: string;
    entityType?: string;
    entityId?: string;
    tenantId?: string | null;
    tenantName?: string;
    actorName?: string;
    actorRole?: string;
    description: string;
    occurredAt: string;
    severity: string;
    metadataJson?: Record<string, unknown> | null;
}

export interface PlatformAuditSummary {
    totalToday: number;
    securityToday: number;
    operationsToday: number;
    systemToday: number;
}

export interface PlatformAuditQueryParams {
    page?: number;
    limit?: number;
    search?: string;
    tenantId?: string;
    category?: string;
    action?: string;
    startDate?: string;
    endDate?: string;
}

export interface PlatformAuditListResponse {
    data: PlatformAuditEvent[];
    meta?: PaginationMeta;
    summary?: PlatformAuditSummary;
}

export interface LiveOpsOrderItem {
    id: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    stationName: string;
    state: string;
    elapsedMinutes: number;
    isDelayed: boolean;
    modifiers: string[];
    specialInstruction?: string | null;
}

export interface LiveOpsOrder {
    orderId: string;
    confirmedAt: string;
    elapsedMinutes: number;
    delayed: boolean;
    sourceType: "DINE_IN" | "CALL_PICKUP" | "ROOM" | "OUTSIDE";
    sourceLabel: string;
    waiterName: string;
    billNumber?: string | null;
    billStatus: string;
    billTotal: number;
    amountPaid: number;
    items: LiveOpsOrderItem[];
}

export interface LiveOpsBranchKds {
    queued: number;
    preparing: number;
    ready: number;
    delayed: number;
}

export interface LiveOpsBranch {
    branchId: string;
    branchName: string;
    branchCode: string;
    tenantId: string;
    tenantName: string;
    currencyCode?: string;
    status: string;
    openSessions: number;
    openOrders: number;
    unpaidBills: number;
    unpaidAmount?: number;
    tableCount: number;
    clockedInStaff?: number;
    kds?: LiveOpsBranchKds;
    activeOrders?: LiveOpsOrder[];
}

export interface LiveOpsResponse {
    summary: {
        openSessions: number;
        openOrders: number;
        unpaidBills: number;
        unpaidBillsAmount?: number;
        activeBranches: number;
        liveTenants: number;
        activeStaffClockedIn?: number;
        preparingItems?: number;
        readyItems?: number;
        delayedItems?: number;
        currencyCode?: string;
    };
    branches: LiveOpsBranch[];
    pagination?: PaginationMeta;
}

export interface PlatformStaffMember {
    membershipId: string;
    userId: string;
    displayName: string;
    email?: string;
    phone?: string;
    tenantId: string;
    tenantName: string;
    branches?: Array<{ id: string; name: string }>;
    roles: string[];
    accountStatus: string;
    membershipStatus: string;
    lastLoginAt?: string | null;
    hasPassword: boolean;
    hasPin?: boolean;
    photoUrl?: string | null;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PlatformStaffQueryParams {
    page?: number;
    limit?: number;
    search?: string;
    tenantId?: string;
    branchId?: string;
    role?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
}

export interface PlatformStaffListResponse {
    data: PlatformStaffMember[];
    meta?: PaginationMeta;
}

export interface CreatePlatformStaffPayload {
    tenantId: string;
    name: string;
    role: string;
    pin: string;
    email?: string;
    phone?: string;
    stationCode?: string;
}

export interface ResetPlatformStaffPinPayload {
    membershipId: string;
    pin: string;
}

export interface RestaurantRole {
    id: number;
    code: string;
    name: string;
    isSystem: boolean;
    editable: boolean;
}

export interface RestaurantRoleListResponse {
    data: RestaurantRole[];
}

export interface PermissionItem {
    id: number;
    code: string;
    domain: string;
    description: string | null;
}

export interface PermissionListResponse {
    data: PermissionItem[];
}

export interface RolePermissionsResponse {
    roleId: number;
    roleCode: string;
    editable: boolean;
    permissionIds: number[];
    permissionCodes: string[];
}

export const superAdminApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        getSuperAdminDashboard: builder.query<
            SuperAdminDashboardResponse,
            {
                businessDate?: string;
                period?: "today" | "week" | "custom";
                fromDate?: string;
                toDate?: string;
            } | void
        >({
            query: params => ({
                url: "/super-admin/dashboard",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Auth", "DailyClose", "Floor", "Shift"],
        }),

        getSuperAdminTenants: builder.query<
            TenantListResponse,
            TenantListQuery | void
        >({
            query: params => ({
                url: "/super-admin/tenants",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Auth", "Floor"],
        }),

        getSuperAdminTenantOptions: builder.query<TenantOptionsResponse, void>({
            query: () => ({
                url: "/super-admin/tenants/options",
                method: "GET",
            }),
            providesTags: ["Auth", "Floor"],
        }),

        getSuperAdminPlans: builder.query<SubscriptionPlanListResponse, void>({
            query: () => ({
                url: "/super-admin/plans",
                method: "GET",
            }),
            providesTags: ["Auth"],
        }),

        createSuperAdminPlan: builder.mutation<
            SubscriptionPlan,
            { name: string; code: string; maxBranches: number }
        >({
            query: body => ({
                url: "/super-admin/plans",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),

        updateSuperAdminPlan: builder.mutation<
            SubscriptionPlan,
            {
                id: string;
                body: { name?: string; code?: string; maxBranches?: number };
            }
        >({
            query: ({ id, body }) => ({
                url: `/super-admin/plans/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),

        deleteSuperAdminPlan: builder.mutation<
            { ok: boolean; deletedPlanId: string },
            string
        >({
            query: id => ({
                url: `/super-admin/plans/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Auth"],
        }),

        getSuperAdminTenantById: builder.query<TenantDetailResponse, string>({
            query: id => ({
                url: `/super-admin/tenants/${id}`,
                method: "GET",
            }),
            providesTags: ["Auth", "Floor"],
        }),

        createSuperAdminTenant: builder.mutation<
            TenantDetailResponse,
            CreateTenantPayload
        >({
            query: body => ({
                url: "/super-admin/tenants",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Auth", "Floor", "DailyClose", "Shift"],
        }),

        updateSuperAdminTenant: builder.mutation<
            TenantDetailResponse,
            { id: string; body: UpdateTenantPayload }
        >({
            query: ({ id, body }) => ({
                url: `/super-admin/tenants/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Auth", "Floor", "DailyClose", "Shift"],
        }),

        deleteSuperAdminTenant: builder.mutation<DeleteTenantResponse, string>({
            query: id => ({
                url: `/super-admin/tenants/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Auth", "Floor", "DailyClose", "Shift"],
        }),

        getSuperAdminAudit: builder.query<
            PlatformAuditListResponse,
            PlatformAuditQueryParams | void
        >({
            query: params => ({
                url: "/super-admin/audit",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Auth"],
        }),

        getSuperAdminLiveOps: builder.query<
            LiveOpsResponse,
            {
                page?: number;
                limit?: number;
                search?: string;
                onlyLive?: string;
            } | void
        >({
            query: params => ({
                url: "/super-admin/live-ops",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Auth", "Floor", "Shift", "DailyClose"],
        }),

        getSuperAdminStaff: builder.query<
            PlatformStaffListResponse,
            PlatformStaffQueryParams | void
        >({
            query: params => ({
                url: "/super-admin/staff",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Auth"],
        }),

        createSuperAdminStaff: builder.mutation<
            PlatformStaffMember,
            CreatePlatformStaffPayload
        >({
            query: body => ({
                url: "/super-admin/staff",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),

        resetSuperAdminStaffPin: builder.mutation<
            PlatformStaffMember,
            ResetPlatformStaffPinPayload
        >({
            query: ({ membershipId, pin }) => ({
                url: `/super-admin/staff/${membershipId}/pin`,
                method: "PATCH",
                body: { pin },
            }),
            invalidatesTags: ["Auth"],
        }),

        suspendSuperAdminStaff: builder.mutation<
            PlatformStaffMember,
            { membershipId: string; suspended: boolean }
        >({
            query: ({ membershipId, suspended }) => ({
                url: `/super-admin/staff/${membershipId}/suspend`,
                method: "PATCH",
                body: { suspended },
            }),
            invalidatesTags: ["Auth"],
        }),

        resetSuperAdminStaffPassword: builder.mutation<
            PlatformStaffMember,
            { membershipId: string; password: string }
        >({
            query: ({ membershipId, password }) => ({
                url: `/super-admin/staff/${membershipId}/password`,
                method: "PATCH",
                body: { password },
            }),
            invalidatesTags: ["Auth"],
        }),

        getSuperAdminRoles: builder.query<RestaurantRoleListResponse, void>({
            query: () => ({
                url: "/super-admin/roles",
                method: "GET",
            }),
            providesTags: ["Auth"],
        }),

        getSuperAdminPermissions: builder.query<PermissionListResponse, void>({
            query: () => ({
                url: "/super-admin/permissions",
                method: "GET",
            }),
            providesTags: ["Auth"],
        }),

        getSuperAdminRolePermissions: builder.query<
            RolePermissionsResponse,
            number
        >({
            query: roleId => ({
                url: `/super-admin/roles/${roleId}/permissions`,
                method: "GET",
            }),
            providesTags: (_result, _error, roleId) => [
                { type: "Auth", id: `role-perms-${roleId}` },
            ],
        }),

        setSuperAdminRolePermissions: builder.mutation<
            RolePermissionsResponse,
            { roleId: number; permissionIds: number[] }
        >({
            query: ({ roleId, permissionIds }) => ({
                url: `/super-admin/roles/${roleId}/permissions`,
                method: "PUT",
                body: { permissionIds },
            }),
            invalidatesTags: (_result, _error, { roleId }) => [
                { type: "Auth", id: `role-perms-${roleId}` },
                "Auth",
            ],
        }),

        impersonateSuperAdminSession: builder.mutation<
            ImpersonateSessionResponse,
            ImpersonateSessionPayload
        >({
            query: body => ({
                url: "/super-admin/impersonate",
                method: "POST",
                body,
            }),
        }),

        getSuperAdminTenantActivity: builder.query<
            TenantActivityResponse,
            TenantActivityQuery | void
        >({
            providesTags: ["TenantActivity"],
            query: params => ({
                url: "/super-admin/activity",
                method: "GET",
                params: params ?? undefined,
            }),
        }),

        getSuperAdminTransactions: builder.query<
            PlatformTransactionsResponse,
            PlatformTransactionsQuery | void
        >({
            query: params => ({
                url: "/super-admin/transactions",
                method: "GET",
                params: params ?? undefined,
            }),
        }),

        getSuperAdminTenantDesktopLicense: builder.query<
            {
                data: {
                    bound: boolean;
                    suspended: boolean;
                    suspendedAt?: string;
                    suspendedReason?: string;
                    lastSeenAt?: string;
                    hardwareHashPreview?: string;
                    deviceLabel?: string;
                    activatedAt?: string;
                    historyCount: number;
                };
            },
            string
        >({
            query: id => ({
                url: `/super-admin/tenants/${id}/desktop-license`,
                method: "GET",
            }),
            providesTags: ["Auth"],
        }),

        resetSuperAdminTenantDesktopLicense: builder.mutation<
            { ok: boolean; revokedCount: number },
            string
        >({
            query: id => ({
                url: `/super-admin/tenants/${id}/desktop-license`,
                method: "DELETE",
            }),
            invalidatesTags: ["Auth"],
        }),

        getSuperAdminOfflineAccess: builder.query<
            {
                summary: {
                    totalOfflineTenants: number;
                    allowedCount: number;
                    suspendedCount: number;
                    boundDevicesCount: number;
                };
                data: Array<{
                    tenantId: string;
                    tenantName: string;
                    slug: string;
                    city?: string;
                    plan: string;
                    branchCount: number;
                    bound: boolean;
                    suspended: boolean;
                    accessStatus: "ALLOWED" | "SUSPENDED" | "UNBOUND";
                    deviceLabel?: string;
                    hardwareHashPreview?: string;
                    activatedAt?: string;
                    lastSeenAt?: string;
                    suspendedAt?: string;
                    suspendedReason?: string;
                    historyCount: number;
                }>;
                pagination?: PaginationMeta;
            },
            {
                scope?: "offline" | "all";
                status?: "ALL" | "ALLOWED" | "SUSPENDED" | "UNBOUND";
                search?: string;
                page?: number;
                limit?: number;
            } | void
        >({
            query: params => ({
                url: "/super-admin/offline-access",
                method: "GET",
                params: params ?? undefined,
            }),
            providesTags: ["Auth"],
        }),

        setSuperAdminTenantOfflineAccess: builder.mutation<
            {
                data: {
                    bound: boolean;
                    suspended: boolean;
                    suspendedAt?: string;
                    suspendedReason?: string;
                    lastSeenAt?: string;
                    hardwareHashPreview?: string;
                    deviceLabel?: string;
                    activatedAt?: string;
                    historyCount: number;
                };
            },
            { id: string; suspended: boolean; reason?: string }
        >({
            query: ({ id, suspended, reason }) => ({
                url: `/super-admin/tenants/${id}/offline-access`,
                method: "PATCH",
                body: { suspended, reason },
            }),
            invalidatesTags: ["Auth"],
        }),
        getSystemMonitoringOverview: builder.query<
            SystemMonitoringOverview,
            { probe?: boolean } | void
        >({
            query: arg => ({
                url: "/super-admin/monitoring/overview",
                params: arg && arg.probe ? { probe: "true" } : undefined,
            }),
            providesTags: ["Auth"],
        }),
        getSystemErrors: builder.query<
            SystemErrorListResponse,
            {
                page?: number;
                limit?: number;
                search?: string;
                status?: string;
                severity?: string;
                source?: string;
                tenantId?: string;
                from?: string;
                to?: string;
                sortBy?: "lastSeenAt" | "occurrenceCount";
            } | void
        >({
            query: params => ({
                url: "/super-admin/monitoring/errors",
                params: params || undefined,
            }),
            providesTags: ["Auth"],
        }),
        getSystemErrorDetail: builder.query<SystemErrorItem, string>({
            query: id => `/super-admin/monitoring/errors/${id}`,
            providesTags: ["Auth"],
        }),
        updateSystemErrorStatus: builder.mutation<
            SystemErrorItem,
            { id: string; status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED" }
        >({
            query: ({ id, status }) => ({
                url: `/super-admin/monitoring/errors/${id}/status`,
                method: "PATCH",
                body: { status },
            }),
            invalidatesTags: ["Auth"],
        }),
        bulkResolveSystemErrors: builder.mutation<
            { resolvedCount: number },
            { ids?: string[]; severity?: string; source?: string }
        >({
            query: body => ({
                url: "/super-admin/monitoring/errors/bulk-resolve",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),
        getSystemFailedQueueJobs: builder.query<
            {
                enabled: boolean;
                jobs: Array<{
                    id: string;
                    queue: string;
                    name: string;
                    failedReason: string;
                    attemptsMade: number;
                    timestamp: number;
                    finishedOn: number | null;
                }>;
            },
            void
        >({
            query: () => "/super-admin/monitoring/queues",
            providesTags: ["Auth"],
        }),
        retrySystemFailedQueueJobs: builder.mutation<
            { retried: number },
            string
        >({
            query: queueName => ({
                url: `/super-admin/monitoring/queues/${queueName}/retry-failed`,
                method: "POST",
            }),
            invalidatesTags: ["Auth"],
        }),
        resetSuperAdminTenantTransactions: builder.mutation<
            {
                reset: boolean;
                tenantId: string;
                tenantName: string;
                branchId: string | null;
                branchName: string | null;
                counts: Record<string, number>;
            },
            {
                tenantId: string;
                branchId?: string;
                confirmTenantName: string;
                includeManualFinance?: boolean;
            }
        >({
            query: ({ tenantId, ...body }) => ({
                url: `/super-admin/tenants/${tenantId}/reset-transactions`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),
        resetSuperAdminBranchInventory: builder.mutation<
            {
                reset: boolean;
                tenantId: string;
                tenantName: string;
                branchId: string;
                branchName: string;
                resetStock: boolean;
                resetHistory: boolean;
                deletedLedger: number;
                deletedCounts: number;
                resetBalanceCount: number;
                previousStockValueEtb: string;
                stockValueEtb: string | null;
            },
            {
                tenantId: string;
                branchId: string;
                confirmTenantName: string;
                resetStock: boolean;
                resetHistory: boolean;
            }
        >({
            query: ({ tenantId, ...body }) => ({
                url: `/super-admin/tenants/${tenantId}/reset-inventory`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),
        askSuperAdminAi: builder.mutation<
            SuperAdminAiChatResponse,
            SuperAdminAiChatRequest
        >({
            query: body => ({
                url: "/super-admin/ai/chat",
                method: "POST",
                body,
            }),
        }),
    }),
});

export interface SuperAdminAiMessage {
    role: "user" | "assistant";
    content: string;
}

export interface SuperAdminAiChatRequest {
    message: string;
    history?: SuperAdminAiMessage[];
    tenantId?: string;
}

export interface SuperAdminAiChatResponse {
    reply: string;
    toolsUsed?: string[];
    toolRounds?: number;
}

export interface SystemMonitoringOverview {
    overallStatus: "HEALTHY" | "DEGRADED" | "CRITICAL";
    checkedAt: string;
    infrastructure: {
        postgres: {
            status: "UP" | "DOWN";
            latencyMs: number;
            error: string | null;
        };
        redis: {
            status: "UP" | "DOWN" | "DISABLED";
            latencyMs: number | null;
            error: string | null;
        };
        process: {
            uptimeSec: number;
            memoryRssMb: number;
            heapUsedMb: number;
            heapTotalMb: number;
            cpuLoad1m: number;
            cpuPct?: number;
            nodeVersion: string;
            dockerImage: string | null;
        };
        host?: {
            hostname: string;
            platform: string;
            cpuCount: number;
            cpuModel: string;
            cpuPct: number;
            memTotalMb: number;
            memUsedMb: number;
            memFreeMb: number;
            memPct: number;
            load1m: number;
        };
    };
    resourceHistory?: Array<{
        at: string;
        label: string;
        hostCpuPct: number;
        processCpuPct: number;
        hostMemPct: number;
        hostMemUsedMb: number;
        hostMemTotalMb: number;
        rssMb: number;
        heapUsedMb: number;
        heapTotalMb: number;
        opsSockets?: number;
        publicSockets?: number;
    }>;
    sockets?: {
        ops: {
            namespace: string;
            status: "UP" | "DOWN";
            feed: "UP" | "DOWN";
            connected: number;
            rooms: number;
            websocket: number;
            polling: number;
            roles: Record<string, number>;
            transports: Record<string, number>;
            clients?: Array<{
                id: string;
                roleCode: string;
                displayName?: string | null;
                branchName?: string | null;
                tenantId: string | null;
                branchId: string | null;
                stationId: string | null;
                transport: string;
                connectedAt: string | null;
            }>;
            acceptedCount: number;
            rejectedCount: number;
            disconnectCount: number;
            emitCount: number;
            lastEventAt: string | null;
            lastEventType: string | null;
            recentEvents: Array<{
                at: string;
                kind: string;
                detail: string;
            }>;
        };
        publicFeed: {
            namespace: string;
            status: "UP" | "DOWN";
            feed: "UP" | "DOWN";
            connected: number;
            websocket: number;
            polling: number;
            connectCount: number;
            disconnectCount: number;
            broadcastCount: number;
            lastEventAt: string | null;
            lastEventType: string | null;
            recentEvents: Array<{
                at: string;
                kind: string;
                detail: string;
            }>;
        };
    };
    queues: Array<{
        name: string;
        waiting: number;
        active: number;
        failed: number;
        delayed: number;
        completed: number;
    }>;
    sync: {
        pendingOutboxCount: number;
    };
    integrations: Array<{
        name: string;
        configured: boolean;
        status: "UP" | "DOWN" | "UNCHECKED" | "NOT_CONFIGURED";
        latencyMs: number | null;
        detail: string;
    }>;
    dataHealth: {
        staleOpenShifts: number;
        staleUnpaidTables: number;
        unverifiedTransfers: number;
    };
    errorsSummary: {
        open: number;
        critical: number;
        acknowledged: number;
        resolved: number;
    };
    trend: Array<{
        date: string;
        critical: number;
        error: number;
        warn: number;
    }>;
}

export interface SystemErrorItem {
    id: string;
    fingerprint: string;
    severity: "CRITICAL" | "ERROR" | "WARN";
    source: string;
    status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
    statusCode: number | null;
    method: string | null;
    path: string | null;
    errorCode: string | null;
    message: string;
    stackTrace: string | null;
    metadata: Record<string, unknown> | null;
    tenantId: string | null;
    tenantName?: string | null;
    branchId: string | null;
    branchName?: string | null;
    userId: string | null;
    userDisplayName?: string | null;
    userContact?: string | null;
    occurrenceCount: number;
    firstSeenAt: string;
    lastSeenAt: string;
    resolvedAt: string | null;
}

export interface SystemErrorListResponse {
    data: SystemErrorItem[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export const {
    useGetSuperAdminDashboardQuery,
    useGetSuperAdminTenantsQuery,
    useGetSuperAdminTenantOptionsQuery,
    useGetSuperAdminPlansQuery,
    useCreateSuperAdminPlanMutation,
    useUpdateSuperAdminPlanMutation,
    useDeleteSuperAdminPlanMutation,
    useGetSuperAdminTenantByIdQuery,
    useCreateSuperAdminTenantMutation,
    useUpdateSuperAdminTenantMutation,
    useDeleteSuperAdminTenantMutation,
    useResetSuperAdminTenantTransactionsMutation,
    useResetSuperAdminBranchInventoryMutation,
    useGetSuperAdminAuditQuery,
    useGetSuperAdminLiveOpsQuery,
    useGetSuperAdminStaffQuery,
    useCreateSuperAdminStaffMutation,
    useResetSuperAdminStaffPinMutation,
    useSuspendSuperAdminStaffMutation,
    useResetSuperAdminStaffPasswordMutation,
    useGetSuperAdminRolesQuery,
    useGetSuperAdminPermissionsQuery,
    useGetSuperAdminRolePermissionsQuery,
    useSetSuperAdminRolePermissionsMutation,
    useImpersonateSuperAdminSessionMutation,
    useGetSuperAdminTenantActivityQuery,
    useGetSuperAdminTransactionsQuery,
    useGetSuperAdminTenantDesktopLicenseQuery,
    useResetSuperAdminTenantDesktopLicenseMutation,
    useGetSuperAdminOfflineAccessQuery,
    useSetSuperAdminTenantOfflineAccessMutation,
    useGetSystemMonitoringOverviewQuery,
    useLazyGetSystemMonitoringOverviewQuery,
    useGetSystemErrorsQuery,
    useGetSystemErrorDetailQuery,
    useUpdateSystemErrorStatusMutation,
    useBulkResolveSystemErrorsMutation,
    useGetSystemFailedQueueJobsQuery,
    useRetrySystemFailedQueueJobsMutation,
    useAskSuperAdminAiMutation,
} = superAdminApi;
