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
    Node: window.Node,
    MouseEvent: window.MouseEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
const noop = () => null;

const REPO_SRC = new URL("../src/", import.meta.url);

const EN_MESSAGES = {
    ...JSON.parse(
        readFileSync(
            new URL("../src/locales/en/ops.json", import.meta.url),
            "utf8",
        ),
    ),
    ...JSON.parse(
        readFileSync(
            new URL("../src/locales/en/shared.json", import.meta.url),
            "utf8",
        ),
    ),
};

function makeTranslator(ns) {
    const scope = ns
        ? ns.split(".").reduce((cur, p) => cur?.[p], EN_MESSAGES)
        : EN_MESSAGES;
    return (key, values) => {
        let str = key.split(".").reduce((cur, p) => cur?.[p], scope);
        if (typeof str !== "string") return ns ? `${ns}.${key}` : key;
        str = str.replace(
            /\{(\w+), plural, one \{([^}]*)\} other \{([^}]*)\}\}/g,
            (_, v, one, other) => {
                const n = Number(values?.[v] ?? 0);
                return (n === 1 ? one : other).replace(/#/g, String(n));
            },
        );
        if (values) {
            for (const [k, v] of Object.entries(values)) {
                str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
            }
        }
        return str;
    };
}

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

function setControlValue(el, value) {
    const propsKey = Object.keys(el).find(k => k.startsWith("__reactProps"));
    if (propsKey && typeof el[propsKey]?.onChange === "function") {
        el[propsKey].onChange({ target: { value } });
        return;
    }
    el.value = value;
    el.dispatchEvent(new window.Event("change", { bubbles: true }));
}

