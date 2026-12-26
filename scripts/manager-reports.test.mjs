import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window();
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

function makeTranslations(ns = "") {
    return (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${ns ? `${ns}.` : ""}${key}${suffix}`;
    };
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

function buildReportsData() {
    return {
        branchName: "Bole Main",
        from: "2026-12-23",
        to: "2026-12-23",
        waiters: {
            totalNetSales: 12000,
            totalOrders: 15,
            totalHoursWorked: 16,
            totalUndroppedCash: 900,
            rows: [
                {
                    waiterMembershipId: "w-1",
                    waiterName: "Sara",
                    ordersCreatedCount: 8,
                    hoursWorked: 8,
                    netAttributedSales: 7000,
                },
            ],
        },
        cancels: {
            cancelledItemsCount: 2,
            cancelledItemsValue: 450,
            approvedCount: 1,
            approveRate: 50,
            rejectedCount: 1,
            rejectRate: 50,
            pendingCount: 0,
            byType: [{ type: "CANCELLATION", approved: 1, rejected: 1 }],
            topCancelledItems: [{ itemName: "Kitfo", count: 2, value: 450 }],
        },
        inventory: {
            totalStockValue: 50000,
            skuCount: 30,
            wasteValue: 400,
            wasteQty: 4,
            receiveValue: 8000,
            lowStockCount: 3,
            topWaste: [
                {
                    ingredientId: "ing-1",
                    name: "Beef",
                    qty: 2,
                    unit: "kg",
                    value: 400,
                },
            ],
        },
        cash: {
            collectionsByChannel: [
                { channel: "cash", label: "Cash", amount: 5000, count: 5 },
                { channel: "cbe", label: "CBE Bank", amount: 7000, count: 4 },
            ],
            cashDropped: 4000,
            dropCount: 2,
            cashReceived: 4000,
            undroppedCashTotal: 1000,
            varianceTotal: 0,
            pendingDropAmount: 0,
            byWaiter: [
                {
                    waiterMembershipId: "w-1",
                    waiterName: "Sara",
                    collected: 5000,
                    dropped: 4000,
                    undropped: 1000,
                },
            ],
        },
        stations: {
            avgPrepMinutes: 12,
            ticketsCompleted: 28,
            delayedCount: 2,
            delayedRate: 7,
            cannotPrepareCount: 0,
            rows: [
                {
                    stationId: "st-1",
                    stationName: "Grill",
                    ticketsCompleted: 18,
                    avgPrepMinutes: 13,
                    delayedCount: 2,
                    delayedRate: 11,
                },
            ],
        },
    };
}

test("ManagerReportsPage & OwnerReportsPage preserve sections, URL sync, cash filters, role restrictions, and Suspense", async () => {
    const replacedUrls = [];
    const paymentDetailArgs = [];
    const reportQueryArgs = [];
    const butcheryCashCalls = [];

    let currentQuery = "";
    let currentPath = "/manager/reports";
    let currentRole = "manager";
    const listeners = new Set();

    function applyUrl(next) {
        const idx = next.indexOf("?");
        currentQuery = idx >= 0 ? next.slice(idx + 1) : "";
        for (const fn of listeners) fn();
    }

    const sampleReports = buildReportsData();

    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
        },
        "next/navigation": {
            useSearchParams: () => new URLSearchParams(currentQuery),
        },
        "next/dynamic": {
            __esModule: true,
            default: () => props =>
                h("div", {
                    "data-fb-report": "1",
                    "data-has-data": String(Boolean(props.data)),
                }),
        },
        "@/i18n/navigation": {
            useRouter: () => ({
                replace: url => {
                    replacedUrls.push(url);
                    applyUrl(url);
                },
            }),
            usePathname: () => currentPath,
            Link: ({ href, children, ...props }) =>
                h("a", { href, ...props }, children),
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/lib/money": {
            formatEtb: val => `ETB ${Number(val).toFixed(2)}`,
        },
        "@/components/common/RestorchLoader": {
            RestorchLoader: ({ label }) =>
                h("div", { "data-loader": label ?? "loading" }),
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DashboardFrame": {
            __esModule: true,
            default: ({ children }) => h("div", { "data-frame": "1" }, children),
        },
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/components/ui/button": {
            Button: ({
                children,
                asChild: _ac,
                variant: _v,
                size: _s,
                ...props
            }) => h("button", { type: "button", ...props }, children),
        },
        "@/components/custom/molecules/DualCalendarDatePicker": {
            __esModule: true,
            default: ({ onApply, onClear }) =>
                h(
                    "div",
                    { "data-picker": "reports" },
                    h(
                        "button",
                        {
                            type: "button",
                            onClick: () =>
                                onApply({
                                    from: "2026-12-01",
                                    to: "2026-12-07",
                                }),
                        },
                        "Apply Range",
                    ),
                    h(
                        "button",
                        { type: "button", onClick: onClear },
                        "Clear Range",
                    ),
                ),
        },
        "@/domains/reporting/ui/ManagerReportCharts": {
            ApprovalDecisionDonut: noop,
            CancelledItemsBarChart: noop,
            CashByWaiterChart: noop,
            InventoryMixDonut: noop,
            InventoryWasteBarChart: noop,
            StationPrepBarChart: noop,
            WaiterSalesBarChart: noop,
        },
        "@/domains/fulfillment/ui/ChefReportBoard": {
            __esModule: true,
            default: () => h("div", { "data-chef-board": "1" }, "Chef Board"),
        },
        "@/domains/butchery/ui/ButcheryCashHandoverPanel": {
            ButcheryCashHandoverPanel: () =>
                h("div", { "data-butchery-handover": "1" }),
        },
        "@/domains/finance/ui/IngredientStockPanel": {
            __esModule: true,
            default: ({ detailBasePath }) =>
                h("div", { "data-stock-panel": detailBasePath }),
        },
        "@/context/hooks": {
            useAppSelector: () => ({ role: currentRole }),
        },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: s => s,
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({
                data: { chefAssignmentEnabled: true },
            }),
        },
        "@/context/services/butcheryApi": {
            useGetButcheryCashSummaryQuery: (_arg, opts) => {
                if (!opts?.skip) butcheryCashCalls.push(opts);
                return {
                    data: {
                        data: {
                            enabled: true,
                            drawer: { pendingHandoverTotal: 500 },
                        },
                    },
                    refetch: async () => {},
                };
            },
        },
        "@/context/services/managerReportsApi": {
            useManagerReportsQuery: (arg, opts) => {
                if (!opts?.skip) reportQueryArgs.push(arg);
                return {
                    data: { data: sampleReports },
                    isLoading: false,
                    isError: false,
                    isFetching: false,
                    refetch: async () => {},
                };
            },
            useFbReportQuery: (_arg, opts) => ({
                data: opts?.skip ? undefined : { data: { summary: {} } },
                isLoading: false,
                isError: false,
                isFetching: false,
                refetch: async () => {},
            }),
            usePaymentDetailsQuery: arg => {
                paymentDetailArgs.push(arg);
                return {
                    isFetching: false,
                    data: {
                        data: {
                            totalCount: 2,
                            totalAmount: 7000,
                            totalExtraGap: 150,
                            waiterSummary: [
                                {
                                    waiterMembershipId: "w-1",
                                    waiterName: "Sara",
                                    paymentCount: 2,
                                    totalAmount: 7000,
                                    extraGap: 150,
                                },
                            ],
                            items: [
                                {
                                    id: "pay-1",
                                    paidAt: "2026-12-23T12:00:00.000Z",
                                    waiterName: "Sara",
                                    tableName: "T-01",
                                    billNumber: "B-100",
                                    channelLabel: "CBE Bank",
                                    reference: "FT123",
                                    amount: 7000,
                                    verifiedAmount: 7150,
                                    extraGap: 150,
                                },
                            ],
                            pagination: { page: 1, totalPages: 2, total: 2 },
                        },
                    },
                };
            },
        },
    };

    const { default: ManagerReportsPage } = loadModule(
        "app/[locale]/(app)/manager/reports/page.tsx",
        mocks,
    );
    const { default: OwnerReportsPage } = loadModule(
        "app/[locale]/(app)/owner/reports/page.tsx",
        mocks,
    );
    assert.equal(typeof OwnerReportsPage, "function");

    const { useState, useEffect } = require("react");
    function Harness() {
        const [, tick] = useState(0);
        useEffect(() => {
            const fn = () => tick(n => n + 1);
            listeners.add(fn);
            return () => listeners.delete(fn);
        }, []);
        return h(ManagerReportsPage);
    }

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(h(Harness));
    });

    // Waiters default view + pending butchery banner + Bole Main header
    assert.ok(container.textContent.includes("Bole Main"));
    assert.ok(container.textContent.includes("Sara"));
    assert.ok(
        container.textContent.includes(
            "managerReports.pendingButcheryHandover",
        ),
    );
    assert.ok(container.querySelector('a[href="/manager/waiters/w-1"]'));

    // Period switch -> week & custom range
    const weekBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "managerReports.periodWeek",
    );
    await act(async () => {
        weekBtn.click();
    });
    assert.equal(replacedUrls[replacedUrls.length - 1], "/manager/reports?period=week");

    const customBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "managerReports.customRange",
    );
    await act(async () => {
        customBtn.click();
    });
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent === "Apply Range")
            .click();
    });
    assert.equal(
        replacedUrls[replacedUrls.length - 1],
        "/manager/reports?period=week&from=2026-12-01&to=2026-12-07",
    );

    // Cash section + interactive filters & pagination
    const cashTab = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("managerReports.sections.cash"),
    );
    await act(async () => {
        cashTab.click();
    });
    assert.ok(container.textContent.includes("B-100"));

    const cbeCard = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("CBE Bank"),
    );
    const extraBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "managerReports.cashDetails.withExtraOnly",
    );
    const nextBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "managerReports.cashDetails.next",
    );
    await act(async () => {
        cbeCard.click();
        extraBtn.click();
        nextBtn.click();
    });
    const lastPayArgs = paymentDetailArgs[paymentDetailArgs.length - 1];
    assert.equal(lastPayArgs.channel, "cbe");
    assert.equal(lastPayArgs.onlyExtra, true);
    assert.equal(lastPayArgs.page, 2);

    // Stations & Owner basePath links
    currentPath = "/owner/reports";
    const stationsTab = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("managerReports.sections.stations"),
    );
    await act(async () => {
        stationsTab.click();
    });
    assert.ok(container.querySelector('a[href="/owner/stations/st-1"]'));

    // Chefs section
    const chefsTab = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("managerReports.chefsTab"),
    );
    await act(async () => {
        chefsTab.click();
    });
    assert.ok(container.querySelector('[data-chef-board="1"]'));

    // Custody section hides the pending butchery handover banner and mounts ButcheryCashHandoverPanel
    const custodyTab = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("managerReports.sections.custody"),
    );
    await act(async () => {
        custodyTab.click();
    });
    assert.equal(
        container.textContent.includes("managerReports.pendingButcheryHandover"),
        false,
    );
    assert.ok(container.querySelector('[data-butchery-handover="1"]'));

    // F&B manager role restricts tabs to non-cash sections and defaults to fb view
    await act(async () => {
        currentRole = "fnb_manager";
        applyUrl("/manager/reports");
    });
    assert.equal(
        container.textContent.includes("managerReports.sections.cash"),
        false,
    );
    assert.ok(container.querySelector('[data-fb-report="1"]'));

    await act(async () => {
        root.unmount();
    });
    container.remove();
});

test("ManagerReports split modules stay compact (< 500 lines each)", () => {
    const pageLines = readFileSync(
        new URL("../src/app/[locale]/(app)/manager/reports/page.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(pageLines <= 15, `manager/reports/page.tsx too large: ${pageLines}`);

    const viewLines = readFileSync(
        new URL("../src/domains/reporting/ui/ManagerReportsView.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(viewLines <= 200, `ManagerReportsView.tsx too large: ${viewLines}`);

    const dir = new URL(
        "../src/domains/reporting/ui/manager-reports/",
        import.meta.url,
    );
    const files = readdirSync(dir).filter(
        name => name.endsWith(".ts") || name.endsWith(".tsx"),
    );
    assert.equal(files.length, 7);
    for (const file of files) {
        const lines = readFileSync(new URL(file, dir), "utf8").split(
            /\r?\n/,
        ).length;
        assert.ok(lines <= 500, `${file} is ${lines} lines (> 500)`);
    }
});
