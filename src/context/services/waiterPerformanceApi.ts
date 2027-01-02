import { api } from "./index";

export type WaiterPeriod = "day" | "week" | "month" | "custom";

export type WaiterShiftCoverage = {
    shiftDefinitionId: string;
    shiftName: string;
    startLocalTime: string;
    endLocalTime: string;
    tableCount: number;
};

export type WaiterPerformanceRow = {
    waiterMembershipId: string;
    waiterName: string;
    phone: string | null;
    active: boolean;
    clockedIn: boolean;
    clockInAt: string | null;
    clockOutAt: string | null;
    hoursWorked: number;
    sessionsCount: number;
    assignedShifts: WaiterShiftCoverage[];
    ordersCreatedCount: number;
    tablesServedCount: number;
    netAttributedSales: string;
    cashCollected: string;
    cashDropped: string;
    undroppedCash: string;
    verifiedTransferAmount: string;
};

export type WaiterPerformanceResponse = {
    period: WaiterPeriod;
    from: string;
    to: string;
    currencyCode: string;
    summary: {
        waiterCount: number;
        clockedInCount: number;
        totalHoursWorked: number;
        totalNetSales: string;
        totalCashCollected: string;
        totalUndroppedCash: string;
    };
    data: WaiterPerformanceRow[];
};

export type WaiterCoverageTable = {
    tableId: string;
    displayName: string;
    displayNumber?: string | null;
    locationName: string;
};

export type WaiterShiftCoverageDetail = WaiterShiftCoverage & {
    tables: WaiterCoverageTable[];
};

export type WaiterDetailKpis = {
    hoursWorked: number;
    sessionsCount: number;
    ordersCreatedCount: number;
    tablesServedCount: number;
    netAttributedSales: string;
    cashCollected: string;
    cashDropped: string;
    undroppedCash: string;
    verifiedTransferAmount: string;
    itemCount: number;
};

export type WaiterDetailResponse = {
    waiterMembershipId: string;
    waiterName: string;
    phone?: string | null;
    email?: string | null;
    active: boolean;
    clockedIn: boolean;
    clockInAt?: string | null;
    clockOutAt?: string | null;
    workingDays: string[];
    period: WaiterPeriod;
    from: string;
    to: string;
    currencyCode: string;
    kpis: WaiterDetailKpis;
    assignedShifts: WaiterShiftCoverageDetail[];
};

export type WaiterOrderHistoryParams = {
    membershipId: string;
    period?: WaiterPeriod;
    from?: string;
    to?: string;
    q?: string;
    page?: number;
    limit?: number;
};

export type WaiterOrderHistoryItem = {
    orderId: string;
    status: string;
    confirmedAt: string;
    businessDate: string;
    tableDisplayName: string;
    tableDisplayNumber?: string | null;
    tableId: string;
    itemCount: number;
    netSales: string;
    currencyCode: string;
    billId?: string | null;
    billNumber?: string | null;
    seatingKind?: "table" | "room" | "outside";
    tableSessionId?: string | null;
    roomSessionId?: string | null;
    outsideOrderId?: string | null;
    orderSales?: string | null;
};

export type WaiterSeatingDetail = {
    rowId: string;
    label: string;
    seatingKind: "table" | "room" | "outside";
    status: string;
    orderSales: string;
    bill: {
        billId: string;
        billNumber: string;
        status: string;
        total: string;
        amountPaid: string;
        generatedAt: string;
        lines: Array<{
            billLineId: string;
            itemName: string;
            quantity: number;
            lineTotal: string;
            chargeStatus: string;
        }>;
    } | null;
    orders: Array<{
        orderId: string;
        confirmedAt: string;
        items: Array<{
            orderItemId: string;
            itemName: string;
            quantity: number;
            state: string;
            lineTotal: string;
        }>;
    }>;
    payments: Array<{
        paymentId: string;
        method: string;
        status: string;
        amount: string;
        transferChannel: string | null;
        receiptImagePath: string | null;
    }>;
};

