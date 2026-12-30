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

function loadReporting(name, mocks, cache = new Map()) {
    const fileUrl =
        name instanceof URL
            ? name
            : new URL(
                  `../src/domains/reporting/ui/${name}.tsx`,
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
        if (id.startsWith(".")) {
            const base = new URL(id, fileUrl);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadReporting(candidate, mocks, cache);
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

function makeMutation(calls, name) {
    return () => [
        args => ({
            unwrap: async () => {
                calls.push([name, args]);
                return {};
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
    return t;
}

test("DailyClosePanel manager mode renders summary, approves recon, switches date, and force-resolves blockers", async t => {
    const calls = [];
    const seenDates = [];

    const previewFixture = {
        businessDate: "2026-12-23",
        currencyCode: "ETB",
        existingDailyCloseId: "dc-1",
        existingStatus: "DRAFT",
        existingVersion: 3,
        orderCount: 18,
        itemCount: 42,
        tableCount: 6,
        openTableCount: 1,
        readiness: {
            ready: false,
            blockers: [
                {
                    code: "OPEN_TABLE_SESSION",
                    message: "Table 5 is still UNPAID",
                    entityId: "ts-5",
                    expectedVersion: 2,
                },
                {
                    code: "OPEN_KITCHEN_TICKET",
                    message: "1x Kitfo on Table 5 is still PREPARING",
                    entityId: "oi-9",
                    expectedVersion: 4,
                },
            ],
        },
        summary: {
            grossOrderValue: "12000",
            cancelledValue: "300",
            netBilledSales: "11700",
            cashSales: "7000",
            verifiedTransferSales: "4700",
            pendingTransferAmount: "200",
            suspiciousTransferAmount: "0",
            cashierExpectedCash: "7000",
            cashierCountedCash: "7000",
            cashierVariance: "0",
            undroppedWaiterCash: "450",
            kitchenTicketValue: "11500",
        },
        waiters: [
            {
                waiterMembershipId: "w1",
                waiterName: "Abebe",
                shiftSessionId: "sh1",
                ordersCreatedCount: 8,
                tablesServedCount: 5,
                netAttributedSales: "4200",
                cashCollected: "2000",
                cashDropped: "1550",
                undroppedCash: "450",
                verifiedTransferAmount: "2200",
            },
        ],
        stations: [],
    };

    const mocks = {
        "@/domains/reporting/ui/FinancialAudit": ({ initialDate }) =>
            h("div", { "data-financial-audit": initialDate }),
        "@/i18n/navigation": { Link: "a" },
        "@/components/custom/molecules/CalendarDateFilter": noop,
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/components/ui/dialog": {
            Dialog: ({ open, children }) =>
                open ? h("div", { role: "dialog" }, children) : null,
            DialogContent: ({ children }) => h("div", null, children),
            DialogHeader: ({ children }) => h("div", null, children),
            DialogTitle: ({ children }) => h("h3", null, children),
            DialogDescription: ({ children }) => h("p", null, children),
            DialogFooter: ({ children }) => h("div", null, children),
        },
        "@/components/common/RestorchLoader": {
            RestorchLoader: ({ label }) => h("div", null, label),
        },
        "@/lib/backendPdfDownload": {
            downloadBackendPdf: async opts => {
                pdfCalls.push(opts);
            },
        },
        "@/lib/ethiopian-calendar": {
            getSavedCalendarMode: () => "ETHIOPIAN",
            parseYmdToLocalDate: ymd => new Date(`${ymd}T00:00:00Z`),
            getEthiopianDateDetails: () => ({
                monthNameEn: "Tahsas",
                monthNameAm: "ታኅሣሥ",
                date: 13,
                year: 2019,
            }),
        },
        "@/lib/money": { formatEtb: v => `ETB ${Number(v).toFixed(2)}` },
        "@/lib/toast": { toast: { info: () => {} } },
        "@/lib/i18nRuntime": { tRuntime: () => null },
        "@/lib/localizeApiError": {
            localizeApiError: v => String(v?.message ?? ""),
        },
        "@/lib/toast": {
            toast: {
                success: m => calls.push(["toast.success", m]),
                error: m => calls.push(["toast.error", m]),
            },
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
        },
        "@/context/services/dailyCloseApi": {
            useDailyClosePreviewQuery: ({ businessDate }) => {
                seenDates.push(businessDate);
                return {
                    data: { data: { ...previewFixture, businessDate } },
                    isLoading: false,
                    isFetching: false,
                    refetch: () => calls.push(["refetch"]),
                };
            },
            useCreateDailyCloseMutation: makeMutation(calls, "createClose"),
            useRefreshDailyCloseMutation: makeMutation(calls, "refreshClose"),
            useApproveDailyCloseMutation: makeMutation(calls, "approveClose"),
            useLockDailyCloseMutation: makeMutation(calls, "lockClose"),
        },
        "@/context/services/reconciliationApi": {
            usePendingReconciliationsQuery: () => ({
                data: {
                    data: [
                        {
                            reconciliationId: "rec-1",
                            cashierFinancialSessionId: "cfs-1",
                            expectedCash: "7000",
                            countedCash: "6950",
                            variance: "-50",
                            currencyCode: "ETB",
                            status: "SUBMITTED",
                            cashierComment: null,
                            submittedAt: "2026-12-23T12:00:00.000Z",
                            review: null,
                            version: 1,
                            cashierName: "Tigist",
                        },
                    ],
                },
            }),
            useApproveReconciliationMutation: makeMutation(
                calls,
                "approveRecon",
            ),
            useFlagReconciliationMutation: makeMutation(calls, "flagRecon"),
        },
        "@/context/services/floorApi": {
            useForceCloseTableSessionMutation: makeMutation(
                calls,
                "forceCloseTable",
            ),
        },
        "@/context/services/roomsApi": {
            useForceCloseRoomSessionMutation: makeMutation(
                calls,
                "forceCloseRoom",
            ),
        },
        "@/context/services/ordersApi": {
            useForceCancelOrderItemMutation: makeMutation(
                calls,
                "forceCancelTicket",
            ),
        },
    };

    const { default: DailyClosePanel } = loadReporting(
        "DailyClosePanel",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(DailyClosePanel, { mode: "manager" })));

    assert.ok(el.textContent.includes("Tigist"));
    assert.ok(el.textContent.includes("Abebe"));
    assert.ok(el.textContent.includes("Table 5"));
    assert.ok(el.textContent.includes("ETB 11700.00"));
    assert.ok(el.querySelector("[data-financial-audit]"));

    const findButtons = text =>
        [...el.querySelectorAll("button")].filter(b =>
            b.textContent.includes(text),
        );

    // Approve pending reconciliation
    await act(async () => {
        findButtons("managerDailyClose.approve")[0].click();
    });
    assert.deepEqual(
        calls.find(c => c[0] === "approveRecon"),
        ["approveRecon", { reconciliationId: "rec-1" }],
    );

    // Single force cancel kitchen ticket
    await act(async () => {
        findButtons("managerDailyClose.forceCancel")[0].click();
    });
    assert.deepEqual(
        calls.find(c => c[0] === "forceCancelTicket"),
        [
            "forceCancelTicket",
            {
                orderItemId: "oi-9",
                expectedVersion: 4,
                reason: "managerDailyClose.forceReasonDefault",
            },
        ],
    );

    // Bulk force close tables opens confirmation dialog, then executes
    await act(async () => {
        findButtons("managerDailyClose.bulkCloseAll")[0].click();
    });
    const dialog = el.querySelector('[role="dialog"]');
    assert.ok(dialog);
    await act(async () => {
        [...dialog.querySelectorAll("button")]
            .find(b => b.textContent.includes("managerDailyClose.bulkCloseAll"))
            .click();
    });
    assert.deepEqual(
        calls.find(c => c[0] === "forceCloseTable"),
        [
            "forceCloseTable",
            {
                tableSessionId: "ts-5",
                expectedVersion: 2,
                reason: "managerDailyClose.forceReasonDefault",
            },
        ],
    );

    // Switch to yesterday updates businessDate passed to query
    await act(async () => {
        findButtons("managerDailyClose.yesterday")[0].click();
    });
    assert.notEqual(seenDates.at(-1), seenDates[0]);
});

test("DailyClosePanel cashier mode hides manager-only steps and force controls", async t => {
    let reconArgs = [];
    const mocks = {
        "@/domains/reporting/ui/FinancialAudit": () =>
            h("div", { "data-financial-audit": "1" }),
        "@/i18n/navigation": { Link: "a" },
        "@/components/custom/molecules/CalendarDateFilter": noop,
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/components/ui/dialog": {
            Dialog: () => null,
            DialogContent: noop,
            DialogHeader: noop,
            DialogTitle: noop,
            DialogDescription: noop,
            DialogFooter: noop,
        },
        "@/components/common/RestorchLoader": { RestorchLoader: noop },
        "@/lib/money": { formatEtb: String },
        "@/lib/toast": { toast: { info: () => {} } },
        "@/lib/i18nRuntime": { tRuntime: () => null },
        "@/lib/localizeApiError": {
            localizeApiError: v => String(v?.message ?? ""),
        },
        "@/lib/toast": { toast: { success: noop, error: noop } },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/context/services/dailyCloseApi": {
            useDailyClosePreviewQuery: () => ({
                data: {
                    data: {
                        businessDate: "2026-12-23",
                        currencyCode: "ETB",
                        existingDailyCloseId: null,
                        existingStatus: "NONE",
                        existingVersion: 1,
                        orderCount: 2,
                        itemCount: 5,
                        tableCount: 1,
                        openTableCount: 1,
                        readiness: {
                            ready: false,
                            blockers: [
                                {
                                    code: "OPEN_TABLE_SESSION",
                                    message: "Table 1 is still UNPAID",
                                    entityId: "ts-1",
                                    expectedVersion: 1,
                                },
                            ],
                        },
                        summary: {
                            grossOrderValue: "500",
                            cancelledValue: "0",
                            netBilledSales: "500",
                            cashSales: "500",
                            verifiedTransferSales: "0",
                            pendingTransferAmount: "0",
                            suspiciousTransferAmount: "0",
                            cashierExpectedCash: "500",
                            cashierCountedCash: "0",
                            cashierVariance: "0",
                            undroppedWaiterCash: "0",
                            kitchenTicketValue: "500",
                        },
                        waiters: [],
                        stations: [],
                    },
                },
                isLoading: false,
                isFetching: false,
                refetch: noop,
            }),
            useCreateDailyCloseMutation: makeMutation([], "create"),
            useRefreshDailyCloseMutation: makeMutation([], "refresh"),
            useApproveDailyCloseMutation: makeMutation([], "approve"),
            useLockDailyCloseMutation: makeMutation([], "lock"),
        },
        "@/context/services/reconciliationApi": {
            usePendingReconciliationsQuery: (_arg, opts) => {
                reconArgs.push(opts);
                return { data: undefined };
            },
            useApproveReconciliationMutation: makeMutation([], "ar"),
            useFlagReconciliationMutation: makeMutation([], "fr"),
        },
        "@/context/services/floorApi": {
            useForceCloseTableSessionMutation: makeMutation([], "fct"),
        },
        "@/context/services/roomsApi": {
            useForceCloseRoomSessionMutation: makeMutation([], "fcr"),
        },
        "@/context/services/ordersApi": {
            useForceCancelOrderItemMutation: makeMutation([], "fcoi"),
        },
    };

    const { default: DailyClosePanel } = loadReporting(
        "DailyClosePanel",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(DailyClosePanel, { mode: "cashier" })));

    assert.equal(reconArgs[0]?.skip, true);
    assert.ok(el.textContent.includes("managerDailyClose.todayOnly"));
    assert.equal(el.querySelector("[data-financial-audit]"), null);
    assert.ok(!el.textContent.includes("managerDailyClose.flowStep1"));
    assert.ok(!el.textContent.includes("managerDailyClose.forceClose"));
});

test("FbReportView switches tabs, filters categories, opens DishDetailView, and cross-filters Order Audit", async t => {
    const reportFixture = {
        period: "week",
        from: "2026-12-17",
        to: "2026-12-23",
        currencyCode: "ETB",
        branchName: "Main",
        totalRevenue: "15000",
        totalCost: "4500",
        grossProfit: "10500",
        overallCostPct: 30,
        overallMarginPct: 70,
        food: {
            revenue: "11000",
            cost: "3500",
            margin: "7500",
            costPct: 31.8,
            marginPct: 68.2,
            sharePct: 73,
        },
        beverage: {
            revenue: "4000",
            cost: "1000",
            margin: "3000",
            costPct: 25,
            marginPct: 75,
            sharePct: 27,
        },
        totalWasteCost: "200",
        topWasteItems: [],
        topCostDrivers: [
            {
                name: "Chicken",
                unit: "kg",
                quantityConsumed: 10,
                totalCost: "2200",
                unitCost: "220",
                costSharePct: 49,
            },
        ],
        categories: [],
        stations: [],
        topSellingItems: [
            {
                name: "Doro Wat",
                station: "Hot Kitchen",
                quantitySold: 20,
                revenue: "9000",
                cost: "3000",
                profit: "6000",
                marginPct: 66.7,
            },
        ],
        topProfitableItems: [],
        soldItems: [
            {
                id: "item-1",
                name: "Doro Wat",
                categoryName: "Ethiopian Mains",
                station: "Hot Kitchen",
                quantitySold: 20,
                unitPrice: "450",
                revenue: "9000",
                cost: "3000",
                profit: "6000",
                marginPct: 66.7,
                orderCount: 15,
                ingredients: [
                    {
                        name: "Chicken",
                        unit: "kg",
                        quantityPerServing: 0.5,
                        unitCost: "220",
                        costPerServing: "110",
                        totalQuantityUsed: 10,
                        totalCostUsed: "2200",
                    },
                ],
            },
            {
                id: "item-2",
                name: "Macchiato",
                categoryName: "Hot Drinks",
                station: "Barista",
                quantitySold: 40,
                unitPrice: "100",
                revenue: "4000",
                cost: "1000",
                profit: "3000",
                marginPct: 75,
                orderCount: 30,
            },
        ],
        dailyVolumes: [
            {
                date: "2026-12-22",
                displayDate: "Tue Dec 22",
                totalItems: 35,
                foodCount: 15,
                beverageCount: 20,
                totalRevenue: "8500",
            },
        ],
        orderInstances: [
            {
                id: "oi-1",
                orderId: "o-1",
                itemName: "Doro Wat",
                categoryName: "Ethiopian Mains",
                quantity: 2,
                unitPrice: "450",
                totalPrice: "900",
                tableLabel: "Table 3",
                waiterName: "Sara",
                confirmedAt: "2026-12-22T14:30:00.000Z",
                state: "READY",
                modifiers: [],
                billNumber: "B-100",
                paymentStatus: "PAID",
                billTotal: "900",
                amountPaid: "900",
                paymentMethods: ["CASH"],
            },
            {
                id: "oi-2",
                orderId: "o-2",
                itemName: "Macchiato",
                categoryName: "Hot Drinks",
                quantity: 1,
                unitPrice: "100",
                totalPrice: "100",
                tableLabel: "Table 8",
                waiterName: "Kebede",
                confirmedAt: "2026-12-23T09:15:00.000Z",
                state: "READY",
                modifiers: [],
                billNumber: "B-101",
                paymentStatus: "PAID",
                billTotal: "100",
                amountPaid: "100",
                paymentMethods: ["CASH"],
            },
        ],
        hourlyBreakdown: [
            {
                hourLabel: "12:00",
                itemCount: 12,
                revenue: "4000",
                delayedCount: 1,
                avgPrepMinutes: 14,
            },
        ],
        stockVariance: [
            {
                ingredientId: "ing-1",
                name: "Chicken",
                unit: "kg",
                theoreticalQty: 10,
                wasteQty: 0.5,
                countAdjustQty: 0.5,
                actualQty: 11,
                varianceQty: 1,
                varianceCost: "220",
            },
        ],
    };

    const pdfCalls = [];
    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
            useLocale: () => "en",
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DataTable": ({
            data,
            columns,
            rowKey,
        }) =>
            h(
                "div",
                { "data-table-rows": String(data.length) },
                data.map((row, idx) =>
                    h(
                        "div",
                        { key: rowKey ? rowKey(row) : idx, "data-row": "1" },
                        columns.map(col =>
                            h("span", { key: col.id }, col.cell(row)),
                        ),
                    ),
                ),
            ),
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/domains/catalog/application/menuImages": { imageForDish: () => "" },
        "@/lib/backendPdfDownload": {
            downloadBackendPdf: async opts => {
                pdfCalls.push(opts);
            },
        },
        "@/lib/ethiopian-calendar": {
            getSavedCalendarMode: () => "ETHIOPIAN",
            parseYmdToLocalDate: ymd => new Date(`${ymd}T00:00:00Z`),
            getEthiopianDateDetails: () => ({
                monthNameEn: "Tahsas",
                monthNameAm: "ታኅሣሥ",
                date: 13,
                year: 2019,
            }),
        },
        "@/lib/money": { formatEtb: v => `ETB ${Number(v).toFixed(2)}` },
        "@/lib/toast": { toast: { info: () => {} } },
        "@/lib/i18nRuntime": { tRuntime: () => null },
        "@/lib/localizeApiError": {
            localizeApiError: v => String(v?.message ?? ""),
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
    };

    const { default: FbReportView } = loadReporting("FbReportView", mocks);
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() =>
        root.render(
            h(FbReportView, {
                data: reportFixture,
                isLoading: false,
                isError: false,
            }),
        ),
    );

    assert.ok(el.textContent.includes("fbReport.overview.totalRevenue"));
    assert.ok(el.textContent.includes("ETB 15000.00"));
    assert.ok(el.textContent.includes("Doro Wat"));

    const findButton = re =>
        [...el.querySelectorAll("button")].find(b =>
            re.test(b.textContent.trim()),
        );

    // Switch to Category Sales and filter category
    await act(async () => {
        findButton(/fbReport\.tabCategorySales/).click();
    });
    assert.equal(
        el.querySelector("[data-table-rows]")?.getAttribute("data-table-rows"),
        "2",
    );
    await act(async () => {
        findButton(/Ethiopian Mains \(1\)/).click();
    });
    assert.equal(
        el.querySelector("[data-table-rows]")?.getAttribute("data-table-rows"),
        "1",
    );

    // Inspect dish opens DishDetailView with recipe ingredients and order instances
    await act(async () => {
        findButton(/fbReport\.columns\.inspect/).click();
    });
    assert.ok(el.textContent.includes("fbReport.dishDetail.ingredientsTitle"));
    assert.ok(el.textContent.includes("Table 3"));
    await act(async () => {
        findButton(/fbReport\.dishDetail\.backToReport/).click();
    });

    // Daily Volume -> "View 35 orders" -> Order Audit filtered to 2026-12-22
    await act(async () => {
        findButton(/fbReport\.tabDailyVolume/).click();
    });
    await act(async () => {
        findButton(/fbReport\.columns\.viewOrders/).click();
    });
    assert.ok(el.textContent.includes("fbReport.tabs.filteredByDate"));
    assert.ok(el.textContent.includes("2026-12-22"));
    assert.equal(
        el.querySelector("[data-table-rows]")?.getAttribute("data-table-rows"),
        "1",
    );
    await act(async () => {
        findButton(/fbReport\.tabs\.clearFilter/).click();
    });
    // Selected category filter ("Ethiopian Mains") still applies across tabs
    assert.equal(
        el.querySelector("[data-table-rows]")?.getAttribute("data-table-rows"),
        "1",
    );

    // Resetting category filter to All Categories restores both order audit rows
    await act(async () => {
        findButton(/fbReport\.tabCategorySales/).click();
    });
    await act(async () => {
        findButton(/fbReport\.tabs\.allCategories/).click();
    });
    await act(async () => {
        findButton(/fbReport\.tabOrderAudit/).click();
    });
    assert.equal(
        el.querySelector("[data-table-rows]")?.getAttribute("data-table-rows"),
        "2",
    );

    // Peak Hours & Stock Variance tabs render
    await act(async () => {
        findButton(/fbReport\.tabPeakHours/).click();
    });
    assert.ok(el.textContent.includes("fbReport.columns.minValue"));

    await act(async () => {
        findButton(/fbReport\.tabStockVariance/).click();
    });
    assert.ok(el.textContent.includes("+ETB 220.00"));

    // Export PDF button is moved out of FbReportView sub-tabs into top-right ManagerReportsHeaderBar
    assert.equal(findButton(/fbReport\.exportBtn/), undefined);

    // When opened via parent header bar, FbReportView renders FbReportPdfModal with A4 preview pages and Download PDF action
    await act(() =>
        root.render(
            h(FbReportView, {
                data: reportFixture,
                isLoading: false,
                isError: false,
                pdfModalOpen: true,
                onClosePdfModal: () => {},
            }),
        ),
    );
    assert.ok(el.textContent.includes("fbReport.exportModal.title"));
    assert.ok(el.querySelectorAll(".dashboard-print-page").length >= 4);
    await act(async () => {
        findButton(/fbReport\.exportModal\.downloadPdfBtn/).click();
    });
    assert.equal(pdfCalls.length, 1);
    assert.equal(pdfCalls[0].path, "/manager/reports/fb/pdf");
    assert.equal(pdfCalls[0].params.calendar, "ETHIOPIAN");
    assert.equal(pdfCalls[0].params.locale, "en");
});

