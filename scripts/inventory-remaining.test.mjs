import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window();
Object.assign(globalThis, {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
const noop = () => null;

const REPO_SRC = new URL("../src/", import.meta.url);

function loadModule(entryRelOrUrl, mocks, cache = new Map()) {
    const fileUrl =
        entryRelOrUrl instanceof URL
            ? entryRelOrUrl
            : new URL(`../src/${entryRelOrUrl}`, import.meta.url);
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
            const rel = id.slice(2);
            const base = new URL(rel, REPO_SRC);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadModule(candidate, mocks, cache);
                }
            }
        }
        if (id.startsWith(".")) {
            const base = new URL(id, fileUrl);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadModule(candidate, mocks, cache);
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

function makeMutation(calls, name, returnData = { id: "created-1" }) {
    return () => [
        args => ({
            unwrap: async () => {
                calls.push([name, args]);
                return { data: returnData };
            },
        }),
        { isLoading: false },
    ];
}

function makeTranslations(namespace = "") {
    const t = (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${namespace ? `${namespace}.` : ""}${key}${suffix}`;
    };
    t.has = () => true;
    t.rich = (key, vars) => {
        const cleanVars = vars
            ? Object.fromEntries(
                  Object.entries(vars).filter(([, v]) => typeof v !== "function"),
              )
            : undefined;
        const suffix =
            cleanVars && Object.keys(cleanVars).length
                ? `:${JSON.stringify(cleanVars)}`
                : "";
        return `${namespace ? `${namespace}.` : ""}${key}${suffix}`;
    };
    return t;
}

function setControlValue(el, value) {
    const propsKey = Object.keys(el).find(k => k.startsWith("__reactProps"));
    if (propsKey && typeof el[propsKey]?.onChange === "function") {
        el[propsKey].onChange({ target: { value } });
        return;
    }
    el.value = value;
    el.dispatchEvent(new window.Event("change", { bubbles: true }));
}

function submitForm(form) {
    const propsKey = Object.keys(form).find(k => k.startsWith("__reactProps"));
    if (propsKey && typeof form[propsKey]?.onSubmit === "function") {
        form[propsKey].onSubmit({ preventDefault() {} });
        return;
    }
    form.dispatchEvent(
        new window.Event("submit", { bubbles: true, cancelable: true }),
    );
}

function makeCommonMocks(calls) {
    return {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/molecules/EmptyState": ({ title, description }) =>
            h("div", { "data-empty": "1" }, title, " ", description),
        "@/components/custom/molecules/UnderlineTabs": ({
            tabs,
            value,
            onChange,
            endSlot,
        }) =>
            h(
                "div",
                { "data-tabs": value },
                tabs.map(tb =>
                    h(
                        "button",
                        {
                            key: tb.id,
                            type: "button",
                            "data-tab": tb.id,
                            onClick: () => onChange(tb.id),
                        },
                        `${tb.label}${tb.count != null ? ` (${tb.count})` : ""}`,
                    ),
                ),
                endSlot,
            ),
        "@/components/custom/organisms/DataTable": ({
            columns,
            data,
            rowKey,
            empty,
            onRowClick,
        }) =>
            data.length === 0
                ? empty ?? h("div", null, "empty")
                : h(
                      "table",
                      null,
                      h(
                          "tbody",
                          null,
                          data.map(row =>
                              h(
                                  "tr",
                                  {
                                      key: rowKey(row),
                                      "data-row-key": rowKey(row),
                                      onClick: onRowClick
                                          ? () => onRowClick(row)
                                          : undefined,
                                  },
                                  columns.map(col =>
                                      h("td", { key: col.id }, col.cell(row)),
                                  ),
                              ),
                          ),
                      ),
                  ),
        "@/components/custom/organisms/DashboardFrame": ({ children }) =>
            h("div", { "data-dashboard-frame": "1" }, children),
        "@/components/custom/organisms/PageHeader": ({ title, description }) =>
            h("header", null, h("h1", null, title), h("p", null, description)),
        "@/domains/inventory/application/inventoryMoneyVisibility": {
            useCanSeeInventoryMoney: () => true,
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker": {
            __esModule: true,
            default: ({ value, onChange, presets }) =>
                h(
                    "div",
                    { "data-range-picker": value.preset },
                    presets.map(p =>
                        h(
                            "button",
                            {
                                key: p,
                                type: "button",
                                "data-range-preset": p,
                                onClick: () => onChange({ preset: p }),
                            },
                            p,
                        ),
                    ),
                ),
            toAnalyticsQuery: state =>
                state.preset === "custom"
                    ? { from: state.from, to: state.to }
                    : { range: state.preset },
        },
        "@/domains/inventory/ui/board/InventoryFormControls": {
            InventoryNiceSelect: ({ value, options, onChange, error }) =>
                h(
                    "div",
                    { "data-nice-select": "1" },
                    h(
                        "select",
                        {
                            value,
                            onChange: e => onChange(e.target.value),
                        },
                        options.map(o =>
                            h("option", { key: o.value, value: o.value }, o.label),
                        ),
                    ),
                    error ? h("span", { "data-select-err": "1" }, error) : null,
                ),
        },
        "@/domains/inventory/ui/materials/UnitPicker": {
            UnitPicker: ({ value, onChange, disabled }) =>
                h(
                    "select",
                    {
                        "data-unit-picker": "1",
                        value,
                        disabled,
                        onChange: e => onChange(e.target.value),
                    },
                    [value || "kg", "g", "pcs"].map(u =>
                        h("option", { key: u, value: u }, u),
                    ),
                ),
        },
        "@/i18n/navigation": {
            Link: ({ href, children, ...props }) =>
                h("a", { href, ...props }, children),
            usePathname: () => "/store/inventory/receiving",
            useRouter: () => ({
                replace: url => calls.push(["router.replace", url]),
            }),
        },
        "@/lib/money": { formatEtb: v => `ETB ${v}`, formatQty: String },
        "@/lib/toast": {
            toast: {
                success: (m, d) => calls.push(["toast.success", m, d]),
                error: m => calls.push(["toast.error", m]),
                fromUnknown: (_e, m) => calls.push(["toast.error", m]),
            },
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        recharts: {
            ResponsiveContainer: ({ children }) => h("div", null, children),
            BarChart: ({ children }) => h("div", { "data-bar-chart": "1" }, children),
            Bar: noop,
            CartesianGrid: noop,
            XAxis: noop,
            YAxis: noop,
            Tooltip: noop,
            Legend: noop,
            PieChart: ({ children }) => h("div", { "data-pie-chart": "1" }, children),
            Pie: ({ children }) => h("div", null, children),
            Cell: noop,
        },
    };
}

test("InventoryAnalyticsBoard filters items, changes range, switches tabs, and opens modals", async t => {
    const calls = [];
    const seenAnalyticsQueries = [];

    const branchData = {
        summary: {
            usedValue: 1200,
            usedQty: 14,
            wasteValue: 80,
            wasteQty: 1,
            incomingCount: 2,
            stockValue: 5400,
            lowStockCount: 1,
        },
        trend: [
            { date: "2026-12-22", used: 6, received: 10 },
            { date: "2026-12-23", used: 8, received: 4 },
        ],
        incomingTransfers: [
            {
                id: "tr-1",
                status: "IN_TRANSIT",
                toName: "Bole Store",
                fromName: "Main Warehouse",
                sentAt: "2026-12-23T09:00:00Z",
            },
        ],
        items: [
            {
                ingredientId: "ing-beef",
                name: "Beef Ribs",
                unit: "kg",
                itemKind: "RAW",
                categoryId: "cat-meat",
                categoryName: "Meats",
                onHandQty: 20,
                change24h: -3,
                incomingQty: 5,
                usedQty: 10,
                usedValue: 900,
                wasteQty: 1,
                wasteValue: 80,
                dailyUsed: [4, 6],
                dailyReceived: [5, 0],
                usedBy: [{ label: "Special Tibs", qty: 10 }],
            },
            {
                ingredientId: "ing-sauce",
                name: "House Sauce",
                unit: "L",
                itemKind: "PRODUCED",
                categoryId: "cat-prep",
                categoryName: "Prep",
                onHandQty: 8,
                change24h: 2,
                incomingQty: 0,
                usedQty: 4,
                usedValue: 300,
                wasteQty: 0,
                wasteValue: 0,
                dailyUsed: [2, 2],
                dailyReceived: [5, 4],
                usedBy: [{ label: "Tibs Combo", qty: 4 }],
            },
        ],
        menuItems: [
            {
                name: "Special Tibs",
                value: 900,
                ingredients: [
                    {
                        ingredientId: "ing-beef",
                        name: "Beef Ribs",
                        unit: "kg",
                        totalQty: 10,
                        value: 900,
                        daily: [4, 6],
                    },
                ],
            },
        ],
    };

    let currentSearch = "";
    let rootRef = null;
    const commonMocks = makeCommonMocks(calls);
    const mocks = {
        ...commonMocks,
        "next/navigation": {
            useSearchParams: () => new URLSearchParams(currentSearch),
        },
        "@/i18n/navigation": {
            ...commonMocks["@/i18n/navigation"],
            useRouter: () => ({
                replace: url => {
                    calls.push(["router.replace", url]);
                    const idx = String(url).indexOf("?");
                    currentSearch = idx >= 0 ? String(url).slice(idx + 1) : "";
                    if (rootRef) rootRef.render(h(InventoryAnalyticsBoard));
                },
            }),
        },
        "@/domains/inventory/ui/analytics/InventoryStoreSheetPanel": noop,
        "@/context/services/inventoryApi": {
            useGetBranchAnalyticsQuery: query => {
                seenAnalyticsQueries.push(query);
                return {
                    isLoading: false,
                    isError: false,
                    data: { data: branchData },
                };
            },
        },
    };

    const { default: InventoryAnalyticsBoard } = loadModule(
        "domains/inventory/ui/analytics/InventoryAnalyticsBoard.tsx",
        mocks,
    );

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    rootRef = root;
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(InventoryAnalyticsBoard)));
    assert.ok(el.textContent.includes("Beef Ribs"));
    assert.ok(el.textContent.includes("House Sauce"));
    assert.ok(el.textContent.includes("inventory.transfers.statusLabels.IN_TRANSIT"));

    // Switch range preset to week -> triggers week query
    await act(async () =>
        el.querySelector('[data-range-preset="week"]').click(),
    );
    assert.equal(seenAnalyticsQueries.at(-1)?.range, "week");

    // Filter by PRODUCED kind -> hides RAW Beef Ribs from table
    const kindSelect = el.querySelector("select");
    await act(async () => setControlValue(kindSelect, "PRODUCED"));
    assert.ok(!el.querySelector("table").textContent.includes("Beef Ribs"));
    assert.ok(el.querySelector("table").textContent.includes("House Sauce"));

    // Click House Sauce row -> opens breakdown modal
    await act(async () =>
        el.querySelector('tr[data-row-key="ing-sauce"]').click(),
    );
    assert.ok(el.textContent.includes("Tibs Combo"));

    // Switch to Menu Items tab -> opens menu breakdown modal on click
    await act(async () => el.querySelector('[data-tab="menu"]').click());
    assert.ok(el.textContent.includes("Special Tibs"));
    await act(async () =>
        el.querySelector('tr[data-row-key="Special Tibs|ing-beef"]').click(),
    );
    assert.ok(el.textContent.includes("inventory.analyticsTotal"));
});

test("StoreStationQueuePanel dispatches requests, rejects with reason, and sends direct issues", async t => {
    const calls = [];

    const pendingRequests = [
        {
            id: "req-1",
            createdAt: "2026-12-23T08:00:00Z",
            note: "Morning prep",
            fromLocation: { id: "loc-kitchen", name: "Kitchen Store" },
            lines: [
                {
                    id: "rl-1",
                    ingredientId: "ing-oil",
                    quantityRequested: 5,
                    unit: "L",
                    ingredient: { id: "ing-oil", name: "Cooking Oil", unit: "L" },
                },
            ],
        },
        {
            id: "req-short",
            createdAt: "2026-12-23T08:10:00Z",
            fromLocation: { id: "loc-bar", name: "Bar Store" },
            lines: [
                {
                    id: "rl-2",
                    ingredientId: "ing-oil",
                    quantityRequested: 99,
                    unit: "L",
                    ingredient: { id: "ing-oil", name: "Cooking Oil", unit: "L" },
                },
            ],
        },
    ];

    const mocks = {
        ...makeCommonMocks(calls),
        "next/navigation": { useSearchParams: () => new URLSearchParams() },
        "@/domains/inventory/ui/analytics/InventoryStoreSheetPanel": noop,
        "@/context/services/inventoryApi": {
            useGetStoreStationQueueQuery: () => ({
                isLoading: false,
                data: {
                    data: {
                        stationInventoryEnabled: true,
                        backStore: { id: "loc-bole", name: "Bole Store" },
                        stationStores: [{ id: "loc-kitchen", name: "Kitchen Store" }],
                        backStoreBalances: { "ing-oil": 20 },
                        pendingRequests,
                        rejectedRequests: [],
                        sentTransfers: [
                            {
                                id: "tr-sent-1",
                                status: "RECEIVED",
                                sentAt: "2026-12-23T07:00:00Z",
                                receivedAt: "2026-12-23T07:10:00Z",
                                toLocation: { name: "Kitchen Store" },
                                lines: [
                                    {
                                        id: "sl-1",
                                        quantitySent: 4,
                                        unitSent: "L",
                                        ingredient: { name: "Cooking Oil", unit: "L" },
                                    },
                                ],
                            },
                        ],
                    },
                },
            }),
            useListInventoryIngredientsQuery: () => {
                const payload = {
                    data: [
                        { id: "ing-oil", name: "Cooking Oil", unit: "L", onHandQty: 20 },
                    ],
                    meta: { totalPages: 1 },
                };
                return { isFetching: false, data: payload, currentData: payload };
            },
            useListInventoryUnitConversionsQuery: () => ({ data: { data: [] } }),
            useSendStationRequestMutation: makeMutation(calls, "sendStationReq"),
            useRejectStationRequestMutation: makeMutation(calls, "rejectStationReq"),
            useSendToStationStoreMutation: makeMutation(calls, "sendDirect"),
        },
    };

    const { StoreStationQueuePanel } = loadModule(
        "domains/inventory/ui/flow/StoreStationQueuePanel.tsx",
        mocks,
    );

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(StoreStationQueuePanel)));
    assert.ok(el.textContent.includes("Kitchen Store"));
    assert.ok(el.textContent.includes("stationInventory.insufficientBackStoreBanner"));

    // Click Send from Back Store on req-1
    const sendBtn = [...el.querySelectorAll('tr[data-row-key="req-1"] button')].find(
        b => b.textContent.includes("stationInventory.sendFromBackStore"),
    );
    await act(async () => sendBtn.click());
    assert.deepEqual(
        calls.find(c => c[0] === "sendStationReq"),
        ["sendStationReq", { id: "req-1" }],
    );

    // Open Bar Store details drawer -> click Reject -> enter reason -> confirm
    const viewBtn = [
        ...el.querySelectorAll('tr[data-row-key="req-short"] button'),
    ].find(b => b.textContent.includes("stationInventory.viewDetails"));
    await act(async () => viewBtn.click());
    const rejectBtn = [...el.querySelectorAll("aside button")].find(b =>
        b.textContent.includes("stationInventory.rejectBtn"),
    );
    await act(async () => rejectBtn.click());
    const reasonInput = el.querySelector(
        'aside input[placeholder="stationInventory.rejectReqReasonPlaceholder"]',
    );
    await act(async () => setControlValue(reasonInput, "Out of stock"));
    const confirmRejectBtn = [...el.querySelectorAll("aside button")].find(b =>
        b.textContent.includes("stationInventory.confirmReject"),
    );
    await act(async () => confirmRejectBtn.click());
    assert.deepEqual(
        calls.find(c => c[0] === "rejectStationReq"),
        ["rejectStationReq", { id: "req-short", reason: "Out of stock" }],
    );

    // Open Direct Send drawer, pick Cooking Oil + qty 3, submit
    const openDirectBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("stationInventory.sendDirectBtn"),
    );
    await act(async () => openDirectBtn.click());
    const niceSelects = [...el.querySelectorAll("aside [data-nice-select] select")];
    await act(async () => setControlValue(niceSelects[1], "ing-oil"));
    const directQty = el.querySelector('aside input[placeholder="stationInventory.qty"]');
    await act(async () => setControlValue(directQty, "3"));
    await act(async () => submitForm(el.querySelector("aside form")));
    assert.deepEqual(
        calls.find(c => c[0] === "sendDirect"),
        [
            "sendDirect",
            {
                toLocationId: "loc-kitchen",
                note: undefined,
                lines: [{ ingredientId: "ing-oil", quantity: 3, unit: "L" }],
            },
        ],
    );

    // Switch to Issues tab -> calls router.replace and renders transfer row
    await act(async () => el.querySelector('[data-tab="issues"]').click());
    assert.ok(el.querySelector('tr[data-row-key="tr-sent-1"]'));
    assert.ok(calls.some(c => c[0] === "router.replace"));
});

test("StoreKeeperDashboard renders KPIs, charts, pending activity, and switches range", async t => {
    const calls = [];
    const centralQueries = [];

    const mocks = {
        ...makeCommonMocks(calls),
        "next/navigation": { useSearchParams: () => new URLSearchParams() },
        "@/domains/inventory/ui/analytics/InventoryStoreSheetPanel": noop,
        "@/context/services/inventoryApi": {
            useGetInventoryNetworkStatusQuery: () => ({
                isLoading: false,
                data: {
                    data: {
                        mode: "NETWORK",
                        canOperateCentral: true,
                        mainLocation: { id: "loc-main", name: "Central Hub" },
                    },
                },
            }),
            useListInventoryLocationsQuery: () => ({
                isLoading: false,
                data: {
                    data: [
                        { id: "loc-main", name: "Central Hub", type: "MAIN_WAREHOUSE" },
                    ],
                    meta: { stationInventoryEnabled: true },
                },
            }),
            useListInventoryBalancesQuery: params => ({
                isLoading: false,
                data: {
                    summary: {
                        skuCount: 45,
                        totalStockValue: 92000,
                        lowStockCount: 3,
                    },
                    data: params.lowStock
                        ? [
                              {
                                  ingredientId: "ing-low",
                                  name: "Olive Oil",
                                  parLevel: 10,
                                  onHandQty: 2,
                                  unit: "L",
                              },
                          ]
                        : [
                              { onHandQty: 15, isLowStock: false },
                              { onHandQty: 2, isLowStock: true },
                              { onHandQty: 0, isLowStock: true },
                          ],
                },
            }),
            useListPurchaseHandoversQuery: () => ({
                data: { data: [], meta: { pendingCount: 4 } },
            }),
            useGetStoreStationQueueQuery: () => ({
                data: { data: { pendingRequests: [] } },
            }),
            useListSupplyRequestsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "sup-1",
                            status: "SUBMITTED",
                            createdAt: "2026-12-23T09:00:00Z",
                            fromLocation: {
                                name: "Bole Store",
                                branch: { name: "Bole" },
                            },
                            lines: [{ id: "1" }, { id: "2" }],
                        },
                    ],
                    meta: { total: 1 },
                },
            }),
            useGetBranchAnalyticsQuery: () => ({ data: undefined, isLoading: false }),
            useGetCentralAnalyticsQuery: query => {
                centralQueries.push(query);
                return {
                    isLoading: false,
                    data: {
                        data: {
                            summary: { receivedQty: 120, sentQty: 80, wasteQty: 5 },
                            trend: [{ date: "2026-12-23", received: 40, sent: 25 }],
                        },
                    },
                };
            },
            useListInventoryUnitConversionsQuery: () => ({ data: { data: [] } }),
        },
    };

    const { default: StoreKeeperDashboard } = loadModule(
        "domains/inventory/ui/analytics/StoreKeeperDashboard.tsx",
        mocks,
    );

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(StoreKeeperDashboard)));
    assert.ok(el.textContent.includes("Central Hub"));
    assert.ok(el.textContent.includes("45"));
    assert.ok(el.textContent.includes("Olive Oil"));
    assert.ok(el.textContent.includes("Bole"));
    assert.ok(el.querySelector('[data-bar-chart="1"]'));
    assert.ok(el.querySelector('[data-pie-chart="1"]'));

    await act(async () =>
        el.querySelector('[data-range-preset="month"]').click(),
    );
    assert.equal(centralQueries.at(-1)?.range, "month");
});

test("ReceiveStockSheet creates inline vendor, computes totals, submits batch, and parseReceiveDetails parses metadata", async t => {
    const calls = [];
    let closed = false;
    let succeeded = false;

    const mocks = {
        ...makeCommonMocks(calls),
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: makeMutation(calls, "uploadImage", {
                file: { path: "uploads/r1.jpg" },
            }),
        },
        "@/context/services/inventoryApi": {
            useListInventoryLocationsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "loc-bole",
                            name: "Bole Store",
                            type: "BRANCH_STORE",
                            branchId: "branch-bole",
                        },
                    ],
                },
            }),
            useListInventoryIngredientsQuery: () => {
                const payload = {
                    data: [
                        {
                            id: "ing-beef",
                            name: "Beef Cubes",
                            unit: "kg",
                            unitCost: 400,
                            itemKind: "RAW",
                        },
                    ],
                    meta: { totalPages: 1 },
                };
                return { isFetching: false, data: payload, currentData: payload };
            },
            useListVendorsQuery: () => {
                const payload = {
                    data: [
                        {
                            id: "ven-1",
                            name: "Central Suppliers",
                            type: "NEGADE",
                            status: "ACTIVE",
                            branchId: null,
                        },
                    ],
                    meta: { totalPages: 1 },
                };
                return { isLoading: false, data: payload, currentData: payload };
            },
            useReceiveInventoryStockBatchMutation: makeMutation(calls, "receiveBatch"),
            useCreateVendorMutation: makeMutation(calls, "createVendor", {
                id: "ven-new",
                name: "Adama Farm",
                type: "FARM",
                status: "ACTIVE",
                branchId: "branch-bole",
            }),
        },
    };

    const { ReceiveStockSheet, parseReceiveDetails } = loadModule(
        "domains/inventory/ui/flow/ReceiveStockSheet.tsx",
        mocks,
    );

    assert.deepEqual(
        parseReceiveDetails(
            "[FARM] Adama Farm",
            "[receipt: uploads\\rec.jpg] Fresh stock",
        ),
        {
            source: "FARM",
            cleanSupplier: "Adama Farm",
            receiptUrl: "uploads/rec.jpg",
            cleanNote: "Fresh stock",
        },
    );

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() =>
        root.render(
            h(ReceiveStockSheet, {
                open: true,
                onClose: () => {
                    closed = true;
                },
                onSuccess: () => {
                    succeeded = true;
                },
                locationId: "loc-bole",
                stockTargetName: "Bole Store",
            }),
        ),
    );

    // Inline Create Vendor
    const addVendorBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.vendorAddNew"),
    );
    await act(async () => addVendorBtn.click());
    const vendorNameInput = el.querySelector(
        'input[placeholder="inventory.vendorsNamePlaceholder"]',
    );
    await act(async () => setControlValue(vendorNameInput, "Adama Farm"));
    const saveVendorBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.vendorCreate"),
    );
    await act(async () => saveVendorBtn.click());
    assert.deepEqual(
        calls.find(c => c[0] === "createVendor"),
        [
            "createVendor",
            {
                type: "FARM",
                name: "Adama Farm",
                phone: undefined,
                branchId: "branch-bole",
            },
        ],
    );

    // Pick ingredient and quantity -> checks subtotal and submits batch
    const selects = [...el.querySelectorAll("[data-nice-select] select")];
    await act(async () => setControlValue(selects[1], "ing-beef"));
    const qtyInput = el.querySelector('input[placeholder="0.00"]');
    await act(async () => setControlValue(qtyInput, "5"));
    assert.ok(el.textContent.includes("2,000.00 ETB"));

    await act(async () => submitForm(el.querySelector("form")));
    const submitted = calls.find(c => c[0] === "receiveBatch");
    assert.deepEqual(submitted, [
        "receiveBatch",
        {
            vendorId: "ven-new",
            locationId: "loc-bole",
            invoiceRef: undefined,
            note: undefined,
            receiptUrl: undefined,
            items: [
                {
                    ingredientId: "ing-beef",
                    quantity: 5,
                    unit: "kg",
                    unitCost: 400,
                },
            ],
        },
    ]);
    assert.equal(succeeded, true);
    assert.equal(closed, true);
});

test("StationInventoryPage keeps negative stock visible under Station items filter and toggles Negative only", async t => {
    const calls = [];
    const mocks = {
        ...makeCommonMocks(calls),
        "@/domains/inventory/ui/materials/ItemImagePicker": {
            ItemThumbnail: noop,
        },
        "@/domains/inventory/application/unitFormat": {
            formatStockWithConversion: (q, u) => `${q} ${u}`,
        },
        "@/context/services/inventoryApi": {
            useGetMyStationStockQuery: () => ({
                isLoading: false,
                isFetching: false,
                refetch: noop,
                data: {
                    data: {
                        stationInventoryEnabled: true,
                        station: { id: "st-1", name: "Kitchen" },
                        location: { id: "loc-kitchen", name: "Kitchen store" },
                        items: [
                            {
                                ingredientId: "ing-butter",
                                name: "Butter",
                                unit: "kg",
                                onHandQty: -2.5,
                                isNegativeStock: true,
                                usedAtStation: false,
                            },
                            {
                                ingredientId: "ing-salt",
                                name: "Salt",
                                unit: "kg",
                                onHandQty: 4,
                                isNegativeStock: false,
                                usedAtStation: true,
                            },
                            {
                                ingredientId: "ing-zero",
                                name: "Unused Sugar",
                                unit: "kg",
                                onHandQty: 0,
                                isNegativeStock: false,
                                usedAtStation: false,
                            },
                        ],
                        pendingRequests: [],
                        rejectedRequests: [],
                        incomingTransfers: [],
                        historyTransfers: [],
                    },
                },
            }),
            useListInventoryUnitConversionsQuery: () => ({ data: { data: [] } }),
            useCreateStationRequestMutation: makeMutation(calls, "createReq"),
            useAcceptStationTransferMutation: makeMutation(calls, "acceptTr"),
            useRejectStationTransferMutation: makeMutation(calls, "rejectTr"),
        },
    };

    const { default: StationInventoryPage } = loadModule(
        "domains/inventory/ui/flow/StationInventoryPage.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(StationInventoryPage)));
    assert.ok(el.textContent.includes("Butter"));
    assert.ok(
        el.textContent.includes("stationInventory.negativeReconcileBadge"),
    );

    // Turning on stationItemsOnly hides zero unused items but KEEPS negative balance items
    const stationOnlyBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("stationInventory.stationItemsOnly"),
    );
    await act(async () => stationOnlyBtn.click());
    assert.ok(el.textContent.includes("Butter"));
    assert.ok(el.textContent.includes("Salt"));
    assert.ok(!el.textContent.includes("Unused Sugar"));

    // Turning on negativeOnlyFilter isolates only negative items
    const negFilterBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("stationInventory.negativeOnlyFilter"),
    );
    await act(async () => negFilterBtn.click());
    assert.ok(el.textContent.includes("Butter"));
    assert.ok(!el.textContent.includes("Salt"));
});

test("ZeroStockOrderSettingsCard renders OFF default and toggles blockOrdersOnZeroStock", async t => {
    const calls = [];
    let currentEnabled = false;
    const mocks = {
        ...makeCommonMocks(calls),
        "@/components/custom/molecules/SettingsToggle": {
            __esModule: true,
            default: ({ enabled, disabled, onToggle }) =>
                h(
                    "button",
                    {
                        type: "button",
                        role: "switch",
                        "aria-checked": String(enabled),
                        disabled,
                        onClick: onToggle,
                    },
                    enabled ? "ON" : "OFF",
                ),
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({
                isLoading: false,
                data: { blockOrdersOnZeroStock: currentEnabled },
            }),
            useUpdateChefSettingsMutation: () => [
                args => ({
                    unwrap: async () => {
                        calls.push(["updateChefSettings", args]);
                        currentEnabled = Boolean(args.blockOrdersOnZeroStock);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: ZeroStockOrderSettingsCard } = loadModule(
        "domains/fulfillment/ui/ZeroStockOrderSettingsCard.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() =>
        root.render(h(ZeroStockOrderSettingsCard, { branchId: "b-1" })),
    );
    assert.ok(el.textContent.includes("zeroStockOrderSettings.statusOff"));
    const toggle = el.querySelector('button[role="switch"]');
    await act(async () => toggle.click());
    assert.deepEqual(
        calls.find(c => c[0] === "updateChefSettings"),
        [
            "updateChefSettings",
            { branchId: "b-1", blockOrdersOnZeroStock: true },
        ],
    );
    assert.ok(
        calls.some(
            c =>
                c[0] === "toast.success" &&
                c[1] === "zeroStockOrderSettings.toastEnabled",
        ),
    );
});
