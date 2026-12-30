import { api } from "./index";

export interface ManagerKpi {
    dailyRevenueFormatted: string;
    dailyRevenueValue: number;
    dailyRevenueTrend: string;
    dailyRevenueTrendLabel: string;
    avgPrepTimeFormatted: string;
    avgPrepTimeMinutes: number;
    avgPrepTimeTrend: string;
    avgPrepTimeTrendLabel: string;
    activeTablesFormatted: string;
    activeTablesCount: number;
    totalTablesCount: number;
    floorCapacityPercentage: string;
    tinaVerifyMixPercentage: string;
    tinaVerifyMixValue: number;
    tinaVerifyTrend: string;
    tinaVerifyTrendLabel: string;
    collectionsFormatted: string;
    collectionsValue: number;
    collectionsTrend?: string;
    collectionsTrendLabel?: string;
    stationBacklogFormatted: string;
    stationBacklogCount: number;
    stationBacklogHint: string;
    pendingActionsFormatted: string;
    pendingBillRequests: number;
    pendingCashDrops: number;
    pendingCancellations?: number;
    pendingOrderChanges?: number;
    openProductionExceptions?: number;
    pendingActionsHint: string;
    billedFormatted: string;
    billedValue: number;
    collectionGapFormatted: string;
    collectionGapValue: number;
    avgCheckFormatted: string;
    avgCheckValue: number;
    coversFormatted: string;
    coversCount: number;
    ordersFormatted: string;
    ordersCount: number;
    cancelledItemsFormatted: string;
    cancelledItemsCount: number;
}

export interface RevenueVsCollectionsPoint {
    period: string;
    grossSales: number;
    netRevenue: number;
    collections: number;
}

export interface PaymentChannelBreakdownItem {
    id: string;
    name: string;
    sharePercentage: number;
    amountFormatted: string;
    amountValue: number;
    color: string;
}

export interface PrepDurationBucket {
    bucket: string;
    tickets: number;
    label: string;
}

export interface StationPrepPoint {
    station: string;
    avgMinutes: number;
    tickets: number;
}

export interface WeeklyCashMovementPoint {
    day: string;
    digitalInflow: number;
    cashDrop: number;
}

export interface PaymentMixPoint {
    period: string;
    cash: number;
    digital: number;
}

export interface TopSellingDish {
    name: string;
    category: string;
    revenue: number;
    orders: number;
    percent: number;
    image?: string;
}

export interface HourlySalesPoint {
    hour: string;
    billed: number;
    collected: number;
}

export interface StationThroughputPoint {
    station: string;
    queued: number;
    inPrep: number;
    ready: number;
    served: number;
    cancelled: number;
}

export interface OrderVolumePoint {
    period: string;
    orders: number;
    covers: number;
    avgCheck: number;
}

export interface WaiterPerformancePoint {
    name: string;
    covers: number;
    tables: number;
    revenue: number;
    revenueFormatted: string;
    avgCheck: number;
}

export interface LatePrepItemDetail {
    orderItemId: string;
    itemName: string;
    quantity: number;
    tableDisplayName: string;
    stationName: string;
    waiterName: string;
    elapsedMinutes: number;
    targetMinutes: number;
    overdueMinutes: number;
    specialInstruction?: string | null;
    modifiersSummary?: string | null;
    state: string;
    queuedAt: string;
}

export interface ReadyTooLongItemDetail {
    orderItemId: string;
    itemName: string;
    quantity: number;
    tableDisplayName: string;
    stationName: string;
    waiterName: string;
    readyMinutes: number;
    readyAt: string;
}

export interface PendingActionItemDetail {
    id: string;
    kind: string;
    title: string;
    description: string;
    tableDisplayName?: string | null;
    staffName?: string | null;
    amountFormatted?: string | null;
    createdAt: string;
}

export interface StaffOfflineItemDetail {
    staffMembershipId: string;
    staffName: string;
    role: string;
    shiftStartFormatted: string;
    minutesLate: number;
}

export interface LowStockItemDetail {
    ingredientId: string;
    ingredientName: string;
    onHandQty: number;
    parLevel: number;
    unit: string;
    isNegative?: boolean;
    locationName?: string | null;
}

export interface PendingStationTransferItemDetail {
    transferId: string;
    toLocationName: string;
    status: string;
    itemCount: number;
    sentAt: string;
}

export interface UnpaidBillItemDetail {
    billId: string;
    tableDisplayName: string;
    totalAmountFormatted: string;
    unpaidAmountFormatted: string;
    billedAt: string;
}

