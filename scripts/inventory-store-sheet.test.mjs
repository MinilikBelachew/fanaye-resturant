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
        if (id === "./InventoryAnalyticsRangePicker") {
            return (
                mocks[
                    "@/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker"
                ] ??
                loadModule(
                    new URL(
                        "../src/domains/inventory/ui/analytics/InventoryAnalyticsRangePicker.tsx",
                        import.meta.url,
                    ),
                    mocks,
                    cache,
                )
            );
        }
        if (id.startsWith("@/domains/inventory/ui/analytics/")) {
            const rel = id.replace("@/domains/inventory/ui/analytics/", "");
            const target = new URL(
                `../src/domains/inventory/ui/analytics/${rel}.tsx`,
                import.meta.url,
            );
            if (existsSync(target)) return loadModule(target, mocks, cache);
            const targetTs = new URL(
                `../src/domains/inventory/ui/analytics/${rel}.ts`,
                import.meta.url,
            );
            if (existsSync(targetTs)) return loadModule(targetTs, mocks, cache);
        }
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
        if (id.startsWith("@/components/custom/molecules/EmptyState")) {
            return ({ title, description, action }) =>
                h(
                    "div",
                    null,
                    h("p", null, title),
                    h("p", null, description),
                    action,
                );
        }
        if (
            id.startsWith(
                "@/components/custom/molecules/DualCalendarDatePicker",
            )
        ) {
            return props =>
                h(
                    "div",
                    { "data-testid": "dual-picker" },
                    h(
                        "button",
                        {
                            type: "button",
                            onClick: () =>
                                props.onApply({
                                    from: "2026-12-20",
                                    to: "2026-12-22",
                                }),
                        },
                        props.applyLabel ?? "Apply",
                    ),
                    h(
                        "button",
                        {
                            type: "button",
                            onClick: () => props.onClear?.(),
                        },
                        props.clearLabel ?? "Clear",
                    ),
                );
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

const sampleSheet = {
    range: "custom",
    from: "2026-12-27",
    to: "2026-12-29",
    fromIso: "2026-12-26T21:00:00.000Z",
    toIso: "2026-12-29T20:59:59.999Z",
    restaurantName: "National Village",
    location: {
        id: "loc-bar",
        name: "Bar STORE",
        code: "BAR",
        type: "STATION_STORE",
        branchId: "b1",
        branchName: "Main",
        stationName: "Bar",
    },
    days: [
        { date: "2026-12-27", isFuture: false },
        { date: "2026-12-28", isFuture: false },
        { date: "2026-12-29", isFuture: false },
    ],
    items: [
        {
            ingredientId: "ing-sg",
            name: "SG BEER",
            unit: "pcs",
            itemKind: "FINISHED",
            categoryId: "cat-bar",
            categoryName: "Bar",
            parLevel: 48,
            currentOnHand: 168,
            openingQty: 216,
            totalIn: 0,
            totalOut: 48,
            closingQty: 168,
            hasActivity: true,
            days: [
                {
                    date: "2026-12-27",
                    inStore: 216,
                    inQty: 0,
                    outQty: 24,
                    closing: 192,
                },
                {
                    date: "2026-12-28",
                    inStore: 192,
                    inQty: 0,
                    outQty: 24,
                    closing: 168,
                },
                {
                    date: "2026-12-29",
                    inStore: 168,
                    inQty: 0,
                    outQty: 0,
                    closing: 168,
                },
            ],
        },
        {
            ingredientId: "ing-arada",
            name: "ARADA",
            unit: "pcs",
            itemKind: "FINISHED",
            categoryId: "cat-bar",
            categoryName: "Bar",
            parLevel: 0,
            currentOnHand: 0,
            openingQty: 0,
            totalIn: 240,
            totalOut: 240,
            closingQty: 0,
            hasActivity: true,
            days: [
                {
                    date: "2026-12-27",
                    inStore: 0,
                    inQty: 240,
                    outQty: 240,
                    closing: 0,
                },
                {
                    date: "2026-12-28",
                    inStore: 0,
                    inQty: 0,
                    outQty: 0,
                    closing: 0,
                },
                {
                    date: "2026-12-29",
                    inStore: 0,
                    inQty: 0,
                    outQty: 0,
                    closing: 0,
                },
            ],
        },
    ],
    summary: {
        totalItems: 2,
        activeItems: 2,
        totalInQty: 240,
        totalOutQty: 288,
    },
};

function makeTranslator() {
    return (key, vars = {}) => {
        let s = enOps.inventory[key] ?? key;
        for (const [k, v] of Object.entries(vars)) {
            s = s.replaceAll(`{${k}}`, String(v));
        }
        return s;
    };
}

test("storeSheetHelpers formats Ethiopian MM/DD/YYYY dates and paginates wide ranges into landscape sheets", () => {
    const helpers = loadModule(
        new URL(
            "../src/domains/inventory/ui/analytics/storeSheetHelpers.ts",
            import.meta.url,
        ),
        {},
    );

    const eth = helpers.formatStoreSheetDate("2026-12-27", "ETHIOPIAN");
    assert.match(eth, /^\d{2}\/\d{2}\/2019$/);
    assert.equal(
        helpers.formatStoreSheetDate("2026-12-27", "GREGORIAN"),
        "12/27/2026",
    );
    assert.equal(helpers.formatStoreSheetCell(0, { showZero: false }), "");
    assert.equal(helpers.formatStoreSheetCell(216, { showZero: false }), "216");

    const nineDays = Array.from({ length: 9 }, (_, i) => ({
        date: `2026-12-${String(i + 1).padStart(2, "0")}`,
        isFuture: false,
    }));
    const thirtyItems = Array.from({ length: 30 }, (_, i) => ({
        ...sampleSheet.items[0],
        ingredientId: `ing-${i}`,
        name: `ITEM-${i}`,
    }));

    const pages = helpers.paginateStoreSheet({
        days: nineDays,
        items: thirtyItems,
        daysPerPage: 4,
        rowsPerPage: 25,
    });
    assert.equal(pages.length, 6);
    assert.equal(pages[0].days.length, 4);
    assert.equal(pages[2].days.length, 1);
    assert.equal(pages[5].items.length, 5);
});

test("InventoryStoreSheetPanel inherits global range, overrides it via inside Today/Custom picker, and opens PDF modal", () => {
    const recordedQueries = [];
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: () => makeTranslator(),
        },
        "@/lib/toast": {
            toast: { info: () => {}, success: () => {}, error: () => {} },
        },
        "@/lib/backendPdfDownload": {
            downloadBackendPdf: async () => true,
        },
        "@/context/services/inventoryApi": {
            useListInventoryLocationsQuery: () => ({
                data: { data: [sampleSheet.location] },
            }),
            useGetInventoryStoreSheetQuery: q => {
                recordedQueries.push(q);
                return {
                    data: { data: sampleSheet },
                    isLoading: false,
                    isFetching: false,
                    isError: false,
                };
            },
        },
    };

    const panelMod = loadModule(
        new URL(
            "../src/domains/inventory/ui/analytics/InventoryStoreSheetPanel.tsx",
            import.meta.url,
        ),
        mocks,
    );
    const Panel = panelMod.default;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    // 1. Inherits global range (`week`) initially
    act(() => {
        root.render(h(Panel, { rangeState: { preset: "week" } }));
    });
    assert.equal(recordedQueries.at(-1)?.range, "week");
    assert.ok(
        container.textContent?.includes(
            enOps.inventory.analyticsRangeWeek ?? "week",
        ),
    );

    // 2. Clicking inside `Today` overrides the global `week` range
    const todayBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent?.trim() === enOps.inventory.analyticsRangeToday,
    );
    assert.ok(todayBtn, "Inside Today button should render");
    act(() => {
        todayBtn.click();
    });
    assert.equal(recordedQueries.at(-1)?.range, "today");
    assert.ok(
        container.textContent?.includes(
            enOps.inventory.storeSheetResetToGlobal,
        ),
    );

    // 3. Clicking `Custom` and applying overrides with custom dates
    const customBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent?.includes(enOps.inventory.analyticsRangeCustom),
    );
    assert.ok(customBtn, "Inside Custom button should render");
    act(() => {
        customBtn.click();
    });
    const applyBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent?.trim() === enOps.inventory.analyticsRangeApply,
    );
    assert.ok(applyBtn, "Custom Apply button should render");
    act(() => {
        applyBtn.click();
    });
    assert.equal(recordedQueries.at(-1)?.from, "2026-12-20");
    assert.equal(recordedQueries.at(-1)?.to, "2026-12-22");

    // 4. Resetting returns to global `week` range
    const resetBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent?.includes(enOps.inventory.storeSheetResetToGlobal),
    );
    assert.ok(resetBtn, "Reset to global button should render");
    act(() => {
        resetBtn.click();
    });
    assert.equal(recordedQueries.at(-1)?.range, "week");

    // 5. Rolling cells and PDF preview modal render cleanly
    const text = container.textContent ?? "";
    assert.ok(text.includes("SG BEER"));
    assert.ok(text.includes("216"));
    assert.ok(text.includes("192"));
    assert.ok(text.includes("168"));

    const exportBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent?.includes("Export PDF"),
    );
    assert.ok(exportBtn);
    act(() => {
        exportBtn.click();
    });
    const modalText = container.textContent ?? "";
    assert.ok(modalText.includes("National Village"));
    assert.ok(modalText.includes("እስቶር ያለ"));

    act(() => root.unmount());
    container.remove();
});

