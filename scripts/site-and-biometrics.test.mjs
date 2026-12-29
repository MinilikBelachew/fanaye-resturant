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

test("sitePuckConfig exports all 13 blocks, binds render context, and renders interactive sections", async t => {
    const enShared = JSON.parse(
        readFileSync(
            new URL("../src/locales/en/shared.json", import.meta.url),
            "utf8",
        ),
    );
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns => {
                const section = ns
                    ? ns
                          .split(".")
                          .reduce(
                              (acc, part) =>
                                  acc && typeof acc === "object"
                                      ? acc[part]
                                      : undefined,
                              enShared,
                          ) ?? {}
                    : enShared;
                return (key, values) => {
                    const raw = key
                        .split(".")
                        .reduce(
                            (acc, part) =>
                                acc && typeof acc === "object"
                                    ? acc[part]
                                    : undefined,
                            section,
                        );
                    let out = typeof raw === "string" ? raw : key;
                    if (values) {
                        for (const [k, val] of Object.entries(values)) {
                            out = out.replaceAll(`{${k}}`, String(val));
                        }
                    }
                    return out;
                };
            },
        },
        "@/domains/catalog/application/mapAdminMenu": {
            filePublicUrl: p => p || "",
        },
        "@/lib/media": {
            DISH_IMAGES: {
                d1: "/images/d1.jpg",
                d2: "/images/d2.jpg",
                d3: "/images/d3.jpg",
                d4: "/images/d4.jpg",
            },
        },
        "@/domains/site/puck/ImageUploadField": {
            ImageUploadField: noop,
            GalleryUploadField: noop,
        },
        "@/domains/site/puck/SiteCarousel": {
            SiteCarousel: ({ images }) =>
                h("div", { "data-site-carousel": images.length }, "Carousel"),
        },
        "@/domains/site/puck/siteTypography": {
            TYPOGRAPHY_DEFAULTS: {
                titleSize: "md",
                bodySize: "md",
                fontFamily: "sans",
            },
            bodyStyle: () => ({}),
            titleStyle: () => ({}),
            typographyFields: () => ({}),
        },
    };

    const {
        sitePuckConfig,
        bindSiteRender,
        FOODLY_SAMPLE_ITEMS,
    } = loadModule("domains/site/puck/sitePuckConfig.tsx", mocks);

    assert.deepEqual(Object.keys(sitePuckConfig.components), [
        "Header",
        "Hero",
        "Footer",
        "Menu",
        "About",
        "Gallery",
        "Arrangement",
        "Carousel",
        "Features",
        "Testimonials",
        "CtaBanner",
        "Hours",
        "Contact",
    ]);
    assert.ok(FOODLY_SAMPLE_ITEMS.length > 0);

    bindSiteRender({
        tenantName: "Fanaye Kitchen",
        phone: "+251911000111",
        tagline: "Ethiopian & Grill",
        address: "Bole Road",
        city: "Addis Ababa",
        theme: {
            primaryColor: "#e85d04",
            accentColor: "#0f172a",
            backgroundColor: "#fffaf5",
            textColor: "#0f172a",
        },
        menuItems: [
            {
                id: "m-1",
                name: "Special Kitfo",
                description: "Seasoned spiced beef",
                price: 650,
                currencyCode: "ETB",
                categoryId: "c-1",
                categoryName: "Mains",
                soldOut: false,
            },
            {
                id: "m-2",
                name: "Shiro Tegamino",
                description: "Clay pot chickpea stew",
                price: 380,
                currencyCode: "ETB",
                categoryId: "c-2",
                categoryName: "Fasting",
                soldOut: false,
            },
        ],
    });

    const PagePreview = () => {
        const { Header, Hero, Menu, CtaBanner, Contact, Footer } =
            sitePuckConfig.components;
        return h(
            "div",
            null,
            Header.render(Header.defaultProps),
            Hero.render({ ...Hero.defaultProps, headline: "Fresh Ethiopian Grill" }),
            Menu.render({ ...Menu.defaultProps, layout: "foodly", title: "Live Menu" }),
            CtaBanner.render(CtaBanner.defaultProps),
            Contact.render(Contact.defaultProps),
            Footer.render(Footer.defaultProps),
        );
    };

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(PagePreview)));
    assert.ok(el.textContent.includes("Fanaye Kitchen"));
    assert.ok(el.textContent.includes("Fresh Ethiopian Grill"));
    assert.ok(el.textContent.includes("Special Kitfo"));
    assert.ok(el.textContent.includes("Shiro Tegamino"));
    assert.ok(el.textContent.includes("Bole Road, Addis Ababa"));

    // Foodly menu search filters items live
    const searchInput = el.querySelector(
        'input[placeholder="Search burgers, pizza, drinks..."]',
    );
    await act(async () => setControlValue(searchInput, "Kitfo"));
    assert.ok(el.textContent.includes("Special Kitfo"));
    assert.ok(!el.textContent.includes("Shiro Tegamino"));
});

