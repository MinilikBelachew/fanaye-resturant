import type {
    Bill,
    BillAdjustmentDetailResponse,
    BillRequestCreated,
    CashierActiveBill,
    CashierBillRequest,
    CashierLiveTablesResponse,
    CashierPaymentDetail,
    CashierPaymentLogItem,
    OutsideOrderBillRequestCreated,
    OutsideOrderBillResponse,
    SessionBillResponse,
    SettledBillsHistoryResponse,
} from "@/domains/billing/domain/billingApi";
import { api } from "./index";

function idempotencyKey() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const billingApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        sessionBill: builder.query<SessionBillResponse, string>({
            query: tableSessionId => ({
                url: `/table-sessions/${tableSessionId}/bill`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [
                { type: "Bill", id },
                "Bill",
            ],
        }),
        getBill: builder.query<Bill, string>({
            query: billId => ({
                url: `/bills/${billId}`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [{ type: "Bill", id }],
        }),
        requestBill: builder.mutation<
            BillRequestCreated,
            { tableSessionId: string; expectedTableSessionVersion: number }
        >({
            query: ({ tableSessionId, expectedTableSessionVersion }) => ({
                url: `/table-sessions/${tableSessionId}/bill-requests`,
                method: "POST",
                body: { expectedTableSessionVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Floor",
                "Bill",
                { type: "Bill", id: arg.tableSessionId },
                { type: "Order", id: arg.tableSessionId },
            ],
        }),
        generateTableBill: builder.mutation<
            Bill,
            { tableSessionId: string; expectedTableSessionVersion: number }
        >({
            query: ({ tableSessionId, expectedTableSessionVersion }) => ({
                url: `/table-sessions/${tableSessionId}/generate-bill`,
                method: "POST",
                body: { expectedTableSessionVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Floor",
                "Bill",
                { type: "Bill", id: arg.tableSessionId },
                { type: "Order", id: arg.tableSessionId },
            ],
        }),
        cancelBillRequest: builder.mutation<
            BillRequestCreated,
            { billRequestId: string; tableSessionId: string }
        >({
            query: ({ billRequestId }) => ({
                url: `/bill-requests/${billRequestId}`,
                method: "DELETE",
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Floor",
                "Bill",
                { type: "Bill", id: arg.tableSessionId },
            ],
        }),
        cashierActiveBills: builder.query<
            {
                data: CashierActiveBill[];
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
                url: "/cashier/active-bills",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Bill"],
        }),
        cashierBillRequests: builder.query<
            { data: CashierBillRequest[] },
            void
        >({
            query: () => ({
                url: "/cashier/bill-requests",
                method: "GET",
            }),
            providesTags: ["Bill"],
        }),
        generateBill: builder.mutation<
            Bill,
            {
                billRequestId: string;
                expectedTableSessionVersion?: number;
                expectedRoomSessionVersion?: number;
                expectedOutsideOrderVersion?: number;
                tableSessionId?: string | null;
                roomSessionId?: string | null;
                outsideOrderId?: string | null;
            }
        >({
            query: ({
                billRequestId,
                expectedTableSessionVersion,
                expectedRoomSessionVersion,
                expectedOutsideOrderVersion,
            }) => ({
                url: `/bill-requests/${billRequestId}/generate`,
                method: "POST",
                body: {
                    ...(expectedTableSessionVersion != null
                        ? { expectedTableSessionVersion }
                        : {}),
                    ...(expectedRoomSessionVersion != null
                        ? { expectedRoomSessionVersion }
                        : {}),
                    ...(expectedOutsideOrderVersion != null
                        ? { expectedOutsideOrderVersion }
                        : {}),
                },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Floor",
                "Rooms",
                "OutsideOrders",
                "Bill",
                ...(arg.tableSessionId
                    ? [{ type: "Bill" as const, id: arg.tableSessionId }]
                    : []),
                ...(arg.roomSessionId
                    ? [{ type: "Bill" as const, id: arg.roomSessionId }]
                    : []),
                ...(arg.outsideOrderId
                    ? [{ type: "Bill" as const, id: arg.outsideOrderId }]
                    : []),
            ],
        }),
        roomSessionBill: builder.query<SessionBillResponse, string>({
            query: roomSessionId => ({
                url: `/room-sessions/${roomSessionId}/bill`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [
                { type: "Bill", id },
                "Bill",
            ],
        }),
        requestRoomBill: builder.mutation<
            BillRequestCreated,
            { roomSessionId: string; expectedRoomSessionVersion: number }
        >({
            query: ({ roomSessionId, expectedRoomSessionVersion }) => ({
                url: `/room-sessions/${roomSessionId}/bill-requests`,
                method: "POST",
                body: { expectedRoomSessionVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Rooms",
                "Bill",
                { type: "Bill", id: arg.roomSessionId },
                { type: "Order", id: arg.roomSessionId },
            ],
        }),
        closeRoomSession: builder.mutation<
            {
                data: {
                    roomSessionId: string;
                    status: string;
                    version: number;
                    roomNumber: string;
                };
            },
            string
        >({
            query: roomSessionId => ({
                url: `/room-sessions/${roomSessionId}/close`,
                method: "POST",
            }),
            invalidatesTags: (_result, _error, roomSessionId) => [
                "Rooms",
                "Bill",
                "DailyClose",
                { type: "Bill", id: roomSessionId },
                { type: "Order", id: roomSessionId },
            ],
        }),
        postRoomSessionToFolio: builder.mutation<
            {
                data: {
                    chargeId: string;
                    billId: string;
                    billNumber: string;
                    roomStayId: string;
                    roomNumber: string;
                    amountPosted: string;
                    roomSessionStatus: string;
                };
            },
            string
        >({
            query: roomSessionId => ({
                url: `/room-sessions/${roomSessionId}/post-to-room`,
                method: "POST",
            }),
            invalidatesTags: (_result, _error, roomSessionId) => [
                "Rooms",
                "Bill",
                "DailyClose",
                { type: "Bill", id: roomSessionId },
                { type: "Order", id: roomSessionId },
            ],
        }),
        postBillToRoomFolio: builder.mutation<
            {
                data: {
                    chargeId: string;
                    billId: string;
                    billNumber: string;
                    roomStayId: string;
                    roomNumber: string;
                    amountPosted: string;
                    roomSessionStatus: string;
                };
            },
            string
        >({
            query: billId => ({
                url: `/bills/${billId}/post-to-room`,
                method: "POST",
            }),
            invalidatesTags: ["Rooms", "Bill", "Order", "DailyClose"],
        }),
        outsideOrderBill: builder.query<OutsideOrderBillResponse, string>({
            query: outsideOrderId => ({
                url: `/outside-orders/${outsideOrderId}/bill`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [
                { type: "Bill", id },
                "Bill",
            ],
        }),
        requestOutsideOrderBill: builder.mutation<
            OutsideOrderBillRequestCreated,
            { outsideOrderId: string; expectedOutsideOrderVersion: number }
        >({
            query: ({ outsideOrderId, expectedOutsideOrderVersion }) => ({
                url: `/outside-orders/${outsideOrderId}/bill-requests`,
                method: "POST",
                body: { expectedOutsideOrderVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "OutsideOrders",
                "Station",
                "Bill",
                { type: "Bill", id: arg.outsideOrderId },
                { type: "Order", id: arg.outsideOrderId },
            ],
        }),
        generateOutsideOrderBill: builder.mutation<
            Bill,
            { outsideOrderId: string; expectedOutsideOrderVersion: number }
        >({
            query: ({ outsideOrderId, expectedOutsideOrderVersion }) => ({
                url: `/outside-orders/${outsideOrderId}/generate-bill`,
                method: "POST",
                body: { expectedOutsideOrderVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "OutsideOrders",
                "Station",
                "Bill",
                { type: "Bill", id: arg.outsideOrderId },
                { type: "Order", id: arg.outsideOrderId },
            ],
        }),
        payCash: builder.mutation<
            {
                payment: { paymentId: string; status: string };
                change: string;
                remainingAmount: string;
                bill: {
                    billId: string;
                    status: string;
                    amountPaid: string;
                    version: number;
                };
                tableSession?: { status: string; version: number };
                roomSession?: { status: string; version: number };
            },
            {
                billId: string;
                tableSessionId: string;
                amount: string;
                cashTendered: string;
                expectedBillVersion: number;
            }
        >({
            query: ({ billId, amount, cashTendered, expectedBillVersion }) => ({
                url: `/bills/${billId}/payments/cash`,
                method: "POST",
                body: { amount, cashTendered, expectedBillVersion },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Floor",
                "Bill",
                "Cash",
                "Credit",
                { type: "Bill", id: arg.tableSessionId },
            ],
        }),
        payTransfer: builder.mutation<
            {
                payment: { paymentId: string; status: string };
                tipAmount?: string;
                verifiedAmount?: string;
                remainingAmount: string;
                bill: {
                    billId: string;
                    status: string;
                    amountPaid: string;
                    version: number;
                };
                tableSession?: { status: string; version: number };
                roomSession?: { status: string; version: number };
            },
            {
                billId: string;
                tableSessionId: string;
                amount: string;
                expectedBillVersion: number;
                transferChannel: "TELEBIRR" | "BANK";
                fileId: string;
                reference?: string;
                bankProvider?: string;
                accountSuffix?: string;
                phoneNumber?: string;
                allowUnverifiedFallback?: boolean;
            }
        >({
            query: ({
                billId,
                amount,
                expectedBillVersion,
                transferChannel,
                fileId,
                reference,
                bankProvider,
                accountSuffix,
                phoneNumber,
                allowUnverifiedFallback,
            }) => ({
                url: `/bills/${billId}/payments/transfer`,
                method: "POST",
                body: {
                    amount,
                    expectedBillVersion,
                    transferChannel,
                    fileId,
                    ...(reference ? { reference } : {}),
                    ...(bankProvider ? { bankProvider } : {}),
                    ...(accountSuffix ? { accountSuffix } : {}),
                    ...(phoneNumber ? { phoneNumber } : {}),
                    ...(allowUnverifiedFallback
                        ? { allowUnverifiedFallback: true }
                        : {}),
                },
                headers: { "Idempotency-Key": idempotencyKey() },
            }),
            invalidatesTags: (_result, _error, arg) => [
                "Floor",
                "Bill",
                "Cash",
                "Credit",
                { type: "Bill", id: arg.tableSessionId },
            ],
        }),
        cashierPaymentStats: builder.query<
            import("@/domains/payments/application/cashierMoney").PaymentBucket[],
            { from: string; to: string }
        >({
            query: params => ({
                url: "/cashier/payment-stats",
                method: "GET",
                params,
            }),
            providesTags: ["Bill"],
        }),
        cashierPayments: builder.query<
            {
                data: CashierPaymentLogItem[];
                totalCollected?: string;
                totalCash?: string;
                totalTransfer?: string;
                totalExtraGap?: string;
                pagination?: {
                    page: number;
                    limit: number;
                    total: number;
                    totalPages: number;
                };
            },
            {
                from?: string;
                to?: string;
                page?: number;
                limit?: number;
                q?: string;
                after?: string;
                method?: string;
                sort?: string;
                dir?: string;
            } | void
        >({
            query: arg => ({
                url: "/cashier/payments",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Bill"],
        }),
        waiterPayments: builder.query<
            {
                data: CashierPaymentLogItem[];
                totalCollected?: string;
                totalCash?: string;
                totalTransfer?: string;
                totalExtraGap?: string;
                pagination?: {
                    page: number;
                    limit: number;
                    total: number;
                    totalPages: number;
                };
            },
            { from?: string; to?: string; page?: number; limit?: number } | void
        >({
            query: arg => ({
                url: "/waiter/payments",
                method: "GET",
                params: {
                    ...(arg?.from ? { from: arg.from } : {}),
                    ...(arg?.to ? { to: arg.to } : {}),
                    ...(arg?.page ? { page: arg.page } : {}),
                    ...(arg?.limit ? { limit: arg.limit } : {}),
                },
            }),
            providesTags: ["Bill"],
        }),
        cashierPaymentDetail: builder.query<CashierPaymentDetail, string>({
            query: paymentId => ({
                url: `/cashier/payments/${paymentId}`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [
                { type: "Bill", id },
                "Bill",
            ],
        }),
        setPaymentVerifiedAmount: builder.mutation<
            {
                data: {
                    paymentId: string;
                    verifiedAmount: string;
                    extraGap: string;
                };
            },
            { paymentId: string; verifiedAmount: number }
        >({
            query: ({ paymentId, verifiedAmount }) => ({
                url: `/cashier/payments/${paymentId}/verified-amount`,
                method: "PATCH",
                body: { verifiedAmount },
            }),
            invalidatesTags: ["Bill", "Reconciliation"],
        }),
        uploadReceipt: builder.mutation<
            { file: { id: string; path: string } },
            File
        >({
            query: file => {
                const body = new FormData();
                body.append("file", file);
                return {
                    url: "/files/upload",
                    method: "POST",
                    body,
                };
            },
        }),
        extractReceipt: builder.mutation<
            {
                reference: string | null;
                bankProvider: string | null;
                amount: string | null;
                confidence: number;
                source: string;
                rawHint?: string | null;
            },
            {
                file: File;
                transferChannel?: "TELEBIRR" | "BANK";
                bankProvider?: string;
            }
        >({
            query: ({ file, transferChannel, bankProvider }) => {
                const body = new FormData();
                body.append("file", file);
                const headers: Record<string, string> = {};
                if (transferChannel) {
                    headers["x-transfer-channel"] = transferChannel;
                }
                if (bankProvider) {
                    headers["x-bank-provider"] = bankProvider;
                }
                return {
                    url: "/payments/receipt-extract",
                    method: "POST",
                    body,
                    headers:
                        Object.keys(headers).length > 0 ? headers : undefined,
                };
            },
        }),
        sendBillToWaiter: builder.mutation<
            { success: boolean; message: string },
            string
        >({
            query: billId => ({
                url: `/bills/${billId}/send-to-waiter`,
                method: "POST",
            }),
        }),
        cashierLiveTables: builder.query<
            CashierLiveTablesResponse & {
                meta?: {
                    total: number;
                    page: number;
                    limit: number;
                    totalPages: number;
                };
            },
            {
                page?: number;
                limit?: number;
                q?: string;
                filter?: string;
            } | void
        >({
            query: arg => ({
                url: "/cashier/live-tables",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Bill", "Floor"],
        }),
        settledBillsHistory: builder.query<
            SettledBillsHistoryResponse,
            {
                from?: string;
                to?: string;
                tableId?: string;
                status?: string;
                q?: string;
                page?: number;
                limit?: number;
            } | void
        >({
            query: arg => ({
                url: "/bills/settled-history",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Bill", "Order", "Cash", "Audit"],
        }),
        billAdjustmentDetail: builder.query<
            BillAdjustmentDetailResponse,
            string
        >({
            query: billId => ({
                url: `/bills/${billId}/adjustment-detail`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [
                { type: "Bill", id },
                "Bill",
                "Order",
                "Audit",
            ],
        }),
        voidBillPayments: builder.mutation<
            {
                data: {
                    billId: string;
                    status: string;
                    refundedAmount: string;
                    affectedPaymentsCount: number;
                };
            },
            {
                billId: string;
                reason: string;
                refundMethod?: "CASH" | "TRANSFER";
            }
        >({
            query: ({ billId, reason, refundMethod }) => ({
                url: `/bills/${billId}/void-payments`,
                method: "POST",
                body: { reason, ...(refundMethod ? { refundMethod } : {}) },
            }),
            invalidatesTags: [
                "Approvals",
                "Floor",
                "Station",
                "Order",
                "Bill",
                "Inventory",
                "DailyClose",
                "Cash",
                "Reconciliation",
                "Audit",
                "Finance",
            ],
        }),
        correctPaymentChannel: builder.mutation<
            {
                data: {
                    paymentId: string;
                    billId: string;
                    billNumber: string;
                    method: string;
                    transferChannel: string | null;
                    bankProvider: string | null;
                    verifiedAmount: string | null;
                    extraGap: string;
                    receiptImagePath: string | null;
                };
            },
            {
                paymentId: string;
                method: "CASH" | "TRANSFER";
                bankProvider?: string;
                transferChannel?: "TELEBIRR" | "BANK";
                fileId?: string;
                reference?: string;
                verifiedAmount?: string;
                reason: string;
            }
        >({
            query: ({ paymentId, ...body }) => ({
                url: `/payments/${paymentId}/channel`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: [
                "Approvals",
                "Floor",
                "Station",
                "Order",
                "Bill",
                "Inventory",
                "DailyClose",
                "Cash",
                "Reconciliation",
                "Audit",
                "Finance",
            ],
        }),
    }),
});

export const {
    useSessionBillQuery,
    useRequestBillMutation,
    useGenerateTableBillMutation,
    useCancelBillRequestMutation,
    useCashierActiveBillsQuery,
    useLazyCashierActiveBillsQuery,
    useCashierBillRequestsQuery,
    useCashierLiveTablesQuery,
    useSettledBillsHistoryQuery,
    useBillAdjustmentDetailQuery,
    useVoidBillPaymentsMutation,
    useCorrectPaymentChannelMutation,
    useGenerateBillMutation,
    usePayCashMutation,
    usePayTransferMutation,
    useCashierPaymentStatsQuery,
    useCashierPaymentsQuery,
    useWaiterPaymentsQuery,
    useCashierPaymentDetailQuery,
    useSetPaymentVerifiedAmountMutation,
    useUploadReceiptMutation,
    useExtractReceiptMutation,
    useSendBillToWaiterMutation,
    useGetBillQuery,
    useLazyGetBillQuery,
    useRoomSessionBillQuery,
    useRequestRoomBillMutation,
    useCloseRoomSessionMutation,
    usePostRoomSessionToFolioMutation,
    usePostBillToRoomFolioMutation,
    useOutsideOrderBillQuery,
    useRequestOutsideOrderBillMutation,
    useGenerateOutsideOrderBillMutation,
} = billingApi;
