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

function makeBaseMocks(calls) {
    return {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/components/custom/molecules/ConfirmModal": {
            useConfirmModal: () => ({
                confirm: async opts => {
                    calls.push(["confirm", opts]);
                    return true;
                },
                dialog: null,
            }),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/domains/catalog/application/menuImages": {
            filePublicUrl: url => (url ? `/uploads/${url}` : ""),
        },
        "@/domains/identity/domain/ability": {
            useAppAbility: () => ({ can: () => true }),
        },
        "@/context/hooks": {
            useAppSelector: sel =>
                sel({
                    identity: { session: { branchId: "branch-bole" } },
                }),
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
                    error ? h("span", { className: "err" }, error) : null,
                ),
            InventoryMultiSelect: ({ options, selectedIds, onToggle, lookupControls }) =>
                h(
                    "div",
                    { "data-multi-select": "1" },
                    lookupControls,
                    options.map(o =>
                        h(
                            "button",
                            {
                                key: o.value,
                                type: "button",
                                "data-multi-option": o.value,
                                "aria-pressed": selectedIds.has(o.value),
                                onClick: () => onToggle(o.value),
                            },
                            `${o.label} (${o.hint ?? ""})`,
                        ),
                    ),
                ),
            PrimaryActionButton: ({ children, loading, disabled, className, onClick, type = "submit" }) =>
                h(
                    "button",
                    { type, disabled: disabled || loading, className, onClick },
                    children,
                ),
            QtyLineCard: ({ title, quantity, onQuantityChange, onRemove, unitNode, error }) =>
                h(
                    "li",
                    { "data-qty-line": title },
                    h("span", null, title),
                    unitNode,
                    h("input", {
                        type: "number",
                        "data-line-qty": title,
                        value: quantity,
                        onChange: e => onQuantityChange(e.target.value),
                    }),
                    error ? h("span", { "data-line-err": "1" }, error) : null,
                    h("button", { type: "button", onClick: onRemove }, "remove"),
                ),
            parsePositiveQty: raw => {
                const n = Number(raw);
                return Number.isFinite(n) && n > 0 ? n : null;
            },
        },
        "@/domains/inventory/ui/materials/ItemImagePicker": {
            ItemThumbnail: ({ name }) => h("span", { "data-thumb": name }),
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
        "@/domains/inventory/ui/materials/DriverManagementModal": {
            DriverManagementModal: ({ open }) =>
                open ? h("div", { "data-driver-modal": "1" }, "DriverModal") : null,
        },
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: makeMutation(calls, "uploadImage", {
                file: { path: "receipts/r1.jpg" },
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
    };
}

test("PurchaserPortalBoard filters purchases, cancels pending handover, and submits catalog buy sheet", async t => {
    const calls = [];
    const seen = { handovers: [], ingredients: [] };

    const handoversData = [
        {
            id: "hand-1",
            status: "PENDING",
            createdAt: "2026-12-23T10:00:00Z",
            location: { id: "loc-main", name: "Main Warehouse" },
            vendor: { id: "ven-1", name: "Oromia Farm" },
            invoiceRef: "INV-100",
            totalAmount: 425,
            receiptUrl: "receipt-1.jpg",
            lines: [
                {
                    id: "hl-1",
                    ingredientName: "Tomatoes",
                    ingredientImageUrl: null,
                    unit: "kg",
                    quantity: 5,
                    unitCost: 85,
                    lineTotal: 425,
                },
            ],
        },
    ];
    const catalogData = [
        {
            id: "ing-1",
            name: "Tomatoes",
            unit: "kg",
            unitCost: 85,
            category: { id: "cat-1", name: "Produce" },
        },
    ];

    const mocks = {
        ...makeBaseMocks(calls),
        "@/context/services/inventoryApi": {
            useListPurchaseHandoversQuery: params => {
                seen.handovers.push(params);
                return {
                    isLoading: false,
                    isFetching: false,
                    refetch: () => {},
                    data: {
                        data: handoversData,
                        meta: { pendingCount: 1 },
                    },
                };
            },
            useListInventoryLocationsQuery: () => ({
                data: {
                    data: [{ id: "loc-main", name: "Main Warehouse", type: "MAIN_WAREHOUSE" }],
                },
            }),
            useListInventoryCategoriesQuery: () => ({
                data: { data: [{ id: "cat-1", name: "Produce", amharicName: null }] },
            }),
            useListInventoryIngredientsQuery: (params, opts) => {
                if (!opts?.skip) seen.ingredients.push(params);
                const payload = {
                    data: catalogData,
                    meta: { page: 1, totalPages: 1, total: 1 },
                };
                return {
                    isLoading: false,
                    isFetching: false,
                    refetch: () => {},
                    data: payload,
                    currentData: payload,
                };
            },
            useListInventoryBalancesQuery: () => ({
                data: { data: [], meta: { totalPages: 1 } },
                currentData: { data: [], meta: { totalPages: 1 } },
            }),
            useListVendorsQuery: () => {
                const payload = {
                    data: [{ id: "ven-1", name: "Oromia Farm", status: "ACTIVE", phone: "0911" }],
                    meta: { totalPages: 1 },
                };
                return {
                    isLoading: false,
                    data: payload,
                    currentData: payload,
                };
            },
            useListDriversQuery: () => ({ data: { data: [], meta: { totalPages: 1 } } }),
            useCreatePurchaseHandoverMutation: makeMutation(calls, "createHandover", { id: "hand-2" }),
            useCreateVendorMutation: makeMutation(calls, "createVendor", {
                id: "ven-2",
                name: "Habesha Supply",
                status: "ACTIVE",
            }),
            useCancelPurchaseHandoverMutation: makeMutation(calls, "cancelHandover"),
        },
    };

    const { default: PurchaserPortalBoard } = loadModule(
        "domains/inventory/ui/portals/PurchaserPortalBoard.tsx",
        mocks,
    );

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(PurchaserPortalBoard)));

    // Renders handover and pending count
    assert.ok(el.textContent.includes("Oromia Farm"));
    assert.ok(el.textContent.includes("Tomatoes"));

    // Filter status pill triggers ACCEPTED query
    const acceptedPill = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("purchaser.filterAccepted"),
    );
    await act(async () => acceptedPill.click());
    assert.ok(
        seen.handovers.some(p => p.status === "ACCEPTED" && p.limit === 50),
    );

    // Cancel pending purchase triggers confirm + mutation
    const cancelBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("purchaser.cancelPurchase"),
    );
    await act(async () => cancelBtn.click());
    assert.deepEqual(
        calls.find(c => c[0] === "cancelHandover"),
        ["cancelHandover", "hand-1"],
    );

    // Switch to catalog tab and click Buy on Tomatoes -> opens NewBuySideSheet
    const catalogTab = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("purchaser.tabCatalog"),
    );
    await act(async () => catalogTab.click());
    assert.ok(el.textContent.includes("Tomatoes"));

    const buyBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("purchaser.buyItemAction"),
    );
    await act(async () => buyBtn.click());
    assert.ok(el.textContent.includes("purchaser.sheetTitle"));

    // Enter quantity 5 and submit NewBuySideSheet form
    const qtyInput = el.querySelector('input[placeholder="purchaser.qtyPlaceholder"]');
    await act(async () => setControlValue(qtyInput, "5"));
    assert.ok(el.textContent.includes("ETB 425"));

    const form = el.querySelector("aside form");
    await act(async () => submitForm(form));

    const created = calls.find(c => c[0] === "createHandover");
    assert.ok(created);
    assert.equal(created[1].locationId, "loc-main");
    assert.deepEqual(created[1].items, [
        { ingredientId: "ing-1", quantity: 5, unit: "kg", unitCost: 85 },
    ]);
});

