import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, after } from "node:test";
import { createRequire } from "node:module";
import { Window } from "happy-dom";
import { load, source } from "./identity-test-utils.mjs";
const window = new Window();
Object.assign(globalThis, {
    window,
    File: window.File,
    document: window.document,
    HTMLElement: window.HTMLElement,
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
    requestAnimationFrame: fn => fn(),
});
after(() => window.close());
const require = createRequire(import.meta.url);
const { createRoot } = require("react-dom/client");
const { act, createElement: h } = require("react");
const noop = () => null;
const enCashier = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/cashier.json", import.meta.url),
        "utf8",
    ),
);
function makeJsonTranslator(bundle = {}) {
    const fn = (key, values = {}) => {
        const raw = bundle[key];
        if (typeof raw !== "string") return key;
        return raw.replace(/\{(\w+)\}/g, (_, k) =>
            k in values ? String(values[k]) : `{${k}}`,
        );
    };
    return Object.assign(fn, {
        has: key => typeof bundle[key] === "string",
        rich: (key, values = {}) => fn(key, values),
    });
}
const paths = [
    "catalog/ui/print-menu/PrintMenuTemplateSheets",
    "catalog/ui/AddMenuItemSheet",
    "floor/ui/ManagerFloorConfig",
    "floor/ui/AddOrderMenu",
    "fulfillment/ui/StationCounterPage",
    "floor/ui/WaiterTableDetail",
    "payments/ui/WaiterPaymentPanel",
    "cash/ui/CashCustodyBoard",
];
const stationId = "a1111111-1111-4111-8111-111111111111";
const dish = {
    id: "food",
    name: "Coffee",
    price: 25,
    category: "Drinks",
    categoryName: "Drinks",
    description: "Fresh",
    modifierGroups: [],
    stationId,
    available: true,
    expectedPreparationMinutes: 10,
    version: 3,
};
const bill = {
    billId: "bill",
    total: "120",
    amountPaid: "20",
    version: 4,
    status: "OPEN",
};
async function mount(t, index, props = {}, settings = {}) {
    const events = [],
        queries = [];
    const station = {
        id: stationId,
        name: "Coffee",
        code: "BARISTA",
        directOrderEnabled: true,
    };
    const state = {
        station: { stations: [] },
        identity: {
            session: {
                stationId,
                shiftSessionId: "shift",
                ...settings.session,
            },
        },
    };
    const responses = {
        useGetStationsQuery: [station],
        useAdminMenuMetaQuery: {
            data: {
                stations: [station],
                categories: [{ id: "cat", name: "Drinks" }],
            },
        },
        useAdminFloorLayoutQuery: { data: [] },
        useWaiterMenuQuery: { items: [dish], categories: [] },
        useGetStationDirectContextQuery: {
            station,
            items: [dish],
            orders: [],
            waiters: [],
            callerShiftSessionId: "shift",
        },
        useWaiterTablesQuery: {
            data: [
                {
                    tableId: "table",
                    displayName: "T1",
                    mine: true,
                    readyItemCount: 0,
                    cookingItemCount: 0,
                    ...settings.table,
                },
            ],
        },
        useTableSessionOrdersQuery: { data: [] },
        useGetCashCustodyOverviewQuery: {
            branches: [{ id: "b", name: "North" }],
        },
        ...settings.data,
    };
    const api = new Proxy(
        {},
        {
            get(_, name) {
                if (name.endsWith("Mutation"))
                    return () => [
                        args => ({
                            unwrap: async () => {
                                events.push([name, args]);
                                if (settings.fail) throw new Error("Failed");
                                return {
                                    outsideOrderId: "o",
                                    version: 7,
                                    ...settings.result,
                                };
                            },
                        }),
                        { isLoading: false },
                    ];
                return (...args) => {
                    queries.push([name, ...args]);
                    return { data: responses[name], refetch: noop };
                };
            },
        },
    );
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns =>
                ns === "cashCustody"
                    ? makeJsonTranslator(enCashier.cashCustody)
                    : Object.assign(k => k, { has: () => true }),
        },
        "next/image": noop,
        "@/context/hooks": { useAppSelector: pick => pick(state) },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: () => ({ id: "w", name: "Mimi" }),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({ pollingInterval: 5000 }),
        },
        "@/domains/inventory/ui/board/useInventoryLookup": {
            useIngredientLookup: () => ({
                rows: [],
                controls: {},
                remember: noop,
            }),
        },
        "@/domains/catalog/application/mapAdminMenu": {
            adminMenuItemToCatalog: i => i,
            filePublicUrl: s => s,
            catalogModifiersToApi: () => [],
        },
        "@/domains/ordering/application/mapWaiterMenu": {
            toCatalogMenuItem: i => i,
            lineTotal: (price, qty) => Number(price) * qty,
        },
        "@/domains/floor/application/groupFloor": { tableNumber: () => 1 },
        "@/components/common/GoldenClocheLogo": { GoldenClocheLogo: noop },
        "@/components/common/QrCodeSvg": {
            QrCodeSvg: ({ value }) => h("span", null, value),
        },
        "@/components/custom/organisms/DashboardFrame": "main",
        "@/components/ui/button": {
            Button: ({ variant, size, asChild, ...p }) => h("button", p),
        },
        "@/components/ui/input": { Input: "input" },
        "@/components/ui/badge": { Badge: "span" },
        "@/components/ui/form": {
            Form: require("react-hook-form").FormProvider,
            FormField: require("react-hook-form").Controller,
            FormItem: "div",
            FormLabel: "label",
            FormControl: "div",
            FormMessage: noop,
        },
        "@/i18n/navigation": {
            Link: "a",
            usePathname: () => "/manager/tables",
        },
        "@/lib/money": { formatEtb: String },
        "@/lib/ids": { createId: () => "line" },
        "@/lib/ethiopian-calendar": { formatDateRangeLabel: () => "Today" },
        "@/lib/toast": {
            toast: {
                info: noop,
                success: noop,
                error: noop,
                fromUnknown: noop,
            },
        },
        "@/lib/utils": { cn: (...v) => v.filter(Boolean).join(" ") },
    };
    for (const n of [
        "menu",
        "qrMenu",
        "stations",
        "floor",
        "orders",
        "cash",
        "billing",
        "paymentBanks",
    ])
        mocks["@/context/services/" + n + "Api"] = api;
    for (const n of [
        "components/common/RestorchLoader",
        "components/custom/organisms/PageHeader",
        "components/custom/organisms/DataTable",
        "components/custom/molecules/DualCalendarDatePicker",
        "domains/floor/ui/CustomizeItemSheet",
        "domains/cash/ui/WaiterCashDropPanel",
        "domains/payments/ui/WaiterPaymentsPanel",
        "domains/payments/ui/WaiterPaymentPanel",
        "domains/floor/ui/AddOrderMenu",
        "domains/payments/ui/CameraCapture",
        "domains/payments/ui/CashierReceiptModal",
        "domains/floor/ui/WaiterSessionActionsSheet",
        "domains/floor/ui/WaiterMarkServedButton",
        "domains/floor/ui/WaiterOrderItemActions",
        "domains/butchery/ui/ClaimMeatOrderButton",
    ])
        mocks["@/" + n] = noop;
    for (const n of [
        "components/common/RestorchSpinner",
        "components/custom/molecules/Skeletons",
        "components/ui/checkbox",
        "components/ui/textarea",
        "domains/inventory/ui/materials/UnitPicker",
        "domains/floor/ui/ManagerDiningTableCard",
    ])
        mocks["@/" + n] = new Proxy({}, { get: () => noop });
    mocks["@/domains/payments/ui/CameraCapture"] = ({ onCapture }) =>
        h(
            "button",
            { onClick: () => onCapture("data:image/jpeg;base64,AA==") },
            "Simulate capture",
        );
    const page = load(new URL("domains/" + paths[index], source), mocks);
    const Screen = page[settings.template || "default"];
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
        localStorage.clear();
    });
    await act(async () =>
        root.render(
            h(Screen, { onClose: () => events.push(["close"]), ...props }),
        ),
    );
    const find = label =>
        [...el.querySelectorAll("button")].find(b =>
            b.textContent.trim().startsWith(label),
        );
    const click = async label => {
        const b = find(label);
        assert.ok(
            b,
            "Missing " + label + " in " + el.textContent.slice(0, 380),
        );
        await act(async () => b.click());
    };
    return { el, events, queries, click, find };
}
for (const template of ["AuroraMenuSheet", "BreakfastMenuSheet"])
    test(template + " displays menu entries", async t => {
        const m = await mount(
            t,
            0,
            {
                title: "House Caf?",
                subtitle: "Today",
                categories: [{ name: "Drinks", items: [dish] }],
                showDescriptions: true,
                footerNote: "Welcome",
                qrHeadline: "Menu",
                qrSubtext: "Scan",
            },
            { template },
        );
        assert.match(m.el.textContent, /Coffee/);
        assert.match(m.el.textContent, /Drinks/);
    });
