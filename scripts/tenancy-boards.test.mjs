import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({
    url: "http://localhost:3003/en/super-admin/tenants",
});
Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    HTMLSelectElement: window.HTMLSelectElement,
    localStorage: window.localStorage,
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
            id === "lucide-react" ||
            id === "react-hook-form" ||
            id === "zod" ||
            id === "@radix-ui/react-slot" ||
            id === "@radix-ui/react-label"
        ) {
            return require(id);
        }
        throw Error(`Missing test dependency: ${id} from ${fileUrl.pathname}`);
    };

    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

test("TenantActivityBoard renders KPIs, period presets, tables & movements tabs", async t => {
    const queryCalls = [];
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: () => (key, p) =>
                p ? `${key}:${JSON.stringify(p)}` : key,
        },
        "@/components/ui/badge": {
            Badge: ({ children, ...p }) => h("span", p, children),
        },
        "@/components/ui/button": {
            Button: ({ children, ...p }) => h("button", p, children),
        },
        "@/components/ui/input": {
            Input: p => h("input", p),
        },
        "@/components/custom/organisms/DataTable": {
            __esModule: true,
            default: ({
                data,
                columns = [],
                serverSide,
                pagination,
                searchQuery = "",
                onSearchChange,
                onServerSort,
            }) =>
                h(
                    "div",
                    {
                        "data-daily-rows": String(data.length),
                        "data-daily-cols": String(columns.length),
                        "data-daily-col-ids": columns.map(c => c.id).join(","),
                        "data-server-side": String(Boolean(serverSide)),
                        "data-daily-total": String(pagination?.total ?? 0),
                        "data-daily-page": String(pagination?.page ?? 1),
                        "data-daily-pages": String(pagination?.totalPages ?? 1),
                        "data-daily-search": searchQuery,
                    },
                    [
                        h("input", {
                            key: "search",
                            "data-daily-search-input": "1",
                            value: searchQuery,
                            onChange: e => onSearchChange?.(e.target.value),
                        }),
                        h("button", {
                            key: "sort",
                            type: "button",
                            "data-daily-sort-gmv": "1",
                            onClick: () =>
                                onServerSort?.({ id: "gmv", dir: "desc" }),
                        }),
                        h("button", {
                            key: "next",
                            type: "button",
                            "data-daily-next-page": "1",
                            onClick: () => pagination?.onPageChange(2),
                        }),
                    ],
                ),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/domains/identity/application/useImpersonation": {
            useImpersonation: () => ({
                impersonate: async () => {},
                isStarting: false,
            }),
        },
        "@/lib/money": {
            formatEtb: v => `ETB ${v}`,
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/context/services/superAdminApi": {
            useGetSuperAdminTenantOptionsQuery: () => ({
                data: { data: [{ id: "t-1", name: "Fanaye", city: "Addis" }] },
            }),
            useGetSuperAdminTenantActivityQuery: arg => {
                queryCalls.push(arg);
                return {
                    data: {
                        summary: {
                            totalGmv: 12500,
                            avgDailyGmv: 2500,
                            cashVolume: 7500,
                            digitalVolume: 5000,
                            totalBills: 20,
                            paidBills: 18,
                            unpaidBills: 2,
                            totalOrders: 24,
                            totalTableSessions: 19,
                            activeTablesCount: 1,
                            totalTablesCount: 2,
                            activeStaffShiftsCount: 4,
                            cashDropsVolume: 1000,
                            dailyRowsCount: 24,
                        },
                        dailyPagination: {
                            page: arg?.dailyPage ?? 1,
                            limit: 10,
                            total: 24,
                            totalPages: 3,
                        },
                        tablePagination: {
                            page: arg?.tablePage ?? 1,
                            limit: 16,
                            total: 35,
                            totalPages: 3,
                        },
                        branches: [
                            {
                                id: "b-1",
                                name: "Bole Main",
                                displayCode: "BL1",
                                tenantName: "Fanaye",
                                activeTables: 1,
                                totalTables: 2,
                                periodGmv: 12500,
                            },
                        ],
                        dailyBreakdown: [
                            {
                                date: "2026-12-23",
                                branchId: "b-1",
                                branchName: "Bole Main",
                                tenantName: "Fanaye",
                                totalGmv: 12500,
                                cashSales: 7500,
                                digitalSales: 5000,
                                billsCount: 20,
                                paidBillsCount: 18,
                                ordersCount: 24,
                                tableSessionsCount: 19,
                                shiftsCount: 4,
                                cashDropsTotal: 1000,
                                expensesTotal: 0,
                                dailyCloseStatus: "OPEN",
                                cashVariance: 0,
                            },
                        ],
                        activeTables: [
                            {
                                tableId: "tbl-1",
                                tableName: "T-01",
                                branchName: "Bole Main",
                                tenantName: "Fanaye",
                                status: "OCCUPIED",
                                isOccupied: true,
                                isVip: true,
                                waiterName: "Sara",
                                ordersCount: 2,
                                guestCount: 3,
                                runningBillTotal: 450,
                            },
                        ],
                        movements: [
                            {
                                id: "mv-1",
                                category: "SALES",
                                title: "Paid Bill #1",
                                subtitle: "Cash",
                                branchName: "Bole Main",
                                tenantName: "Fanaye",
                                amount: 450,
                                actorName: "Cashier",
                                timestamp: new Date().toISOString(),
                            },
                        ],
                        movementPagination: {
                            page: arg?.movementPage ?? 1,
                            limit: 25,
                            total: 42,
                            totalPages: 2,
                        },
                    },
                    isLoading: false,
                    isFetching: false,
                    refetch: async () => {},
                };
            },
        },
    };

    const { default: TenantActivityBoard } = loadModule(
        "domains/tenancy/ui/TenantActivityBoard.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(async () => {
        await act(async () => {
            root.unmount();
        });
        container.remove();
    });

    await act(async () => {
        root.render(h(TenantActivityBoard));
    });
    const selects = Array.from(container.querySelectorAll("select"));
    assert.equal(selects.length, 2);
    assert.ok(selects[1].textContent.includes("Bole Main · ETB 12500"));
    assert.equal(
        Array.from(container.querySelectorAll("button")).filter(b =>
            b.textContent.includes("allBranches"),
        ).length,
        0,
    );
    const tableEl = container.querySelector('[data-daily-rows="1"]');
    assert.ok(tableEl);
    assert.equal(tableEl.getAttribute("data-daily-cols"), "7");
    assert.equal(
        tableEl.getAttribute("data-daily-col-ids"),
        "date,branch,gmv,cashDigital,billsOrders,dropsExpenses,dailyClose",
    );
    assert.equal(tableEl.getAttribute("data-server-side"), "true");
    assert.equal(tableEl.getAttribute("data-daily-total"), "24");
    assert.equal(tableEl.getAttribute("data-daily-pages"), "3");

    const nativeInputSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
    ).set;

    await act(async () => {
        container.querySelector('[data-daily-sort-gmv="1"]').click();
        container.querySelector('[data-daily-next-page="1"]').click();
        const dailySearchEl = container.querySelector(
            '[data-daily-search-input="1"]',
        );
        nativeInputSetter.call(dailySearchEl, "Bole");
        dailySearchEl.dispatchEvent(
            new window.Event("input", { bubbles: true }),
        );
        dailySearchEl.dispatchEvent(
            new window.Event("change", { bubbles: true }),
        );
        await new Promise(r => setTimeout(r, 340));
    });
    assert.equal(queryCalls.at(-1)?.dailySortBy, "gmv");
    assert.equal(queryCalls.at(-1)?.dailySortDir, "desc");
    assert.equal(queryCalls.at(-1)?.dailySearch, "Bole");

    await act(async () => {
        root.render(h(TenantActivityBoard, { fixedTenantId: "t-1" }));
    });
    assert.ok(container.textContent.includes("ETB 12500"));
    assert.ok(container.querySelector('[data-daily-rows="1"]'));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("liveFloorTablesTab"))
            .click();
    });
    assert.ok(container.textContent.includes("T-01"));
    assert.ok(container.textContent.includes("Sara"));
    assert.ok(container.textContent.includes('"total":35'));
    const tableSearchInput = container.querySelector(
        'input[placeholder="searchTablesPlaceholder"]',
    );
    assert.ok(tableSearchInput);
    await act(async () => {
        nativeInputSetter.call(tableSearchInput, "Sara");
        tableSearchInput.dispatchEvent(
            new window.Event("input", { bubbles: true }),
        );
        tableSearchInput.dispatchEvent(
            new window.Event("change", { bubbles: true }),
        );
        await new Promise(r => setTimeout(r, 340));
    });
    assert.equal(queryCalls.at(-1)?.tableSearch, "Sara");

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("allMovementsTab"))
            .click();
    });
    assert.ok(container.textContent.includes("Paid Bill #1"));
    assert.ok(
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("allMovementsTab"))
            .textContent.includes('"count":42'),
    );
    const movementSearchInput = container.querySelector(
        'input[placeholder="filterMovementsPlaceholder"]',
    );
    assert.ok(movementSearchInput);
    await act(async () => {
        nativeInputSetter.call(movementSearchInput, "Cashier");
        movementSearchInput.dispatchEvent(
            new window.Event("input", { bubbles: true }),
        );
        movementSearchInput.dispatchEvent(
            new window.Event("change", { bubbles: true }),
        );
        await new Promise(r => setTimeout(r, 340));
    });
    assert.equal(queryCalls.at(-1)?.movementSearch, "Cashier");
});