test("InventoryTransferPanels send, assign driver, cancel, and accept/mark arrival", async t => {
    const calls = [];
    const seenTransferParams = [];

    const transfersOutgoing = [
        {
            id: "tr-out-1",
            status: "SENT",
            driverId: null,
            driver: null,
            fromLocation: { name: "Main Warehouse" },
            toLocation: { name: "Bole Store" },
            sentAt: "2026-12-23T09:00:00Z",
            dispatchedAt: null,
            note: "Urgent",
            lines: [
                {
                    id: "trl-1",
                    quantitySent: 10,
                    unitSent: "kg",
                    ingredient: { name: "Sugar", unit: "kg" },
                },
            ],
        },
        {
            id: "tr-out-2",
            status: "IN_TRANSIT",
            driverId: "drv-1",
            driver: { displayName: "Abebe", licencePlate: "AA-123" },
            fromLocation: { name: "Main Warehouse" },
            toLocation: { name: "Bole Store" },
            sentAt: "2026-12-23T09:15:00Z",
            dispatchedAt: "2026-12-23T09:20:00Z",
            note: null,
            lines: [
                {
                    id: "trl-2",
                    quantitySent: 4,
                    unitSent: "kg",
                    ingredient: { name: "Flour", unit: "kg" },
                },
            ],
        },
    ];

    const transfersIncoming = [
        {
            id: "tr-in-wait",
            status: "IN_TRANSIT",
            driverId: "drv-1",
            driver: { displayName: "Abebe", phone: "091234", licencePlate: "AA-123" },
            fromLocation: { name: "Main Warehouse" },
            toLocation: { name: "Bole Store" },
            sentAt: "2026-12-23T10:00:00Z",
            lines: [
                {
                    id: "trl-3",
                    quantitySent: 3,
                    unitSent: "kg",
                    ingredient: { name: "Butter", unit: "kg" },
                },
            ],
        },
        {
            id: "tr-in-ready",
            status: "ARRIVED",
            driverId: "drv-1",
            driver: { displayName: "Abebe" },
            fromLocation: { name: "Main Warehouse" },
            toLocation: { name: "Bole Store" },
            sentAt: "2026-12-23T10:05:00Z",
            lines: [
                {
                    id: "trl-4",
                    quantitySent: 2,
                    unitSent: "kg",
                    ingredient: { name: "Coffee", unit: "kg" },
                },
            ],
        },
    ];

    const mocks = {
        ...makeBaseMocks(calls),
        "@/context/services/inventoryApi": {
            useListInventoryLocationsQuery: () => ({
                data: {
                    data: [
                        { id: "loc-main", name: "Main Warehouse", type: "MAIN_WAREHOUSE" },
                        { id: "loc-bole", name: "Bole Store", type: "BRANCH_STORE" },
                    ],
                },
            }),
            useListInventoryBalancesQuery: () => {
                const payload = {
                    data: [
                        { ingredientId: "ing-1", name: "Sugar", unit: "kg", onHandQty: 25 },
                    ],
                    meta: { totalPages: 1 },
                };
                return {
                    isFetching: false,
                    data: payload,
                    currentData: payload,
                };
            },
            useListDriversQuery: () => {
                const payload = {
                    data: [
                        {
                            id: "drv-1",
                            displayName: "Abebe",
                            licencePlate: "AA-123",
                            phone: "091234",
                            status: "ACTIVE",
                        },
                    ],
                    meta: { totalPages: 1, total: 1 },
                };
                return {
                    isLoading: false,
                    data: payload,
                    currentData: payload,
                };
            },
            useListInventoryUnitConversionsQuery: () => ({ data: { data: [] } }),
            useListInventoryTransfersQuery: params => {
                seenTransferParams.push(params);
                return {
                    isLoading: false,
                    data: {
                        data:
                            params.direction === "incoming"
                                ? transfersIncoming
                                : transfersOutgoing,
                        meta: { page: 1, totalPages: 1 },
                    },
                };
            },
            useCreateInventoryTransferMutation: makeMutation(calls, "createTransfer", { id: "tr-new" }),
            useDispatchTransferMutation: makeMutation(calls, "dispatchTransfer"),
            useAcceptInventoryTransferMutation: makeMutation(calls, "acceptTransfer"),
            useRejectInventoryTransferMutation: makeMutation(calls, "rejectTransfer"),
            useMarkDriverArrivedMutation: makeMutation(calls, "markArrived"),
        },
    };

    const {
        SendTransferPanel,
        OutgoingTransfersPanel,
        IncomingTransfersPanel,
    } = loadModule("domains/inventory/ui/flow/InventoryTransferPanels.tsx", mocks);

    // 1. SendTransferPanel
    const el1 = document.createElement("div");
    document.body.append(el1);
    const root1 = createRoot(el1);
    t.after(async () => {
        await act(() => root1.unmount());
        el1.remove();
    });

    await act(() => root1.render(h(SendTransferPanel)));
    const selects1 = [...el1.querySelectorAll('[data-nice-select] select')];
    await act(async () => setControlValue(selects1[0], "loc-bole"));
    await act(async () => setControlValue(selects1[1], "drv-1"));

    const toggleIngBtn = el1.querySelector('[data-multi-option="ing-1"]');
    await act(async () => toggleIngBtn.click());
    const qtyInput = el1.querySelector('input[data-line-qty="Sugar"]');
    await act(async () => setControlValue(qtyInput, "6"));

    await act(async () => submitForm(el1.querySelector("form")));
    assert.deepEqual(calls.find(c => c[0] === "createTransfer"), [
        "createTransfer",
        {
            toLocationId: "loc-bole",
            note: undefined,
            lines: [{ ingredientId: "ing-1", quantity: 6 }],
        },
    ]);
    assert.deepEqual(calls.find(c => c[0] === "dispatchTransfer"), [
        "dispatchTransfer",
        { id: "tr-new", body: { driverId: "drv-1" } },
    ]);

    // 2. OutgoingTransfersPanel
    calls.length = 0;
    const el2 = document.createElement("div");
    document.body.append(el2);
    const root2 = createRoot(el2);
    t.after(async () => {
        await act(() => root2.unmount());
        el2.remove();
    });

    await act(() => root2.render(h(OutgoingTransfersPanel)));
    const inTransitFilter = [...el2.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.transfers.filterInTransit"),
    );
    await act(async () => inTransitFilter.click());
    assert.equal(seenTransferParams.at(-1)?.status, "IN_TRANSIT");

    const assignBtn = [...el2.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.transfers.assignDriverBtn"),
    );
    await act(async () => assignBtn.click());
    const driverSelectModal = el2.querySelector("form select");
    await act(async () => setControlValue(driverSelectModal, "drv-1"));
    await act(async () => submitForm(el2.querySelector("form")));
    assert.deepEqual(calls.find(c => c[0] === "dispatchTransfer"), [
        "dispatchTransfer",
        { id: "tr-out-1", body: { driverId: "drv-1", note: undefined } },
    ]);

    // 3. IncomingTransfersPanel
    calls.length = 0;
    const el3 = document.createElement("div");
    document.body.append(el3);
    const root3 = createRoot(el3);
    t.after(async () => {
        await act(() => root3.unmount());
        el3.remove();
    });

    await act(() => root3.render(h(IncomingTransfersPanel)));
    const arrivedBtn = [...el3.querySelectorAll("button")].find(
        b => b.textContent.trim() === "inventory.transfers.driverArrivedBtn",
    );
    await act(async () => arrivedBtn.click());
    assert.deepEqual(calls.find(c => c[0] === "markArrived"), [
        "markArrived",
        { id: "tr-in-wait" },
    ]);

    const acceptBtn = [...el3.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.acceptFull"),
    );
    await act(async () => acceptBtn.click());
    assert.deepEqual(calls.find(c => c[0] === "acceptTransfer"), [
        "acceptTransfer",
        { id: "tr-in-ready" },
    ]);
});