test("ManagerReportsHeaderBar renders Export PDF in top-right toolbar only on F&B tab", async t => {
    let exported = 0;
    const mocks = {
        "@/components/custom/molecules/DualCalendarDatePicker": noop,
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/lib/money": { formatEtb: String },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
    };

    const { ManagerReportsHeaderBar } = loadReporting(
        "manager-reports/ManagerReportsHeaderBar",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    const baseProps = {
        t: makeTranslations("reports"),
        refreshLabel: "Refresh",
        report: undefined,
        periods: [{ id: "day", label: "Daily" }],
        period: "day",
        fromDate: "",
        toDate: "",
        isCustomRange: false,
        rangeLabel: null,
        datePickerOpen: false,
        setDatePickerOpen: () => {},
        activeFetching: false,
        onRefresh: () => {},
        visibleSections: [],
        section: "waiters",
        chefEnabled: false,
        pendingButcheryCash: 0,
        onUpdateUrl: () => {},
        onExportFbPdf: () => {
            exported += 1;
        },
        fbExportLabel: "Export PDF",
    };

    await act(() => root.render(h(ManagerReportsHeaderBar, baseProps)));
    assert.ok(!el.textContent.includes("Export PDF"));

    await act(() =>
        root.render(
            h(ManagerReportsHeaderBar, { ...baseProps, section: "fb" }),
        ),
    );
    assert.ok(el.textContent.includes("Export PDF"));
    const exportBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("Export PDF"),
    );
    await act(async () => {
        exportBtn.click();
    });
    assert.equal(exported, 1);
});