test("TenantDetailView renders metrics, branches, feature toggles, desktop license, and delete dialog", async t => {
    const featureUpdates = [];
    const routes = [];
    const mockRouter = { push: u => routes.push(u) };

    const tenantFixture = {
        id: "t-1",
        name: "Fanaye Kitchen",
        legalName: "Fanaye PLC",
        concept: "Casual Dining",
        area: "Bole",
        city: "Addis Ababa",
        address: "Bole Medhanialem",
        phone: "+251911223344",
        email: "ops@fanaye.et",
        owner: "Mila",
        manager: "Abebe",
        hours: "08:00-23:00",
        plan: "pro",
        provisionedAt: "2026-01-01",
        active: true,
        gmvToday: 9000,
        branches: 1,
        tableCount: 14,
        staffCount: 18,
        featureInventory: true,
        featureCentralWarehouse: true,
        featureTelegramBackup: true,
        featureOutsideOrders: true,
        featureAiAdvisor: true,
        branchesList: [
            {
                id: "b-1",
                name: "Bole Main",
                displayCode: "BL1",
                status: "ACTIVE",
                tableCount: 14,
                staffCount: 18,
                serviceMode: "RESTAURANT",
            },
        ],
    };

    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: () => key => key,
        },
        "next/dynamic": () => () => h("div", { "data-dynamic": "1" }),
        "@/components/common/RestorchLoader": { RestorchLoader: noop },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DashboardFrame": {
            __esModule: true,
            default: ({ children }) => h("div", null, children),
        },
        "@/components/ui/badge": {
            Badge: ({ children, ...p }) => h("span", p, children),
        },
        "@/components/ui/input": { Input: p => h("input", p) },
        "@/components/ui/label": {
            Label: ({ children, ...p }) => h("label", p, children),
        },
        "@/i18n/navigation": {
            Link: ({ children, href }) => h("a", { href }, children),
            useRouter: () => mockRouter,
        },
        "@/domains/identity/application/useImpersonation": {
            useImpersonation: () => ({
                impersonate: async () => {},
                isStarting: false,
            }),
        },
        "@/lib/apiError": { asApiError: e => e },
        "@/lib/money": { formatEtb: v => `ETB ${v}` },
        "@/lib/toast": { toast: { success: noop, error: noop } },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/context/services/branchesApi": {
            useListBranchesQuery: () => ({
                data: {
                    data: tenantFixture.branchesList,
                    activeCount: 1,
                    maxBranches: 3,
                },
                refetch: async () => {},
            }),
            useUpdateBranchMutation: () => [
                () => ({ unwrap: async () => ({}) }),
            ],
        },
        "@/context/services/superAdminApi": {
            useGetSuperAdminTenantByIdQuery: () => ({
                data: { data: tenantFixture },
                isLoading: false,
                error: undefined,
                refetch: async () => {},
            }),
            useUpdateSuperAdminTenantMutation: () => [
                arg => ({
                    unwrap: async () => {
                        featureUpdates.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useDeleteSuperAdminTenantMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useGetSuperAdminTenantDesktopLicenseQuery: () => ({
                data: {
                    data: {
                        bound: true,
                        suspended: false,
                        deviceLabel: "POS-01",
                        hardwareHashPreview: "abc123",
                        historyCount: 1,
                    },
                },
                refetch: async () => {},
            }),
            useResetSuperAdminTenantDesktopLicenseMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useSetSuperAdminTenantOfflineAccessMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
        },
    };

    const { default: TenantDetailView } = loadModule(
        "domains/tenancy/ui/TenantDetailView.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(async () => {
        await act(async () => {
            root.unmount();
        });
        container.remove();
    });

    await act(async () => {
        root.render(h(TenantDetailView, { tenantId: "t-1" }));
    });
    assert.ok(container.textContent.includes("Fanaye Kitchen"));
    assert.ok(container.textContent.includes("POS-01"));

    // Toggle first feature switch
    await act(async () => {
        container.querySelector('button[role="switch"]').click();
        await Promise.resolve();
    });
    assert.deepEqual(featureUpdates[0], {
        id: "t-1",
        body: { featureInventory: false },
    });
});