test("menu update preserves version and decimal price", async t => {
    const m = await mount(t, 1, { isOpen: true, initialItem: dish });
    await act(async () =>
        m.el
            .querySelector("form")
            .dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            ),
    );
    assert.equal(m.events[0]?.[0], "useUpdateAdminMenuItemMutation");
    assert.equal(m.events[0][1].body.expectedVersion, 3);
    assert.equal(m.events[0][1].body.price, "25.00");
    assert.equal(m.events[1][0], "close");
});
test("floor switches between bulk and individual creation", async t => {
    const m = await mount(t, 2);
    await m.click("createModeMany");
    assert.ok(m.find("addManyTables"));
    await m.click("createModeOne");
    assert.ok(m.find("addTable"));
    assert.deepEqual(m.events, []);
});
for (const kind of ["tableSession", "roomSession", "outsideOrder"])
    test(kind + " sends the correct order version", async t => {
        const m = await mount(t, 3, {
            [kind + "Id"]: "id",
            expectedVersion: 8,
        });
        await m.click("add");
        await m.click("sendToStationsDetail");
        const [name, payload] = m.events[0];
        assert.equal(name, "useConfirmOrderMutation");
        assert.equal(payload[kind + "Id"], "id");
        assert.equal(
            payload[
                "expected" + kind[0].toUpperCase() + kind.slice(1) + "Version"
            ],
            8,
        );
        assert.equal(payload.items[0].menuItemId, "food");
        assert.equal(m.events[1][0], "close");
    });
