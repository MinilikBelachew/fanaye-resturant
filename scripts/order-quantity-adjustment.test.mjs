import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/" });
Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
const REPO_ROOT = new URL("../", import.meta.url);
const waiterMessages = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/waiter.json", import.meta.url),
        "utf8",
    ),
);
const opsMessages = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/ops.json", import.meta.url),
        "utf8",
    ),
);
const sharedMessages = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/shared.json", import.meta.url),
        "utf8",
    ),
);

function loadTsModule(relPath, mocks, cache = new Map()) {
    const fileUrl =
        relPath instanceof URL ? relPath : new URL(relPath, REPO_ROOT);
    if (cache.has(fileUrl.href)) return cache.get(fileUrl.href);

    const { outputText } = ts.transpileModule(readFileSync(fileUrl, "utf8"), {
        fileName: fileUrl.pathname,
        compilerOptions: {
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
        },
    });
    const exports = {};
    cache.set(fileUrl.href, exports);

    const resolve = id => {
        if (id in mocks) return mocks[id];
        if (id.startsWith("@/")) {
            const rel = `src/${id.slice(2)}`;
            const base = new URL(rel, REPO_ROOT);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadTsModule(candidate, mocks, cache);
                }
            }
        }
        if (id.startsWith(".")) {
            const base = new URL(id, fileUrl);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadTsModule(candidate, mocks, cache);
                }
            }
        }
        if (
            id === "react" ||
            id === "react/jsx-runtime" ||
            id === "lucide-react"
        ) {
            return require(id);
        }
        throw Error(`Missing test dependency: ${id} from ${fileUrl.pathname}`);
    };

    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

function makeTranslations(ns = "") {
    const dict =
        ns === "waiter"
            ? waiterMessages.waiter
            : ns === "managerApprovals"
              ? opsMessages.managerApprovals
              : ns === "common"
                ? sharedMessages.common
                : ns === "fbReport"
                  ? opsMessages.fbReport
                  : {};
    const t = (key, vars) => {
        const parts = key.split(".");
        let cur = dict;
        for (const p of parts) cur = cur?.[p];
        let out = typeof cur === "string" ? cur : `${ns ? `${ns}.` : ""}${key}`;
        if (vars && typeof out === "string") {
            for (const [k, v] of Object.entries(vars)) {
                out = out.replaceAll(`{${k}}`, String(v));
            }
        }
        return out;
    };
    t.has = key => {
        const parts = key.split(".");
        let cur = dict;
        for (const p of parts) cur = cur?.[p];
        return typeof cur === "string";
    };
    return t;
}

function makeUiMocks(overrides = {}) {
    return {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/lib/utils": {
            cn: (...args) => args.filter(Boolean).join(" "),
        },
        "@/lib/money": {
            formatEtb: v => `ETB ${Number(v || 0).toFixed(2)}`,
        },
        "@/lib/toast": {
            toast: {
                success: () => {},
                error: () => {},
                fromUnknown: () => {},
            },
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/components/ui/input": {
            Input: props => h("input", props),
        },
        "@/components/ui/textarea": {
            Textarea: props => h("textarea", props),
        },
        "@/components/ui/badge": {
            Badge: ({ children, ...props }) => h("span", props, children),
        },
        "@/components/common/RestorchSpinner": {
            RestorchSpinner: () => h("span", null, "..."),
        },
        ...overrides,
    };
}