test("CreateTenantSheet renders company step and advances to location step", async t => {
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: () => key => key,
        },
        "@/components/ui/button": {
            Button: ({ children, ...p }) => h("button", p, children),
        },
        "@/components/ui/dialog": {
            Dialog: ({ open, children }) =>
                open ? h("div", { "data-dialog": "1" }, children) : null,
            DialogContent: ({ children, ...p }) => h("div", p, children),
            DialogDescription: ({ children, ...p }) => h("p", p, children),
            DialogHeader: ({ children, ...p }) => h("div", p, children),
            DialogTitle: ({ children, ...p }) => h("h2", p, children),
        },
        "@/components/ui/sheet": {
            Sheet: ({ open, children }) =>
                open ? h("div", { "data-sheet": "1" }, children) : null,
            SheetContent: ({ children, ...p }) => h("div", p, children),
            SheetDescription: ({ children, ...p }) => h("p", p, children),
            SheetHeader: ({ children, ...p }) => h("div", p, children),
            SheetTitle: ({ children, ...p }) => h("h2", p, children),
        },
        "@/components/ui/input": { Input: p => h("input", p) },
        "@/components/ui/label": {
            Label: ({ children, ...p }) => h("label", p, children),
        },
        "@/components/ui/ethiopian-phone-input": {
            EthiopianPhoneInput: p => h("input", p),
        },
        "@/components/ui/password-live-checks": {
            PasswordLiveChecks: noop,
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/context/services/paymentBanksApi": {
            useListPaymentBankCatalogQuery: () => ({ data: { data: [] } }),
        },
        "@/context/services/platformPlansApi": {
            useListPlatformPlansQuery: () => ({
                data: {
                    data: [
                        { code: "starter", name: "Starter", maxBranches: 1 },
                        { code: "pro", name: "Pro", maxBranches: 5 },
                    ],
                },
                isLoading: false,
            }),
        },
        "@/context/services/superAdminApi": {
            useCreateSuperAdminTenantMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
        },
        "@/lib/toast": { toast: { success: noop, error: noop } },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
    };

    const { default: CreateTenantSheet } = loadModule(
        "domains/tenancy/ui/CreateTenantSheet.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(async () => {
        await act(async () => {
            root.unmount();
        });
        container.remove();
    });

    await act(async () => {
        root.render(
            h(CreateTenantSheet, {
                open: true,
                onClose: noop,
                onSuccess: noop,
            }),
        );
    });
    assert.ok(container.textContent.includes("create.steps.company.title"));
    assert.ok(container.textContent.includes("Starter"));

    const brandInput = container.querySelector("input");
    const nativeSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
    ).set;
    await act(async () => {
        nativeSetter.call(brandInput, "Fanaye Bistro");
        brandInput.dispatchEvent(new window.Event("input", { bubbles: true }));
        brandInput.dispatchEvent(new window.Event("change", { bubbles: true }));
    });

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("next"))
            .click();
        await new Promise(r => setTimeout(r, 25));
    });
    assert.ok(container.textContent.includes("create.steps.location.title"));
});

test("Tenancy split modules stay compact (< 500 lines each)", () => {
    const folders = [
        new URL("../src/domains/tenancy/ui/create-tenant/", import.meta.url),
        new URL("../src/domains/tenancy/ui/tenant-activity/", import.meta.url),
        new URL("../src/domains/tenancy/ui/tenant-detail/", import.meta.url),
    ];
    const files = [
        new URL(
            "../src/domains/tenancy/ui/CreateTenantSheet.tsx",
            import.meta.url,
        ),
        new URL(
            "../src/domains/tenancy/ui/TenantActivityBoard.tsx",
            import.meta.url,
        ),
        new URL(
            "../src/domains/tenancy/ui/TenantDetailView.tsx",
            import.meta.url,
        ),
        ...folders.flatMap(dir =>
            readdirSync(dir)
                .filter(f => f.endsWith(".ts") || f.endsWith(".tsx"))
                .map(f => new URL(f, dir)),
        ),
    ];
    for (const fileUrl of files) {
        const lines = readFileSync(fileUrl, "utf8").split(/\r?\n/).length;
        assert.ok(lines < 500, `${fileUrl.pathname} has ${lines} lines`);
    }
});
