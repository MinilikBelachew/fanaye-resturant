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
    MouseEvent: window.MouseEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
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
    const t = (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${ns ? `${ns}.` : ""}${key}${suffix}`;
    };
    t.has = () => true;
    return t;
}

function buildSampleDashboard(period = "today") {
    return {
        period,
        periodLabel: period === "today" ? "Today" : "Last 7 days",
        businessDate: "2026-12-23",
        branchName: "Bole Main",
        timezone: "Africa/Addis_Ababa",
        kpis: {
            dailyRevenueFormatted: "ETB 15,000",
            dailyRevenueValue: 15000,
            dailyRevenueTrend: "+12%",
            dailyRevenueTrendLabel: "vs yesterday",
            avgPrepTimeFormatted: "14m",
            avgPrepTimeMinutes: 14,
            avgPrepTimeTrend: "-2m",
            avgPrepTimeTrendLabel: "faster than avg",
            activeTablesFormatted: "8/12",
            activeTablesCount: 8,
            totalTablesCount: 12,
            floorCapacityPercentage: "67%",
            tinaVerifyMixPercentage: "55%",
            tinaVerifyMixValue: 55,
            tinaVerifyTrend: "+4%",
            tinaVerifyTrendLabel: "verified",
            collectionsFormatted: "ETB 12,500",
            collectionsValue: 12500,
            collectionsTrend: "+8%",
            collectionsTrendLabel: "vs yesterday",
            stationBacklogFormatted: "3",
            stationBacklogCount: 3,
            stationBacklogHint: "Grill busy",
            pendingActionsFormatted: "2",
            pendingBillRequests: 1,
            pendingCashDrops: 0,
            pendingActionsHint: "2 pending",
            billedFormatted: "ETB 15,000",
            billedValue: 15000,
            collectionGapFormatted: "ETB 2,500",
            collectionGapValue: 2500,
            avgCheckFormatted: "ETB 625",
            avgCheckValue: 625,
            coversFormatted: "40",
            coversCount: 40,
            ordersFormatted: "24",
            ordersCount: 24,
            cancelledItemsFormatted: "1",
            cancelledItemsCount: 1,
        },
        actNow: {
            readyTooLongCount: 1,
            readyTooLongHint: "1 sitting on pass",
            readyTooLongItems: [
                {
                    orderItemId: "rtl-1",
                    itemName: "Tibs Platter",
                    quantity: 1,
                    tableDisplayName: "T-04",
                    stationName: "Grill",
                    waiterName: "Sara",
                    readyMinutes: 9,
                    readyAt: "2026-12-23T15:10:00.000Z",
                },
            ],
            latePrepCount: 1,
            latePrepHint: "1 overdue",
            latePrepItems: [
                {
                    orderItemId: "lp-1",
                    itemName: "Special Kitfo",
                    quantity: 2,
                    tableDisplayName: "T-07",
                    stationName: "Butchery",
                    waiterName: "Dawit",
                    elapsedMinutes: 25,
                    targetMinutes: 15,
                    overdueMinutes: 10,
                    specialInstruction: "Extra mitmita",
                    modifiersSummary: "Ayib",
                    state: "IN_PREPARATION",
                    queuedAt: "2026-12-23T14:55:00.000Z",
                },
            ],
            pendingActionItems: [
                {
                    id: "pa-1",
                    kind: "BILL_REQUEST",
                    title: "Bill requested",
                    description: "Table T-02 ready to settle",
                    tableDisplayName: "T-02",
                    staffName: "Hana",
                    amountFormatted: "ETB 1,200",
                    createdAt: "2026-12-23T15:15:00.000Z",
                },
            ],
            stationBacklogItems: [
                {
                    stationName: "Hot Grill",
                    queuedCount: 2,
                    inPrepCount: 1,
                    oldestWaitMinutes: 18,
                    tickets: [
                        {
                            orderItemId: "sb-1",
                            itemName: "Ribeye",
                            quantity: 1,
                            tableDisplayName: "T-09",
                            waiterName: "Miki",
                            state: "IN_PREPARATION",
                            waitMinutes: 18,
                        },
                    ],
                },
            ],
            staffOfflineCount: 1,
            staffOfflineHint: "1 not clocked in",
            staffOfflineItems: [
                {
                    staffMembershipId: "st-1",
                    staffName: "Abebe Bikila",
                    role: "WAITER",
                    shiftStartFormatted: "08:00",
                    minutesLate: 35,
                },
            ],
            lowStockCount: 2,
            lowStockHint: "2 low stock",
            lowStockItems: [
                {
                    ingredientId: "ing-1",
                    ingredientName: "Berbere",
                    onHandQty: 2,
                    parLevel: 10,
                    unit: "kg",
                },
                {
                    ingredientId: "ing-2",
                    ingredientName: "Butter",
                    onHandQty: -1.5,
                    parLevel: 5,
                    unit: "kg",
                    isNegative: true,
                    locationName: "Kitchen store",
                },
            ],
            pendingStationTransfersCount: 1,
            pendingStationTransfersHint: "1 pending",
            pendingStationTransferItems: [
                {
                    transferId: "st-tr-1",
                    toLocationName: "Kitchen store",
                    status: "SENT",
                    sentAt: "2026-12-23T15:00:00.000Z",
                    itemCount: 2,
                },
            ],
            unpaidBillsCount: 1,
            unpaidGapValue: 2500,
            unpaidGapFormatted: "ETB 2,500",
            unpaidGapHint: "1 unpaid check",
            unpaidBillItems: [
                {
                    billId: "bill-1",
                    tableDisplayName: "T-11",
                    totalAmountFormatted: "ETB 3,000",
                    unpaidAmountFormatted: "ETB 2,500",
                    billedAt: "2026-12-23T15:00:00.000Z",
                },
            ],
        },
        salesTrend: [],
        paymentChannels: [],
        prepBuckets: [],
        stationPrepAvg: [],
        weeklyCashMovement: [],
        topDishes: [],
        hourlySales: [{ hour: "14:00", billed: 5000, collected: 4000 }],
        stationThroughput: [],
        orderVolumeTrend: [],
        paymentMixTrend: [{ period: "Mon", cash: 2000, digital: 3000 }],
        waiterPerformance: [],
    };
}

test("ManagerPage & ManagerDashboardView preserve KPIs, period controls, all 7 Act Now flows, hover tooltip, and in-place modal", async () => {
    const dashQueryArgs = [];
    let currentResponse = { data: buildSampleDashboard("today") };
    let isLoadingState = false;
    let errorState = null;

    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/components/custom/organisms/DashboardFrame": {
            __esModule: true,
            default: ({ children }) =>
                h("div", { "data-frame": "1" }, children),
        },
        "@/components/custom/organisms/PageHeader": {
            __esModule: true,
            default: ({ title, description }) =>
                h(
                    "header",
                    null,
                    h("h1", null, title),
                    h("p", null, description),
                ),
        },
        "@/components/custom/organisms/KpiCard": {
            __esModule: true,
            default: ({ label, value }) =>
                h("div", { "data-kpi": label }, `${label}:${value}`),
        },
        "@/components/custom/organisms/Charts": {
            HourlySalesChart: () => h("div", { "data-chart": "hourly" }),
            PaymentChannelsBreakdown: () =>
                h("div", { "data-chart": "channels" }),
            PaymentMixTrendChart: () => h("div", { "data-chart": "mix" }),
            PrepDurationBucketsChart: () =>
                h("div", { "data-chart": "prep-buckets" }),
            RevenueVsCollectionsChart: () =>
                h("div", { "data-chart": "rev-col" }),
            StationThroughputChart: () =>
                h("div", { "data-chart": "station-tp" }),
            TopDishesLeaderboard: () =>
                h("div", { "data-chart": "top-dishes" }),
            WeeklyCashMovementChart: () =>
                h("div", { "data-chart": "weekly-cash" }),
        },
        "@/domains/reporting/ui/ManagerDashboardTables": {
            FloorSnapshotTable: ({ tables }) =>
                h("div", {
                    "data-table": "floor",
                    "data-count": tables.length,
                }),
            RecentAuditTable: ({ events }) =>
                h("div", {
                    "data-table": "audit",
                    "data-count": events.length,
                }),
            WaiterPerformanceTable: ({ rows }) =>
                h("div", {
                    "data-table": "waiters",
                    "data-count": rows.length,
                }),
        },
        "@/components/custom/molecules/DualCalendarDatePicker": {
            __esModule: true,
            default: ({ onApply, onClear }) =>
                h(
                    "div",
                    { "data-picker": "1" },
                    h(
                        "button",
                        {
                            type: "button",
                            onClick: () =>
                                onApply({
                                    from: "2026-12-01",
                                    to: "2026-12-10",
                                }),
                        },
                        "Apply Mock Range",
                    ),
                    h(
                        "button",
                        { type: "button", onClick: onClear },
                        "Clear Mock Range",
                    ),
                ),
        },
        "@/components/custom/molecules/Skeletons": {
            KpiStatsSkeleton: () => h("div", { "data-skeleton": "kpi" }),
        },
        "@/context/services/auditApi": {
            useListAuditEventsQuery: () => ({ data: { data: [] } }),
        },
        "@/context/services/floorApi": {
            useFloorTablesQuery: () => ({ data: { data: [] } }),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            useRealtimePollMs: ms => ms,
            usePollingOptions: () => ({ pollingInterval: 5000 }),
        },
        "./dashboard-export/DashboardReportPdfModal": {
            __esModule: true,
            default: ({ open }) =>
                open ? h("div", { "data-export-modal": "1" }) : null,
        },
        "@/context/services/managerDashboardApi": {
            useGetManagerDashboardQuery: arg => {
                dashQueryArgs.push(arg);
                return {
                    data: currentResponse,
                    isLoading: isLoadingState,
                    isFetching: false,
                    error: errorState,
                };
            },
        },
    };

    const { default: ManagerPage } = loadModule(
        "app/[locale]/(app)/manager/page.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(h(ManagerPage));
    });

    assert.ok(container.querySelector('[data-kpi="manager.collectedToday"]'));
    assert.ok(
        container.textContent.includes("manager.collectedToday:ETB 12,500"),
    );
    assert.ok(container.querySelector('[data-chart="hourly"]'));
    assert.ok(container.querySelector('[data-chart="mix"]'));

    // Period switching to week hides HourlySalesChart (isToday becomes false)
    currentResponse = { data: buildSampleDashboard("week") };
    const weekBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "manager.periodWeek",
    );
    await act(async () => {
        weekBtn.click();
    });
    assert.deepEqual(dashQueryArgs[dashQueryArgs.length - 1], {
        period: "week",
    });
    assert.equal(container.querySelector('[data-chart="hourly"]'), null);
    assert.ok(container.querySelector('[data-kpi="manager.collected"]'));

    // Custom date range apply + clear back to today
    const customBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "manager.periodCustom",
    );
    await act(async () => {
        customBtn.click();
    });
    assert.ok(container.querySelector('[data-picker="1"]'));
    const applyRangeBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "Apply Mock Range",
    );
    await act(async () => {
        applyRangeBtn.click();
    });
    assert.deepEqual(dashQueryArgs[dashQueryArgs.length - 1], {
        period: "custom",
        fromDate: "2026-12-01",
        toDate: "2026-12-10",
    });

    // Switch back to today so all 7 Act Now flows are active and test hover + inspect modal
    currentResponse = { data: buildSampleDashboard("today") };
    const todayBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "manager.periodToday",
    );
    await act(async () => {
        todayBtn.click();
    });

    const latePrepRow = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("Special Kitfo"),
    );
    assert.ok(latePrepRow);
    latePrepRow.getBoundingClientRect = () => ({
        left: 40,
        bottom: 120,
    });
    await act(async () => {
        latePrepRow.dispatchEvent(
            new window.MouseEvent("mouseover", { bubbles: true }),
        );
    });
    assert.ok(container.textContent.includes("Extra mitmita") === false);
    assert.ok(container.textContent.includes("manager.hoverLateTitle"));

    await act(async () => {
        latePrepRow.dispatchEvent(
            new window.MouseEvent("mouseout", { bubbles: true }),
        );
        latePrepRow.click();
    });
    const dialog = container.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.ok(dialog.textContent.includes("manager.actPrepDelay"));
    assert.ok(dialog.textContent.includes("Extra mitmita"));

    const closeBtn = Array.from(dialog.querySelectorAll("button")).find(
        b => b.textContent.trim() === "common.close",
    );
    await act(async () => {
        closeBtn.click();
    });
    assert.equal(container.querySelector('[role="dialog"]'), null);

    // Station backlog modal shows ticketLines
    const backlogRow = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("Hot Grill"),
    );
    await act(async () => {
        backlogRow.click();
    });
    const backlogDialog = container.querySelector('[role="dialog"]');
    assert.ok(backlogDialog);
    assert.ok(backlogDialog.textContent.includes("Ribeye"));
    await act(async () => {
        Array.from(backlogDialog.querySelectorAll("button"))
            .find(b => b.textContent.trim() === "common.close")
            .click();
    });

    // Verify remaining 5 Act Now row modals open & close cleanly + negative stock & pending station transfer
    assert.ok(container.textContent.includes("manager.lowStockNegativeBadge"));
    const rowChecks = [
        ["Table T-02 ready to settle", "manager.actActionRequired"],
        ["Tibs Platter", "manager.actFoodOnPass"],
        ["Abebe Bikila", "manager.hoverMinutesLate"],
        ["Berbere", "manager.actAtBelowPar"],
        ["Butter", "manager.actNegativeStockBox"],
        ["manager.actTransferItems", "manager.actTransferStatus"],
        ["T-11", "ETB 2,500"],
    ];
    for (const [needle, expected] of rowChecks) {
        const btn = Array.from(container.querySelectorAll("button")).find(b =>
            b.textContent.includes(needle),
        );
        assert.ok(btn, `missing Act Now row for ${needle}`);
        await act(async () => {
            btn.click();
        });
        const modal = container.querySelector('[role="dialog"]');
        assert.ok(modal, `expected dialog for ${needle}`);
        assert.ok(
            modal.textContent.includes(expected),
            `expected ${expected} inside modal for ${needle}`,
        );
        await act(async () => {
            Array.from(modal.querySelectorAll("button"))
                .find(b => b.textContent.trim() === "common.close")
                .click();
        });
    }

    // Empty live pressure fallback (switch period to force re-render) + loading skeleton state
    currentResponse = {
        data: {
            ...buildSampleDashboard("month"),
            kpis: {
                ...buildSampleDashboard("month").kpis,
                pendingActionsFormatted: "0",
                stationBacklogFormatted: "0",
            },
            actNow: {
                readyTooLongCount: 0,
                readyTooLongHint: "ok",
                latePrepCount: 0,
                latePrepHint: "ok",
                staffOfflineCount: 0,
                staffOfflineHint: "ok",
                lowStockCount: 0,
                lowStockHint: "ok",
                pendingStationTransfersCount: 0,
                unpaidBillsCount: 0,
                unpaidGapValue: 0,
                unpaidGapFormatted: "ETB 0",
                unpaidGapHint: "ok",
            },
        },
    };
    const monthBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "manager.periodMonth",
    );
    await act(async () => {
        monthBtn.click();
    });
    assert.ok(container.textContent.includes("manager.actNowEmpty"));

    isLoadingState = true;
    errorState = new Error("offline");
    await act(async () => {
        weekBtn.click();
    });
    assert.ok(container.querySelector('[data-skeleton="kpi"]'));
    assert.ok(container.textContent.includes("manager.loadError"));
    assert.ok(container.textContent.includes("manager.offline"));

    await act(async () => {
        root.unmount();
    });
    container.remove();
});

test("ManagerDashboard split modules stay compact (< 500 lines each)", () => {
    const pageUrl = new URL(
        "../src/app/[locale]/(app)/manager/page.tsx",
        import.meta.url,
    );
    const pageLines = readFileSync(pageUrl, "utf8").split(/\r?\n/).length;
    assert.ok(pageLines <= 25, `manager/page.tsx too large: ${pageLines}`);

    const reportingUi = new URL(
        "../src/domains/reporting/ui/",
        import.meta.url,
    );
    const viewLines = readFileSync(
        new URL("ManagerDashboardView.tsx", reportingUi),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(
        viewLines <= 250,
        `ManagerDashboardView.tsx too large: ${viewLines}`,
    );

    const subDir = new URL("manager-dashboard/", reportingUi);
    const files = readdirSync(subDir).filter(
        name => name.endsWith(".ts") || name.endsWith(".tsx"),
    );
    assert.equal(files.length, 7);
    for (const file of files) {
        const lines = readFileSync(new URL(file, subDir), "utf8").split(
            /\r?\n/,
        ).length;
        assert.ok(lines <= 500, `${file} is ${lines} lines (> 500)`);
    }
});