test("WaiterOrderItemActions shows Reduce qty & Cancel on unpaid SERVED qty 2, hides when billPaid=true, and submits newQuantity=1", async () => {
    const sentChanges = [];
    const mocks = makeUiMocks({
        "@/context/services/ordersApi": {
            useWaiterMenuQuery: () => ({
                data: { items: [] },
                isFetching: false,
            }),
            useCancelOrderItemMutation: () => [
                async () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useRequestOrderCancellationMutation: () => [
                async () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useRequestOrderChangeMutation: () => [
                arg => ({
                    unwrap: async () => {
                        sentChanges.push(arg);
                        return { data: { applied: false } };
                    },
                }),
                { isLoading: false },
            ],
        },
    });
    const mod = loadTsModule(
        "src/domains/floor/ui/WaiterOrderItemActions.tsx",
        mocks,
    );
    const WaiterOrderItemActions = mod.default;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    const servedItem = {
        orderItemId: "oi-1",
        itemName: "House Burger",
        quantity: 2,
        unitPrice: "500.00",
        state: "SERVED",
        version: 4,
        modifiers: [],
    };

    // Unpaid SERVED: shows Reduce qty + Cancel item, hides Change (dish swap)
    await act(async () => {
        root.render(
            h(WaiterOrderItemActions, {
                item: servedItem,
                tableSessionId: "ts-1",
                billPaid: false,
            }),
        );
    });
    assert.ok(host.textContent.includes("Reduce qty"));
    assert.ok(host.textContent.includes("Cancel"));
    assert.ok(!host.textContent.includes("Change"));

    // Click Reduce qty, enter reason, submit
    const reduceBtn = [...host.querySelectorAll("button")].find(
        b => b.textContent === "Reduce qty",
    );
    await act(async () => {
        reduceBtn.click();
    });
    const reasonInput = host.querySelector("input");
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(reasonInput, "Ordered 2 by mistake");
        reasonInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    const submitBtn = [...host.querySelectorAll("button")].find(
        b =>
            b.textContent.includes("Ask manager") ||
            b.textContent.includes("waiter."),
    );
    await act(async () => {
        submitBtn.click();
    });
    assert.equal(sentChanges.length, 1);
    assert.deepEqual(sentChanges[0].requestedChange, { newQuantity: 1 });

    // Paid SERVED: hides all action buttons
    await act(async () => {
        root.render(
            h(WaiterOrderItemActions, {
                item: servedItem,
                tableSessionId: "ts-1",
                billPaid: true,
            }),
        );
    });
    assert.equal(host.querySelectorAll("button").length, 0);
    await act(async () => root.unmount());
    host.remove();
});

test("AdjustOrderItemModal supports Case A (NOT_COOKED) and Case B (COOKED_WASTE) adjustment submission", async () => {
    const calls = [];
    const mocks = makeUiMocks({
        "@/context/services/ordersApi": {
            useAdjustOrderItemQuantityMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(arg);
                        return {
                            data: {
                                orderItemId: arg.orderItemId,
                                quantity: arg.newQuantity,
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
        },
    });
    const AdjustOrderItemModal = loadTsModule(
        "src/domains/orders/ui/AdjustOrderItemModal.tsx",
        mocks,
    ).default;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
        root.render(
            h(AdjustOrderItemModal, {
                item: {
                    orderItemId: "oi-9",
                    itemName: "Special Tibs",
                    quantity: 2,
                    unitPrice: "500.00",
                    version: 3,
                },
                onClose: () => {},
            }),
        );
    });

    const wasteBtn = [...host.querySelectorAll("button")].find(b =>
        b.textContent.includes("Actually Cooked 2 by Mistake"),
    );
    assert.ok(wasteBtn);
    await act(async () => {
        wasteBtn.click();
    });

    const input = host.querySelector("input");
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(input, "Kitchen cooked 2 plates by mistake");
        input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });

    const applyBtn = [...host.querySelectorAll("button")].find(b =>
        b.textContent.includes("Apply Adjustment"),
    );
    await act(async () => {
        applyBtn.click();
    });

    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], {
        orderItemId: "oi-9",
        newQuantity: 1,
        disposition: "COOKED_WASTE",
        reason: "Kitchen cooked 2 plates by mistake",
        expectedVersion: 3,
    });

    await act(async () => root.unmount());
    host.remove();
});