export interface StationBacklogTicketDetail {
    orderItemId: string;
    itemName: string;
    quantity: number;
    tableDisplayName: string;
    waiterName: string;
    state: string;
    waitMinutes: number;
}

export interface StationBacklogItemDetail {
    stationName: string;
    queuedCount: number;
    inPrepCount: number;
    oldestWaitMinutes: number;
    tickets?: StationBacklogTicketDetail[];
}

export interface ActNowInsight {
    readyTooLongCount: number;
    readyTooLongHint: string;
    readyTooLongItems?: ReadyTooLongItemDetail[];
    latePrepCount: number;
    latePrepHint: string;
    latePrepItems?: LatePrepItemDetail[];
    pendingActionItems?: PendingActionItemDetail[];
    staffOfflineCount: number;
    staffOfflineHint: string;
    staffOfflineItems?: StaffOfflineItemDetail[];
    lowStockCount: number;
    lowStockHint: string;
    lowStockItems?: LowStockItemDetail[];
    negativeStockCount?: number;
    pendingStationTransfersCount?: number;
    pendingStationTransfersHint?: string;
    pendingStationTransferItems?: PendingStationTransferItemDetail[];
    unpaidBillsCount: number;
    unpaidGapValue: number;
    unpaidGapFormatted: string;
    unpaidGapHint: string;
    unpaidBillItems?: UnpaidBillItemDetail[];
    stationBacklogItems?: StationBacklogItemDetail[];
}

export type ManagerDashboardPeriod =
    | "today"
    | "week"
    | "month"
    | "quarter"
    | "year"
    | "custom";

export interface ManagerDashboardData {
    kpis: ManagerKpi;
    actNow?: ActNowInsight;
    salesTrend: RevenueVsCollectionsPoint[];
    paymentChannels: PaymentChannelBreakdownItem[];
    prepBuckets: PrepDurationBucket[];
    stationPrepAvg?: StationPrepPoint[];
    weeklyCashMovement: WeeklyCashMovementPoint[];
    topDishes: TopSellingDish[];
    hourlySales: HourlySalesPoint[];
    stationThroughput: StationThroughputPoint[];
    orderVolumeTrend: OrderVolumePoint[];
    paymentMixTrend?: PaymentMixPoint[];
    waiterPerformance?: WaiterPerformancePoint[];
    businessDate: string;
    fromDate?: string;
    toDate?: string;
    period?: ManagerDashboardPeriod;
    periodLabel?: string;
    timezone?: string;
    branchName: string;
}

export interface ManagerDashboardResponse {
    data: ManagerDashboardData;
}

export type BranchRevenuePeriod = "month" | "quarter" | "year";

export interface BranchRevenuePoint {
    period: string;
    grossSales: number;
    netRevenue: number;
    collections: number;
}

export interface BranchRevenueData {
    branchName: string;
    period: BranchRevenuePeriod;
    periodLabel: string;
    fromDate: string;
    toDate: string;
    revenueFormatted: string;
    revenueValue: number;
    collectionsFormatted: string;
    collectionsValue: number;
    billedFormatted: string;
    billedValue: number;
    revenueTrend: string;
    revenueTrendLabel: string;
    coversCount: number;
    coversFormatted: string;
    ordersCount: number;
    ordersFormatted: string;
    avgCheckFormatted: string;
    series: BranchRevenuePoint[];
}

export interface BranchRevenueResponse {
    data: BranchRevenueData;
}

export interface DashboardExportQuery {
    businessDate?: string;
    period?: ManagerDashboardPeriod;
    fromDate?: string;
    toDate?: string;
    scope?: "branch" | "all";
    branchId?: string;
    waiterId?: string;
    source?: string;
    status?: string;
}

export interface DashboardExportOrderRow {
    id: string;
    branchId: string;
    branchName: string;
    businessDate: string;
    confirmedAt: string;
    waiterId: string | null;
    waiterName: string;
    source: "DINE_IN" | "CALL_PICKUP" | "ROOM" | "OUTSIDE";
    sourceLabel: string;
    billId: string | null;
    billNumber: string | null;
    billStatus: "PAID" | "PARTIAL" | "UNPAID" | "OPEN" | "CANCELLED";
    paymentMethods: string[];
    activeItemsCount: number;
    cancelledItemsCount: number;
    itemsSummary: string;
    grossAmount: number;
    cancelledAmount: number;
    netAmount: number;
    billTotalAmount: number;
    billPaidAmount: number;
}

