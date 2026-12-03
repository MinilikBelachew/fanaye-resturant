import type {
    CashDrop,
    WaiterCashSummary,
    CashCustodyOverviewResponse,
} from "@/domains/cash/domain/cashApi";
import { api } from "./index";

function idempotencyKey() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const cashApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        waiterCashSummary: builder.query<WaiterCashSummary, void>({
            query: () => ({
                url: "/waiter/cash-summary",
                method: "GET",
            }),
            providesTags: ["Cash"],
        }),
        waiterCashDrops: builder.query<
            {
                data: CashDrop[];
                meta?: {
                    total: number;
                    page: number;
                    limit: number;
                    totalPages: number;
                };
            },
            { page?: number; limit?: number } | void
        >({
            query: arg => ({
                url: "/waiter/cash-drops",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Cash"],
        }),
        initiateCashDrop: builder.mutation<CashDrop, { amount: string }>({
            query: body => ({
                url: "/cash-drops",
                method: "POST",
                body,
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: ["Cash"],
        }),
        cashierCashDrops: builder.query<
            {
                data: CashDrop[];
                meta?: {
                    total: number;
                    page: number;
                    limit: number;
                    totalPages: number;
                };
            },
            {
                status?: string;
                dateFilter?: string;
                page?: number;
                limit?: number;
            } | void
        >({
            query: arg => ({
                url: "/cashier/cash-drops",
                method: "GET",
                params: {
                    ...(arg?.status ? { status: arg.status } : {}),
                    ...(arg?.dateFilter ? { dateFilter: arg.dateFilter } : {}),
                    ...(arg?.page ? { page: arg.page } : {}),
                    ...(arg?.limit ? { limit: arg.limit } : {}),
                },
            }),
            providesTags: ["Cash"],
        }),
        receiveCashDrop: builder.mutation<
            {
                cashDropId: string;
                status: string;
                declaredAmount: string;
                countedAmount: string;
                acceptedCustodyAmount: string | null;
                variance: string | null;
                disputeId: string | null;
                version: number;
            },
            {
                cashDropId: string;
                countedAmount: string;
                expectedVersion: number;
            }
        >({
            query: ({ cashDropId, countedAmount, expectedVersion }) => ({
                url: `/cash-drops/${cashDropId}/receive`,
                method: "POST",
                body: { countedAmount, expectedVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: ["Cash"],
        }),
        resolveCashDropDispute: builder.mutation<
            CashDrop,
            {
                disputeId: string;
                resolution:
                    | "ACCEPT_COUNTED"
                    | "ACCEPT_DECLARED"
                    | "OTHER_APPROVED_AMOUNT";
                resolutionAmount?: string;
                resolutionNote?: string;
            }
        >({
            query: ({ disputeId, ...body }) => ({
                url: `/cash-drop-disputes/${disputeId}/resolve`,
                method: "POST",
                body,
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: ["Cash"],
        }),
        getCashCustodyOverview: builder.query<
            CashCustodyOverviewResponse,
            {
                branchId?: string;
                dateFilter?: string;
                fromDate?: string;
                toDate?: string;
            } | void
        >({
            query: arg => ({
                url: "/cash-custody/overview",
                method: "GET",
                params: {
                    ...(arg?.branchId ? { branchId: arg.branchId } : {}),
                    ...(arg?.dateFilter ? { dateFilter: arg.dateFilter } : {}),
                    ...(arg?.fromDate ? { fromDate: arg.fromDate } : {}),
                    ...(arg?.toDate ? { toDate: arg.toDate } : {}),
                },
            }),
            providesTags: ["Cash"],
        }),
    }),
});

export const {
    useWaiterCashSummaryQuery,
    useWaiterCashDropsQuery,
    useInitiateCashDropMutation,
    useCashierCashDropsQuery,
    useReceiveCashDropMutation,
    useResolveCashDropDisputeMutation,
    useGetCashCustodyOverviewQuery,
} = cashApi;