test("ApprovalDetailSideSheet lets Manager/Cashier pick NOT_COOKED vs COOKED_WASTE when approving quantity reduction", async () => {
    const approvedPayloads = [];
    const mocks = makeUiMocks({
        "@/context/services/ordersApi": {
            useApprovalDetailQuery: () => ({
                data: null,
                isFetching: false,
                refetch: async () => ({}),
            }),
            useApproveCancellationRequestMutation: () => [
                async () => ({ unwrap: async () => ({}) }),
                {},
            ],
            useRejectCancellationRequestMutation: () => [
                async () => ({ unwrap: async () => ({}) }),
                {},
            ],
            useApproveChangeRequestMutation: () => [
                arg => ({
                    unwrap: async () => {
                        approvedPayloads.push(arg);
                        return {};
                    },
                }),
                {},
            ],
            useRejectChangeRequestMutation: () => [
                async () => ({ unwrap: async () => ({}) }),
                {},
            ],
        },
    });
    const ApprovalDetailSideSheet = loadTsModule(
        "src/domains/orders/ui/ApprovalDetailSideSheet.tsx",
        mocks,
    ).default;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
        root.render(
            h(ApprovalDetailSideSheet, {
                item: {
                    type: "CHANGE",
                    requestId: "req-1",
                    orderItemId: "oi-2",
                    orderId: "o-1",
                    tableId: "t-1",
                    itemName: "House Burger",
                    quantity: 2,
                    unitPrice: "500.00",
                    lineTotal: "1000.00",
                    currencyCode: "ETB",
                    tableDisplayName: "Table 2",
                    stationName: "Hot Kitchen",
                    itemState: "CHANGE_REQUESTED",
                    stateAtRequest: "SERVED",
                    itemVersion: 5,
                    status: "PENDING",
                    reason: "Mistake",
                    requestedChange: { newQuantity: 1, previousQuantity: 2 },
                    requestedByName: "Dawit",
                    requestedAt: "2026-12-31T10:00:00.000Z",
                },
                onClose: () => {},
            }),
        );
    });

    assert.ok(host.textContent.includes("Human / Key-in Error (Not Cooked)"));
    assert.ok(host.textContent.includes("Actually Cooked by Mistake (Waste)"));

    const approveBtn = [...host.querySelectorAll("button")].find(
        b =>
            b.textContent.includes("Approve") ||
            b.textContent.includes("managerApprovals.approve"),
    );
    await act(async () => {
        approveBtn.click();
    });

    assert.equal(approvedPayloads.length, 1);
    assert.equal(approvedPayloads[0].disposition, "NOT_COOKED");

    await act(async () => root.unmount());
    host.remove();
});

test("F&B sold columns display clean sold count for Case A and mistake/cooked count for Case B", () => {
    const mocks = makeUiMocks({
        "@/domains/catalog/application/menuImages": {
            imageForDish: () => null,
        },
        "./fbReportFormat": { formatFbDateTime: v => v },
    });
    const { buildSoldItemsColumns } = loadTsModule(
        "src/domains/reporting/ui/fb-report/fbReportColumns.tsx",
        mocks,
    );
    const cols = buildSoldItemsColumns(() => {}, makeTranslations("fbReport"));
    const qtyCol = cols.find(c => c.id === "qty");

    const host = document.createElement("div");
    const root = createRoot(host);

    // Case A (no mistake waste)
    act(() => {
        root.render(
            qtyCol.cell({
                quantitySold: 1,
                quantityWastedMistake: 0,
                totalPrepared: 1,
            }),
        );
    });
    assert.ok(!host.textContent.includes("mistake"));

    // Case B (1 sold + 1 mistake = 2 cooked)
    act(() => {
        root.render(
            qtyCol.cell({
                quantitySold: 1,
                quantityWastedMistake: 1,
                totalPrepared: 2,
            }),
        );
    });
    assert.ok(host.textContent.includes("+1 mistake (2 cooked)"));
    act(() => root.unmount());
});

