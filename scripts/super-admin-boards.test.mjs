import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/en/super-admin" });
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
            id === "lucide-react"
        ) {
            return require(id);
        }
        throw Error(`Missing test dependency: ${id} from ${fileUrl.pathname}`);
    };

    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

test("SuperAdminMarketPricesBoard renders matrix, history, items, taxonomy, and reporters tabs", async t => {
    const bulkCalls = [];
    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns => {
                const enOps = JSON.parse(
                    readFileSync(
                        new URL("../src/locales/en/ops.json", import.meta.url),
                        "utf8",
                    ),
                );
                const enShared = JSON.parse(
                    readFileSync(
                        new URL("../src/locales/en/shared.json", import.meta.url),
                        "utf8",
                    ),
                );
                const dicts = { ...enShared, ...enOps };
                const base = ns ? dicts[ns] : dicts;
                return (key, values) => {
                    let cur = base;
                    for (const part of String(key).split(".")) {
                        cur =
                            cur && typeof cur === "object"
                                ? cur[part]
                                : undefined;
                    }
                    if (typeof cur !== "string") return key;
                    return cur.replace(/\{(\w+)\}/g, (_, k) =>
                        values && values[k] !== undefined
                            ? String(values[k])
                            : `{${k}}`,
                    );
                };
            },
        },
        "@/hooks/useCalendarMode": {
            useCalendarMode: () => ({ calendarMode: "gregorian" }),
            formatCalendarDateTime: () => "2026-12-23",
        },
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: () => [
                () => ({ unwrap: async () => ({ file: { path: "/p.png" } }) }),
                { isLoading: false },
            ],
        },
        "@/domains/catalog/application/mapAdminMenu": {
            filePublicUrl: p => p,
        },
        "@/domains/market-prices/ui/MarketPriceWidgets": {
            TrendBadge: () => h("span", null, "trend"),
            formatEtb: v => `ETB ${v}`,
        },
        "@/lib/toast": { toast: { success: noop, error: noop } },
        "@/context/services/marketPricesApi": {
            useGetMyMarketCapabilitiesQuery: () => ({
                data: {
                    canUpdatePrices: true,
                    canManageItems: true,
                    canManageLocations: true,
                    isSuperAdmin: true,
                },
                isLoading: false,
                isError: false,
                refetch: async () => {},
            }),
            useListAdminMarketMetadataQuery: () => ({
                data: {
                    categories: [{ id: "c-1", name: "Produce", isActive: true }],
                    units: [{ id: "u-1", code: "kg", label: "Kilogram", isActive: true }],
                    marketplaces: [{ id: "m-1", name: "Atikilt Tera", area: "Piassa", isActive: true }],
                },
            }),
            useListAdminMarketItemsQuery: () => ({
                data: {
                    total: 1,
                    totalPages: 1,
                    items: [
                        {
                            id: "i-1",
                            name: "Red Onion",
                            categoryId: "c-1",
                            unitId: "u-1",
                            averagePrice: 90,
                            changePercent: 5,
                            isFeaturedOnLanding: true,
                            isActive: true,
                            category: { name: "Produce" },
                            unit: { code: "kg", label: "Kilogram" },
                            marketPrices: [
                                {
                                    marketplaceId: "m-1",
                                    price: 90,
                                    updatedAt: new Date().toISOString(),
                                    changePercent: 5,
                                },
                            ],
                        },
                    ],
                },
                isLoading: false,
            }),
            useListMarketReportersQuery: () => ({
                data: [{ id: "r-1", displayName: "Dawit", phone: "+2519", status: "ACTIVE" }],
            }),
            useListPublicMarketHistoryQuery: () => ({
                data: {
                    totalPages: 1,
                    summary: { count: 1, avgPrice: 90, minPrice: 90, maxPrice: 90 },
                    entries: [],
                },
                isLoading: false,
            }),
            useUpsertMarketPriceMutation: () => [
                () => ({ unwrap: async () => ({}) }),
            ],
            useBulkUpsertMarketPricesMutation: () => [
                arg => ({
                    unwrap: async () => {
                        bulkCalls.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useCreateMarketItemMutation: () => [() => ({ unwrap: async () => ({}) }), { isLoading: false }],
            useUpdateMarketItemMutation: () => [() => ({ unwrap: async () => ({}) }), { isLoading: false }],
            useCreateMarketplaceMutation: () => [() => ({ unwrap: async () => ({}) })],
            useUpdateMarketplaceMutation: () => [() => ({ unwrap: async () => ({}) })],
            useCreateMarketCategoryMutation: () => [() => ({ unwrap: async () => ({}) })],
            useUpdateMarketCategoryMutation: () => [() => ({ unwrap: async () => ({}) })],
            useCreateMarketUnitMutation: () => [() => ({ unwrap: async () => ({}) })],
            useUpdateMarketUnitMutation: () => [() => ({ unwrap: async () => ({}) })],
            useCreateMarketReporterMutation: () => [() => ({ unwrap: async () => ({}) }), { isLoading: false }],
            useUpdateMarketReporterStatusMutation: () => [() => ({ unwrap: async () => ({}) })],
        },
    };

    const { default: Board } = loadModule(
        "domains/market-prices/ui/SuperAdminMarketPricesBoard.tsx",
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
        root.render(h(Board));
    });
    assert.ok(container.textContent.includes("Red Onion"));
    assert.ok(container.textContent.includes("Atikilt Tera"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Reporters"))
            .click();
    });
    assert.ok(container.textContent.includes("Dawit"));
});