test("FbReportView handles loading and error states with retry callback", async t => {
    let retries = 0;
    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
            useLocale: () => "en",
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DataTable": noop,
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/domains/catalog/application/menuImages": { imageForDish: () => "" },
        "@/lib/backendPdfDownload": { downloadBackendPdf: async () => {} },
        "@/lib/ethiopian-calendar": {
            getSavedCalendarMode: () => "ETHIOPIAN",
            parseYmdToLocalDate: ymd => new Date(`${ymd}T00:00:00Z`),
            getEthiopianDateDetails: () => ({
                monthNameEn: "Tahsas",
                monthNameAm: "ታኅሣሥ",
                date: 13,
                year: 2019,
            }),
        },
        "@/lib/money": { formatEtb: String },
        "@/lib/toast": { toast: { info: () => {} } },
        "@/lib/i18nRuntime": { tRuntime: () => null },
        "@/lib/localizeApiError": {
            localizeApiError: v => String(v?.message ?? ""),
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
    };

    const { default: FbReportView } = loadReporting("FbReportView", mocks);
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() =>
        root.render(h(FbReportView, { isLoading: true, isError: false })),
    );
    assert.ok(el.textContent.includes("fbReport.loadingTitle"));

    await act(() =>
        root.render(
            h(FbReportView, {
                isLoading: false,
                isError: true,
                onRetry: () => {
                    retries += 1;
                },
            }),
        ),
    );
    assert.ok(el.textContent.includes("fbReport.loadErrorTitle"));
    await act(async () => {
        el.querySelector("button").click();
    });
    assert.equal(retries, 1);
});