test("AdjustOrderItemModal Paid/Closed settlement supports REFUND_EXCESS and VOID_AND_REOPEN with channel pick", async () => {
    const calls = [];
    const mocks = makeUiMocks({
        "@/context/services/ordersApi": {
            useAdjustOrderItemQuantityMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(arg);
                        return {
                            data: {
                                orderItemId: arg.orderItemId,
                                quantity: arg.newQuantity,
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
        },
    });
    const AdjustOrderItemModal = loadTsModule(
        "src/domains/orders/ui/AdjustOrderItemModal.tsx",
        mocks,
    ).default;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
        root.render(
            h(AdjustOrderItemModal, {
                item: {
                    orderItemId: "oi-paid-1",
                    itemName: "Kitfo",
                    quantity: 2,
                    unitPrice: "500.00",
                    version: 6,
                },
                billContext: {
                    status: "CLOSED",
                    total: "1000.00",
                    amountPaid: "1000.00",
                    canRefundOrVoid: true,
                    payments: [
                        { method: "CASH", status: "SETTLED", amount: "500.00" },
                        {
                            method: "TRANSFER",
                            status: "SETTLED",
                            amount: "500.00",
                        },
                    ],
                },
                onClose: () => {},
            }),
        );
    });

    assert.ok(host.textContent.includes("Paid Bill Settlement"));
    assert.ok(host.textContent.includes("Refund Excess (ETB 500.00)"));

    const transferBtn = [...host.querySelectorAll("button")].find(
        b => b.textContent === "Transfer",
    );
    assert.ok(transferBtn);
    await act(async () => {
        transferBtn.click();
    });

    const input = host.querySelector("input");
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(input, "Closed table had 2 instead of 1");
        input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });

    const applyBtn = [...host.querySelectorAll("button")].find(b =>
        b.textContent.includes("Apply Adjustment"),
    );
    await act(async () => {
        applyBtn.click();
    });

    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], {
        orderItemId: "oi-paid-1",
        newQuantity: 1,
        disposition: "NOT_COOKED",
        reason: "Closed table had 2 instead of 1",
        expectedVersion: 6,
        settlementAction: "REFUND_EXCESS",
        refundMethod: "TRANSFER",
    });

    await act(async () => root.unmount());
    host.remove();
});