test("SuperAdminQuantro exports all chart widgets and trend helper", async t => {
    const mocks = {
        "next-intl": { useTranslations: () => key => key },
        "@/i18n/navigation": { Link: ({ children, href }) => h("a", { href }, children) },
        "@/lib/money": { formatEtb: v => `ETB ${v}` },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        recharts: {
            Area: noop,
            AreaChart: ({ children }) => h("div", null, children),
            Bar: noop,
            BarChart: ({ children }) => h("div", null, children),
            CartesianGrid: noop,
            Cell: noop,
            ComposedChart: ({ children }) => h("div", null, children),
            LabelList: noop,
            Line: noop,
            LineChart: ({ children }) => h("div", null, children),
            Pie: ({ children }) => h("div", null, children),
            PieChart: ({ children }) => h("div", null, children),
            ResponsiveContainer: ({ children }) => h("div", null, children),
            Tooltip: noop,
            XAxis: noop,
            YAxis: noop,
        },
    };

    const q = loadModule(
        "components/custom/organisms/SuperAdminQuantro.tsx",
        mocks,
    );
    assert.equal(typeof q.seriesTrend, "function");
    assert.equal(q.seriesTrend([100, 150]).value, "+50.0%");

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
            h(
                "div",
                null,
                h(q.QuantroKpiCard, {
                    label: "Revenue",
                    value: "ETB 5000",
                    points: [10, 20],
                    icon: q.quantroKpiIcons.revenue,
                }),
                h(q.QuantroRevenueOverview, {
                    data: [{ period: "Mon", gmv: 1000, orders: 5, digital: 400 }],
                }),
                h(q.QuantroTicketWave, {
                    data: [{ period: "Mon", gmv: 1000, orders: 5, digital: 400 }],
                }),
            ),
        );
    });
    assert.ok(container.textContent.includes("ETB 5000"));
});

test("SuperAdminTalentBoard switches tabs and opens Add Talent sheet", async t => {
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
                const section = enShared[ns] ?? {};
                return (key, params) => {
                    let msg =
                        key
                            .split(".")
                            .reduce(
                                (acc, part) =>
                                    acc && typeof acc === "object"
                                        ? acc[part]
                                        : undefined,
                                section,
                            ) ?? key;
                    if (typeof msg === "string" && params) {
                        for (const [k, v] of Object.entries(params)) {
                            msg = msg.replaceAll(`{${k}}`, String(v));
                        }
                    }
                    return msg;
                };
            },
        },
        "@/i18n/navigation": { Link: ({ children, href }) => h("a", { href }, children) },
        "@/lib/toast": { toast: { success: noop, error: noop } },
        "@/domains/catalog/application/mapAdminMenu": { filePublicUrl: p => p },
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: () => [
                () => ({ unwrap: async () => ({ file: { path: "/t.png" } }) }),
                { isLoading: false },
            ],
        },
        "@/context/services/talentApi": {
            useListSuperAdminTalentProfilesQuery: () => ({
                data: {
                    total: 1,
                    totalPages: 1,
                    page: 1,
                    limit: 12,
                    counts: { ALL: 1, AVAILABLE: 1, IN_PROCESS: 0, HIRED: 0, ARCHIVED: 0 },
                    items: [
                        {
                            id: "tp-1",
                            fullName: "Hanna Girma",
                            roleTitle: "Head Chef",
                            roleCategory: "CHEF",
                            location: "Bole",
                            yearsExperience: 5,
                            availability: "FULL_TIME",
                            phone: "+2519",
                            skills: ["Grill"],
                            status: "AVAILABLE",
                            isVerified: true,
                        },
                    ],
                },
                isLoading: false,
            }),
            useListSuperAdminTalentRequestsQuery: () => ({
                data: {
                    total: 1,
                    totalPages: 1,
                    page: 1,
                    limit: 10,
                    counts: { ALL: 1, CONTACTED: 1, INTERVIEWING: 0, HIRED: 0, CANCELLED: 0 },
                    items: [
                        {
                            id: "tr-1",
                            tenantName: "Fanaye",
                            status: "CONTACTED",
                            talentProfile: {
                                fullName: "Hanna Girma",
                                roleTitle: "Head Chef",
                                location: "Bole",
                            },
                        },
                    ],
                },
                isLoading: false,
            }),
            useCreateSuperAdminTalentProfileMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useUpdateSuperAdminTalentProfileMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useUpdateSuperAdminTalentRequestMutation: () => [
                () => ({ unwrap: async () => ({}) }),
            ],
        },
    };

    const { default: Board } = loadModule(
        "domains/talent/ui/SuperAdminTalentBoard.tsx",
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
        root.render(h(Board));
    });
    assert.ok(container.textContent.includes("Hanna Girma"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Add Talent"))
            .click();
    });
    assert.ok(container.textContent.includes("Save Candidate"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Hire & Contact Requests"))
            .click();
    });
    assert.ok(container.textContent.includes("Fanaye"));
});

test("Phase 2 split modules stay compact (< 500 lines each)", () => {
    const folders = [
        new URL("../src/domains/market-prices/ui/super-admin/", import.meta.url),
        new URL("../src/components/custom/organisms/quantro/", import.meta.url),
        new URL("../src/domains/talent/ui/super-admin/", import.meta.url),
    ];
    const files = [
        new URL("../src/domains/market-prices/ui/SuperAdminMarketPricesBoard.tsx", import.meta.url),
        new URL("../src/components/custom/organisms/SuperAdminQuantro.tsx", import.meta.url),
        new URL("../src/domains/talent/ui/SuperAdminTalentBoard.tsx", import.meta.url),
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
