import { pagedLookup } from "./pagedLookup";
import { api } from "./index";

export type RoomServiceSettings = {
    roomServiceEnabled: boolean;
    breakfastEntitlementEnabled: boolean;
    breakfastValidFromLocal: string;
    breakfastValidToLocal: string;
    breakfastMenuItemId: string | null;
};

export type RoomType =
    | "STANDARD"
    | "SINGLE"
    | "DOUBLE"
    | "TWIN"
    | "DELUXE"
    | "SUITE"
    | "FAMILY"
    | string;

export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "CLEANING" | "OOO" | string;

export type StayMode = "OVERNIGHT" | "DAY_USE";

export type RoomPaymentMethod = "CASH" | "TRANSFER" | "CARD";

/** Payment-bank catalog key (lowercase), e.g. cbe, telebirr. */
export type RoomBankProvider = string;

export type RoomPaymentStage =
    | "DEPOSIT"
    | "CHECK_IN"
    | "PARTIAL"
    | "CHECK_OUT"
    | "REFUND";

export type InlineStayPaymentInput = {
    amount: number;
    method: RoomPaymentMethod;
    paymentStage?: RoomPaymentStage;
    bankProvider?: RoomBankProvider;
    referenceNumber?: string;
    receiptImageUrl?: string;
    note?: string;
};

export type HotelRoom = {
    id: string;
    roomNumber: string;
    roomType: RoomType;
    floor: string | null;
    wing: string | null;
    pricePerNight: number;
    dayUseRate: number;
    hourlyRate: number;
    breakfastRatePerNight: number;
    maxGuests: number;
    notes: string | null;
    status: RoomStatus;
    sortOrder: number;
    defaultWaiterMembershipId: string | null;
    defaultWaiterName: string | null;
    stayId: string | null;
    guestName: string | null;
    mealPlan: string | null;
    upcomingReservationsCount: number;
    nextReservation: {
        id: string;
        reservationCode: string | null;
        guestName: string;
        plannedCheckInAt: string;
        plannedCheckOutAt: string;
    } | null;
};

export type RoomAvailabilityRow = HotelRoom & {
    availableForDates: boolean;
    estimatedNights: number;
    estimatedHours?: number;
    estimatedRoomTotal: number;
    estimatedDayUseTotal?: number;
    conflicts: Array<{
        id: string;
        status: string;
        stayMode?: string;
        guestName: string;
        reservationCode: string | null;
        checkInAt: string;
        plannedCheckOutAt: string;
    }>;
};

export type RoomStayEntitlement = {
    id: string;
    mealType: string;
    businessDate: string;
    qtyAllowed: number;
    qtyUsed: number;
    qtyRemaining: number;
};

export type RoomFolioTotals = {
    roomChargesTotal: number;
    breakfastChargesTotal: number;
    foodChargesTotal: number;
    extraChargesTotal: number;
    discountTotal: number;
    subtotal: number;
    totalDue: number;
    amountPaid: number;
    balanceRemaining: number;
    paymentStatus: "PAID" | "PARTIAL" | "UNPAID";
};

export type RoomStay = RoomFolioTotals & {
    id: string;
    reservationCode: string | null;
    hotelRoomId: string;
    roomNumber: string;
    roomType: RoomType;
    floor: string | null;
    wing: string | null;
    roomStatus: RoomStatus;
    guestName: string;
    guestPhone: string | null;
    adults: number;
    kids: number;
    stayMode: StayMode | string;
    mealPlan: string;
    status:
        | "RESERVED"
        | "IN_HOUSE"
        | "CHECKED_OUT"
        | "CANCELLED"
        | "NO_SHOW"
        | string;
    plannedCheckInAt: string;
    checkInAt: string;
    plannedCheckOutAt: string;
    checkedOutAt: string | null;
    cancelledAt: string | null;
    cancelReason: string | null;
    guestIdImageUrl?: string | null;
    notes: string | null;
    nights: number;
    hours: number;
    hourlyBilling: boolean;
    ratePerNight: number;
    breakfastRatePerNight: number;
    discountAmount: number;
    openSessionId: string | null;
    openSessionStatus: string | null;
    openSessionVersion: number | null;
    entitlements?: RoomStayEntitlement[];
};

export type RoomFolioCharge = {
    id: string;
    chargeType:
        | "ROOM_SERVICE"
        | "EXTRA"
        | "LATE_CHECKOUT"
        | "DISCOUNT"
        | string;
    description: string;
    quantity: number;
    unitAmount: number;
    totalAmount: number;
    billId: string | null;
    billNumber: string | null;
    businessDate: string;
    createdByName: string | null;
    voidedAt: string | null;
    voidReason: string | null;
    createdAt: string;
};

