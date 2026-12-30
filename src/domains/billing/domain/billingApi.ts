export type BillLine = {
    billLineId: string;
    orderItemId: string | null;
    itemName: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
    chargeStatus: string;
};

export type Bill = {
    billId: string;
    isVip?: boolean;
    tableSessionId: string | null;
    roomSessionId?: string | null;
    outsideOrderId?: string | null;
    billNumber: string;
    restaurantName?: string;
    branchName?: string;
    address?: string | null;
    phone?: string | null;
    status: string;
    currencyCode: string;
    subtotal: string;
    total: string;
    amountPaid: string;
    generatedAt: string;
    paidAt: string | null;
    version: number;
    cashierName?: string | null;
    lines: BillLine[];
};

export type BillRequestSummary = {
    billRequestId: string;
    status: string;
    requestedAt: string;
};

export type PaymentSummary = {
    paymentId: string;
    method: string;
    status: string;
    amount: string;
    currencyCode: string;
    transferChannel: string | null;
    collectorMembershipId: string;
    collectedAt: string | null;
    verifiedAt: string | null;
    settledAt: string | null;
    businessDate?: string;
};

export type SessionBillResponse = {
    bill: Bill | null;
    billRequest: BillRequestSummary | null;
    tableSession: {
        tableSessionId: string;
        status: string;
        version: number;
    };
    roomSession?: {
        roomSessionId: string;
        status: string;
        version: number;
    };
    payments: PaymentSummary[];
};

export type OutsideOrderBillResponse = {
    bill: Bill | null;
    billRequest: BillRequestSummary | null;
    outsideOrder: {
        outsideOrderId: string;
        status: string;
        version: number;
    };
    payments: PaymentSummary[];
};

export type BillRequestCreated = {
    billRequestId: string;
    status: string;
    requestedAt: string;
    tableSession: { status: string; version: number };
    roomSession?: { status: string; version: number };
};

export type OutsideOrderBillRequestCreated = {
    billRequestId: string;
    status: string;
    requestedAt: string;
    outsideOrder: { status: string; version: number };
};

export type CashierBillRequest = {
    billRequestId: string;
    tableSessionId: string | null;
    roomSessionId?: string | null;
    outsideOrderId?: string | null;
    tableDisplayName: string;
    customerName?: string | null;
    waiter: { membershipId: string; displayName: string };
    requestedAt: string;
    requestAgeSeconds: number;
    estimatedAmount: string;
    currencyCode: string;
    expectedTableSessionVersion?: number;
    expectedRoomSessionVersion?: number;
    expectedOutsideOrderVersion?: number;
    warnings: string[];
};

export type CashierPaymentLogItem = PaymentSummary & {
    billId: string;
    billNumber: string;
    tableSessionId: string;
    tableDisplayName: string;
    seatingKind?: "table" | "room" | "outside" | "unknown";
    waiterName: string;
    sessionStatus: string;
    tableClosed: boolean;
    hasTransferReceipt?: boolean;
    receiptImagePath?: string | null;
    receiptCapturedAt?: string | null;
    bankProvider?: string | null;
    verifiedAmount?: string | null;
    extraGap?: string;
};

export type CashierPaymentDetail = {
    payment: CashierPaymentLogItem;
    bill: Bill;
};

export type CashierActiveBill = Bill & {
    tableDisplayName: string;
    customerName?: string | null;
    waiterName: string;
    tableSessionVersion?: number;
};

export type CashierLiveTableItem = {
    id: string;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    state: string;
    cancelled: boolean;
    imageUrl?: string | null;
};

export type CashierLiveTable = {
    tableSessionId: string;
    tableId: string;
    tableDisplayName: string;
    customerName?: string | null;
    locationName: string;
    sessionKind: string;
    status: string;
    openedAt: string;
    waiterName: string;
    activeItemCount: number;
    cancelledItemCount: number;
    orderTotal: number;
    bill: {
        id: string;
        billNumber: string;
        status: string;
        subtotalAmount: number;
        cancelledAmount: number;
        totalAmount: number;
        amountPaid: number;
        generatedAt: string;
    } | null;
    difference: number;
    crossCheckStatus: "NO_BILL" | "MATCHED" | "MISMATCH";
    items: CashierLiveTableItem[];
};

export type CashierLiveTablesResponse = {
    summary: {
        openTablesCount: number;
        totalOrdersValue: number;
        mismatchCount: number;
        unbilledCount: number;
    };
    data: CashierLiveTable[];
};
