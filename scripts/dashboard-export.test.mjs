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
    localStorage: window.localStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());
const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");

const enOps = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/ops.json", import.meta.url),
        "utf8",
    ),
);

function loadModule(fileUrl, mocks, cache = new Map()) {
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
        if (id.startsWith("@/lib/ethiopian-calendar")) {
            return loadModule(
                new URL("../src/lib/ethiopian-calendar.ts", import.meta.url),
                mocks,
                cache,
            );
        }
        if (id.startsWith("@/lib/utils")) {
            return { cn: (...parts) => parts.filter(Boolean).join(" ") };
        }
        if (id.startsWith("@/components/ui/button")) {
            return {
                Button: ({ children, ...props }) =>
                    h("button", props, children),
            };
        }
        if (id.startsWith("@/components/common/RestorchSpinner")) {
            return {
                RestorchSpinner: () => h("span", null, "loading"),
            };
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
            id === "ethiopian-calendar-date-converter"
        ) {
            return require(id);
        }
        throw Error(
            `Unexpected test dependency: ${id} from ${fileUrl.pathname}`,
        );
    };

    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

const sampleOrders = Array.from({ length: 22 }, (_, i) => ({
    id: `ord-${i + 1}`,
    branchId: "b1",
    branchName: "Bole",
    businessDate: "2026-12-29",
    confirmedAt: "2026-12-29T12:15:00.000Z",
    waiterId: "w1",
    waiterName: "Abebe",
    source: "DINE_IN",
    sourceLabel: `Table ${i + 1}`,
    billId: `bill-${i + 1}`,
    billNumber: `B-${100 + i}`,
    billStatus: "PAID",
    paymentMethods: ["Cash"],
    activeItemsCount: 2,
    cancelledItemsCount: 0,
    itemsSummary: "2x Derek Tibs",
    grossAmount: 500,
    cancelledAmount: 0,
    netAmount: 500,
    billTotalAmount: 500,
    billPaidAmount: 500,
}));

const sampleReport = {
    restaurantName: "Mama's Kitchen",
    logoUrl: null,
    currencyCode: "ETB",
    scope: "all",
    branchName: "All branches",
    period: "today",
    periodLabel: "2026-12-29",
    fromDate: "2026-12-29",
    toDate: "2026-12-29",
    generatedAt: "2026-12-29T13:00:00.000Z",
    preparedBy: "OWNER_ADMIN",
    kpis: {
        billedRevenue: 11000,
        otherIncome: 0,
        totalIncome: 11000,
        collections: 11000,
        cashCollected: 8000,
        transferCollected: 3000,
        collectionGap: 0,
        cancelledAmount: 200,
        ordersCount: 22,
        coversCount: 40,
        avgCheck: 500,
        avgPrepMinutes: 14,
        activeTablesFormatted: "5 / 12",
        pendingActionsCount: 0,
        stationBacklogCount: 1,
    },
    finance: {
        cogsCost: 3500,
        wasteCost: 150,
        materialCost: 3650,
        foodCostPct: 33.2,
        payrollCost: 1500,
        payrollRunsCount: 1,
        manualExpenses: 500,
        grossProfit: 7350,
        grossMarginPct: 66.8,
        primeCost: 5150,
        netProfit: 5350,
        netMarginPct: 48.6,
        purchasesCost: 4200,
        stockOnHandValue: 45000,
        lowStockCount: 2,
        expensesByCategory: [{ name: "Utilities", amount: 500, sharePct: 100 }],
    },
    channels: [
        { name: "Cash", amount: 8000, sharePct: 72.7 },
        { name: "Telebirr", amount: 3000, sharePct: 27.3 },
    ],
    branchBreakdown: [
        {
            branchId: "b1",
            branchName: "Bole",
            ordersCount: 22,
            billedRevenue: 11000,
            collections: 11000,
            cancelledAmount: 200,
            materialCost: 3650,
            payrollCost: 1500,
            manualExpenses: 500,
            netProfit: 5350,
            netMarginPct: 48.6,
        },
    ],
    topDishes: [
        {
            name: "Derek Tibs",
            category: "Grill",
            revenue: 7500,
            orders: 15,
            percent: 100,
        },
    ],
    stationThroughput: [
        {
            station: "Kitchen",
            queued: 1,
            inPrep: 0,
            ready: 0,
            served: 20,
            cancelled: 1,
        },
    ],
    waiterSummary: [
        {
            waiterId: "w1",
            waiterName: "Abebe",
            ordersCount: 22,
            itemsCount: 44,
            grossSales: 11200,
            cancelledAmount: 200,
            netSales: 11000,
            cashCollected: 8000,
            cashDropped: 7500,
            undroppedCash: 500,
        },
    ],
    dailyBreakdown: [
        {
            date: "2026-12-29",
            ordersCount: 22,
            itemsCount: 44,
            grossSales: 11200,
            cancelledAmount: 200,
            netSales: 11000,
            collections: 11000,
        },
    ],
    orders: sampleOrders,
    ordersSummary: {
        ordersCount: 22,
        totalItemsCount: 44,
        totalCancelledCount: 0,
        grossAmount: 11000,
        cancelledAmount: 0,
        netAmount: 11000,
        distinctBillTotal: 11000,
        distinctBillPaid: 11000,
        distinctUnpaidGap: 0,
    },
    totalMatchingOrders: 22,
    ordersTruncated: false,
    filterOptions: {
        branches: [{ id: "b1", name: "Bole" }],
        waiters: [{ id: "w1", name: "Abebe" }],
    },
};

