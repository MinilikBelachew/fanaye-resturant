export type FloorLocation = {
    id: string;
    code: string;
    name: string;
    sortOrder: number;
    isVip?: boolean;
};

export type FloorTableSessionSummary = {
    tableSessionId: string;
    sessionStatus: string;
    customerName: string | null;
    guestCount: number | null;
    openedAt: string;
    primaryWaiterMembershipId: string;
    waiterName: string;
    mine: boolean;
    readyItemCount: number;
    cookingItemCount: number;
    delayedItemCount: number;
    itemCount: number;
    version: number;
};

export type FloorTable = {
    tableId: string;
    displayName: string;
    displayNumber: string | null;
    locationId: string;
    locationName: string;
    locationCode: string;
    tableStatus: string;
    tableSessionId: string | null;
    sessionStatus: string | null;
    customerName?: string | null;
    visitStartedAt: string | null;
    guestCount: number | null;
    primaryWaiterMembershipId: string | null;
    waiterName: string | null;
    assignedWaiterMembershipId: string | null;
    assignedWaiterName: string | null;
    mine: boolean;
    readyItemCount: number;
    cookingItemCount: number;
    delayedItemCount: number;
    isVip?: boolean;
    effectiveVip?: boolean;
    version: number;
    openSessionCount?: number;
    sessions?: FloorTableSessionSummary[];
};

export type FloorTablesResponse = {
    allowMultipleSessionsPerTable?: boolean;
    locations: FloorLocation[];
    data: FloorTable[];
};

export type TableSessionResponse = {
    tableSessionId: string;
    tableId: string;
    displayName: string;
    displayNumber: string | null;
    locationName: string;
    status: string;
    sessionKind?: string;
    customerName?: string | null;
    customerPhone?: string | null;
    primaryWaiterMembershipId: string;
    waiterName: string;
    guestCount: number | null;
    openedAt: string;
    closedAt: string | null;
    businessDate: string;
    version: number;
    mine: boolean;
};

export type DispatcherCall = {
    outsideOrderId: string;
    destinationName: string;
    customerName: string;
    customerPhone: string | null;
    status: string;
    boardColumn: string;
    openedAt: string;
    version: number;
    queuedItemCount: number;
    cookingItemCount: number;
    readyItemCount: number;
    hasBill: boolean;
    billStatus: string | null;
    mine: boolean;
};

export type DispatcherUnpaidBill = {
    billId: string;
    billNumber: string;
    status: string;
    totalAmount: string;
    amountPaid: string;
    businessDate?: string;
    generatedAt: string;
    outsideOrderId: string;
    customerName: string;
    customerPhone: string | null;
    callStatus: string;
    callClosed: boolean;
};

export type DispatcherUnpaidBillsResponse = {
    data: DispatcherUnpaidBill[];
};

export type DispatcherCallOpened = {
    outsideOrderId: string;
    destinationName: string;
    customerName: string;
    customerPhone: string | null;
    status: string;
    version: number;
    openedAt: string;
    mine: boolean;
};

export type DispatcherBoardResponse = {
    data: DispatcherCall[];
};

export type WaiterTableView =
    | "my"
    | "available"
    | "attention"
    | "all"
    | "transfer";

export type ActiveWaiterColleague = {
    membershipId: string;
    displayName: string;
    shiftSessionId: string;
};
