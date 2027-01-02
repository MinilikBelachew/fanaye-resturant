export type BillLine = {
    billLineId: string;
    orderItemId: string | null;
    orderItemVersion?: number | null;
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
    creditStatus?: string;
    creditCustomerId?: string | null;
    creditCustomerName?: string | null;
    creditCustomerPhone?: string | null;
    creditCustomerTin?: string | null;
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

export type SettledBillPaymentItem = {
    paymentId: string;
    method: string;
    transferChannel?: string | null;
    bankProvider?: string | null;
    status: string;
    amount: string;
    settledAt?: string | null;
    cancelledAt?: string | null;
    collectorName?: string | null;
    receiptImagePath?: string | null;
};

export type SettledBillSummary = {
    billId: string;
    billNumber: string;
    businessDate: string;
    status: string;
    sessionStatus: string;
    seatingKind: "table" | "room" | "outside";
    tableId: string | null;
    tableDisplayName: string;
    customerName?: string | null;
    waiterName: string;
    subtotal: string;
    cancelledAmount: string;
    total: string;
    amountPaid: string;
    generatedAt: string;
    paidAt: string | null;
    closedAt: string | null;
    reopenedAt: string | null;
    version: number;
    dailyCloseLocked: boolean;
    roomFolioPosted: boolean;
    payments: SettledBillPaymentItem[];
};

export type SettledBillsTableFilterOption = {
    tableId: string;
    displayNumber: string | null;
    displayName: string;
    locationName: string;
};

export type SettledBillsHistoryResponse = {
    data: SettledBillSummary[];
    tables: SettledBillsTableFilterOption[];
    range: { from: string; to: string };
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
};

export type BillAdjustmentOrderItem = {
    orderItemId: string;
    itemName: string;
    quantity: number;
    unitPrice: string;
    modifierTotal: string;
    unitWithModifiers: string;
    lineTotal: string;
    state: string;
    version: number;
    cancelledAt: string | null;
    cancellationReason: string | null;
    modifiers: Array<{ optionName: string; priceDelta: string }>;
};

export type BillAdjustmentAuditEvent = {
    id: string;
    entityType: string;
    action: string;
    reason: string | null;
    actorName: string;
    occurredAt: string;
    metadata: Record<string, unknown> | null;
};

export type BillAdjustmentDetailResponse = {
    bill: Bill;
    businessDate: string;
    cancelledAmount: string;
    closedAt: string | null;
    reopenedAt: string | null;
    sessionStatus: string;
    tableDisplayName: string;
    customerName?: string | null;
    waiterName: string;
    dailyCloseLocked: boolean;
    roomFolioPosted: boolean;
    orderItems: BillAdjustmentOrderItem[];
    payments: SettledBillPaymentItem[];
    auditEvents: BillAdjustmentAuditEvent[];
};