function buildSampleResponse() {
    const starItem = {
        menuItemId: "dish-star",
        name: "Special Kitfo",
        categoryId: "cat-1",
        categoryName: "Mains",
        stationName: "Butchery",
        isActive: true,
        hasRecipe: true,
        costComplete: true,
        costIssues: [],
        price: 750,
        plateCost: 225,
        foodCostPercent: 30,
        contributionMargin: 525,
        contributionMarginPercent: 70,
        quantitySold: 120,
        menuMixPercent: 60,
        revenue: 90000,
        totalContribution: 63000,
        quadrant: "STAR",
        popularityIndex: 1.5,
        marginIndex: 1.25,
        previousQuantitySold: 100,
        quantityTrendPercent: 20,
        previousContributionMargin: 500,
        marginTrendPercent: 5,
        series: [12, 18, 22, 30, 38],
        firstHalfQuantity: 50,
        secondHalfQuantity: 70,
        momentum: "RISING",
        previousYearQuantitySold: 80,
        yearOverYearTrendPercent: 50,
        suggestedPrice: 750,
        priceGapPercent: 0,
        imageUrl: null,
        imageKey: null,
        foodCostAlert: false,
        topCostDriver: null,
        usageAdjustedPlateCost: 230,
        varianceAdjustedMargin: 520,
        varianceDeltaPercent: 2.2,
        recipe: [],
    };
    const dogItem = {
        menuItemId: "dish-dog",
        name: "Braised Lamb",
        categoryId: "cat-1",
        categoryName: "Mains",
        stationName: "Hot Grill",
        isActive: true,
        hasRecipe: true,
        costComplete: true,
        costIssues: [],
        price: 500,
        plateCost: 250,
        foodCostPercent: 50,
        contributionMargin: 250,
        contributionMarginPercent: 50,
        quantitySold: 30,
        menuMixPercent: 15,
        revenue: 15000,
        totalContribution: 7500,
        quadrant: "DOG",
        popularityIndex: 0.4,
        marginIndex: 0.6,
        previousQuantitySold: 40,
        quantityTrendPercent: -25,
        previousContributionMargin: 260,
        marginTrendPercent: -3.8,
        series: [10, 8, 5, 4, 3],
        firstHalfQuantity: 18,
        secondHalfQuantity: 12,
        momentum: "FALLING",
        previousYearQuantitySold: 35,
        yearOverYearTrendPercent: -14.3,
        suggestedPrice: 833,
        priceGapPercent: 40,
        imageUrl: null,
        imageKey: null,
        foodCostAlert: true,
        topCostDriver: null,
        usageAdjustedPlateCost: null,
        varianceAdjustedMargin: null,
        varianceDeltaPercent: null,
        recipe: [],
    };
    const uncostedItem = {
        menuItemId: "dish-uncosted",
        name: "Seasonal Platter",
        categoryId: "cat-1",
        categoryName: "Mains",
        stationName: "Cold Prep",
        isActive: true,
        hasRecipe: false,
        costComplete: false,
        costIssues: ["NO_RECIPE"],
        price: 420,
        plateCost: null,
        foodCostPercent: null,
        contributionMargin: null,
        contributionMarginPercent: null,
        quantitySold: 50,
        menuMixPercent: 25,
        revenue: 21000,
        totalContribution: null,
        quadrant: "UNCLASSIFIED",
        popularityIndex: null,
        marginIndex: null,
        previousQuantitySold: 50,
        quantityTrendPercent: 0,
        previousContributionMargin: null,
        marginTrendPercent: null,
        series: [10, 10, 10, 10, 10],
        firstHalfQuantity: 25,
        secondHalfQuantity: 25,
        momentum: "FLAT",
        previousYearQuantitySold: 45,
        yearOverYearTrendPercent: 11.1,
        suggestedPrice: null,
        priceGapPercent: null,
        imageUrl: null,
        imageKey: null,
        foodCostAlert: false,
        topCostDriver: null,
        usageAdjustedPlateCost: null,
        varianceAdjustedMargin: null,
        varianceDeltaPercent: null,
        recipe: [],
    };

    return {
        meta: {
            from: "2026-11-24",
            to: "2026-12-23",
            previousFrom: "2026-10-25",
            previousTo: "2026-11-23",
            previousYearFrom: "2025-11-24",
            previousYearTo: "2025-12-23",
            branchId: null,
            branchName: "Bole",
            currencyCode: "ETB",
            itemCount: 3,
            costedItemCount: 2,
            recipeCoveragePercent: 66.7,
            totalQuantitySold: 200,
            totalRevenue: 126000,
            totalContribution: 70500,
            expectedPopularityPercent: 23.3,
            averageContributionMargin: 387.5,
            minQty: 0,
            includeInactive: false,
            targets: { targetFoodCostPercent: 30, foodCostAlertPercent: 35 },
            foodCostAlertCount: 1,
            granularity: "DAY",
            buckets: [],
            usageVariancePercent: 4.5,
            usageVarianceCost: 1250,
        },
        summary: {
            quadrantCounts: {
                STAR: 1,
                PLOWHORSE: 0,
                PUZZLE: 0,
                DOG: 1,
                UNCLASSIFIED: 1,
            },
            fastestSellers: [
                {
                    menuItemId: "dish-star",
                    name: "Special Kitfo",
                    quantitySold: 120,
                    revenue: 90000,
                },
            ],
            slowestSellers: [
                {
                    menuItemId: "dish-dog",
                    name: "Braised Lamb",
                    quantitySold: 30,
                    revenue: 15000,
                },
            ],
            topContributionItems: [
                {
                    menuItemId: "dish-star",
                    name: "Special Kitfo",
                    contributionMargin: 525,
                    totalContribution: 63000,
                    foodCostPercent: 30,
                },
            ],
            worstContributionItems: [
                {
                    menuItemId: "dish-dog",
                    name: "Braised Lamb",
                    contributionMargin: 250,
                    totalContribution: 7500,
                    foodCostPercent: 50,
                },
            ],
            highestFoodCostItems: [
                {
                    menuItemId: "dish-dog",
                    name: "Braised Lamb",
                    contributionMargin: 250,
                    totalContribution: 7500,
                    foodCostPercent: 50,
                },
            ],
            byCategory: [],
            costSpikes: [
                {
                    ingredientId: "ing-1",
                    ingredientName: "Butter",
                    previousCost: 400,
                    latestCost: 520,
                    changePercent: 30,
                    affectedItemCount: 2,
                },
            ],
            varianceAdjustedItems: [
                {
                    menuItemId: "dish-star",
                    name: "Special Kitfo",
                    plateCost: 225,
                    adjustedPlateCost: 230,
                    deltaPercent: 2.2,
                },
            ],
        },
        items: [starItem, dogItem, uncostedItem],
    };
}