test("counter requests bill only after order creation", async t => {
    const m = await mount(t, 4, { role: "barista" });
    await m.click("chairShort");
    await m.click("Coffee");
    await m.click("placeAndRequestBill");
    assert.equal(m.events[0][0], "useCreateStationDirectOrderMutation");
    assert.deepEqual(m.events[1], [
        "useRequestOutsideOrderBillMutation",
        { outsideOrderId: "o", expectedOutsideOrderVersion: 7 },
    ]);
});
test("waiter starts the intended table session and uses live refresh", async t => {
    const m = await mount(t, 5, { tableId: "table" });
    await m.click("startSession");
    assert.deepEqual(m.events, [
        ["useStartTableSessionMutation", { tableId: "table" }],
    ]);
    assert.equal(
        m.queries.find(q => q[0] === "useWaiterTablesQuery")[2].pollingInterval,
        5000,
    );
});
test("off-shift waiter cannot open a table", async t => {
    const m = await mount(
        t,
        5,
        { tableId: "table" },
        { session: { shiftSessionId: null } },
    );
    assert.ok(!m.find("startSession"));
});
test("cash collection sends remaining amount and bill version", async t => {
    let done = 0;
    const m = await mount(t, 6, {
        bill,
        tableSessionId: "ts",
        onSuccess: () => done++,
    });
    await m.click("collectCash");
    assert.deepEqual(m.events, [
        [
            "usePayCashMutation",
            {
                billId: "bill",
                tableSessionId: "ts",
                amount: "100.00",
                cashTendered: "100.00",
                expectedBillVersion: 4,
            },
        ],
    ]);
    assert.equal(done, 1);
});
test("cashier mode hides cash collection", async t => {
    const m = await mount(t, 6, {
        bill,
        tableSessionId: "ts",
        hideCashCollection: true,
    });
    assert.ok(!m.find("collectCash"));
});
test("cash oversight keeps ten second polling and changes tabs without mutations", async t => {
    const m = await mount(t, 7, { isOwner: true });
    assert.equal(m.queries[0][2].pollingInterval, 10000);
    await m.click("Drawers");
    await m.click("Drops");
    await m.click("Waiters");
    assert.deepEqual(m.events, []);
});