export type RoomStayPayment = {
    id: string;
    paymentStage: RoomPaymentStage | string;
    method: RoomPaymentMethod | string;
    bankProvider: string | null;
    referenceNumber: string | null;
    receiptImageUrl: string | null;
    amount: number;
    note: string | null;
    businessDate: string;
    collectedByName: string | null;
    voidedAt: string | null;
    voidReason: string | null;
    paidAt: string;
};

export type RoomStaySessionSummary = {
    id: string;
    status: string;
    version: number;
    openedAt: string;
    closedAt: string | null;
    closeReason: string | null;
    waiterName: string | null;
    billId: string | null;
    billNumber: string | null;
    billStatus: string | null;
    billTotal: number | null;
    billAmountPaid: number | null;
    items: Array<{
        id: string;
        itemName: string;
        quantity: number;
        unitPrice: number;
        state: string;
    }>;
};

export type RoomStayFolio = {
    stay: RoomStay;
    restaurantName: string;
    branchName: string;
    checkedInByName: string | null;
    checkedOutByName: string | null;
    totals: RoomFolioTotals;
    charges: RoomFolioCharge[];
    payments: RoomStayPayment[];
    roomSessions: RoomStaySessionSummary[];
};

export type RoomCashHandover = {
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

export type RoomSummaryReport = {
    from: string;
    to: string;
    occupancy: {
        totalRooms: number;
        occupiedRooms: number;
        availableRooms: number;
        cleaningRooms: number;
        oooRooms: number;
        occupancyPct: number;
        activeReservations: number;
        arrivalsToday: number;
        departuresToday: number;
    };
    revenue: {
        cashCollected: number;
        transferCollected: number;
        cardCollected: number;
        refundsTotal: number;
        totalCollected: number;
        foodPostedToRoom: number;
        extraChargesInRange: number;
        roomRevenueNetOfFood: number;
        inHouseRoomCharges: number;
        outstandingInHouseBalance: number;
        reservationDepositsHeld: number;
    };
    drawer: {
        allTimeNetCash: number;
        confirmedHandoverTotal: number;
        pendingHandoverTotal: number;
        cashInDrawer: number;
    };
    byStaff: Array<{
        staffName: string;
        cash: number;
        transfer: number;
        card: number;
        total: number;
        count: number;
    }>;
    byBank: Array<{
        bank: string;
        amount: number;
        count: number;
    }>;
    payments: Array<
        RoomStayPayment & {
            roomStayId: string;
            roomNumber: string;
            guestName: string;
            reservationCode: string | null;
        }
    >;
    handovers: RoomCashHandover[];
};

export type MyRoomCard = {
    hotelRoomId: string;
    roomNumber: string;
    roomType?: string;
    floor: string | null;
    status: string;
    stayId: string | null;
    guestName: string | null;
    mealPlan: string | null;
    roomSessionId: string | null;
    sessionStatus: string | null;
    sessionVersion: number | null;
    mine: boolean;
};

export type RoomFloorCoverage = {
    id: string;
    floor: string;
    waiterMembershipId: string;
    waiterName?: string | null;
    shiftDefinitionId: string | null;
};

export type BranchWaiterOption = {
    id: string;
    displayName: string;
};

export const roomsApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        roomSettings: builder.query<{ data: RoomServiceSettings }, void>({
            query: () => ({ url: "/rooms/settings", method: "GET" }),
            providesTags: ["Rooms"],
        }),
        updateRoomSettings: builder.mutation<
            { data: RoomServiceSettings },
            Partial<RoomServiceSettings>
        >({
            query: body => ({
                url: "/rooms/settings",
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        roomWaiters: builder.query<{ data: BranchWaiterOption[] }, void>({
            query: () => ({ url: "/rooms/waiters", method: "GET" }),
            providesTags: ["Rooms"],
        }),
        hotelRooms: builder.query<{ data: HotelRoom[] }, void>({
            query: () => ({ url: "/rooms/hotel-rooms", method: "GET" }),
            providesTags: ["Rooms"],
        }),
        createHotelRoom: builder.mutation<
            { data: HotelRoom },
            {
                roomNumber: string;
                roomType?: string;
                floor?: string;
                wing?: string;
                pricePerNight?: number;
                dayUseRate?: number;
                hourlyRate?: number;
                breakfastRatePerNight?: number;
                maxGuests?: number;
                notes?: string;
                defaultWaiterMembershipId?: string | null;
                sortOrder?: number;
            }
        >({
            query: body => ({
                url: "/rooms/hotel-rooms",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        updateHotelRoom: builder.mutation<
            { data: HotelRoom },
            {
                id: string;
                body: Partial<{
                    roomNumber: string;
                    roomType: string;
                    floor: string | null;
                    wing: string | null;
                    pricePerNight: number;
                    dayUseRate: number;
                    hourlyRate: number;
                    breakfastRatePerNight: number;
                    maxGuests: number;
                    notes: string | null;
                    status: RoomStatus;
                    defaultWaiterMembershipId: string | null;
                    sortOrder: number;
                }>;
            }
        >({
            query: ({ id, body }) => ({
                url: `/rooms/hotel-rooms/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        markRoomClean: builder.mutation<{ data: HotelRoom }, string>({
            query: id => ({
                url: `/rooms/hotel-rooms/${id}/mark-clean`,
                method: "POST",
            }),
            invalidatesTags: ["Rooms"],
        }),
        archiveHotelRoom: builder.mutation<{ success: boolean }, string>({
            query: id => ({
                url: `/rooms/hotel-rooms/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Rooms"],
        }),
        inHouseStays: builder.query<{ data: RoomStay[] }, void>({
            query: () => ({ url: "/rooms/stays/in-house", method: "GET" }),
            providesTags: ["Rooms"],
        }),
        roomStays: builder.query<
            {
                data: RoomStay[];
                pagination?: {
                    page: number;
                    limit: number;
                    total: number;
                    totalPages: number;
                };
            },
            {
                status?: string;
                from?: string;
                to?: string;
                search?: string;
                roomId?: string;
                page?: number;
                limit?: number;
            } | void
        >({
            queryFn: (params, _, __, fetchPage) =>
                pagedLookup<{ data: RoomStay[] }>(
                    fetchPage,
                    "/rooms/stays",
                    params || {},
                ),
            providesTags: ["Rooms"],
        }),
        roomAvailability: builder.query<
            {
                data: RoomAvailabilityRow[];
                meta: {
                    from: string;
                    to: string;
                    nights: number;
                    hours?: number;
                };
            },
            { from: string; to: string; excludeStayId?: string }
        >({
            query: params => ({
                url: "/rooms/stays/availability",
                method: "GET",
                params,
            }),
            providesTags: ["Rooms"],
        }),
        createReservation: builder.mutation<
            { data: RoomStay },
            {
                hotelRoomId: string;
                guestName: string;
                guestPhone?: string;
                adults?: number;
                kids?: number;
                stayMode?: StayMode;
                hourlyBilling?: boolean;
                mealPlan?: "NONE" | "BREAKFAST";
                plannedCheckInAt: string;
                plannedCheckOutAt: string;
                guestIdImageUrl?: string;
                ratePerNight?: number;
                breakfastRatePerNight?: number;
                discountAmount?: number;
                notes?: string;
                depositPayment?: InlineStayPaymentInput;
            }
        >({
            query: body => ({
                url: "/rooms/stays/reserve",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        checkInStay: builder.mutation<
            { data: RoomStay },
            {
                hotelRoomId: string;
                guestName: string;
                guestPhone?: string;
                adults?: number;
                kids?: number;
                stayMode?: StayMode;
                hourlyBilling?: boolean;
                plannedCheckInAt?: string;
                mealPlan?: "NONE" | "BREAKFAST";
                plannedCheckOutAt: string;
                guestIdImageUrl?: string;
                ratePerNight?: number;
                breakfastRatePerNight?: number;
                discountAmount?: number;
                notes?: string;
                initialPayment?: InlineStayPaymentInput;
            }
        >({
            query: body => ({
                url: "/rooms/stays/check-in",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        checkInReservation: builder.mutation<
            { data: RoomStay },
            {
                stayId: string;
                body?: {
                    guestIdImageUrl?: string;
                    plannedCheckOutAt?: string;
                    notes?: string;
                    initialPayment?: InlineStayPaymentInput;
                };
            }
        >({
            query: ({ stayId, body }) => ({
                url: `/rooms/stays/${stayId}/check-in`,
                method: "POST",
                body: body ?? {},
            }),
            invalidatesTags: ["Rooms"],
        }),
        updateRoomStay: builder.mutation<
            { data: RoomStay },
            {
                stayId: string;
                body: Partial<{
                    hotelRoomId: string;
                    guestName: string;
                    guestPhone: string | null;
                    adults: number;
                    kids: number;
                    stayMode: StayMode;
                    hourlyBilling: boolean;
                    mealPlan: "NONE" | "BREAKFAST";
                    plannedCheckInAt: string;
                    plannedCheckOutAt: string;
                    guestIdImageUrl: string | null;
                    ratePerNight: number;
                    breakfastRatePerNight: number;
                    discountAmount: number;
                    notes: string | null;
                }>;
            }
        >({
            query: ({ stayId, body }) => ({
                url: `/rooms/stays/${stayId}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        cancelRoomStay: builder.mutation<
            { data: RoomStay },
            {
                stayId: string;
                status?: "CANCELLED" | "NO_SHOW";
                reason?: string;
            }
        >({
            query: ({ stayId, status, reason }) => ({
                url: `/rooms/stays/${stayId}/cancel`,
                method: "POST",
                body: { status, reason },
            }),
            invalidatesTags: ["Rooms"],
        }),
        checkOutStay: builder.mutation<
            { data: RoomStay },
            | string
            | {
                  stayId: string;
                  finalPayment?: InlineStayPaymentInput;
                  markCleanImmediately?: boolean;
                  allowUnpaidOverride?: boolean;
                  overrideReason?: string;
              }
        >({
            query: arg => {
                if (typeof arg === "string") {
                    return {
                        url: `/rooms/stays/${arg}/check-out`,
                        method: "POST",
                        body: {},
                    };
                }
                const { stayId, ...body } = arg;
                return {
                    url: `/rooms/stays/${stayId}/check-out`,
                    method: "POST",
                    body,
                };
            },
            invalidatesTags: ["Rooms"],
        }),
        stayFolio: builder.query<{ data: RoomStayFolio }, string>({
            query: stayId => ({
                url: `/rooms/stays/${stayId}/folio`,
                method: "GET",
            }),
            providesTags: ["Rooms", "Bill"],
        }),
        addFolioCharge: builder.mutation<
            { data: RoomStayFolio },
            {
                stayId: string;
                chargeType?: "EXTRA" | "LATE_CHECKOUT" | "DISCOUNT";
                description: string;
                quantity?: number;
                unitAmount: number;
            }
        >({
            query: ({ stayId, ...body }) => ({
                url: `/rooms/stays/${stayId}/charges`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        voidFolioCharge: builder.mutation<
            { data: RoomStayFolio },
            { stayId: string; chargeId: string; reason: string }
        >({
            query: ({ stayId, chargeId, reason }) => ({
                url: `/rooms/stays/${stayId}/charges/${chargeId}/void`,
                method: "POST",
                body: { reason },
            }),
            invalidatesTags: ["Rooms"],
        }),
        recordStayPayment: builder.mutation<
            { data: RoomStayFolio },
            { stayId: string } & InlineStayPaymentInput
        >({
            query: ({ stayId, ...body }) => ({
                url: `/rooms/stays/${stayId}/payments`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        voidStayPayment: builder.mutation<
            { data: RoomStayFolio },
            { stayId: string; paymentId: string; reason: string }
        >({
            query: ({ stayId, paymentId, reason }) => ({
                url: `/rooms/stays/${stayId}/payments/${paymentId}/void`,
                method: "POST",
                body: { reason },
            }),
            invalidatesTags: ["Rooms"],
        }),
        redeemBreakfast: builder.mutation<
            { data: RoomStayEntitlement },
            { roomStayId: string; quantity?: number }
        >({
            query: body => ({
                url: "/rooms/breakfast/redeem",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        roomSummary: builder.query<
            { data: RoomSummaryReport },
            { from?: string; to?: string } | void
        >({
            query: params => ({
                url: "/rooms/summary",
                method: "GET",
                params: params || undefined,
            }),
            providesTags: ["Rooms", "Bill"],
        }),
        createRoomCashHandover: builder.mutation<
            { data: RoomCashHandover },
            { amount: number; note?: string }
        >({
            query: body => ({
                url: "/rooms/cash-handovers",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        confirmRoomCashHandover: builder.mutation<
            { data: RoomCashHandover },
            string
        >({
            query: id => ({
                url: `/rooms/cash-handovers/${id}/confirm`,
                method: "POST",
            }),
            invalidatesTags: ["Rooms"],
        }),
        roomCoverages: builder.query<{ data: RoomFloorCoverage[] }, void>({
            query: () => ({ url: "/rooms/coverages", method: "GET" }),
            providesTags: ["Rooms"],
        }),
        upsertRoomCoverage: builder.mutation<
            { data: RoomFloorCoverage },
            {
                floor: string;
                waiterMembershipId: string;
                shiftDefinitionId?: string | null;
            }
        >({
            query: body => ({
                url: "/rooms/coverages",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms"],
        }),
        deleteRoomCoverage: builder.mutation<{ success: boolean }, string>({
            query: id => ({
                url: `/rooms/coverages/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Rooms"],
        }),
        myRooms: builder.query<{ data: MyRoomCard[] }, void>({
            query: () => ({ url: "/rooms/my-rooms", method: "GET" }),
            providesTags: ["Rooms", "Order"],
        }),
        openRoomSession: builder.mutation<
            {
                data: {
                    roomSessionId: string;
                    hotelRoomId: string;
                    roomNumber: string;
                    roomStayId: string;
                    guestName: string;
                    status: string;
                    version: number;
                };
            },
            { roomStayId: string; guestCount?: number }
        >({
            query: body => ({
                url: "/rooms/sessions",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Rooms", "Order"],
        }),
        forceCloseRoomSession: builder.mutation<
            {
                data: {
                    roomSessionId: string;
                    status: string;
                    version: number;
                };
            },
            {
                roomSessionId: string;
                expectedVersion: number;
                reason: string;
            }
        >({
            query: ({ roomSessionId, expectedVersion, reason }) => ({
                url: `/rooms/sessions/${roomSessionId}/force-close`,
                method: "POST",
                body: { expectedVersion, reason },
            }),
            invalidatesTags: ["Rooms", "Order", "DailyClose"],
        }),
    }),
});

export const useRoomSettingsQuery = roomsApi.endpoints.roomSettings.useQuery;
export const useUpdateRoomSettingsMutation =
    roomsApi.endpoints.updateRoomSettings.useMutation;
export const useRoomWaitersQuery = roomsApi.endpoints.roomWaiters.useQuery;
export const useHotelRoomsQuery = roomsApi.endpoints.hotelRooms.useQuery;
export const useCreateHotelRoomMutation =
    roomsApi.endpoints.createHotelRoom.useMutation;
export const useUpdateHotelRoomMutation =
    roomsApi.endpoints.updateHotelRoom.useMutation;
export const useMarkRoomCleanMutation =
    roomsApi.endpoints.markRoomClean.useMutation;
export const useArchiveHotelRoomMutation =
    roomsApi.endpoints.archiveHotelRoom.useMutation;
export const useInHouseStaysQuery = roomsApi.endpoints.inHouseStays.useQuery;
export const useRoomStaysQuery = roomsApi.endpoints.roomStays.useQuery;
export const useRoomAvailabilityQuery =
    roomsApi.endpoints.roomAvailability.useQuery;
export const useCreateReservationMutation =
    roomsApi.endpoints.createReservation.useMutation;
export const useCheckInStayMutation =
    roomsApi.endpoints.checkInStay.useMutation;
export const useCheckInReservationMutation =
    roomsApi.endpoints.checkInReservation.useMutation;
export const useUpdateRoomStayMutation =
    roomsApi.endpoints.updateRoomStay.useMutation;
export const useCancelRoomStayMutation =
    roomsApi.endpoints.cancelRoomStay.useMutation;
export const useCheckOutStayMutation =
    roomsApi.endpoints.checkOutStay.useMutation;
export const useStayFolioQuery = roomsApi.endpoints.stayFolio.useQuery;
export const useAddFolioChargeMutation =
    roomsApi.endpoints.addFolioCharge.useMutation;
export const useVoidFolioChargeMutation =
    roomsApi.endpoints.voidFolioCharge.useMutation;
export const useRecordStayPaymentMutation =
    roomsApi.endpoints.recordStayPayment.useMutation;
export const useVoidStayPaymentMutation =
    roomsApi.endpoints.voidStayPayment.useMutation;
export const useRedeemBreakfastMutation =
    roomsApi.endpoints.redeemBreakfast.useMutation;
export const useRoomSummaryQuery = roomsApi.endpoints.roomSummary.useQuery;
export const useCreateRoomCashHandoverMutation =
    roomsApi.endpoints.createRoomCashHandover.useMutation;
export const useConfirmRoomCashHandoverMutation =
    roomsApi.endpoints.confirmRoomCashHandover.useMutation;
export const useRoomCoveragesQuery = roomsApi.endpoints.roomCoverages.useQuery;
export const useUpsertRoomCoverageMutation =
    roomsApi.endpoints.upsertRoomCoverage.useMutation;
export const useDeleteRoomCoverageMutation =
    roomsApi.endpoints.deleteRoomCoverage.useMutation;
export const useMyRoomsQuery = roomsApi.endpoints.myRooms.useQuery;
export const useOpenRoomSessionMutation =
    roomsApi.endpoints.openRoomSession.useMutation;
export const useForceCloseRoomSessionMutation =
    roomsApi.endpoints.forceCloseRoomSession.useMutation;