export interface DashboardExportWaiterRow {
    waiterId: string;
    waiterName: string;
    ordersCount: number;
    itemsCount: number;
    grossSales: number;
    cancelledAmount: number;
    netSales: number;
    cashCollected: number;
    cashDropped: number;
    undroppedCash: number;
}

export interface DashboardExportDailyRow {
    date: string;
    ordersCount: number;
    itemsCount: number;
    grossSales: number;
    cancelledAmount: number;
    netSales: number;
    collections: number;
}

export interface DashboardExportBranchRow {
    branchId: string;
    branchName: string;
    ordersCount: number;
    billedRevenue: number;
    collections: number;
    cancelledAmount: number;
    materialCost: number;
    payrollCost: number;
    manualExpenses: number;
    netProfit: number;
    netMarginPct: number;
}

export interface DashboardExportData {
    restaurantName: string;
    logoUrl?: string | null;
    currencyCode: string;
    scope: "branch" | "all";
    branchName: string;
    period: ManagerDashboardPeriod;
    periodLabel: string;
    fromDate: string;
    toDate: string;
    generatedAt: string;
    preparedBy: string;
    kpis: {
        billedRevenue: number;
        otherIncome: number;
        totalIncome: number;
        collections: number;
        cashCollected: number;
        transferCollected: number;
        collectionGap: number;
        cancelledAmount: number;
        ordersCount: number;
        coversCount: number;
        avgCheck: number;
        avgPrepMinutes: number;
        activeTablesFormatted: string;
        pendingActionsCount: number;
        stationBacklogCount: number;
    };
    finance: {
        cogsCost: number;
        wasteCost: number;
        materialCost: number;
        foodCostPct: number;
        payrollCost: number;
        payrollRunsCount: number;
        manualExpenses: number;
        grossProfit: number;
        grossMarginPct: number;
        primeCost: number;
        netProfit: number;
        netMarginPct: number;
        purchasesCost: number;
        stockOnHandValue: number;
        lowStockCount: number;
        expensesByCategory: Array<{
            name: string;
            amount: number;
            sharePct: number;
        }>;
    };
    channels: Array<{
        name: string;
        amount: number;
        sharePct: number;
    }>;
    branchBreakdown: DashboardExportBranchRow[];
    topDishes: TopSellingDish[];
    stationThroughput: StationThroughputPoint[];
    waiterSummary: DashboardExportWaiterRow[];
    dailyBreakdown: DashboardExportDailyRow[];
    orders: DashboardExportOrderRow[];
    ordersSummary: {
        ordersCount: number;
        totalItemsCount: number;
        totalCancelledCount: number;
        grossAmount: number;
        cancelledAmount: number;
        netAmount: number;
        distinctBillTotal: number;
        distinctBillPaid: number;
        distinctUnpaidGap: number;
    };
    totalMatchingOrders: number;
    ordersTruncated: boolean;
    filterOptions: {
        branches: Array<{ id: string; name: string }>;
        waiters: Array<{ id: string; name: string }>;
    };
}

export interface DashboardExportResponse {
    data: DashboardExportData;
}

export const managerDashboardApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        getManagerDashboard: builder.query<
            ManagerDashboardResponse,
            {
                businessDate?: string;
                period?: ManagerDashboardPeriod;
                fromDate?: string;
                toDate?: string;
                /** Owner: `all` totals every active branch */
                scope?: "branch" | "all";
            } | void
        >({
            query: params => ({
                url: "/manager/dashboard",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: [
                "Order",
                "Bill",
                "DailyClose",
                "Floor",
                "Station",
                "Cash",
            ],
        }),
        getBranchRevenue: builder.query<
            BranchRevenueResponse,
            { period?: BranchRevenuePeriod } | void
        >({
            query: params => ({
                url: "/manager/dashboard/branch-revenue",
                method: "GET",
                params: {
                    period: params?.period ?? "month",
                },
            }),
            providesTags: ["Order", "Bill", "Cash", "DailyClose"],
        }),
        exportDashboardReport: builder.query<
            DashboardExportResponse,
            DashboardExportQuery | void
        >({
            query: params => ({
                url: "/manager/dashboard/export",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Order", "Bill", "DailyClose", "Cash"],
        }),
    }),
});

export const {
    useGetManagerDashboardQuery,
    useGetBranchRevenueQuery,
    useExportDashboardReportQuery,
} = managerDashboardApi;