test("CustomerBiometricsManagement exports getVipPerks, toggles Cards/Table views, filters, edits, and deletes", async t => {
    const calls = [];
    const seenQueries = [];
    const origConfirm = globalThis.confirm;
    const origAlert = globalThis.alert;
    globalThis.confirm = msg => {
        calls.push(["confirm", msg]);
        return true;
    };
    globalThis.alert = msg => calls.push(["alert", msg]);
    t.after(() => {
        globalThis.confirm = origConfirm;
        globalThis.alert = origAlert;
    });

    const customersData = [
        {
            id: "cust-1",
            customerCode: "CUST-001",
            displayName: "Abebe Kebede",
            phone: "0911223344",
            email: "abebe@example.com",
            vipTier: "VIP",
            totalVisits: 7,
            notes: "Table 4 preference",
            lastVisitAt: "2026-12-23T10:00:00Z",
            branch: { name: "Bole" },
            avatarUrl: "/faces/c1.jpg",
        },
    ];

    const enOps = JSON.parse(
        readFileSync(
            new URL("../src/locales/en/ops.json", import.meta.url),
            "utf8",
        ),
    );
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns => {
                const section = enOps[ns] ?? {};
                return (key, values) => {
                    const raw = key
                        .split(".")
                        .reduce(
                            (acc, part) =>
                                acc && typeof acc === "object"
                                    ? acc[part]
                                    : undefined,
                            section,
                        );
                    if (typeof raw !== "string") return key;
                    let out = raw.replace(
                        /\{(\w+),\s*plural,\s*one\s*\{([^}]*)\}\s*other\s*\{([^}]*)\}\}/g,
                        (_, v, one, other) => {
                            const n = Number(values?.[v] ?? 0);
                            const tpl = n === 1 ? one : other;
                            return tpl.replace(/#/g, String(n));
                        },
                    );
                    if (values) {
                        for (const [k, val] of Object.entries(values)) {
                            out = out.replaceAll(`{${k}}`, String(val));
                        }
                    }
                    return out;
                };
            },
        },
        "@/context/hooks": {
            useAppSelector: sel =>
                sel({
                    identity: {
                        session: { branchId: "br-bole", tenantId: "ten-1" },
                    },
                }),
        },
        "@/context/services/branchesApi": {
            useListBranchesQuery: () => ({
                data: {
                    data: [{ id: "br-bole", name: "Bole", displayCode: "BL" }],
                },
            }),
        },
        "@/context/services/biometricsApi": {
            useListCustomersQuery: params => {
                seenQueries.push(params);
                return {
                    isLoading: false,
                    isFetching: false,
                    refetch: () => calls.push(["refetch"]),
                    data: {
                        items: customersData,
                        stats: {
                            totalEnrolledCustomers: 12,
                            totalVisitsAccumulated: 35,
                            vipCount: 4,
                            regularCount: 8,
                        },
                    },
                };
            },
            useCreateCustomerMutation: makeMutation(calls, "createCustomer"),
            useUpdateCustomerMutation: makeMutation(calls, "updateCustomer"),
            useDeleteCustomerMutation: makeMutation(calls, "deleteCustomer"),
            useScanCustomerMutation: makeMutation(calls, "scanCustomer"),
        },
        "@/lib/apiError": {
            asApiError: err => err || {},
        },
        "@/lib/kitchenSound": {
            getSharedAudioContext: () => null,
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/components/ui/input": {
            Input: props => h("input", props),
        },
        "@/components/ui/badge": {
            Badge: ({ children, className }) =>
                h("span", { className }, children),
        },
        "@/components/ui/card": {
            Card: ({ children, className }) =>
                h("div", { className }, children),
            CardContent: ({ children, className }) =>
                h("div", { className }, children),
        },
        "@/components/ui/label": {
            Label: ({ children, className }) =>
                h("label", { className }, children),
        },
        "@/components/ui/textarea": {
            Textarea: props => h("textarea", props),
        },
        "@/components/ui/dialog": {
            Dialog: ({ open, children }) =>
                open ? h("div", { "data-dialog": "1" }, children) : null,
            DialogContent: ({ children, className }) =>
                h("div", { className }, children),
            DialogHeader: ({ children }) => h("div", null, children),
            DialogTitle: ({ children }) => h("h2", null, children),
            DialogFooter: ({ children }) => h("div", null, children),
        },
        "@/components/ui/select": {
            Select: ({ value, onValueChange, children }) =>
                h(
                    "div",
                    { "data-select-wrap": "1" },
                    h(
                        "select",
                        {
                            value,
                            onChange: e => onValueChange(e.target.value),
                        },
                        children,
                    ),
                ),
            SelectTrigger: noop,
            SelectValue: noop,
            SelectContent: ({ children }) => children,
            SelectItem: ({ value, children }) =>
                h("option", { value }, children),
        },
        "@/components/custom/organisms/DataTable": ({
            columns,
            data,
            rowKey,
            empty,
        }) =>
            data.length === 0
                ? empty
                : h(
                      "table",
                      null,
                      h(
                          "tbody",
                          null,
                          data.map(row =>
                              h(
                                  "tr",
                                  { key: rowKey(row), "data-row-key": rowKey(row) },
                                  columns.map(col =>
                                      h("td", { key: col.id }, col.cell(row)),
                                  ),
                              ),
                          ),
                      ),
                  ),
    };

    const mod = loadModule(
        "domains/biometrics/ui/CustomerBiometricsManagement.tsx",
        mocks,
    );
    const CustomerBiometricsManagement = mod.default;

    assert.equal(mod.getVipPerks("REGULAR", 2).discountPercent, 0);
    assert.equal(mod.getVipPerks("VIP", 7).discountPercent, 10);
    assert.equal(mod.getVipPerks("VVIP", 16).discountPercent, 15);

    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() =>
        root.render(h(CustomerBiometricsManagement, { isOwnerView: true })),
    );

    // Renders KPIs + customer card
    assert.ok(el.textContent.includes("12"));
    assert.ok(el.textContent.includes("Abebe Kebede"));
    assert.ok(el.textContent.includes("#CUST-001"));
    assert.ok(el.textContent.includes("Owner Central"));

    // Filter tier passes vipTier into query
    const tierSelect = el.querySelectorAll('[data-select-wrap] select')[1];
    await act(async () => setControlValue(tierSelect, "VIP"));
    assert.equal(seenQueries.at(-1)?.vipTier, "VIP");

    // Search filters by query
    const searchInput = el.querySelector(
        'input[placeholder="Search code (#CUST-XXXX), name, phone, notes..."]',
    );
    await act(async () => setControlValue(searchInput, "Abebe"));
    assert.equal(seenQueries.at(-1)?.search, "Abebe");

    // Toggle to DataTable mode renders table row
    const tableBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("DataTable"),
    );
    await act(async () => tableBtn.click());
    assert.ok(el.querySelector('table tr[data-row-key="cust-1"]'));

    // Open Edit dialog -> change name -> save updates profile
    const editBtn = el.querySelector('table button[title="Edit Profile"]');
    await act(async () => editBtn.click());
    assert.ok(
        el.textContent.includes("Edit Customer Profile (#CUST-001)"),
    );
    const dialogNameInput = el.querySelector('[data-dialog="1"] input');
    await act(async () => setControlValue(dialogNameInput, "Abebe Updated"));
    await act(async () => submitForm(el.querySelector('[data-dialog="1"] form')));
    assert.deepEqual(
        calls.find(c => c[0] === "updateCustomer"),
        [
            "updateCustomer",
            {
                id: "cust-1",
                body: {
                    displayName: "Abebe Updated",
                    phone: "0911223344",
                    email: "abebe@example.com",
                    notes: "Table 4 preference",
                    vipTier: "VIP",
                },
            },
        ],
    );

    // Delete profile triggers confirm and deleteCustomer mutation
    const deleteBtn = el.querySelector('table button[title="Delete Profile"]');
    await act(async () => deleteBtn.click());
    assert.deepEqual(
        calls.find(c => c[0] === "deleteCustomer"),
        ["deleteCustomer", "cust-1"],
    );
});

