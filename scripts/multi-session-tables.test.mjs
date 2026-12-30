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
const noop = () => null;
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
            : ns === "waiterExtra"
              ? waiterMessages.waiterExtra
              : ns === "multiSessionTableSettings"
                ? opsMessages.multiSessionTableSettings
                : ns === "floorUi"
                  ? sharedMessages.floorUi
                  : ns === "common"
                    ? sharedMessages.common
                    : {};
    const t = (key, vars) => {
        let out = dict?.[key] ?? `${ns ? `${ns}.` : ""}${key}`;
        if (vars && typeof out === "string") {
            for (const [k, v] of Object.entries(vars)) {
                out = out.replaceAll(`{${k}}`, String(v));
            }
        }
        return out;
    };
    t.has = key => Boolean(dict && key in dict);
    return t;
}

function clickButton(container, matcher) {
    const btn = Array.from(container.querySelectorAll("button")).find(b =>
        typeof matcher === "string"
            ? b.textContent?.includes(matcher)
            : matcher(b),
    );
    assert.ok(btn, `Expected button matching ${String(matcher)}`);
    btn.click();
}

test("MultiSessionTableSettingsCard displays status and persists toggle updates", async t => {
    const calls = [];
    let currentEnabled = false;
    const mocks = {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/lib/toast": {
            toast: { success: noop, error: noop },
        },
        "@/lib/utils": { cn: (...parts) => parts.filter(Boolean).join(" ") },
        "@/components/custom/molecules/SettingsToggle": {
            __esModule: true,
            default: ({ enabled, onToggle }) =>
                h(
                    "button",
                    {
                        type: "button",
                        "aria-label": "toggle-multi-session",
                        onClick: onToggle,
                    },
                    enabled ? "ON" : "OFF",
                ),
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({
                data: { allowMultipleSessionsPerTable: currentEnabled },
                isLoading: false,
            }),
            useUpdateChefSettingsMutation: () => [
                payload => ({
                    unwrap: async () => {
                        calls.push(payload);
                        currentEnabled = Boolean(
                            payload.allowMultipleSessionsPerTable,
                        );
                        return {
                            allowMultipleSessionsPerTable: currentEnabled,
                        };
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: MultiSessionTableSettingsCard } = loadTsModule(
        "src/domains/floor/ui/MultiSessionTableSettingsCard.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(() => {
        root.unmount();
        container.remove();
    });

    await act(async () => {
        root.render(h(MultiSessionTableSettingsCard, { branchId: "br-1" }));
    });
    assert.match(container.textContent, /Single session \(Default\)/);

    await act(async () => {
        clickButton(
            container,
            b => b.getAttribute("aria-label") === "toggle-multi-session",
        );
    });
    assert.deepEqual(calls[0], {
        branchId: "br-1",
        allowMultipleSessionsPerTable: true,
    });
});

test("WaiterTableDetail handles multi-customer tabs, inline rename, new customer, and excludes static VAT UI", async t => {
    const startCalls = [];
    const renameCalls = [];
    const toastSuccess = [];
    let activeMulti = true;

    const sessionsList = [
        {
            tableSessionId: "sess-1",
            sessionStatus: "ACTIVE_ORDER",
            customerName: "Customer 1",
            guestCount: 1,
            openedAt: "2026-12-30T10:00:00Z",
            primaryWaiterMembershipId: "w-1",
            waiterName: "Hana",
            mine: true,
            readyItemCount: 0,
            cookingItemCount: 1,
            delayedItemCount: 0,
            itemCount: 1,
            version: 1,
        },
        {
            tableSessionId: "sess-2",
            sessionStatus: "OPEN",
            customerName: "Abebe",
            guestCount: 1,
            openedAt: "2026-12-30T10:15:00Z",
            primaryWaiterMembershipId: "w-1",
            waiterName: "Hana",
            mine: true,
            readyItemCount: 1,
            cookingItemCount: 0,
            delayedItemCount: 0,
            itemCount: 1,
            version: 2,
        },
    ];

    const mocks = {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/context/hooks": {
            useAppSelector: () => ({
                staffMembershipId: "w-1",
                shiftSessionId: "shift-1",
                waiterFloorMode: "SHIFT",
                waiterCanGenerateBill: false,
            }),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: () => ({ id: "w-1", name: "Hana" }),
        },
        "@/domains/ordering/application/mapWaiterMenu": {
            lineTotal: (unitPrice, quantity) => Number(unitPrice) * quantity,
        },
        "@/domains/floor/application/groupFloor": {
            tableNumber: table =>
                table.displayNumber ?? table.displayName ?? "8",
        },
        "@/lib/money": {
            formatEtb: val => `ETB ${Number(val).toFixed(2)}`,
        },
        "@/lib/toast": {
            toast: {
                success: (...args) => toastSuccess.push(args),
                error: noop,
                fromUnknown: noop,
            },
        },
        "@/lib/utils": {
            cn: (...parts) => parts.filter(Boolean).join(" "),
        },
        "@/i18n/navigation": {
            Link: ({ children, href }) => h("a", { href }, children),
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) =>
                h("button", { type: "button", ...props }, children),
        },
        "@/components/custom/molecules/Skeletons": {
            TableDetailSkeleton: noop,
        },
        "@/domains/floor/ui/AddOrderMenu": { __esModule: true, default: noop },
        "@/domains/butchery/ui/ClaimMeatOrderButton": {
            __esModule: true,
            default: noop,
        },
        "@/domains/floor/ui/WaiterSessionActionsSheet": {
            __esModule: true,
            default: noop,
        },
        "@/domains/payments/ui/WaiterPaymentPanel": {
            __esModule: true,
            default: noop,
        },
        "@/domains/payments/ui/CashierReceiptModal": {
            CashierReceiptModal: noop,
        },
        "@/domains/floor/ui/WaiterMarkServedButton": {
            __esModule: true,
            default: noop,
        },
        "@/domains/floor/ui/WaiterOrderItemActions": {
            __esModule: true,
            default: noop,
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({
                data: {
                    allowMultipleSessionsPerTable: activeMulti,
                    waiterCanGenerateBill: false,
                },
            }),
        },
        "@/context/services/floorApi": {
            useWaiterTablesQuery: () => ({
                isLoading: false,
                isError: false,
                data: {
                    allowMultipleSessionsPerTable: activeMulti,
                    locations: [],
                    data: [
                        {
                            tableId: "tbl-8",
                            displayName: "Table 8",
                            displayNumber: "8",
                            locationId: "loc-1",
                            locationName: "Main Floor",
                            locationCode: "MAIN",
                            tableStatus: "OCCUPIED",
                            tableSessionId: "sess-1",
                            sessionStatus: "ACTIVE_ORDER",
                            customerName: "Customer 1",
                            visitStartedAt: "2026-12-30T10:00:00Z",
                            guestCount: 1,
                            primaryWaiterMembershipId: "w-1",
                            waiterName: "Hana",
                            assignedWaiterMembershipId: "w-1",
                            assignedWaiterName: "Hana",
                            mine: true,
                            readyItemCount: 1,
                            cookingItemCount: 1,
                            delayedItemCount: 0,
                            version: 1,
                            openSessionCount: sessionsList.length,
                            sessions: sessionsList,
                        },
                    ],
                },
            }),
            useStartTableSessionMutation: () => [
                payload => ({
                    unwrap: async () => {
                        startCalls.push(payload);
                        return {
                            tableSessionId: "sess-3",
                            customerName: "Customer 3",
                        };
                    },
                }),
                { isLoading: false },
            ],
            useUpdateTableSessionCustomerNameMutation: () => [
                payload => ({
                    unwrap: async () => {
                        renameCalls.push(payload);
                        return {
                            tableSessionId: payload.tableSessionId,
                            customerName: payload.customerName,
                        };
                    },
                }),
                { isLoading: false },
            ],
            useCloseTableSessionMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
        },
        "@/context/services/ordersApi": {
            useTableSessionOrdersQuery: sessionId => ({
                data: {
                    data: [
                        {
                            orderId: `ord-${sessionId}`,
                            confirmedAt: "2026-12-30T10:00:00Z",
                            items: [
                                {
                                    orderItemId: `item-${sessionId}`,
                                    itemName:
                                        sessionId === "sess-2"
                                            ? "Kitfo Special"
                                            : "Doro Wat",
                                    stationName: "Kitchen",
                                    specialInstruction: null,
                                    state: "SERVED",
                                    quantity: 1,
                                    unitPrice:
                                        sessionId === "sess-2" ? "380" : "150",
                                    modifiers: [],
                                },
                            ],
                        },
                    ],
                },
            }),
            useSendToKitchenMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useMarkOrderItemServedMutation: () => [noop, { isLoading: false }],
        },
        "@/context/services/billingApi": {
            useSessionBillQuery: sessionId => ({
                data: {
                    bill: null,
                    billRequest: null,
                    tableSession: {
                        tableSessionId: sessionId,
                        status:
                            sessionId === "sess-2" ? "OPEN" : "ACTIVE_ORDER",
                        version: sessionId === "sess-2" ? 2 : 1,
                    },
                },
                refetch: async () => ({
                    unwrap: async () => ({}),
                }),
            }),
            useRequestBillMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useGenerateTableBillMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useCancelBillRequestMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
        },
    };

    const { default: WaiterTableDetail } = loadTsModule(
        "src/domains/floor/ui/WaiterTableDetail.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(() => {
        root.unmount();
        container.remove();
    });

    await act(async () => {
        root.render(h(WaiterTableDetail, { tableId: "tbl-8" }));
    });

    // 1. VAT UI removal verified
    assert.doesNotMatch(container.textContent, /Inclusive 15% VAT/i);
    assert.doesNotMatch(container.textContent, /Tax & Service/i);

    // 2. Both customer tabs + "+ New customer" visible, initial tab = sess-1 (Doro Wat, ETB 150.00)
    assert.match(container.textContent, /Customer 1/);
    assert.match(container.textContent, /Abebe/);
    assert.match(container.textContent, /New customer/);
    assert.match(container.textContent, /Doro Wat/);
    assert.match(container.textContent, /ETB 150\.00/);
    assert.match(container.textContent, /Table 8 · Customer 1/);

    // 3. Switch to Abebe tab -> Kitfo Special, ETB 380.00 & badge updates to Table 8 · Abebe
    await act(async () => {
        clickButton(container, "Abebe");
    });
    assert.match(container.textContent, /Kitfo Special/);
    assert.match(container.textContent, /ETB 380\.00/);
    assert.match(container.textContent, /Table 8 · Abebe/);

    // 4. Rename Abebe -> Selam
    await act(async () => {
        clickButton(
            container,
            b => b.getAttribute("aria-label") === "Edit customer name",
        );
    });
    const input = container.querySelector("input[type='text']");
    assert.ok(input, "Expected inline rename input");
    const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
    ).set;
    await act(async () => {
        setter.call(input, "Selam");
        input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await act(async () => {
        clickButton(container, b => b.textContent?.trim() === "Save");
    });
    assert.deepEqual(renameCalls[0], {
        tableSessionId: "sess-2",
        customerName: "Selam",
        expectedVersion: 2,
    });

    // 5. Open a new customer tab (+ New customer)
    await act(async () => {
        clickButton(container, "New customer");
    });
    assert.deepEqual(startCalls[0], { tableId: "tbl-8" });
    assert.ok(toastSuccess.length >= 2);
});

test("WaiterTableDetail hides multi-session controls when branch setting is OFF", async t => {
    const mocks = {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/context/hooks": {
            useAppSelector: () => ({
                staffMembershipId: "w-1",
                shiftSessionId: "shift-1",
                waiterFloorMode: "SHIFT",
                waiterCanGenerateBill: false,
            }),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: () => ({ id: "w-1", name: "Hana" }),
        },
        "@/domains/ordering/application/mapWaiterMenu": {
            lineTotal: (unitPrice, quantity) => Number(unitPrice) * quantity,
        },
        "@/domains/floor/application/groupFloor": {
            tableNumber: table => table.displayNumber ?? "3",
        },
        "@/lib/money": { formatEtb: val => `ETB ${Number(val).toFixed(2)}` },
        "@/lib/toast": {
            toast: { success: noop, error: noop, fromUnknown: noop },
        },
        "@/lib/utils": { cn: (...p) => p.filter(Boolean).join(" ") },
        "@/i18n/navigation": {
            Link: ({ children, href }) => h("a", { href }, children),
        },
        "@/components/ui/button": {
            Button: ({ children, ...p }) =>
                h("button", { type: "button", ...p }, children),
        },
        "@/components/custom/molecules/Skeletons": {
            TableDetailSkeleton: noop,
        },
        "@/domains/floor/ui/AddOrderMenu": { __esModule: true, default: noop },
        "@/domains/butchery/ui/ClaimMeatOrderButton": {
            __esModule: true,
            default: noop,
        },
        "@/domains/floor/ui/WaiterSessionActionsSheet": {
            __esModule: true,
            default: noop,
        },
        "@/domains/payments/ui/WaiterPaymentPanel": {
            __esModule: true,
            default: noop,
        },
        "@/domains/payments/ui/CashierReceiptModal": {
            CashierReceiptModal: noop,
        },
        "@/domains/floor/ui/table-detail/TableTickets": {
            __esModule: true,
            default: noop,
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({
                data: {
                    allowMultipleSessionsPerTable: false,
                    waiterCanGenerateBill: false,
                },
            }),
        },
        "@/context/services/floorApi": {
            useWaiterTablesQuery: () => ({
                isLoading: false,
                isError: false,
                data: {
                    allowMultipleSessionsPerTable: false,
                    locations: [],
                    data: [
                        {
                            tableId: "tbl-3",
                            displayName: "Table 3",
                            displayNumber: "3",
                            locationId: "loc-1",
                            locationName: "Main Floor",
                            locationCode: "MAIN",
                            tableStatus: "OCCUPIED",
                            tableSessionId: "sess-single",
                            sessionStatus: "OPEN",
                            customerName: null,
                            visitStartedAt: "2026-12-30T10:00:00Z",
                            guestCount: 2,
                            primaryWaiterMembershipId: "w-1",
                            waiterName: "Hana",
                            assignedWaiterMembershipId: "w-1",
                            assignedWaiterName: "Hana",
                            mine: true,
                            readyItemCount: 0,
                            cookingItemCount: 0,
                            delayedItemCount: 0,
                            version: 1,
                            openSessionCount: 1,
                            sessions: [],
                        },
                    ],
                },
            }),
            useStartTableSessionMutation: () => [noop, { isLoading: false }],
            useUpdateTableSessionCustomerNameMutation: () => [
                noop,
                { isLoading: false },
            ],
            useCloseTableSessionMutation: () => [noop, { isLoading: false }],
        },
        "@/context/services/ordersApi": {
            useTableSessionOrdersQuery: () => ({ data: { data: [] } }),
            useSendToKitchenMutation: () => [noop, { isLoading: false }],
        },
        "@/context/services/billingApi": {
            useSessionBillQuery: () => ({
                data: {
                    bill: null,
                    billRequest: null,
                    tableSession: {
                        tableSessionId: "sess-single",
                        status: "OPEN",
                        version: 1,
                    },
                },
            }),
            useRequestBillMutation: () => [noop, { isLoading: false }],
            useGenerateTableBillMutation: () => [noop, { isLoading: false }],
            useCancelBillRequestMutation: () => [noop, { isLoading: false }],
        },
    };

    const { default: WaiterTableDetail } = loadTsModule(
        "src/domains/floor/ui/WaiterTableDetail.tsx",
        mocks,
    );
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(() => {
        root.unmount();
        container.remove();
    });

    await act(async () => {
        root.render(h(WaiterTableDetail, { tableId: "tbl-3" }));
    });

    assert.doesNotMatch(container.textContent, /New customer/);
    assert.doesNotMatch(container.textContent, /Inclusive 15% VAT/i);
    assert.match(container.textContent, /Table 3/);
});