test("MenuEngineeringBoard renders matrix/KPIs/insights, filters & sorts, saves targets, exports CSV, and navigates cleanly", async t => {
    const queryCalls = [];
    const targetCalls = [];
    const routes = [];
    const pendingTimers = [];
    const sample = buildSampleResponse();

    const origSetTimeout = window.setTimeout.bind(window);
    const origPrint = window.print;
    const origCreateObjectURL = globalThis.URL.createObjectURL;
    const origRevokeObjectURL = globalThis.URL.revokeObjectURL;
    let printCount = 0;
    let csvBlobs = [];

    window.setTimeout = (fn, ms, ...args) => {
        const id = origSetTimeout(fn, ms, ...args);
        pendingTimers.push(id);
        return id;
    };
    window.print = () => {
        printCount += 1;
    };
    globalThis.URL.createObjectURL = blob => {
        csvBlobs.push(blob);
        return "blob:menu-engineering-test";
    };
    globalThis.URL.revokeObjectURL = () => {};

    t.after(() => {
        for (const id of pendingTimers) window.clearTimeout(id);
        window.setTimeout = origSetTimeout;
        window.print = origPrint;
        globalThis.URL.createObjectURL = origCreateObjectURL;
        globalThis.URL.revokeObjectURL = origRevokeObjectURL;
    });

    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslator(ns),
        },
        "next/navigation": {
            useRouter: () => ({ push: url => routes.push(url) }),
            usePathname: () => "/manager/menu-engineering",
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/ui/button": {
            Button: ({ children, variant: _v, size: _s, ...props }) =>
                h("button", { type: "button", ...props }, children),
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/domains/catalog/application/menuImages": {
            filePublicUrl: p => p || undefined,
            IMAGE_KEY_TO_URL: {},
            imageForDish: () => undefined,
        },
        "@/context/services/branchesApi": {
            useListBranchesQuery: () => ({
                data: { data: [{ id: "br-1", name: "Bole" }] },
            }),
        },
        "@/context/services/menuApi": {
            useAdminMenuMetaQuery: () => ({
                data: { data: { categories: [{ id: "cat-1", name: "Mains" }] } },
            }),
        },
        "@/context/services/menuEngineeringApi": {
            useGetMenuEngineeringQuery: args => {
                queryCalls.push(args);
                return {
                    data: sample,
                    isLoading: false,
                    isFetching: false,
                    isError: false,
                    refetch: async () => {},
                };
            },
            useGetMenuEngineeringTargetsQuery: () => ({
                data: { targetFoodCostPercent: 30, foodCostAlertPercent: 35 },
            }),
            useUpdateMenuEngineeringTargetsMutation: () => [
                args => ({
                    unwrap: async () => {
                        targetCalls.push(args);
                        return { data: args };
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: MenuEngineeringBoard } = loadModule(
        "domains/menu-engineering/ui/MenuEngineeringBoard.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(h(MenuEngineeringBoard));
    });

    assert.ok(container.textContent.includes("Targets: 30% / 35%"));
    assert.ok(container.textContent.includes("Special Kitfo"));
    assert.ok(container.textContent.includes("Braised Lamb"));
    assert.ok(container.textContent.includes("1 item cannot be classified yet"));
    assert.ok(container.textContent.includes("Waste & shrinkage variance"));

    const matrixSvg = container.querySelector(
        'svg[aria-label="Menu engineering matrix"]',
    );
    assert.ok(matrixSvg, "expected Menu engineering matrix SVG");
    assert.equal(matrixSvg.querySelectorAll("g.cursor-pointer").length, 2);

    // Filter interactions
    const preset7dBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.trim() === "7D",
    );
    await act(async () => {
        preset7dBtn.click();
    });
    const last7dArgs = queryCalls[queryCalls.length - 1];
    assert.equal(
        Math.round(
            (new Date(last7dArgs.to) - new Date(last7dArgs.from)) / 86400000,
        ),
        6,
    );

    const [branchSelect, categorySelect] = Array.from(
        container.querySelectorAll("select"),
    );
    await act(async () => {
        setControlValue(branchSelect, "br-1");
        setControlValue(categorySelect, "cat-1");
    });
    const filteredArgs = queryCalls[queryCalls.length - 1];
    assert.equal(filteredArgs.branchId, "br-1");
    assert.equal(filteredArgs.categoryId, "cat-1");

    // Table sorting
    const dishHeader = Array.from(container.querySelectorAll("th")).find(th =>
        th.textContent.includes("Dish"),
    );
    await act(async () => {
        dishHeader.click();
    });
    const bodyRows = Array.from(container.querySelectorAll("tbody tr"));
    assert.ok(bodyRows[0].textContent.includes("Braised Lamb"));
    assert.ok(bodyRows[2].textContent.includes("Special Kitfo"));

    // Targets popover edit + save
    const targetsTrigger = Array.from(
        container.querySelectorAll("button"),
    ).find(b => b.textContent.includes("Targets:"));
    await act(async () => {
        targetsTrigger.click();
    });
    const [targetInput] = Array.from(
        container.querySelectorAll('input[type="number"]'),
    );
    await act(async () => {
        setControlValue(targetInput, "28");
    });
    const saveBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Save"),
    );
    await act(async () => {
        saveBtn.click();
        await Promise.resolve();
    });
    assert.deepEqual(targetCalls, [
        { targetFoodCostPercent: 28, foodCostAlertPercent: 35 },
    ]);

    // CSV + Print triggers
    const csvBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.trim().endsWith("CSV"),
    );
    const printBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.trim().endsWith("Print"),
    );
    await act(async () => {
        csvBtn.click();
        printBtn.click();
    });
    assert.equal(csvBlobs.length, 1);
    assert.equal(printCount, 1);

    // Navigation from uncosted button, SVG bubble, and table row
    const uncostedBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("Seasonal Platter"),
    );
    await act(async () => {
        uncostedBtn.click();
    });
    const firstBubble = matrixSvg.querySelector("g.cursor-pointer");
    await act(async () => {
        firstBubble.dispatchEvent(
            new window.MouseEvent("click", { bubbles: true }),
        );
    });
    await act(async () => {
        container.querySelector("tbody tr").click();
    });
    assert.deepEqual(routes, [
        "/manager/menu-engineering/dish-uncosted",
        "/manager/menu-engineering/dish-star",
        "/manager/menu-engineering/dish-dog",
    ]);

    await act(async () => {
        root.unmount();
    });
    container.remove();
});

test("MenuEngineeringBoard split modules stay compact (< 500 lines each)", () => {
    const boardDir = new URL(
        "../src/domains/menu-engineering/ui/",
        import.meta.url,
    );
    const shellLines = readFileSync(
        new URL("MenuEngineeringBoard.tsx", boardDir),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(shellLines <= 200, `shell too large: ${shellLines}`);

    const subDir = new URL("menu-board/", boardDir);
    const files = readdirSync(subDir).filter(
        name => name.endsWith(".ts") || name.endsWith(".tsx"),
    );
    assert.ok(files.length >= 6);
    for (const file of files) {
        const lines = readFileSync(new URL(file, subDir), "utf8").split(
            /\r?\n/,
        ).length;
        assert.ok(lines <= 500, `${file} is ${lines} lines (> 500)`);
    }
});