test("useGetTenantSiteQuery skips /site unless session can manage Site with a tenantId", () => {
    const seenSkips = [];
    let currentState = {
        identity: {
            session: {
                tenantId: "t-1",
                roleCode: "RECEPTIONIST",
                permissions: ["rooms.admin", "rooms.read"],
            },
            abilityRules: [{ action: "manage", subject: "Room" }],
        },
    };

    const mocks = {
        "@/context/services": {
            api: {
                injectEndpoints: ({ endpoints }) => {
                    endpoints({
                        query: () => ({}),
                        mutation: () => ({}),
                    });
                    return {
                        useGetTenantSiteQuery: (_arg, opts) => {
                            seenSkips.push(Boolean(opts?.skip));
                            return { data: undefined };
                        },
                        useUpdateTenantSiteMutation: () => [noop],
                        usePublishTenantSiteMutation: () => [noop],
                        useUnpublishTenantSiteMutation: () => [noop],
                        useGetPublicSiteQuery: () => ({}),
                        useLazyGetPublicSiteQuery: () => [noop],
                    };
                },
            },
        },
        "@/context/hooks": {
            useAppSelector: sel => sel(currentState),
        },
    };

    const { useGetTenantSiteQuery } = loadModule(
        "context/services/siteApi.ts",
        mocks,
    );

    useGetTenantSiteQuery();
    currentState = {
        identity: {
            session: { tenantId: null, roleCode: "PLATFORM_ADMIN", permissions: [] },
            abilityRules: [{ action: "manage", subject: "all" }],
        },
    };
    useGetTenantSiteQuery();
    currentState = {
        identity: {
            session: { tenantId: "t-1", roleCode: "MANAGER", permissions: ["site.manage"] },
            abilityRules: [{ action: "manage", subject: "Site" }],
        },
    };
    useGetTenantSiteQuery();
    currentState = {
        identity: {
            session: { tenantId: "t-1", roleCode: "OWNER_ADMIN", permissions: [] },
            abilityRules: null,
        },
    };
    useGetTenantSiteQuery();

    assert.deepEqual(seenSkips, [true, true, false, false]);
});