test("CashierBillRequests displays distinct customer tabs on the same table cleanly", async t => {
    const cashierMessages = JSON.parse(
        readFileSync(
            new URL("../src/locales/en/cashier.json", import.meta.url),
            "utf8",
        ),
    );
    const makeCashierT = ns => {
        const dict =
            ns === "cashier"
                ? cashierMessages.cashier
                : ns === "cashierExtra"
                  ? cashierMessages.cashierExtra
                  : ns === "managerApprovals"
                    ? opsMessages.managerApprovals
                    : sharedMessages.common;
        const fn = (k, vars) => {
            let s = dict?.[k] ?? k;
            if (vars) {
                for (const [vk, vv] of Object.entries(vars)) {
                    s = s.replaceAll(`{${vk}}`, String(vv));
                }
            }
            return s;
        };
        fn.has = k => Boolean(dict && k in dict);
        return fn;
    };

    const mocks = {
        "next-intl": { useTranslations: makeCashierT },
        "next/navigation": {
            useSearchParams: () => new URLSearchParams(""),
        },
        "@/context/hooks": {
            useAppSelector: () => "Cashier Selam",
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/lib/apiError": { asApiError: e => e },
        "@/lib/money": { formatEtb: v => `ETB ${Number(v).toFixed(2)}` },
        "@/lib/toast": {
            toast: { success: noop, error: noop, fromUnknown: noop },
        },
        "@/lib/utils": { cn: (...p) => p.filter(Boolean).join(" ") },
        "@/i18n/navigation": {
            Link: ({ children, href }) => h("a", { href }, children),
        },
        "@/components/ui/button": {
            Button: ({ children, ...p }) =>
                h("button", { type: "button", ...p }, children),
        },
        "@/domains/identity/domain/shift": {
            checkShiftExpiry: () => ({ isPast: false, minutesOverdue: 0 }),
        },
        "@/context/services/shiftsApi": {
            useCurrentShiftQuery: () => ({ data: { clockedIn: true } }),
        },
        "@/components/custom/molecules/Skeletons": {
            CashierBillsSkeleton: noop,
        },
        "@/domains/payments/ui/CashierReceiptModal": {
            CashierReceiptModal: noop,
        },
        "@/components/custom/organisms/DataTable": {
            __esModule: true,
            default: ({ data, columns }) =>
                h(
                    "table",
                    null,
                    h(
                        "tbody",
                        null,
                        data.map((row, idx) =>
                            h(
                                "tr",
                                { key: idx },
                                columns.map(col =>
                                    h("td", { key: col.id }, col.cell(row)),
                                ),
                            ),
                        ),
                    ),
                ),
        },
        "@/context/services/billingApi": {
            useCashierBillRequestsQuery: () => ({
                isLoading: false,
                isError: false,
                data: {
                    data: [
                        {
                            billRequestId: "br-1",
                            tableSessionId: "s-1",
                            tableDisplayName: "8 · Customer 1",
                            customerName: "Customer 1",
                            waiter: {
                                membershipId: "w-1",
                                displayName: "Hana",
                            },
                            requestedAt: "2026-12-30T10:00:00Z",
                            requestAgeSeconds: 120,
                            estimatedAmount: "150.00",
                            currencyCode: "ETB",
                            expectedTableSessionVersion: 1,
                            warnings: [],
                        },
                        {
                            billRequestId: "br-2",
                            tableSessionId: "s-2",
                            tableDisplayName: "8 · Abebe",
                            customerName: "Abebe",
                            waiter: {
                                membershipId: "w-2",
                                displayName: "Dawit",
                            },
                            requestedAt: "2026-12-30T10:02:00Z",
                            requestAgeSeconds: 60,
                            estimatedAmount: "380.00",
                            currencyCode: "ETB",
                            expectedTableSessionVersion: 2,
                            warnings: [],
                        },
                    ],
                },
            }),
            useCashierActiveBillsQuery: () => ({
                isLoading: false,
                isError: false,
                data: {
                    data: [
                        {
                            billId: "bill-1",
                            billNumber: "MAIN-0001",
                            tableDisplayName: "8 · Customer 1",
                            waiterName: "Hana",
                            total: "150.00",
                            amountPaid: "0.00",
                            status: "GENERATED",
                            currencyCode: "ETB",
                            subtotal: "150.00",
                            generatedAt: "2026-12-30T10:04:00Z",
                            paidAt: null,
                            version: 1,
                            lines: [],
                        },
                    ],
                },
            }),
            useGenerateBillMutation: () => [noop, { isLoading: false }],
            usePostBillToRoomFolioMutation: () => [noop, { isLoading: false }],
        },
    };

    const { default: CashierBillRequests } = loadTsModule(
        "src/domains/payments/ui/CashierBillRequests.tsx",
        mocks,
    );
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(() => {
        root.unmount();
        container.remove();
    });

    await act(async () => {
        root.render(h(CashierBillRequests));
    });

    assert.match(container.textContent, /8 · Customer 1/);
    assert.match(container.textContent, /8 · Abebe/);
    assert.match(container.textContent, /ETB 150\.00/);
    assert.match(container.textContent, /ETB 380\.00/);
});