test("DailyClosePanel treats NEGATIVE_INVENTORY_BALANCE and PENDING_STATION_TRANSFER as non-blocking warnings", async t => {
    const calls = [];
    const mocks = {
        "@/domains/reporting/ui/FinancialAudit": () =>
            h("div", { "data-financial-audit": "1" }),
        "@/i18n/navigation": {
            Link: ({ href, children, ...props }) =>
                h("a", { href, ...props }, children),
        },
        "@/components/custom/molecules/CalendarDateFilter": noop,
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/components/ui/dialog": {
            Dialog: () => null,
            DialogContent: noop,
            DialogHeader: noop,
            DialogTitle: noop,
            DialogDescription: noop,
            DialogFooter: noop,
        },
        "@/components/common/RestorchLoader": { RestorchLoader: noop },
        "@/lib/ethiopian-calendar": {
            getSavedCalendarMode: () => "ETHIOPIAN",
            parseYmdToLocalDate: ymd => new Date(`${ymd}T00:00:00Z`),
            getEthiopianDateDetails: () => ({
                monthNameEn: "Tahsas",
                monthNameAm: "ታኅሣሥ",
                date: 13,
                year: 2019,
            }),
        },
        "@/lib/money": { formatEtb: v => `ETB ${Number(v).toFixed(2)}` },
        "@/lib/i18nRuntime": { tRuntime: () => null },
        "@/lib/localizeApiError": {
            localizeApiError: v => String(v?.message ?? ""),
        },
        "@/lib/toast": { toast: { success: noop, error: noop } },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/context/services/dailyCloseApi": {
            useDailyClosePreviewQuery: () => ({
                data: {
                    data: {
                        businessDate: "2026-12-23",
                        currencyCode: "ETB",
                        existingDailyCloseId: "dc-1",
                        existingStatus: "DRAFT",
                        existingVersion: 1,
                        orderCount: 4,
                        itemCount: 8,
                        tableCount: 2,
                        openTableCount: 0,
                        readiness: {
                            ready: true,
                            blockers: [
                                {
                                    code: "NEGATIVE_INVENTORY_BALANCE",
                                    message: "Butter at Kitchen store: -1.5 kg",
                                    entityId: "bal-1",
                                },
                                {
                                    code: "PENDING_STATION_TRANSFER",
                                    message:
                                        "Pending transfer to Kitchen store (2 items)",
                                    entityId: "tr-1",
                                },
                            ],
                        },
                        summary: {
                            grossOrderValue: "1000",
                            cancelledValue: "0",
                            netBilledSales: "1000",
                            cashSales: "1000",
                            verifiedTransferSales: "0",
                            pendingTransferAmount: "0",
                            suspiciousTransferAmount: "0",
                            cashierExpectedCash: "1000",
                            cashierCountedCash: "1000",
                            cashierVariance: "0",
                            undroppedWaiterCash: "0",
                            kitchenTicketValue: "1000",
                        },
                        waiters: [],
                        stations: [],
                    },
                },
                isLoading: false,
                isFetching: false,
                refetch: noop,
            }),
            useCreateDailyCloseMutation: makeMutation(calls, "createClose"),
            useRefreshDailyCloseMutation: makeMutation(calls, "refreshClose"),
            useApproveDailyCloseMutation: makeMutation(calls, "approveClose"),
            useLockDailyCloseMutation: makeMutation(calls, "lockClose"),
        },
        "@/context/services/reconciliationApi": {
            usePendingReconciliationsQuery: () => ({ data: { data: [] } }),
            useApproveReconciliationMutation: makeMutation(calls, "ar"),
            useFlagReconciliationMutation: makeMutation(calls, "fr"),
        },
        "@/context/services/floorApi": {
            useForceCloseTableSessionMutation: makeMutation(calls, "fct"),
        },
        "@/context/services/roomsApi": {
            useForceCloseRoomSessionMutation: makeMutation(calls, "fcr"),
        },
        "@/context/services/ordersApi": {
            useForceCancelOrderItemMutation: makeMutation(calls, "fcoi"),
        },
    };

    const { default: DailyClosePanel } = loadReporting(
        "DailyClosePanel",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(DailyClosePanel, { mode: "manager" })));

    // Warnings never force Step 4 into blocking action state
    assert.ok(el.textContent.includes("managerDailyClose.flowDone"));
    assert.ok(!el.textContent.includes("managerDailyClose.flowNeedsAction"));
    assert.ok(
        el.textContent.includes("managerDailyClose.inventoryWarningsTitle"),
    );
    assert.ok(
        el.textContent.includes("managerDailyClose.inventoryWarningsHint"),
    );
    assert.ok(el.textContent.includes("Butter at Kitchen store: -1.5 kg"));
    assert.ok(
        el.textContent.includes("Pending transfer to Kitchen store (2 items)"),
    );
    assert.ok(el.querySelector('a[href="/manager/inventory?negative=1"]'));
    assert.ok(
        el.querySelector(
            'a[href="/manager/inventory/receiving?tab=station-issue"]',
        ),
    );
});
