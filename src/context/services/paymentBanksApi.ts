import { api } from "./index";

export type PaymentBank = {
    id: string;
    key: string;
    label: string;
    transferChannelHint: "BANK" | "TELEBIRR" | string;
    verifierSupported: boolean;
    sortOrder: number;
    active: boolean;
};

export type EnabledPaymentBanks = {
    tenantId: string;
    branchId: string;
    source: "tenant" | "branch";
    enabledKeys: string[];
    banks: PaymentBank[];
};

export const paymentBanksApi = api.injectEndpoints({
    endpoints: build => ({
        listPaymentBankCatalog: build.query<{ data: PaymentBank[] }, void>({
            query: () => ({ url: "/payment-banks/catalog", method: "GET" }),
            providesTags: ["PaymentBanks"],
        }),
        listPaymentBankCatalogAdmin: build.query<{ data: PaymentBank[] }, void>(
            {
                query: () => ({
                    url: "/payment-banks/catalog/admin",
                    method: "GET",
                }),
                providesTags: ["PaymentBanks"],
            },
        ),
        getEnabledPaymentBanks: build.query<
            { data: EnabledPaymentBanks },
            { branchId?: string } | void
        >({
            query: arg => ({
                url: "/payment-banks/enabled",
                method: "GET",
                params: arg?.branchId ? { branchId: arg.branchId } : undefined,
            }),
            providesTags: ["PaymentBanks"],
        }),
        createPaymentBank: build.mutation<
            { data: PaymentBank },
            {
                key: string;
                label: string;
                transferChannelHint?: "BANK" | "TELEBIRR";
                verifierSupported?: boolean;
                sortOrder?: number;
                active?: boolean;
            }
        >({
            query: body => ({
                url: "/payment-banks/catalog",
                method: "POST",
                body,
            }),
            invalidatesTags: ["PaymentBanks"],
        }),
        updatePaymentBank: build.mutation<
            { data: PaymentBank },
            {
                id: string;
                label?: string;
                transferChannelHint?: "BANK" | "TELEBIRR";
                verifierSupported?: boolean;
                sortOrder?: number;
                active?: boolean;
            }
        >({
            query: ({ id, ...body }) => ({
                url: `/payment-banks/catalog/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["PaymentBanks"],
        }),
        setTenantPaymentBanks: build.mutation<
            { enabledPaymentBankKeys: string[] },
            { tenantId: string; enabledPaymentBankKeys: string[] }
        >({
            query: ({ tenantId, enabledPaymentBankKeys }) => ({
                url: `/payment-banks/tenants/${tenantId}`,
                method: "PATCH",
                body: { enabledPaymentBankKeys },
            }),
            invalidatesTags: ["PaymentBanks"],
        }),
        setBranchPaymentBanks: build.mutation<
            { data: EnabledPaymentBanks },
            { branchId: string; enabledPaymentBankKeys: string[] | null }
        >({
            query: ({ branchId, enabledPaymentBankKeys }) => ({
                url: `/payment-banks/branches/${branchId}`,
                method: "PATCH",
                body: { enabledPaymentBankKeys },
            }),
            invalidatesTags: ["PaymentBanks"],
        }),
    }),
});

export const {
    useListPaymentBankCatalogQuery,
    useListPaymentBankCatalogAdminQuery,
    useGetEnabledPaymentBanksQuery,
    useCreatePaymentBankMutation,
    useUpdatePaymentBankMutation,
    useSetTenantPaymentBanksMutation,
    useSetBranchPaymentBanksMutation,
} = paymentBanksApi;
