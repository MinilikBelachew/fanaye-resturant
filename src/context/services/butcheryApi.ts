import { api } from "./index";

export type ButcheryMenuItem = {
    id: string;
    name: string;
    amharicName?: string | null;
    price: number;
    currencyCode: string;
    categoryName?: string | null;
    preparationStationId?: string | null;
    stationName?: string | null;
    stationCode?: string | null;
    imagePath?: string | null;
    imageKey?: string | null;
};

export type ButcheryTakeawaySale = {
    id: string;
    saleNumber: string;
    items?: Array<{
        menuItemId: string;
        itemName: string;
        quantity: number;
        unitPrice: string;
        note: string | null;
    }> | null;
    menuItemId: string | null;
    itemName: string;
    quantity: number | null;
    unitPrice: number | null;
    weightKg: number | null;
    unitPricePerKg: number | null;
    totalAmount: number;
    currencyCode: string;
    paymentMethod: "CASH" | "TRANSFER";
    transferChannel?: string | null;
    transferReference?: string | null;
    receiptImageUrl?: string | null;
    note?: string | null;
    status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
    createdByMembershipId: string;
    createdByName: string;
    approvedByMembershipId?: string | null;
    approvedByName?: string | null;
    approvedAt?: string | null;
    rejectionReason?: string | null;
    createdAt: string;
};

export type ButcheryKitchenOrder = {
    orderId: string;
    confirmedAt: string;
    createdByName: string;
    tableSessionId: string | null;
    tableDisplayName: string | null;
    items: Array<{
        orderItemId: string;
        itemName: string;
        quantity: number;
        unitPrice: number;
        state: string;
        stationName: string;
        specialInstruction?: string | null;
        ticketNumber?: number | null;
        ticketIssuedAt?: string | null;
        ticketPrintedAt?: string | null;
        ticketSource?: string | null;
    }>;
};

export type UnclaimedMeatOrder = {
    orderId: string;
    shortCode: string;
    ticketNumbers?: number[];
    confirmedAt: string;
    createdByName: string;
    totalAmount: number;
    items: Array<{
        orderItemId: string;
        itemName: string;
        quantity: number;
        unitPrice: number;
        state: string;
        stationName: string;
        specialInstruction?: string | null;
        ticketNumber?: number | null;
        ticketIssuedAt?: string | null;
    }>;
};

export type TableMeatJob = {
    orderItemId: string;
    orderId: string;
    itemName: string;
    quantity: number;
    specialInstruction?: string | null;
    confirmedAt: string;
    version: number;
    tableDisplayName: string;
    waiterName: string;
    stationName: string;
    ticketNumber?: number | null;
    ticketIssuedAt?: string | null;
    ticketPrintedAt?: string | null;
    ticketSource?: string | null;
};

export type WaiterMeatTicket = {
    lines?: Array<{
        orderItemId: string;
        itemName: string;
        quantity: number;
        specialInstruction: string | null;
        state: string;
    }>;
    ticketNumber: number;
    issuedAt: string;
    printedAt?: string | null;
    source: string;
    orderItemId: string;
    orderId: string;
    itemName: string;
    quantity: number;
    state: string;
    confirmedAt: string;
    specialInstruction?: string | null;
    tableDisplayName: string;
    waiterName: string;
};

export type ButcheryCashHandover = {
    id: string;
    businessDate: string;
    amount: number;
    note: string | null;
    status: "PENDING" | "CONFIRMED" | string;
    handedOverByName: string | null;
    receivedByName: string | null;
    handedOverAt: string;
    confirmedAt: string | null;
};

export type ButcheryCashSummary = {
    enabled: boolean;
    range: {
        from: string;
        to: string;
        approvedCash: number;
        approvedTransfer: number;
        approvedCount: number;
        pendingCount: number;
        rejectedCount: number;
        transferByChannel: Array<{
            channel: string;
            count: number;
            total: number;
        }>;
    };
    drawer: {
        allTimeApprovedCash: number;
        confirmedHandoverTotal: number;
        pendingHandoverTotal: number;
        cashInDrawer: number;
    };
    handovers: ButcheryCashHandover[];
};

