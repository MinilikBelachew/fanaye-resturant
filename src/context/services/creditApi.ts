import { api } from "./index";

export type CreditCustomer = {
    customerId: string;
    customerType: string;
    name: string;
    phone: string;
    tinNumber: string | null;
    creditLimit: string | null;
    status: string;
    createdAt: string;
};

export type CreditBillRow = {
    billId: string;
    billNumber: string;
    status: string;
    creditStatus: string;
    total: string;
    amountPaid: string;
    remaining: string;
    currencyCode: string;
    generatedAt: string;
    creditOpenedAt: string | null;
    version: number;
    tableSessionId: string | null;
    tableName: string | null;
    waiterName: string | null;
    customer: CreditCustomer | null;
};

export type CreditApprovalRow = {
    requestId: string;
    status: string;
    requestedAt: string;
    decidedAt: string | null;
    decisionReason: string | null;
    requestedByName: string;
    decidedByName: string | null;
    customer: CreditCustomer;
    bill: CreditBillRow;
};

export type CreditPage<T> = {
    data: T[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export const creditApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        creditCustomers: builder.query<
            CreditPage<CreditCustomer>,
            {
                q?: string;
                status?: string;
                page?: number;
                limit?: number;
            }
        >({
            query: params => ({
                url: "/credit/customers",
                method: "GET",
                params,
            }),
            providesTags: ["Credit"],
        }),
        createCreditCustomer: builder.mutation<
            CreditCustomer,
            {
                customerType: "PERSON" | "COMPANY";
                name: string;
                phone: string;
                tinNumber?: string;
                creditLimit?: number;
            }
        >({
            query: body => ({
                url: "/credit/customers",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Credit"],
        }),
        updateCreditCustomer: builder.mutation<
            CreditCustomer,
            {
                customerId: string;
                customerType?: "PERSON" | "COMPANY";
                name?: string;
                phone?: string;
                tinNumber?: string | null;
                creditLimit?: number | null;
                status?: "ACTIVE" | "BLOCKED";
            }
        >({
            query: ({ customerId, ...body }) => ({
                url: `/credit/customers/${customerId}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Credit"],
        }),
        creditBills: builder.query<
            CreditPage<CreditBillRow>,
            {
                q?: string;
                status?: string;
                page?: number;
                limit?: number;
            }
        >({
            query: params => ({
                url: "/credit/bills",
                method: "GET",
                params,
            }),
            providesTags: ["Credit"],
        }),
        creditApprovals: builder.query<
            CreditPage<CreditApprovalRow>,
            {
                q?: string;
                status?: string;
                page?: number;
                limit?: number;
            }
        >({
            query: params => ({
                url: "/credit/approvals",
                method: "GET",
                params,
            }),
            providesTags: ["Credit", "Approvals"],
        }),
        markBillCredit: builder.mutation<
            CreditBillRow,
            { billId: string; creditCustomerId?: string }
        >({
            query: ({ billId, creditCustomerId }) => ({
                url: `/credit/bills/${billId}/mark`,
                method: "POST",
                body: creditCustomerId ? { creditCustomerId } : {},
            }),
            invalidatesTags: ["Credit", "Bill", "Floor", "Approvals"],
        }),
        connectBillCredit: builder.mutation<
            CreditBillRow,
            { billId: string; creditCustomerId: string }
        >({
            query: ({ billId, creditCustomerId }) => ({
                url: `/credit/bills/${billId}/connect`,
                method: "POST",
                body: { creditCustomerId },
            }),
            invalidatesTags: ["Credit", "Bill", "Floor", "Approvals"],
        }),
        approveCreditRequest: builder.mutation<CreditBillRow, string>({
            query: requestId => ({
                url: `/credit/approvals/${requestId}/approve`,
                method: "POST",
            }),
            invalidatesTags: ["Credit", "Bill", "Floor", "Approvals"],
        }),
        rejectCreditRequest: builder.mutation<
            CreditBillRow,
            { requestId: string; reason?: string }
        >({
            query: ({ requestId, reason }) => ({
                url: `/credit/approvals/${requestId}/reject`,
                method: "POST",
                body: { reason },
            }),
            invalidatesTags: ["Credit", "Bill", "Floor", "Approvals"],
        }),
    }),
});

export const {
    useCreditCustomersQuery,
    useCreateCreditCustomerMutation,
    useUpdateCreditCustomerMutation,
    useCreditBillsQuery,
    useCreditApprovalsQuery,
    useMarkBillCreditMutation,
    useConnectBillCreditMutation,
    useApproveCreditRequestMutation,
    useRejectCreditRequestMutation,
} = creditApi;