test("useBranchAnalyticsBoard reads and writes tab searchParams across all three tabs", () => {
    const replacedUrls = [];
    let currentSearch = "tab=sheet";
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: () => makeTranslator(),
        },
        "next/navigation": {
            useSearchParams: () => new URLSearchParams(currentSearch),
        },
        "@/i18n/navigation": {
            usePathname: () => "/manager/inventory/analytics",
            useRouter: () => ({
                replace: url => {
                    replacedUrls.push(url);
                },
            }),
        },
        "@/context/services/inventoryApi": {
            useGetBranchAnalyticsQuery: () => ({
                data: {
                    data: {
                        range: "today",
                        from: "2026-12-29",
                        to: "2026-12-29",
                        summary: {
                            usedQty: 0,
                            usedValue: 0,
                            wasteQty: 0,
                            wasteValue: 0,
                            incomingCount: 0,
                            stockValue: 0,
                            lowStockCount: 0,
                        },
                        trend: [],
                        incomingTransfers: [],
                        items: [],
                        menuItems: [],
                    },
                },
                isLoading: false,
                isError: false,
            }),
        },
        "@/domains/inventory/application/inventoryMoneyVisibility": {
            useCanSeeInventoryMoney: () => true,
        },
    };

    const hookMod = loadModule(
        new URL(
            "../src/domains/inventory/ui/analytics/branch-analytics/useBranchAnalyticsBoard.ts",
            import.meta.url,
        ),
        mocks,
    );
    assert.equal(hookMod.parseAnalyticsTableTab("items"), "items");
    assert.equal(hookMod.parseAnalyticsTableTab("menu"), "menu");
    assert.equal(hookMod.parseAnalyticsTableTab("sheet"), "sheet");
    assert.equal(hookMod.parseAnalyticsTableTab("unknown"), "items");

    let latestBoard = null;
    function Harness() {
        latestBoard = hookMod.useBranchAnalyticsBoard();
        return null;
    }

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() => {
        root.render(h(Harness));
    });
    assert.equal(latestBoard.tableTab, "sheet");

    act(() => {
        latestBoard.switchTableTab("menu");
        latestBoard.switchTableTab("items");
    });
    assert.deepEqual(replacedUrls, [
        "/manager/inventory/analytics?tab=menu",
        "/manager/inventory/analytics?tab=items",
    ]);

    act(() => root.unmount());
    container.remove();
});
