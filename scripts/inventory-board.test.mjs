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

function loadBoard(name, mocks, cache = new Map()) {
    const fileUrl =
        name instanceof URL
            ? name
            : new URL(
                  `../src/domains/inventory/ui/board/${name}.tsx`,
                  import.meta.url,
              );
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
        if (!id.startsWith(".") && id in mocks) return mocks[id];
        if (id.startsWith("@/domains/inventory/ui/board/")) {
            const rel = id.replace("@/domains/inventory/ui/board/", "");
            const target = new URL(
                `../src/domains/inventory/ui/board/${rel}.tsx`,
                import.meta.url,
            );
            if (existsSync(target)) return loadBoard(target, mocks, cache);
            const targetTs = new URL(
                `../src/domains/inventory/ui/board/${rel}.ts`,
                import.meta.url,
            );
            if (existsSync(targetTs)) return loadBoard(targetTs, mocks, cache);
        }
        if (id.startsWith(".")) {
            const base = new URL(id, fileUrl);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    const p = candidate.pathname;
                    // Stub heavy child panels outside inventory-board/ & shared board helpers
                    if (
                        !p.includes("/inventory-board/") &&
                        !p.endsWith("/InventoryBoard.tsx") &&
                        !p.endsWith("/InventoryBoardShared.tsx") &&
                        !p.endsWith("/InventoryFormControls.tsx") &&
                        !p.endsWith("/useInventoryLookup.tsx") &&
                        !p.endsWith("/lookupRows.ts")
                    ) {
                        const fileKey = p.split("/").at(-1);
                        if (fileKey in mocks) return mocks[fileKey];
                    }
                    return loadBoard(candidate, mocks, cache);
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

function makeMutation(calls, name, returnData = {}) {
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
                  Object.entries(vars).filter(
                      ([, v]) => typeof v !== "function",
                  ),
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

function setInputValue(input, value) {
    const propsKey = Object.keys(input).find(k => k.startsWith("__reactProps"));
    if (propsKey && typeof input[propsKey]?.onChange === "function") {
        input[propsKey].onChange({ target: { value } });
        return;
    }
    input.value = value;
    input.dispatchEvent(new window.Event("change", { bubbles: true }));
}

function buildMocks({
    calls,
    seenParams,
    routePath = "/manager/inventory",
    isNetwork = true,
}) {
    const panelProps = {};
    const locationsData = [
        {
            id: "loc-main",
            name: "Main Central Warehouse",
            code: "MAIN",
            type: "MAIN_WAREHOUSE",
            branch: null,
            station: null,
        },
        {
            id: "loc-bole",
            name: "Bole Store",
            code: "BRANCH_BOLE",
            type: "BRANCH_STORE",
            branch: { name: "Bole" },
            station: null,
        },
        {
            id: "loc-kitchen",
            name: "Kitchen store",
            code: "ST_KITCHEN",
            type: "STATION_STORE",
            branch: { name: "Bole" },
            station: { name: "Kitchen" },
        },
    ];

    const mocks = {
        panelProps,
        "next/dynamic": loader => {
            const src = loader.toString();
            const match = /([A-Za-z0-9_]+)(?=["'`])/.exec(src);
            const name = match ? match[1] : "DynamicPanel";
            return function DynamicMock(props) {
                panelProps[name] = props;
                return h("div", { "data-panel": name }, name);
            };
        },
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/context/hooks": {
            useAppSelector: () => ({ role: "owner", membershipId: "m-1" }),
        },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: () => null,
        },
        "@/domains/identity/domain/ability": {
            useAppAbility: () => ({ can: () => true, canAny: () => true }),
        },
        "@/domains/inventory/application/inventoryMoneyVisibility": {
            useCanCreateInventoryItem: () => true,
            useCanSeeInventoryMoney: () => true,
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/i18n/navigation": {
            usePathname: () => routePath,
            useRouter: () => ({
                push: href => calls.push(["push", href]),
                replace: href => calls.push(["replace", href]),
            }),
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/molecules/UnderlineTabs": ({
            tabs,
            value,
            onChange,
            endSlot,
        }) =>
            h(
                "div",
                { "data-underline-tabs": value },
                tabs.map(tb =>
                    h(
                        "button",
                        {
                            key: tb.id,
                            type: "button",
                            "data-tab": tb.id,
                            onClick: () => onChange(tb.id),
                        },
                        tb.label,
                    ),
                ),
                endSlot,
            ),
        "@/domains/inventory/ui/board/InventoryFormControls": {
            InventoryNiceSelect: ({ value, options, onChange }) =>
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
            parsePositiveQty: raw => {
                const n = Number(raw);
                return Number.isFinite(n) && n > 0 ? n : null;
            },
        },
        "@/domains/inventory/ui/materials/ItemImagePicker": {
            ItemImagePicker: noop,
        },
        "@/domains/inventory/ui/materials/CategoryManagerModal": {
            CategoryManagerModal: noop,
        },
        "@/domains/inventory/ui/materials/UnitManagerModal": {
            UnitManagerModal: noop,
        },
        "@/domains/inventory/ui/materials/VendorManagerSheet": {
            VendorManagerSheet: noop,
        },
        "@/domains/inventory/ui/materials/DriverManagementModal": {
            DriverManagementModal: noop,
        },
        "@/domains/inventory/ui/flow/ReceiveStockSheet": {
            ReceiveStockSheet: noop,
        },
        "@/domains/inventory/ui/flow/ReceiveHistoryView": {
            ReceiveHistoryView: ({ onOpenReceiveSheet }) =>
                h(
                    "button",
                    { type: "button", onClick: onOpenReceiveSheet },
                    "open-receive",
                ),
        },
        "@/domains/inventory/ui/flow/PurchaseHandoversPanel": {
            PurchaseHandoversPanel: noop,
        },
        "@/domains/inventory/ui/flow/StoreStationQueuePanel": {
            StoreStationQueuePanel: noop,
        },
        "@/lib/money": { formatEtb: String, formatQty: String },
        "@/lib/toast": {
            toast: {
                success: m => calls.push(["toast.success", m]),
                error: m => calls.push(["toast.error", m]),
                fromUnknown: (_e, m) => calls.push(["toast.error", m]),
            },
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/components/ui/popover": {
            Popover: noop,
            PopoverTrigger: noop,
            PopoverContent: noop,
        },
        "@/context/services/inventoryApi": {
            useListInventoryUnitsQuery: () => ({
                data: { data: [{ code: "kg", name: "Kilogram" }] },
            }),
            useListInventoryUnitConversionsQuery: () => ({
                data: { data: [] },
            }),
            useListInventoryCategoriesQuery: () => ({
                data: {
                    data: [{ id: "cat-1", name: "Spices", amharicName: null }],
                },
            }),
            useGetInventoryNetworkStatusQuery: () => ({
                data: {
                    data: {
                        mode: isNetwork ? "NETWORK" : "SINGLE_BRANCH",
                        canOperateCentral: true,
                        canManageLocations: true,
                        canEnableMain: true,
                        mainLocation: locationsData[0],
                    },
                },
            }),
            useListInventoryLocationsQuery: () => ({
                data: {
                    data: locationsData,
                    meta: { stationInventoryEnabled: true },
                },
            }),
            useListInventoryBalancesQuery: (params, opts) => {
                if (!opts?.skip && params.limit === 25) {
                    seenParams.balances.push(params);
                }
                return {
                    isLoading: false,
                    data: {
                        data: [
                            {
                                id: "bal-1",
                                ingredient: {
                                    id: "ing-1",
                                    name: "Beef Cubes",
                                    unit: "kg",
                                },
                                onHandQty: 12,
                            },
                        ],
                        meta: {
                            page: params.page ?? 1,
                            totalPages: 2,
                            total: 30,
                        },
                        summary: { skuCount: 15, negativeCount: 3 },
                    },
                };
            },
            useListInventoryIngredientsQuery: (params, opts) => {
                if (!opts?.skip && params.limit === 25) {
                    seenParams.ingredients.push(params);
                }
                return {
                    isLoading: false,
                    data: {
                        data: [
                            {
                                id: "ing-1",
                                name: "Beef Cubes",
                                unit: "kg",
                                itemKind: "RAW",
                                unitCost: 680,
                                parLevel: 10,
                                openingQty: 10,
                            },
                        ],
                        meta: {
                            page: params.page ?? 1,
                            totalPages: 1,
                            total: 1,
                        },
                    },
                };
            },
            useListInventoryLedgerQuery: (params, opts) => {
                if (!opts?.skip && params.limit === 25) {
                    seenParams.ledger.push(params);
                }
                return {
                    isLoading: false,
                    isFetching: false,
                    data: {
                        data: [{ id: "led-1", entryType: "RECEIVE" }],
                        meta: { page: 1, totalPages: 1, total: 1 },
                    },
                    currentData: { data: [{ id: "led-1" }] },
                };
            },
            useListInventoryCountsQuery: () => ({
                isLoading: false,
                data: { data: [], meta: { page: 1, totalPages: 1, total: 0 } },
            }),
            useGetInventoryCountQuery: () => ({ data: undefined }),
            useListYieldTestsQuery: () => ({
                data: { data: [] },
                isLoading: false,
            }),
            useListSupplyRequestsQuery: () => ({
                data: { meta: { total: 2 } },
            }),
            useListPurchaseHandoversQuery: () => ({
                data: { meta: { pendingCount: 1 } },
            }),
            useGetStoreStationQueueQuery: () => ({
                data: { data: { pendingRequests: [] } },
            }),
            useCreateInventoryIngredientMutation: makeMutation(
                calls,
                "createIng",
            ),
            useUpdateInventoryIngredientMutation: makeMutation(
                calls,
                "updateIng",
            ),
            useDeleteInventoryIngredientMutation: makeMutation(
                calls,
                "deleteIng",
            ),
            useCreateMainWarehouseMutation: makeMutation(calls, "enableMain", {
                id: "loc-main",
            }),
            useDisableMainWarehouseMutation: makeMutation(calls, "disableMain"),
            useUpdateInventoryLocationMutation: makeMutation(
                calls,
                "updateLoc",
            ),
            useWasteInventoryStockMutation: makeMutation(calls, "wasteStock"),
            usePostYieldTestMutation: makeMutation(calls, "postYield", {
                yieldPercent: 80,
                epUnitCost: 100,
                trimQuantity: 1,
            }),
            useUpdateYieldTestMutation: makeMutation(calls, "updateYield"),
            useDeleteYieldTestMutation: makeMutation(calls, "deleteYield"),
            useStartInventoryCountMutation: makeMutation(calls, "startCount", {
                id: "cnt-1",
            }),
            useUpdateInventoryCountLinesMutation: makeMutation(
                calls,
                "saveCountLines",
            ),
            usePostInventoryCountMutation: makeMutation(calls, "postCount"),
            useDeleteInventoryCountMutation: makeMutation(calls, "deleteCount"),
        },
    };
    return mocks;
}

test("InventoryBoard switches locations, filters stock, opens ledger filters, and updates warehouse state", async t => {
    const calls = [];
    const seenParams = { balances: [], ingredients: [], ledger: [] };
    const mocks = buildMocks({ calls, seenParams });
    const { default: InventoryBoard } = loadBoard("InventoryBoard", mocks);

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(InventoryBoard)));

    // Renders Stock tab and Grouped Hierarchy Strip switcher (no repetitive store badges)
    assert.ok(el.querySelector('[data-panel="InventoryStockTab"]'));
    assert.ok(el.textContent.includes("Main Central Warehouse"));
    assert.ok(el.textContent.includes("Bole Store · Bole"));
    assert.ok(el.textContent.includes("inventory.stationsGroupLabel"));
    assert.ok(el.textContent.includes("Kitchen"));
    assert.ok(!el.textContent.includes("inventory.storeCardStationBadge"));
    assert.ok(!el.textContent.includes("inventory.storeCardBranchBadge"));

    // Selecting Kitchen store switches itemScope to STATION_RECIPES and moves gray active state
    const kitchenBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("Kitchen"),
    );
    await act(async () => kitchenBtn.click());
    assert.equal(kitchenBtn.getAttribute("aria-pressed"), "true");
    assert.ok(kitchenBtn.className.includes("bg-zinc-200/80"));
    assert.equal(seenParams.balances.at(-1)?.locationId, "loc-kitchen");
    assert.equal(seenParams.balances.at(-1)?.itemScope, "STATION_RECIPES");

    // Switching item scope via UnderlineTabs updates balances itemScope
    const withStockScopeBtn = el.querySelector('button[data-tab="WITH_STOCK"]');
    assert.ok(withStockScopeBtn);
    await act(async () => withStockScopeBtn.click());
    assert.equal(seenParams.balances.at(-1)?.itemScope, "WITH_STOCK");

    // Search passes q into balances query
    const search = el.querySelector(
        'input[placeholder="inventory.searchPlaceholder"]',
    );
    await act(async () => setInputValue(search, "beef"));
    assert.equal(seenParams.balances.at(-1)?.q, "beef");

    // Negative filter pill shows negativeCount and toggles negativeOnly query param
    const negBtn = el.querySelector('button[data-filter="negativeOnly"]');
    assert.ok(negBtn);
    assert.ok(negBtn.textContent.includes("inventory.negativeOnly"));
    assert.ok(negBtn.textContent.includes("3"));
    await act(async () => negBtn.click());
    assert.equal(negBtn.getAttribute("aria-pressed"), "true");
    assert.equal(seenParams.balances.at(-1)?.negativeOnly, "true");
    await act(async () => negBtn.click());
    assert.equal(seenParams.balances.at(-1)?.negativeOnly, undefined);

    // Switch to Ingredients tab -> opens Edit modal via callback
    const ingTabBtn = el.querySelector('button[data-tab="ingredients"]');
    await act(async () => ingTabBtn.click());
    assert.ok(el.querySelector('[data-panel="InventoryIngredientsTab"]'));
    await act(async () => {
        mocks.panelProps.InventoryIngredientsTab.onEdit({
            id: "ing-1",
            name: "Beef Cubes",
            unit: "kg",
            itemKind: "RAW",
            unitCost: 680,
            parLevel: 10,
            openingQty: 10,
        });
    });
    assert.ok(el.textContent.includes("inventory.editIngredient"));
    const cancelModalBtn = [...el.querySelectorAll("button")].find(
        b => b.textContent.trim() === "inventory.cancelBtn",
    );
    await act(async () => cancelModalBtn.click());
    assert.ok(!el.textContent.includes("inventory.editIngredient"));

    // Switch to Ledger tab and filter type
    const ledgerTabBtn = el.querySelector('button[data-tab="ledger"]');
    await act(async () => ledgerTabBtn.click());
    assert.ok(el.querySelector('[data-panel="InventoryLedgerTab"]'));
    const ledgerSelect = [...el.querySelectorAll("select")].find(s =>
        s.querySelector('option[value="WASTE"]'),
    );
    await act(async () => setInputValue(ledgerSelect, "WASTE"));
    assert.equal(seenParams.ledger.at(-1)?.type, "WASTE");

    // Toggle off Main Warehouse opens confirmation modal and confirms
    const switchBtn = el.querySelector('button[role="switch"]');
    await act(async () => switchBtn.click());
    assert.ok(el.textContent.includes("inventory.disableMainConfirmDefault"));
    const confirmDisableBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.disableMainActionDefault"),
    );
    await act(async () => confirmDisableBtn.click());
    assert.equal(calls.at(-2)?.[0], "disableMain");
});

test("InventoryBoard renders disabled Branch Supply fallback when network mode is off", async t => {
    const calls = [];
    const seenParams = { balances: [], ingredients: [], ledger: [] };
    const mocks = buildMocks({
        calls,
        seenParams,
        routePath: "/manager/inventory/transfers",
        isNetwork: false,
    });
    const { default: InventoryBoard } = loadBoard("InventoryBoard", mocks);

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(InventoryBoard, { initialTab: "request" })));

    assert.ok(
        el.textContent.includes("inventory.fallbacks.branchSupplyDisabled"),
    );
    const enableBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.fallbacks.enableMainBtn"),
    );
    await act(async () => enableBtn.click());
    assert.equal(calls.find(c => c[0] === "enableMain")?.[0], "enableMain");
});
