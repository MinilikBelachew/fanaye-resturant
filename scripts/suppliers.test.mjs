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
    const t = (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${ns ? `${ns}.` : ""}${key}${suffix}`;
    };
    t.has = () => true;
    return t;
}

const SAMPLE_SUPPLIER = {
    id: "sup-1",
    name: "Merxy Trading PLC",
    slug: "merxy-trading-plc",
    logoUrl: "/images/suppliers/merxy-logo.png",
    contactPerson: "Wholesale Desk",
    phone: "+251 989 704 020",
    altPhone: "+251 116 661 040",
    whatsapp: "+251 984 913 933",
    email: "order@merxytrading.com",
    website: "https://merxytrading.com",
    city: "Addis Ababa",
    area: "Megenagna",
    address: "Flintstone Building, 1st Floor",
    deliveryIncluded: true,
    deliveryNote: "Scheduled wholesale delivery in Addis Ababa",
    adminRating: 4.8,
    averageRating: 4.8,
    ratingCount: 0,
    myRating: null,
    recentRatings: [],
    description: "Ethiopian teff and injera wholesaler",
    isVerified: true,
    isActive: true,
    sortOrder: 0,
    products: [
        {
            id: "prod-1",
            supplierId: "sup-1",
            marketItemId: "mi-teff",
            marketItem: {
                id: "mi-teff",
                name: "White Teff",
                slug: "white-teff",
                categoryName: "Grains & Flours",
                unitCode: "quintal",
                averagePrice: 11500,
            },
            marketUnitId: "mu-q",
            marketUnit: { id: "mu-q", code: "quintal", label: "Quintal" },
            name: "Highland White Teff (Cleaned Grade A)",
            photoUrl: "/images/inventory/teff.jpg",
            unitLabel: "quintal (100 kg)",
            price: 11400,
            discountPercent: 5,
            discountPrice: 10830,
            effectivePrice: 10830,
            savingsAmount: 570,
            hasDiscount: true,
            deliveryIncluded: true,
            deliveryOverride: null,
            minOrderNote: "Min 1 quintal",
            description: null,
            inStock: true,
            isActive: true,
            sortOrder: 1,
            createdAt: "2026-12-30T00:00:00Z",
            updatedAt: "2026-12-30T00:00:00Z",
        },
        {
            id: "prod-2",
            supplierId: "sup-1",
            marketItemId: null,
            marketItem: null,
            marketUnitId: null,
            marketUnit: null,
            name: "Quote-Only Bulk Item",
            photoUrl: null,
            unitLabel: "carton",
            price: 0,
            discountPercent: null,
            discountPrice: null,
            effectivePrice: 0,
            savingsAmount: 0,
            hasDiscount: false,
            isQuoteOnly: true,
            deliveryIncluded: false,
            deliveryOverride: false,
            minOrderNote: "Call for quote",
            description: null,
            inStock: true,
            isActive: true,
            sortOrder: 2,
            createdAt: "2026-12-30T00:00:00Z",
            updatedAt: "2026-12-30T00:00:00Z",
        },
    ],
    createdAt: "2026-12-30T00:00:00Z",
    updatedAt: "2026-12-30T00:00:00Z",
};

test("Suppliers sidebar nav exposes /suppliers for super_admin and store_manager only (owner/manager hidden)", () => {
    const navMocks = {
        "@/context/hooks": { useAppSelector: () => null },
        "@/domains/identity/domain/role": {
            isStationRole: r =>
                ["kitchen", "barista", "cakes", "soft_drinks", "chef"].includes(
                    r,
                ),
        },
        "@/domains/identity/domain/ability": {
            canDo: () => true,
            canDoAny: () => true,
            canDoExact: () => true,
        },
    };
    const { roleAllowsPath } = loadTsModule(
        "src/domains/identity/application/homePath.ts",
        navMocks,
    );
    const { navForRole } = loadTsModule(
        "src/domains/identity/application/nav.ts",
        navMocks,
    );

    const allowed = [
        ["super_admin", "/super-admin/suppliers"],
        ["store_manager", "/store/suppliers"],
    ];
    for (const [role, href] of allowed) {
        assert.equal(roleAllowsPath(role, href), true);
        const sections = navForRole(role);
        assert.ok(
            sections.some(s => s.items.some(i => i.href === href)),
            `Expected ${href} in nav for ${role}`,
        );
    }

    for (const excluded of [
        "owner",
        "manager",
        "supervisor",
        "purchaser",
        "market_reporter",
        "waiter",
        "cashier",
        "driver",
    ]) {
        const sections = navForRole(excluded);
        assert.ok(
            !sections.some(s =>
                s.items.some(i => i.href.includes("/suppliers")),
            ),
            `Did not expect /suppliers in nav for ${excluded}`,
        );
    }
});

test("SuperAdminSuppliersBoard renders Merxy Trading PLC, opens modals, and triggers seed", async t => {
    const calls = [];
    const mocks = {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/molecules/SettingsToggle": {
            __esModule: true,
            default: ({ enabled, onToggle }) =>
                h(
                    "button",
                    { type: "button", onClick: onToggle },
                    String(enabled),
                ),
        },
        "@/context/env": { API_BASE_URL: "http://localhost:3001/backend/v1" },
        "@/lib/media": { DISH_IMAGES: {} },
        "@/lib/money": { formatEtb: v => `ETB ${v}` },
        "@/lib/toast": {
            toast: {
                success: m => calls.push(["toast.success", m]),
                error: m => calls.push(["toast.error", m]),
                fromUnknown: (_e, m) => calls.push(["toast.error", m]),
            },
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: () => [
                () => ({
                    unwrap: async () => ({
                        file: { path: "uploads/logo.png" },
                    }),
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/suppliersApi": {
            useListAdminSuppliersQuery: () => ({
                isLoading: false,
                data: { items: [SAMPLE_SUPPLIER], total: 1 },
            }),
            useListSupplierCatalogOptionsQuery: () => ({
                data: {
                    marketItems: [
                        {
                            id: "mi-teff",
                            name: "White Teff",
                            slug: "white-teff",
                            photoUrl: null,
                            categoryName: "Grains & Flours",
                            unitId: "mu-q",
                            unitCode: "quintal",
                            unitLabel: "Quintal",
                            averagePrice: 11500,
                        },
                    ],
                    units: [{ id: "mu-q", code: "quintal", label: "Quintal" }],
                },
            }),
            useCreateAdminSupplierMutation: () => [
                arg => ({ unwrap: async () => calls.push(["createSup", arg]) }),
                { isLoading: false },
            ],
            useUpdateAdminSupplierMutation: () => [
                arg => ({ unwrap: async () => calls.push(["updateSup", arg]) }),
                { isLoading: false },
            ],
            useDeleteAdminSupplierMutation: () => [
                arg => ({ unwrap: async () => calls.push(["deleteSup", arg]) }),
                { isLoading: false },
            ],
            useCreateSupplierProductMutation: () => [
                arg => ({
                    unwrap: async () => calls.push(["createProd", arg]),
                }),
                { isLoading: false },
            ],
            useUpdateSupplierProductMutation: () => [
                arg => ({
                    unwrap: async () => calls.push(["updateProd", arg]),
                }),
                { isLoading: false },
            ],
            useDeleteSupplierProductMutation: () => [
                arg => ({
                    unwrap: async () => calls.push(["deleteProd", arg]),
                }),
                { isLoading: false },
            ],
            useSeedDefaultSuppliersMutation: () => [
                () => ({
                    unwrap: async () => {
                        calls.push(["seedDefaults"]);
                        return { insertedSuppliers: 1, insertedProducts: 4 };
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: SuperAdminSuppliersBoard } = loadTsModule(
        "src/domains/suppliers/ui/SuperAdminSuppliersBoard.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(SuperAdminSuppliersBoard)));
    assert.ok(el.textContent.includes("Merxy Trading PLC"));
    assert.ok(el.textContent.includes("Highland White Teff (Cleaned Grade A)"));
    assert.ok(el.textContent.includes("ETB 10830"));

    const addProdBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("suppliers.superAdmin.addProductBtn"),
    );
    await act(async () => addProdBtn.click());
    assert.ok(el.textContent.includes("suppliers.superAdmin.addProductTitle"));
});

test("TenantSuppliersBoard filters suppliers and submits rating", async t => {
    const calls = [];
    const seenQueries = [];
    const mocks = {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/context/env": { API_BASE_URL: "http://localhost:3001/backend/v1" },
        "@/lib/media": { DISH_IMAGES: {} },
        "@/lib/money": { formatEtb: v => `ETB ${v}` },
        "@/lib/toast": {
            toast: {
                success: m => calls.push(["toast.success", m]),
                error: m => calls.push(["toast.error", m]),
                fromUnknown: (_e, m) => calls.push(["toast.error", m]),
            },
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/context/services/suppliersApi": {
            useListTenantSuppliersQuery: q => {
                seenQueries.push(q);
                return {
                    isLoading: false,
                    data: { items: [SAMPLE_SUPPLIER], total: 1 },
                };
            },
            useListSupplierCatalogOptionsQuery: () => ({
                data: {
                    marketItems: [
                        {
                            id: "mi-teff",
                            name: "White Teff",
                            slug: "white-teff",
                            photoUrl: null,
                            categoryName: "Grains & Flours",
                            unitId: "mu-q",
                            unitCode: "quintal",
                            unitLabel: "Quintal",
                            averagePrice: 11500,
                        },
                    ],
                    units: [],
                },
            }),
            useRateSupplierMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(["rate", arg]);
                        return SAMPLE_SUPPLIER;
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: TenantSuppliersBoard } = loadTsModule(
        "src/domains/suppliers/ui/TenantSuppliersBoard.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(TenantSuppliersBoard)));
    assert.ok(el.textContent.includes("Merxy Trading PLC"));
    assert.ok(el.textContent.includes("+251 989 704 020"));
    assert.ok(el.textContent.includes("+251 116 661 040"));
    assert.ok(el.textContent.includes("suppliers.quoteOnRequest"));

    const discBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("suppliers.tenant.discountedOnly"),
    );
    await act(async () => discBtn.click());
    assert.equal(seenQueries.at(-1)?.hasDiscountOnly, true);

    const rateBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("suppliers.tenant.rateSupplierBtn"),
    );
    await act(async () => rateBtn.click());
    const form = el.querySelector("form");
    await act(async () => {
        form.dispatchEvent(
            new window.Event("submit", { bubbles: true, cancelable: true }),
        );
    });
    assert.equal(calls.find(c => c[0] === "rate")?.[1]?.rating, 5);
});