test("InventoryMaterialsPanel preserves named and default exports, filters, creates, adjusts, and archives", async t => {
    const calls = [];
    const seenParams = [];
    let refetchCount = 0;

    const materialsList = [
        {
            id: "mat-1",
            name: "Dinner Plate",
            amharicName: null,
            code: "MAT-001",
            category: "CROCKERY",
            unit: "pcs",
            isReusable: true,
            onHandQty: 40,
            issuedQty: 5,
            lostQty: 1,
            imageUrl: "/images/materials/dinner-plate.jpg",
            description: "White ceramic",
        },
    ];

    const mocks = {
        ...makeBaseMocks(calls),
        "@/context/services/inventoryApi": {
            useListInventoryMaterialsQuery: params => {
                seenParams.push(params);
                return {
                    isLoading: false,
                    isFetching: false,
                    refetch: () => {
                        refetchCount += 1;
                    },
                    data: {
                        data: materialsList,
                        summary: {
                            totalItems: 1,
                            totalOnHand: 40,
                            totalIssued: 5,
                            totalLost: 1,
                        },
                        meta: { total: 1 },
                    },
                };
            },
            useCreateInventoryMaterialMutation: makeMutation(calls, "createMaterial", {
                id: "mat-new",
            }),
            useUpdateInventoryMaterialMutation: makeMutation(calls, "updateMaterial"),
            useUpsertMaterialBalanceMutation: makeMutation(calls, "upsertBalance"),
            useDeleteInventoryMaterialMutation: makeMutation(calls, "deleteMaterial"),
        },
    };

    const mod = loadModule(
        "domains/inventory/ui/materials/InventoryMaterialsPanel.tsx",
        mocks,
    );
    assert.equal(mod.InventoryMaterialsPanel, mod.default);

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(mod.InventoryMaterialsPanel)));
    assert.ok(el.textContent.includes("Dinner Plate"));
    assert.ok(el.textContent.includes("MAT-001"));

    // Filter category
    const categorySelect = el.querySelector("select");
    await act(async () => setControlValue(categorySelect, "GLASSWARE"));
    assert.equal(seenParams.at(-1)?.category, "GLASSWARE");

    // Open Add Material modal, pick preset "Mug", submit -> creates material + opening stock
    const addBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("inventory.materials.addMaterial"),
    );
    await act(async () => addBtn.click());
    assert.ok(el.textContent.includes("inventory.materials.createTitle"));

    const mugPreset = [...el.querySelectorAll("aside button")].find(b =>
        b.textContent.includes("inventory.materials.presetItems.mug"),
    );
    await act(async () => mugPreset.click());
    await act(async () => submitForm(el.querySelector("aside form")));

    const created = calls.find(c => c[0] === "createMaterial");
    assert.equal(created[1].name, "Mug");
    assert.ok(refetchCount >= 1);
    assert.deepEqual(
        calls.find(c => c[0] === "upsertBalance"),
        ["upsertBalance", { materialId: "mat-new", onHandQty: 50 }],
    );

    // Edit existing material -> verifies lazy thumbnails and triggers refetch
    calls.length = 0;
    const beforeEditRefetch = refetchCount;
    const editBtn = [...el.querySelectorAll("table button")].find(
        b => b.textContent.trim() === "inventory.materials.editBtn",
    );
    await act(async () => editBtn.click());
    assert.ok(el.textContent.includes("inventory.materials.editTitle"));
    assert.ok(
        el.querySelector('aside img[loading="lazy"]'),
        "preset thumbnails should lazy-load",
    );
    await act(async () => submitForm(el.querySelector("aside form")));
    assert.ok(calls.find(c => c[0] === "updateMaterial"));
    assert.ok(refetchCount > beforeEditRefetch);

    // Open Stock adjustment drawer -> updates balance
    calls.length = 0;
    const stockBtn = [...el.querySelectorAll("table button")].find(b =>
        b.textContent.includes("inventory.materials.stockBtn"),
    );
    await act(async () => stockBtn.click());
    assert.ok(el.textContent.includes("inventory.materials.adjustTitle"));
    const onHandInput = el.querySelector('aside input[type="number"]');
    await act(async () => setControlValue(onHandInput, "65"));
    await act(async () => submitForm(el.querySelector("aside form")));
    assert.deepEqual(
        calls.find(c => c[0] === "upsertBalance"),
        [
            "upsertBalance",
            { materialId: "mat-1", onHandQty: 65, issuedQty: 5, lostQty: 1 },
        ],
    );

    // Archive material dialog -> calls delete mutation
    calls.length = 0;
    const archiveIconBtn = el.querySelector(
        'button[title="inventory.materials.archiveTooltip"]',
    );
    await act(async () => archiveIconBtn.click());
    assert.ok(el.querySelector('[role="alertdialog"]'));
    const confirmArchiveBtn = [
        ...el.querySelectorAll('[role="alertdialog"] button'),
    ].find(b => b.textContent.trim() === "inventory.materials.archiveBtn");
    await act(async () => confirmArchiveBtn.click());
    assert.deepEqual(calls.find(c => c[0] === "deleteMaterial"), [
        "deleteMaterial",
        "mat-1",
    ]);
});