test("buildDashboardReportPages paginates summary, operations, daily totals, and 18-order sheets cleanly", () => {
    const helpers = loadModule(
        new URL(
            "../src/domains/reporting/ui/dashboard-export/dashboardExportHelpers.ts",
            import.meta.url,
        ),
        {},
    );

    const pages = helpers.buildDashboardReportPages(sampleReport, {
        summary: true,
        operations: true,
        orders: true,
    });

    // Summary (1) + Operations (1) + Daily breakdown (1) + Orders (2: 18 + 4) = 5 pages
    assert.equal(pages.length, 5);
    assert.equal(pages[3].rows.length, 18);
    assert.equal(pages[3].isLastOrdersPage, false);
    assert.equal(pages[4].rows.length, 4);
    assert.equal(pages[4].isLastOrdersPage, true);
});

test("DashboardReportPdfModal renders restaurant name, P&L, waiter custody, and filtered orders log", () => {
    const queries = [];
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations:
                () =>
                (key, vars = {}) => {
                    let s = enOps.dashboardExport?.[key] ?? key;
                    for (const [k, v] of Object.entries(vars)) {
                        s = s.replaceAll(`{${k}}`, String(v));
                    }
                    return s;
                },
        },
        "@/lib/toast": {
            toast: { info: () => {}, success: () => {}, error: () => {} },
        },
        "@/lib/backendPdfDownload": {
            downloadBackendPdf: async () => true,
        },
        "@/context/services/managerDashboardApi": {
            useExportDashboardReportQuery: q => {
                queries.push(q);
                return {
                    data: { data: sampleReport },
                    isLoading: false,
                    isFetching: false,
                    isError: false,
                };
            },
        },
    };

    const modalMod = loadModule(
        new URL(
            "../src/domains/reporting/ui/dashboard-export/DashboardReportPdfModal.tsx",
            import.meta.url,
        ),
        mocks,
    );
    const Modal = modalMod.default;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
        root.render(
            h(Modal, {
                open: true,
                onClose: () => {},
                audience: "owner",
                period: "today",
                scope: "all",
            }),
        );
    });

    const text = container.textContent ?? "";
    assert.ok(text.includes("Mama's Kitchen"));
    assert.ok(text.includes("Executive Business Performance Report"));
    assert.ok(text.includes("ETB 5,350.00"));
    assert.ok(text.includes("Abebe"));
    assert.ok(text.includes("2x Derek Tibs"));
    assert.ok(text.includes("Table 22"));
    assert.ok(queries.at(-1)?.scope === "all");

    act(() => root.unmount());
    container.remove();
});
