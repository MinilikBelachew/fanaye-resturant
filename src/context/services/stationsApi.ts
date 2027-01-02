import type {
    StationQueueResponse,
    StationTicket,
} from "@/domains/fulfillment/domain/stationTicket";
import type { PreparationStation } from "@/domains/fulfillment/domain/station";
import { api } from "./index";

export type BranchChefItem = {
    membershipId: string;
    displayName: string;
    specialty: string | null;
    workingDays: string[];
    avatarUrl: string | null;
    activeItemCount: number;
};

export type ChefReportDish = {
    itemName: string;
    stationName: string;
    totalQuantity: number;
    ticketCount: number;
    completedCount: number;
    avgPrepMinutes: number | null;
    delayedCount: number;
};

export type ChefReportChef = {
    chefMembershipId: string;
    chefName: string;
    specialty: string | null;
    totalQuantity: number;
    ticketCount: number;
    completedCount: number;
    avgPrepMinutes: number | null;
    delayedCount: number;
    dishes: ChefReportDish[];
};

export type ChefReportResponse = {
    fromDate: string;
    toDate: string;
    totalItems: number;
    chefs: ChefReportChef[];
};

export const stationsApi = api.injectEndpoints({
    endpoints: builder => ({
        getStations: builder.query<PreparationStation[], void>({
            query: () => ({
                url: "/stations",
                method: "GET",
            }),
            providesTags: ["Station"],
        }),
        getChefSettings: builder.query<
            {
                branchId: string;
                chefAssignmentEnabled: boolean;
                stationInventoryEnabled?: boolean;
                blockOrdersOnZeroStock?: boolean;
                allowMultipleSessionsPerTable?: boolean;
                waiterCanGenerateBill?: boolean;
                dispatcherCanGenerateBill?: boolean;
                customerCreditEnabled?: boolean;
                waiterFloorMode?: "SHIFT" | "ROSTER";
                businessDayCutoffHour?: number;
                kitchenOrderSoundEnabled?: boolean;
                kitchenOrderSoundPreset?: string;
                kitchenOrderVoiceAnnounceEnabled?: boolean;
                waiterDetailHistoryEnabled?: boolean;
                cashierMayDecideBillCancellations?: boolean;
                cashierMayAssignTables?: boolean;
                cashierMayFinance?: boolean;
                cashierMayInventory?: boolean;
                cashierMayMenu?: boolean;
                cashierMayReports?: boolean;
                cashierMayPayroll?: boolean;
                cashierMaySettings?: boolean;
                cashierMayStaffHr?: boolean;
                cashierMayScheduling?: boolean;
                cashierMayStations?: boolean;
                cashierMayReservations?: boolean;
                cashierMayPromotions?: boolean;
                cashierMayAudit?: boolean;
                cashierMayMultiBranch?: boolean;
                supervisorMayAssignTables?: boolean;
                supervisorMayManageFloor?: boolean;
                supervisorMayFinance?: boolean;
                supervisorMayInventory?: boolean;
                supervisorMayMenu?: boolean;
                supervisorMayReports?: boolean;
                supervisorMayPayroll?: boolean;
                supervisorMaySettings?: boolean;
                supervisorMayStaffHr?: boolean;
                supervisorMayScheduling?: boolean;
                supervisorMayStations?: boolean;
                supervisorMayApprovals?: boolean;
                supervisorMayReservations?: boolean;
                supervisorMayPromotions?: boolean;
                supervisorMayAudit?: boolean;
                supervisorMayMultiBranch?: boolean;
                fnbMayViewInventoryCost?: boolean;
                storekeeperMayViewInventoryCost?: boolean;
            },
            { branchId?: string } | void
        >({
            query: params => ({
                url: "/stations/chef-settings",
                method: "GET",
                params: params ?? undefined,
            }),
            providesTags: ["Station"],
        }),
        updateChefSettings: builder.mutation<
            {
                branchId: string;
                chefAssignmentEnabled: boolean;
                stationInventoryEnabled?: boolean;
                blockOrdersOnZeroStock?: boolean;
                allowMultipleSessionsPerTable?: boolean;
                waiterCanGenerateBill?: boolean;
                dispatcherCanGenerateBill?: boolean;
                customerCreditEnabled?: boolean;
                waiterFloorMode?: "SHIFT" | "ROSTER";
                businessDayCutoffHour?: number;
                kitchenOrderSoundEnabled?: boolean;
                kitchenOrderSoundPreset?: string;
                kitchenOrderVoiceAnnounceEnabled?: boolean;
                waiterDetailHistoryEnabled?: boolean;
                [grantKey: string]: string | boolean | number | undefined;
            },
            {
                branchId?: string;
                chefAssignmentEnabled?: boolean;
                stationInventoryEnabled?: boolean;
                blockOrdersOnZeroStock?: boolean;
                allowMultipleSessionsPerTable?: boolean;
                waiterCanGenerateBill?: boolean;
                dispatcherCanGenerateBill?: boolean;
                customerCreditEnabled?: boolean;
                waiterFloorMode?: "SHIFT" | "ROSTER";
                businessDayCutoffHour?: number;
                kitchenOrderSoundEnabled?: boolean;
                kitchenOrderSoundPreset?: string;
                kitchenOrderVoiceAnnounceEnabled?: boolean;
                waiterDetailHistoryEnabled?: boolean;
                [grantKey: string]: string | boolean | number | undefined;
            }
        >({
            query: body => ({
                url: "/stations/chef-settings",
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Station", "Auth"],
        }),
        listBranchChefs: builder.query<
            BranchChefItem[],
            { branchId?: string } | void
        >({
            query: params => ({
                url: "/stations/chefs",
                method: "GET",
                params: params ?? undefined,
            }),
            providesTags: ["Station"],
        }),
        assignChefToItem: builder.mutation<
            StationTicket,
            { orderItemId: string; chefMembershipId: string | null }
        >({
            query: ({ orderItemId, chefMembershipId }) => ({
                url: `/order-items/${orderItemId}/assign-chef`,
                method: "POST",
                body: { chefMembershipId },
            }),
            invalidatesTags: ["Station"],
        }),
        getChefReport: builder.query<
            ChefReportResponse,
            {
                fromDate?: string;
                toDate?: string;
                chefId?: string;
                stationId?: string;
            } | void
        >({
            query: params => ({
                url: "/stations/chef-report",
                method: "GET",
                params: params ?? undefined,
            }),
            providesTags: ["Station"],
        }),
        createStation: builder.mutation<
            PreparationStation,
            {
                name: string;
                code?: string;
                description?: string;
                status?: string;
                workflowMode?: string;
                directOrderEnabled?: boolean;
                defaultDelayThresholdMinutes?: number;
                avgPrepMin?: number;
                color?: string;
                category?: string;
                sortOrder?: number;
            }
        >({
            query: body => ({
                url: "/stations",
                method: "POST",
                body: {
                    name: body.name,
                    code: body.code,
                    status: body.status ?? "ACTIVE",
                    workflowMode: body.workflowMode ?? "FULL_PREP",
                    directOrderEnabled: body.directOrderEnabled ?? false,
                    defaultDelayThresholdMinutes:
                        body.defaultDelayThresholdMinutes ??
                        body.avgPrepMin ??
                        10,
                    sortOrder: body.sortOrder ?? 0,
                },
            }),
            invalidatesTags: ["Station", "Menu", "Order"],
        }),
        updateStation: builder.mutation<
            PreparationStation,
            {
                id: string;
                name?: string;
                code?: string;
                description?: string;
                status?: string;
                enabled?: boolean;
                workflowMode?: string;
                directOrderEnabled?: boolean;
                defaultDelayThresholdMinutes?: number;
                avgPrepMin?: number;
                color?: string;
                category?: string;
                sortOrder?: number;
            }
        >({
            query: ({ id, enabled, ...body }) => ({
                url: `/stations/${id}`,
                method: "PATCH",
                body: {
                    ...body,
                    ...(enabled !== undefined
                        ? { status: enabled ? "ACTIVE" : "DISABLED" }
                        : {}),
                    ...(body.avgPrepMin !== undefined
                        ? { defaultDelayThresholdMinutes: body.avgPrepMin }
                        : {}),
                },
            }),
            invalidatesTags: ["Station", "Menu", "Order", "Auth"],
        }),
        deleteStation: builder.mutation<
            { success: boolean; message: string },
            string
        >({
            query: id => ({
                url: `/stations/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Station", "Menu", "Order"],
        }),
        stationDetail: builder.query<StationDetailResponse, string>({
            query: stationId => ({
                url: `/stations/${stationId}/detail`,
                method: "GET",
            }),
            providesTags: (_result, _error, stationId) => [
                { type: "Station", id: `${stationId}-detail` },
                "Station",
            ],
        }),
        stationHistory: builder.query<
            StationHistoryResponse,
            StationHistoryParams
        >({
            query: ({ stationId, ...params }) => ({
                url: `/stations/${stationId}/history`,
                method: "GET",
                params: {
                    ...(params.q ? { q: params.q } : {}),
                    ...(params.state ? { state: params.state } : {}),
                    ...(params.period ? { period: params.period } : {}),
                    ...(params.fromDate ? { fromDate: params.fromDate } : {}),
                    ...(params.toDate ? { toDate: params.toDate } : {}),
                    ...(params.page ? { page: params.page } : {}),
                    ...(params.limit ? { limit: params.limit } : {}),
                },
            }),
            providesTags: (_result, _error, { stationId }) => [
                { type: "Station", id: `${stationId}-history` },
                "Station",
            ],
        }),
        stationQueue: builder.query<StationQueueResponse, string>({
            query: stationId => ({
                url: `/stations/${stationId}/queue`,
                method: "GET",
            }),
            providesTags: (_result, _error, stationId) => [
                { type: "Station", id: stationId },
                "Station",
            ],
        }),
        stationOrderItem: builder.query<StationTicket, string>({
            query: id => ({
                url: `/order-items/${id}`,
                method: "GET",
            }),
            providesTags: (_result, _error, id) => [{ type: "Station", id }],
        }),
        acknowledgeOrderItem: builder.mutation<
            StationTicket,
            { orderItemId: string; expectedVersion: number }
        >({
            query: ({ orderItemId, expectedVersion }) => ({
                url: `/order-items/${orderItemId}/acknowledge`,
                method: "POST",
                body: { expectedVersion },
            }),
            invalidatesTags: ["Station", "Floor", "Order"],
        }),
        startPreparation: builder.mutation<
            StationTicket,
            { orderItemId: string; expectedVersion: number }
        >({
            query: ({ orderItemId, expectedVersion }) => ({
                url: `/order-items/${orderItemId}/start-preparation`,
                method: "POST",
                body: { expectedVersion },
            }),
            invalidatesTags: ["Station", "Floor", "Order"],
        }),
        markItemReady: builder.mutation<
            StationTicket,
            { orderItemId: string; expectedVersion: number }
        >({
            query: ({ orderItemId, expectedVersion }) => ({
                url: `/order-items/${orderItemId}/ready`,
                method: "POST",
                body: { expectedVersion },
            }),
            invalidatesTags: ["Station", "Floor", "Order"],
        }),
        reportCannotPrepare: builder.mutation<
            StationTicket,
            {
                orderItemId: string;
                expectedVersion: number;
                reasonDetail?: string;
                markSoldOut?: boolean;
            }
        >({
            query: ({
                orderItemId,
                expectedVersion,
                reasonDetail,
                markSoldOut,
            }) => ({
                url: `/order-items/${orderItemId}/production-exceptions`,
                method: "POST",
                body: { expectedVersion, reasonDetail, markSoldOut },
            }),
            invalidatesTags: ["Station", "Floor", "Order", "Menu"],
        }),
        revertCannotPrepare: builder.mutation<
            StationTicket,
            { orderItemId: string; expectedVersion: number }
        >({
            query: ({ orderItemId, expectedVersion }) => ({
                url: `/order-items/${orderItemId}/revert-cannot-prepare`,
                method: "POST",
                body: { expectedVersion },
            }),
            invalidatesTags: ["Station", "Floor", "Order", "Menu"],
        }),
        stationMenu: builder.query<StationMenuResponse, string>({
            query: stationId => ({
                url: `/stations/${stationId}/menu`,
                method: "GET",
            }),
            providesTags: (_result, _error, stationId) => [
                { type: "Station", id: `${stationId}-menu` },
                "Menu",
            ],
        }),
        markStationItemSoldOut: builder.mutation<
            StationMenuItem,
            { stationId: string; menuItemId: string; reason?: string }
        >({
            query: ({ stationId, menuItemId, reason }) => ({
                url: `/stations/${stationId}/menu/${menuItemId}/sold-out`,
                method: "POST",
                body: reason ? { reason } : {},
            }),
            invalidatesTags: ["Station", "Menu", "Order"],
        }),
        clearStationItemSoldOut: builder.mutation<
            StationMenuItem,
            { stationId: string; menuItemId: string }
        >({
            query: ({ stationId, menuItemId }) => ({
                url: `/stations/${stationId}/menu/${menuItemId}/sold-out`,
                method: "DELETE",
            }),
            invalidatesTags: ["Station", "Menu", "Order"],
        }),
        setStationItemLimit: builder.mutation<
            StationMenuItem,
            {
                stationId: string;
                menuItemId: string;
                remainingQty: number;
                reason?: string;
            }
        >({
            query: ({ stationId, menuItemId, remainingQty, reason }) => ({
                url: `/stations/${stationId}/menu/${menuItemId}/limit`,
                method: "PUT",
                body: { remainingQty, reason },
            }),
            invalidatesTags: ["Station", "Menu", "Order"],
        }),
        clearStationItemLimit: builder.mutation<
            StationMenuItem,
            { stationId: string; menuItemId: string }
        >({
            query: ({ stationId, menuItemId }) => ({
                url: `/stations/${stationId}/menu/${menuItemId}/limit`,
                method: "DELETE",
            }),
            invalidatesTags: ["Station", "Menu", "Order"],
        }),
        getStationDirectContext: builder.query<
            StationDirectContextResponse,
            string
        >({
            query: stationId => ({
                url: `/stations/${stationId}/direct-context`,
                method: "GET",
            }),
            providesTags: ["Station", "Bill", "Cash", "Order", "Menu"],
        }),
        createStationDirectOrder: builder.mutation<
            CreateStationDirectOrderResponse,
            {
                stationId: string;
                outsideOrderId?: string;
                customerLabel?: string;
                customerName?: string;
                assignedWaiterMembershipId?: string;
                sendToPrepQueue?: boolean;
                items: Array<{
                    menuItemId: string;
                    quantity: number;
                    modifierOptionIds?: string[];
                    specialInstruction?: string;
                }>;
            }
        >({
            query: ({ stationId, ...body }) => ({
                url: `/stations/${stationId}/direct-orders`,
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "Station",
                "Order",
                "Inventory",
                "OutsideOrders",
                "Menu",
            ],
        }),
        ensureStationDirectOrderBill: builder.mutation<
            import("@/domains/billing/domain/billingApi").Bill,
            { stationId: string; outsideOrderId: string }
        >({
            query: ({ stationId, outsideOrderId }) => ({
                url: `/stations/${stationId}/direct-orders/${outsideOrderId}/bill`,
                method: "POST",
            }),
            invalidatesTags: ["Station", "Bill", "OutsideOrders"],
        }),
        assignStationDirectOrderWaiter: builder.mutation<
            {
                outsideOrderId: string;
                version: number;
                assignedWaiter: { membershipId: string; displayName: string };
            },
            {
                stationId: string;
                outsideOrderId: string;
                waiterMembershipId: string;
            }
        >({
            query: ({ stationId, outsideOrderId, waiterMembershipId }) => ({
                url: `/stations/${stationId}/direct-orders/${outsideOrderId}/assign-waiter`,
                method: "POST",
                body: { waiterMembershipId },
            }),
            invalidatesTags: ["Station", "OutsideOrders", "Bill"],
        }),
    }),
});

export type StationDirectModifierOption = {
    id: string;
    name: string;
    priceDelta: string;
    currencyCode: string;
};

export type StationDirectModifierGroup = {
    id: string;
    name: string;
    required: boolean;
    minSelections: number;
    maxSelections: number;
    options: StationDirectModifierOption[];
};

export type StationDirectMenuItem = {
    id: string;
    name: string;
    description: string | null;
    price: string;
    currencyCode: string;
    soldOut: boolean;
    remainingQty: number | null;
    categoryName: string | null;
    imageUrl: string | null;
    modifierGroups: StationDirectModifierGroup[];
};

export type StationDirectWaiter = {
    membershipId: string;
    shiftSessionId: string;
    displayName: string;
    roleCode: string;
};

export type StationDirectOrderRow = {
    id: string;
    destinationName: string;
    customerName: string | null;
    status: string;
    openedAt: string;
    closedAt: string | null;
    version: number;
    isSelfOwned: boolean;
    assignedOwner: {
        membershipId: string;
        displayName: string;
    };
    estimatedTotal: string;
    items: Array<{
        id: string;
        itemName: string;
        quantity: number;
        unitPrice: string;
        lineTotal: string;
        state: string;
        specialInstruction: string | null;
        modifiers: string[];
    }>;
    billRequest: {
        billRequestId: string;
        status: string;
        requestedAt: string;
    } | null;
    bill:
        | (import("@/domains/billing/domain/billingApi").Bill & {
              payments?: Array<{
                  paymentId: string;
                  method: string;
                  status: string;
                  amount: string;
                  hasReceipt: boolean;
                  collectedAt: string | null;
              }>;
          })
        | null;
};

export type StationDirectContextResponse = {
    station: {
        id: string;
        name: string;
        code: string | null;
        workflowMode: string;
        directOrderEnabled: boolean;
    };
    callerMembershipId: string | null;
    callerShiftSessionId: string | null;
    items: StationDirectMenuItem[];
    waiters: StationDirectWaiter[];
    orders: StationDirectOrderRow[];
};

export type CreateStationDirectOrderResponse = {
    outsideOrderId: string;
    orderId: string;
    status: string;
    version: number;
    destinationName: string;
    assignedToWaiter: boolean;
};

export type StationMenuItem = {
    id: string;
    name: string;
    description: string | null;
    price: string;
    currencyCode: string;
    soldOut: boolean;
    remainingQty: number | null;
    availabilityState: string | null;
    availabilityReason: string | null;
    imageKey: string | null;
    imageUrl: string | null;
    categoryName: string | null;
};

export type StationMenuResponse = {
    stationId: string;
    stationName: string;
    directOrderEnabled?: boolean;
    data: StationMenuItem[];
};

export type StationOwner = {
    membershipId: string;
    displayName: string;
    assignedAt?: string;
};

export type StationDetailResponse = {
    workflowMode: "FULL_PREP" | "QUICK_SERVE";
    directOrderEnabled: boolean;
    id: string;
    name: string;
    code?: string | null;
    status: string;
    enabled: boolean;
    defaultDelayThresholdMinutes?: number | null;
    avgPrepMin?: number;
    sortOrder: number;
    owners: StationOwner[];
    openTickets: number;
    ticketsToday: number;
    menuItemCount: number;
    servedToday: number;
    createdAt: string;
    updatedAt: string;
};

export type StationHistoryPeriod =
    | "today"
    | "yesterday"
    | "week"
    | "month"
    | "quarter"
    | "year"
    | "all"
    | "custom";

export type StationHistoryParams = {
    stationId: string;
    q?: string;
    state?: string;
    period?: StationHistoryPeriod;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
};

export type StationHistoryItem = {
    id: string;
    itemName: string;
    quantity: number;
    state: string;
    tableDisplayName: string;
    waiterName?: string | null;
    specialInstruction?: string | null;
    businessDate: string;
    confirmedAt: string;
    queuedAt?: string | null;
    readyAt?: string | null;
    servedAt?: string | null;
    version: number;
    seatingClosed: boolean;
    prepMinutes?: number | null;
};

export type StationHistorySummary = {
    total: number;
    completed: number;
    unfinished: number;
    missedClosed: number;
    cancelled: number;
};

export type StationHistoryResponse = {
    stationId: string;
    stationName?: string;
    workflowMode?: string;
    period: string;
    periodLabel: string;
    summary?: StationHistorySummary;
    data: StationHistoryItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export const {
    useGetStationsQuery,
    useCreateStationMutation,
    useUpdateStationMutation,
    useDeleteStationMutation,
    useStationDetailQuery,
    useStationHistoryQuery,
    useStationQueueQuery,
    useStationOrderItemQuery,
    useAcknowledgeOrderItemMutation,
    useStartPreparationMutation,
    useMarkItemReadyMutation,
    useReportCannotPrepareMutation,
    useRevertCannotPrepareMutation,
    useStationMenuQuery,
    useMarkStationItemSoldOutMutation,
    useClearStationItemSoldOutMutation,
    useSetStationItemLimitMutation,
    useClearStationItemLimitMutation,
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
    useListBranchChefsQuery,
    useAssignChefToItemMutation,
    useGetChefReportQuery,
    useGetStationDirectContextQuery,
    useCreateStationDirectOrderMutation,
    useEnsureStationDirectOrderBillMutation,
    useAssignStationDirectOrderWaiterMutation,
} = stationsApi;