test("useRoleNav waits when rules are null, hydrates Inventory from session without site query, and keeps Inventory in BAKERY mode", () => {
    let state = {
        identity: {
            session: {
                serviceMode: "RESTAURANT",
                hasMainWarehouse: false,
            },
            abilityRules: null,
        },
    };
    const mocks = {
        react: {
            useMemo: fn => fn(),
        },
        "@/context/hooks": {
            useAppSelector: sel => sel(state),
        },
        "@/context/services/inventoryApi": {
            useGetInventoryNetworkStatusQuery: () => ({ data: undefined }),
        },
        "@/context/services/siteApi": {
            useGetTenantSiteQuery: () => ({ data: undefined }),
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({ data: undefined }),
        },
        "@/domains/identity/domain/role": {
            isStationRole: () => false,
        },
    };

    const { useRoleNav } = loadModule(
        "domains/identity/application/useRoleNav.ts",
        mocks,
    );

    const loadingRes = useRoleNav("manager");
    assert.equal(loadingRes.navReady, false);
    assert.deepEqual(loadingRes.sections, []);

    state = {
        identity: {
            session: {
                serviceMode: "BAKERY",
                featureInventory: true,
                hasMainWarehouse: false,
                abilityRules: [{ action: "read", subject: "Inventory" }],
            },
            abilityRules: null,
        },
    };
    const bakeryRes = useRoleNav("manager");
    assert.equal(bakeryRes.navReady, true);
    assert.equal(
        bakeryRes.sections.some(sec =>
            sec.items.some(i => i.href === "/manager/inventory"),
        ),
        true,
    );
});