test("ClosedBillsAdjustmentBoard filters by table, loads settled bill items, and voids payments", async () => {
    const listQueries = [];
    const voidCalls = [];
    const mocks = makeUiMocks({
        "@/context/services/billingApi": {
            useSettledBillsHistoryQuery: arg => {
                listQueries.push(arg);
                return {
                    data: {
                        data: [
                            {
                                billId: "bill-c-1",
                                billNumber: "B-204",
                                businessDate: "2026-12-31",
                                status: "CLOSED",
                                sessionStatus: "CLOSED",
                                seatingKind: "table",
                                tableId: "tbl-4",
                                tableDisplayName: "Table 4",
                                waiterName: "Dawit",
                                subtotal: "1000.00",
                                cancelledAmount: "0.00",
                                total: "1000.00",
                                amountPaid: "1000.00",
                                generatedAt: "2026-12-31T10:00:00.000Z",
                                paidAt: "2026-12-31T11:00:00.000Z",
                                closedAt: "2026-12-31T11:05:00.000Z",
                                reopenedAt: null,
                                version: 2,
                                dailyCloseLocked: false,
                                roomFolioPosted: false,
                                payments: [],
                            },
                        ],
                        tables: [
                            {
                                tableId: "tbl-4",
                                displayNumber: "4",
                                displayName: "Table 4",
                                locationName: "Main Hall",
                            },
                        ],
                        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
                    },
                    isLoading: false,
                    isFetching: false,
                    isError: false,
                    refetch: async () => ({}),
                };
            },
            useBillAdjustmentDetailQuery: () => ({
                data: {
                    bill: {
                        billId: "bill-c-1",
                        billNumber: "B-204",
                        status: "CLOSED",
                        subtotal: "1000.00",
                        total: "1000.00",
                        amountPaid: "1000.00",
                    },
                    businessDate: "2026-12-31",
                    cancelledAmount: "0.00",
                    sessionStatus: "CLOSED",
                    tableDisplayName: "Table 4",
                    waiterName: "Dawit",
                    dailyCloseLocked: false,
                    roomFolioPosted: false,
                    orderItems: [
                        {
                            orderItemId: "oi-c-1",
                            itemName: "Doro Wat",
                            quantity: 2,
                            unitPrice: "500.00",
                            modifierTotal: "0.00",
                            unitWithModifiers: "500.00",
                            lineTotal: "1000.00",
                            state: "SERVED",
                            version: 4,
                            cancelledAt: null,
                            cancellationReason: null,
                            modifiers: [],
                        },
                    ],
                    payments: [
                        {
                            paymentId: "pay-c-1",
                            method: "CASH",
                            status: "SETTLED",
                            amount: "1000.00",
                            collectorName: "Dawit",
                        },
                    ],
                    auditEvents: [],
                },
                isLoading: false,
                isFetching: false,
                refetch: async () => ({}),
            }),
            useVoidBillPaymentsMutation: () => [
                arg => ({
                    unwrap: async () => {
                        voidCalls.push(arg);
                        return {
                            data: {
                                billId: arg.billId,
                                status: "GENERATED",
                                refundedAmount: "1000.00",
                                affectedPaymentsCount: 1,
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
            useUploadReceiptMutation: () => [
                async () => ({
                    unwrap: async () => ({ file: { id: "f1", path: "/f1" } }),
                }),
                { isLoading: false },
            ],
            useCorrectPaymentChannelMutation: () => [
                async () => ({ unwrap: async () => ({ data: {} }) }),
                { isLoading: false },
            ],
        },
        "@/context/services/paymentBanksApi": {
            useGetEnabledPaymentBanksQuery: () => ({
                data: {
                    data: {
                        banks: [
                            {
                                key: "cbe",
                                label: "CBE",
                                transferChannelHint: "BANK",
                            },
                            {
                                key: "telebirr",
                                label: "Telebirr",
                                transferChannelHint: "TELEBIRR",
                            },
                        ],
                    },
                },
            }),
        },
        "@/context/hooks": {
            useAppSelector: sel =>
                sel({ identity: { session: { branchId: "b1" } } }),
        },
        "@/context/services/ordersApi": {
            useAdjustOrderItemQuantityMutation: () => [
                async () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
        },
        "@/lib/paymentBanks": {
            paymentBankLabel: k => k,
        },
    });

    const ClosedBillsAdjustmentBoard = loadTsModule(
        "src/domains/finance/ui/ClosedBillsAdjustmentBoard.tsx",
        mocks,
    ).default;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
        root.render(h(ClosedBillsAdjustmentBoard));
    });

    assert.ok(host.textContent.includes("Table 4"));
    assert.ok(host.textContent.includes("2× Doro Wat"));

    // Select Table 4 in table filter dropdown
    const tableSelect = host.querySelector("#closed-bills-table-filter");
    assert.ok(tableSelect);
    await act(async () => {
        tableSelect.value = "tbl-4";
        tableSelect.dispatchEvent(
            new window.Event("change", { bubbles: true }),
        );
    });
    assert.equal(listQueries[listQueries.length - 1].tableId, "tbl-4");

    // Open Void Payments & Reopen confirmation and submit
    const voidOpenBtn = [...host.querySelectorAll("button")].find(b =>
        b.textContent.includes("Void Payments & Reopen"),
    );
    assert.ok(voidOpenBtn);
    await act(async () => {
        voidOpenBtn.click();
    });

    const reasonInput = [...host.querySelectorAll("input")].find(el =>
        (el.getAttribute("placeholder") || "").includes("Wrong payment"),
    );
    assert.ok(reasonInput);
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(reasonInput, "Guest paid wrong bill");
        reasonInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });

    const confirmVoidBtn = [...host.querySelectorAll("button")].find(b =>
        b.textContent.includes("Void & Reopen Bill"),
    );
    await act(async () => {
        confirmVoidBtn.click();
    });

    assert.equal(voidCalls.length, 1);
    assert.deepEqual(voidCalls[0], {
        billId: "bill-c-1",
        reason: "Guest paid wrong bill",
        refundMethod: "CASH",
    });

    await act(async () => root.unmount());
    host.remove();
});

test("CorrectPaymentChannelModal switches Cash -> branch lookup bank (CBE) without requiring image upload", async () => {
    const channelCalls = [];
    const mocks = makeUiMocks({
        "@/context/hooks": {
            useAppSelector: sel =>
                sel({ identity: { session: { branchId: "b1" } } }),
        },
        "@/context/services/paymentBanksApi": {
            useGetEnabledPaymentBanksQuery: () => ({
                data: {
                    data: {
                        banks: [
                            {
                                key: "cbe",
                                label: "CBE",
                                transferChannelHint: "BANK",
                            },
                            {
                                key: "awash",
                                label: "Awash",
                                transferChannelHint: "BANK",
                            },
                            {
                                key: "telebirr",
                                label: "Telebirr",
                                transferChannelHint: "TELEBIRR",
                            },
                        ],
                    },
                },
            }),
        },
        "@/context/services/billingApi": {
            useUploadReceiptMutation: () => [
                () => ({
                    unwrap: async () => {
                        throw new Error(
                            "Should not upload when no image picked",
                        );
                    },
                }),
                { isLoading: false },
            ],
            useCorrectPaymentChannelMutation: () => [
                arg => ({
                    unwrap: async () => {
                        channelCalls.push(arg);
                        return { data: arg };
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/lib/paymentBanks": {
            FALLBACK_PAYMENT_BANK_KEYS: ["cbe", "telebirr"],
            paymentBankLabel: k => k,
        },
    });

    const CorrectPaymentChannelModal = loadTsModule(
        "src/domains/payments/ui/CorrectPaymentChannelModal.tsx",
        mocks,
    ).default;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
        root.render(
            h(CorrectPaymentChannelModal, {
                payment: {
                    paymentId: "pay-cash-10",
                    billNumber: "C1-20270101-0010",
                    waiterName: "Agegew",
                    tableName: "Table 12",
                    amount: "2030.00",
                    method: "CASH",
                    channelLabel: "Cash",
                },
                onClose: () => {},
            }),
        );
    });

    const selectEl = host.querySelector("#correct-payment-bank-select");
    assert.ok(selectEl);
    assert.ok(selectEl.textContent.includes("CBE"));
    assert.ok(selectEl.textContent.includes("Awash"));
    assert.ok(selectEl.textContent.includes("Telebirr"));

    await act(async () => {
        selectEl.value = "awash";
        selectEl.dispatchEvent(new window.Event("change", { bubbles: true }));
    });

    const reasonInput = [...host.querySelectorAll("input")].find(el =>
        (el.getAttribute("placeholder") || "").includes("Cash by mistake"),
    );
    assert.ok(reasonInput);
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(reasonInput, "Guest paid via Awash instead of Cash");
        reasonInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });

    const saveBtn = [...host.querySelectorAll("button")].find(b =>
        b.textContent.includes("Save Channel"),
    );
    assert.ok(saveBtn);
    await act(async () => {
        saveBtn.click();
    });

    assert.equal(channelCalls.length, 1);
    assert.deepEqual(channelCalls[0], {
        paymentId: "pay-cash-10",
        method: "TRANSFER",
        bankProvider: "awash",
        transferChannel: "BANK",
        reason: "Guest paid via Awash instead of Cash",
    });

    await act(async () => root.unmount());
    host.remove();
});

test("CashPaymentDetailsReport shows Change button for Manager/Owner, hides it for Cashier, and disables when locked", async () => {
    function renderForRole(role, dailyCloseLocked = false) {
        const mocks = makeUiMocks({
            "next-intl": { useTranslations: () => k => k },
            "@/context/hooks": {
                useAppSelector: sel =>
                    sel({
                        identity: {
                            session: {
                                roleCode: role.toUpperCase(),
                                branchId: "b1",
                            },
                            staff: { role },
                        },
                    }),
            },
            "@/domains/ordering/application/selectors": {
                selectCurrentStaff: s => s.identity?.staff ?? null,
            },
            "@/context/services/managerReportsApi": {
                usePaymentDetailsQuery: () => ({
                    data: {
                        data: {
                            channel: "all",
                            from: "2027-01-01",
                            to: "2027-01-01",
                            totalAmount: "3100.00",
                            totalExtraGap: "0.00",
                            totalCount: 1,
                            waiterSummary: [],
                            items: [
                                {
                                    id: "pay-r-1",
                                    billNumber: "C1-20270101-0001",
                                    paidAt: "2027-01-01T10:00:00.000Z",
                                    waiterName: "Mastewal",
                                    tableName: "Table 72",
                                    method: "CASH",
                                    channel: "cash",
                                    channelLabel: "Cash",
                                    amount: "1000.00",
                                    verifiedAmount: null,
                                    extraGap: "0.00",
                                    reference: null,
                                    receiptImagePath: null,
                                    status: "SETTLED",
                                    dailyCloseLocked,
                                },
                            ],
                            pagination: {
                                page: 1,
                                limit: 15,
                                total: 1,
                                totalPages: 1,
                            },
                        },
                    },
                    isFetching: false,
                    refetch: async () => ({}),
                }),
            },
            "@/context/services/paymentBanksApi": {
                useGetEnabledPaymentBanksQuery: () => ({
                    data: { data: { banks: [] } },
                }),
            },
            "@/context/services/billingApi": {
                useUploadReceiptMutation: () => [
                    async () => ({ unwrap: async () => ({}) }),
                    { isLoading: false },
                ],
                useCorrectPaymentChannelMutation: () => [
                    async () => ({ unwrap: async () => ({}) }),
                    { isLoading: false },
                ],
            },
            "@/lib/paymentBanks": {
                FALLBACK_PAYMENT_BANK_KEYS: ["cbe", "telebirr"],
                paymentBankLabel: k => k,
            },
            "@/domains/payments/ui/PaymentReceiptPreview": {
                __esModule: true,
                default: ({ label }) => h("span", null, label),
            },
        });

        const { CashReport } = loadTsModule(
            "src/domains/reporting/ui/manager-reports/CashPaymentDetailsReport.tsx",
            mocks,
        );

        const host = document.createElement("div");
        document.body.appendChild(host);
        const root = createRoot(host);
        act(() => {
            root.render(
                h(CashReport, {
                    data: {
                        dropCount: 0,
                        cashDropped: "0",
                        cashReceived: "0",
                        pendingDropAmount: "0",
                        disputedAmount: "0",
                        varianceTotal: "0",
                        undroppedCashTotal: "0",
                        collectionsByChannel: [
                            {
                                channel: "cash",
                                label: "CASH",
                                amount: "1000.00",
                                count: 1,
                            },
                        ],
                        byWaiter: [],
                    },
                }),
            );
        });
        const changeBtn = [...host.querySelectorAll("button")].find(b =>
            b.textContent.includes("Change"),
        );
        const cleanup = () => {
            act(() => root.unmount());
            host.remove();
        };
        return { changeBtn, cleanup };
    }

    const mgr = renderForRole("manager", false);
    assert.ok(mgr.changeBtn);
    assert.equal(mgr.changeBtn.disabled, false);
    mgr.cleanup();

    const lockedMgr = renderForRole("manager", true);
    assert.ok(lockedMgr.changeBtn);
    assert.equal(lockedMgr.changeBtn.disabled, true);
    lockedMgr.cleanup();

    const cashier = renderForRole("cashier", false);
    assert.equal(cashier.changeBtn, undefined);
    cashier.cleanup();
});