export type WaiterOrderHistoryResponse = {
    waiterMembershipId: string;
    period: string;
    from: string;
    to: string;
    data: WaiterOrderHistoryItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export const waiterPerformanceApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        waiterPerformance: builder.query<
            WaiterPerformanceResponse,
            { period?: WaiterPeriod; from?: string; to?: string } | void
        >({
            query: params => ({
                url: "/manager/waiters",
                method: "GET",
                params: {
                    period: params?.period ?? "day",
                    ...(params?.from ? { from: params.from } : {}),
                    ...(params?.to ? { to: params.to } : {}),
                },
            }),
            providesTags: ["Floor"],
        }),
        waiterDetail: builder.query<
            WaiterDetailResponse,
            {
                membershipId: string;
                period?: WaiterPeriod;
                from?: string;
                to?: string;
            }
        >({
            query: ({ membershipId, period = "day", from, to }) => ({
                url: `/manager/waiters/${membershipId}/detail`,
                method: "GET",
                params: {
                    period,
                    ...(from ? { from } : {}),
                    ...(to ? { to } : {}),
                },
            }),
            providesTags: (_result, _error, { membershipId }) => [
                { type: "Floor", id: `waiter-${membershipId}` },
                "Floor",
            ],
        }),
        waiterOrderHistory: builder.query<
            WaiterOrderHistoryResponse,
            WaiterOrderHistoryParams
        >({
            query: ({ membershipId, ...params }) => ({
                url: `/manager/waiters/${membershipId}/orders`,
                method: "GET",
                params: {
                    ...(params.period ? { period: params.period } : {}),
                    ...(params.from ? { from: params.from } : {}),
                    ...(params.to ? { to: params.to } : {}),
                    ...(params.q ? { q: params.q } : {}),
                    ...(params.page ? { page: params.page } : {}),
                    ...(params.limit ? { limit: params.limit } : {}),
                },
            }),
            providesTags: (_result, _error, { membershipId }) => [
                { type: "Floor", id: `waiter-${membershipId}-orders` },
                "Floor",
            ],
        }),
        waiterSeatingDetail: builder.query<
            WaiterSeatingDetail,
            { membershipId: string; rowId: string }
        >({
            query: ({ membershipId, rowId }) => ({
                url: `/manager/waiters/${membershipId}/orders/${rowId}`,
                method: "GET",
            }),
            providesTags: (_result, _error, { membershipId, rowId }) => [
                { type: "Floor", id: `waiter-${membershipId}-seat-${rowId}` },
                "Floor",
            ],
        }),
        waiterOwnHistory: builder.query<
            WaiterOrderHistoryResponse,
            { from?: string; to?: string; page?: number; limit?: number }
        >({
            query: params => ({
                url: "/waiter/history",
                method: "GET",
                params: {
                    ...(params.from ? { from: params.from } : {}),
                    ...(params.to ? { to: params.to } : {}),
                    ...(params.page ? { page: params.page } : {}),
                    ...(params.limit ? { limit: params.limit } : {}),
                },
            }),
            providesTags: ["Floor"],
        }),
        waiterOwnHistoryDetail: builder.query<WaiterSeatingDetail, string>({
            query: rowId => ({
                url: `/waiter/history/${rowId}`,
                method: "GET",
            }),
            providesTags: (_result, _error, rowId) => [
                { type: "Floor", id: `waiter-own-seat-${rowId}` },
                "Floor",
            ],
        }),
    }),
});

// Use endpoints.*.useQuery — more reliable after Fast Refresh than
// api.useXQuery aliases, which can be undefined until a full reload.
export const useWaiterPerformanceQuery =
    waiterPerformanceApi.endpoints.waiterPerformance.useQuery;
export const useWaiterDetailQuery =
    waiterPerformanceApi.endpoints.waiterDetail.useQuery;
export const useWaiterOrderHistoryQuery =
    waiterPerformanceApi.endpoints.waiterOrderHistory.useQuery;
export const useWaiterSeatingDetailQuery =
    waiterPerformanceApi.endpoints.waiterSeatingDetail.useQuery;
export const useWaiterOwnHistoryQuery =
    waiterPerformanceApi.endpoints.waiterOwnHistory.useQuery;
export const useWaiterOwnHistoryDetailQuery =
    waiterPerformanceApi.endpoints.waiterOwnHistoryDetail.useQuery;