export const butcheryApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        getButcherySettings: builder.query<
            {
                branchId: string;
                butcheryEnabled: boolean;
                butcherTicketsEnabled?: boolean;
                butcheryCategoryId?: string | null;
                categories?: Array<{ id: string; name: string }>;
                approveOnlyMembershipIds?: string[];
                butchers?: Array<{
                    membershipId: string;
                    name: string;
                    email?: string | null;
                }>;
                canSell?: boolean;
                isApproveOnly?: boolean;
            },
            { branchId?: string } | void
        >({
            query: arg => ({
                url: "/butchery/settings",
                method: "GET",
                params:
                    arg && arg.branchId
                        ? { branchId: arg.branchId }
                        : undefined,
            }),
            providesTags: ["Butchery"],
        }),
        updateButcherySettings: builder.mutation<
            {
                branchId: string;
                butcheryEnabled: boolean;
                butcherTicketsEnabled?: boolean;
                butcheryCategoryId?: string | null;
                approveOnlyMembershipIds?: string[];
                butchers?: Array<{ membershipId: string; name: string }>;
            },
            {
                branchId?: string;
                butcheryEnabled?: boolean;
                butcherTicketsEnabled?: boolean;
                butcheryCategoryId?: string | null;
                approveOnlyMembershipIds?: string[];
            }
        >({
            query: body => ({
                url: "/butchery/settings",
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Butchery"],
        }),
        listButcheryMenuItems: builder.query<
            { data: ButcheryMenuItem[] },
            void
        >({
            query: () => ({ url: "/butchery/menu-items", method: "GET" }),
            providesTags: ["Butchery", "Menu"],
        }),
        listTakeawayMeatSales: builder.query<
            { data: ButcheryTakeawaySale[] },
            void
        >({
            query: () => ({ url: "/butchery/takeaway-sales", method: "GET" }),
            providesTags: ["Butchery"],
        }),
        createTakeawayMeatSale: builder.mutation<
            {
                data: {
                    id: string;
                    saleNumber: string;
                    status: string;
                    totalAmount: number;
                };
            },
            {
                items: Array<{
                    menuItemId: string;
                    quantity: number;
                    note?: string;
                }>;
                paymentMethod: "CASH" | "TRANSFER";
                transferChannel?: string;
                transferReference?: string;
                receiptImageUrl?: string;
                note?: string;
            }
        >({
            query: body => ({
                url: "/butchery/takeaway-sales",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Butchery"],
        }),
        approveTakeawayMeatSale: builder.mutation<
            { data: { id: string; status: string } },
            string
        >({
            query: id => ({
                url: `/butchery/takeaway-sales/${id}/approve`,
                method: "POST",
            }),
            invalidatesTags: ["Butchery"],
        }),
        rejectTakeawayMeatSale: builder.mutation<
            { data: { id: string; status: string } },
            { id: string; reason?: string }
        >({
            query: ({ id, reason }) => ({
                url: `/butchery/takeaway-sales/${id}/reject`,
                method: "POST",
                body: { reason },
            }),
            invalidatesTags: ["Butchery"],
        }),
        listButcheryKitchenOrders: builder.query<
            {
                data: ButcheryKitchenOrder[];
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
                url: "/butchery/kitchen-orders",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Butchery", "Order", "Station"],
        }),
        createButcheryKitchenOrder: builder.mutation<
            {
                data: {
                    orderId: string;
                    itemName: string;
                    totalAmount: number;
                    stationName: string;
                    tickets: Array<{
                        orderItemId: string;
                        ticketNumber: number;
                        issuedAt: string;
                    }>;
                };
            },
            {
                menuItemId?: string;
                quantity?: number;
                note?: string;
                items?: Array<{
                    menuItemId: string;
                    quantity: number;
                    note?: string;
                }>;
            }
        >({
            query: body => ({
                url: "/butchery/kitchen-orders",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Butchery", "Order", "Station"],
        }),
        listTableMeatJobs: builder.query<
            { data: TableMeatJob[]; butcherTicketsEnabled?: boolean },
            void
        >({
            query: () => ({
                url: "/butchery/table-meat-jobs",
                method: "GET",
            }),
            providesTags: ["Butchery", "Order", "Station"],
        }),
        listWaiterMeatTickets: builder.query<
            { data: WaiterMeatTicket[] },
            void
        >({
            query: () => ({
                url: "/butchery/meat-tickets",
                method: "GET",
            }),
            providesTags: ["Butchery", "Order"],
        }),
        issueTableMeatTicket: builder.mutation<
            {
                data: {
                    orderItemId: string;
                    ticketNumber: number;
                    issuedAt: string;
                    printedAt?: string | null;
                    source: string;
                    itemName: string;
                    tableDisplayName?: string | null;
                };
            },
            string
        >({
            query: orderItemId => ({
                url: `/butchery/table-meat-jobs/${orderItemId}/issue-ticket`,
                method: "POST",
            }),
            invalidatesTags: ["Butchery", "Order"],
        }),
        markTableMeatTicketPrinted: builder.mutation<
            {
                data: {
                    orderItemId: string;
                    ticketNumber: number;
                    issuedAt: string;
                    printedAt?: string | null;
                };
            },
            string
        >({
            query: orderItemId => ({
                url: `/butchery/table-meat-jobs/${orderItemId}/mark-ticket-printed`,
                method: "POST",
            }),
            invalidatesTags: ["Butchery", "Order"],
        }),
        markTableMeatReady: builder.mutation<
            { data: { orderItemId: string; state: string } },
            string
        >({
            query: orderItemId => ({
                url: `/butchery/table-meat-jobs/${orderItemId}/ready`,
                method: "POST",
            }),
            invalidatesTags: ["Butchery", "Order", "Station"],
        }),
        markTableMeatCantFulfill: builder.mutation<
            { data: { orderItemId: string; state: string } },
            { orderItemId: string; reason?: string }
        >({
            query: ({ orderItemId, reason }) => ({
                url: `/butchery/table-meat-jobs/${orderItemId}/cant-fulfill`,
                method: "POST",
                body: reason ? { reason } : {},
            }),
            invalidatesTags: ["Butchery", "Order", "Station"],
        }),
        listUnclaimedMeatOrders: builder.query<
            {
                data: UnclaimedMeatOrder[];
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
                url: "/butchery/unclaimed-orders",
                method: "GET",
                params: arg || undefined,
            }),
            providesTags: ["Butchery", "Order"],
        }),
        claimMeatOrderToTable: builder.mutation<
            {
                data: {
                    claimed: boolean;
                    orderId: string;
                    tableSessionId: string;
                    tableDisplayName: string;
                };
            },
            { orderId: string; tableSessionId: string }
        >({
            query: ({ orderId, tableSessionId }) => ({
                url: `/butchery/unclaimed-orders/${orderId}/claim`,
                method: "POST",
                body: { tableSessionId },
            }),
            invalidatesTags: (_res, _err, arg) => [
                "Butchery",
                "Floor",
                "Order",
                "Station",
                { type: "Order", id: arg.tableSessionId },
            ],
        }),
        getButcheryCashSummary: builder.query<
            { data: ButcheryCashSummary },
            { from?: string; to?: string } | void
        >({
            query: arg => ({
                url: "/butchery/cash-summary",
                method: "GET",
                params:
                    arg && (arg.from || arg.to)
                        ? { from: arg.from, to: arg.to }
                        : undefined,
            }),
            providesTags: ["Butchery"],
        }),
        createButcheryCashHandover: builder.mutation<
            { data: ButcheryCashHandover },
            { amount: number; note?: string }
        >({
            query: body => ({
                url: "/butchery/cash-handovers",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Butchery"],
        }),
        confirmButcheryCashHandover: builder.mutation<
            { data: ButcheryCashHandover },
            string
        >({
            query: id => ({
                url: `/butchery/cash-handovers/${id}/confirm`,
                method: "POST",
            }),
            invalidatesTags: ["Butchery"],
        }),
    }),
});

export const {
    useGetButcherySettingsQuery,
    useUpdateButcherySettingsMutation,
    useListButcheryMenuItemsQuery,
    useListTakeawayMeatSalesQuery,
    useCreateTakeawayMeatSaleMutation,
    useApproveTakeawayMeatSaleMutation,
    useRejectTakeawayMeatSaleMutation,
    useListButcheryKitchenOrdersQuery,
    useCreateButcheryKitchenOrderMutation,
    useListTableMeatJobsQuery,
    useListWaiterMeatTicketsQuery,
    useIssueTableMeatTicketMutation,
    useMarkTableMeatTicketPrintedMutation,
    useMarkTableMeatReadyMutation,
    useMarkTableMeatCantFulfillMutation,
    useListUnclaimedMeatOrdersQuery,
    useClaimMeatOrderToTableMutation,
    useGetButcheryCashSummaryQuery,
    useCreateButcheryCashHandoverMutation,
    useConfirmButcheryCashHandoverMutation,
} = butcheryApi;