test("floor creation sends a single named location", async t => {
    const m = await mount(t, 2);
    const input = m.el.querySelector('input[placeholder="placePlaceholder"]');
    await act(async () => {
        Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set.call(input, "Terrace");
        input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await m.click("addPlace");
    assert.deepEqual(m.events, [
        ["useCreateTableLocationMutation", { name: "Terrace", isVip: false }],
    ]);
});
test("order failure retains the draft without closing the menu", async t => {
    const m = await mount(
        t,
        3,
        { tableSessionId: "t", expectedVersion: 3 },
        { fail: true },
    );
    await m.click("add");
    await m.click("sendToStationsDetail");
    assert.equal(m.events.length, 1);
    assert.match(m.el.textContent, /Could not send/);
    assert.ok(m.find("sendToStationsDetail"));
});
test("station does not request a bill after failed order creation", async t => {
    const m = await mount(t, 4, { role: "barista" }, { fail: true });
    await m.click("chairShort");
    await m.click("Coffee");
    await m.click("placeAndRequestBill");
    assert.deepEqual(
        m.events.map(e => e[0]),
        ["useCreateStationDirectOrderMutation"],
    );
});
for (const generate of [true, false])
    test(
        "waiter bill permission " +
            generate +
            " uses the current session version",
        async t => {
            const m = await mount(
                t,
                5,
                { tableId: "table" },
                {
                    session: { waiterCanGenerateBill: generate },
                    table: {
                        sessionStatus: "ACTIVE_ORDER",
                        tableSessionId: "s",
                        version: 3,
                    },
                    data: {
                        useTableSessionOrdersQuery: {
                            data: [
                                {
                                    orderId: "order",
                                    confirmedAt: "2026-01-01T00:00:00Z",
                                    items: [
                                        {
                                            orderItemId: "l",
                                            state: "SERVED",
                                            itemName: "Coffee",
                                            unitPrice: "25",
                                            quantity: 1,
                                            modifiers: [],
                                        },
                                    ],
                                },
                            ],
                        },
                    },
                },
            );
            await m.click(generate ? "generateBill" : "requestBill");
            assert.deepEqual(m.events, [
                [
                    generate
                        ? "useGenerateTableBillMutation"
                        : "useRequestBillMutation",
                    { tableSessionId: "s", expectedTableSessionVersion: 3 },
                ],
            ]);
        },
    );
test("partial cash and unsuccessful payments do not close the bill", async t => {
    for (const opts of [
        { result: { remainingAmount: "10" } },
        { fail: true },
    ]) {
        let done = 0;
        const m = await mount(
            t,
            6,
            { bill, tableSessionId: "ts", onSuccess: () => done++ },
            opts,
        );
        await m.click("collectCash");
        assert.equal(done, 0);
        assert.equal(m.events.length, 1);
    }
});
test("receipt capture extracts the bank reference and settles against the same bill version", async t => {
    const m = await mount(
        t,
        6,
        { bill, tableSessionId: "ts" },
        {
            result: {
                reference: "FT1234567",
                bankProvider: "cbe",
                file: { id: "receipt" },
            },
        },
    );
    await m.click("scanReceipt");
    await m.click("Simulate capture");
    assert.deepEqual(
        m.events.map(e => e[0]),
        [
            "useExtractReceiptMutation",
            "useUploadReceiptMutation",
            "usePayTransferMutation",
        ],
    );
    const payload = m.events[2][1];
    assert.equal(payload.reference, "FT1234567");
    assert.equal(payload.amount, "100.00");
    assert.equal(payload.expectedBillVersion, 4);
    assert.equal(payload.fileId, "receipt");
});
test("cash dispute needs explicit confirmation and uses its dispute identifier", async t => {
    const m = await mount(
        t,
        7,
        { isOwner: true },
        {
            data: {
                useGetCashCustodyOverviewQuery: {
                    recentDrops: [
                        {
                            id: "drop",
                            disputeId: "dispute",
                            status: "DISPUTED",
                            waiterName: "Sam",
                            cashierName: "Tina",
                            branchName: "North",
                            declaredAmount: "100",
                            countedAmount: "95",
                        },
                    ],
                },
            },
        },
    );
    await m.click("Drops");
    await m.click("Resolve Dispute");
    assert.equal(m.events.length, 0);
    await m.click("Confirm Resolution");
    assert.equal(m.events[0][1].disputeId, "dispute");
    assert.equal(m.events[0][1].resolution, "ACCEPT_COUNTED");
});
