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

function loadModule(relFromRoot, mocks, cache = new Map()) {
    const fileUrl =
        relFromRoot instanceof URL
            ? relFromRoot
            : new URL(`../${relFromRoot}`, import.meta.url);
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

function makeTranslations(namespace = "") {
    const t = (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${namespace ? `${namespace}.` : ""}${key}${suffix}`;
    };
    t.has = () => true;
    return t;
}

test("SuperAdminLiveOpsBoard renders upgraded KPIs, auto-expands live accordions, and shows waiter/food details", async t => {
    const mocks = {
        "next-intl": { useTranslations: ns => makeTranslations(ns) },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/PageHeader": ({ title }) =>
            h("h1", null, title),
        "@/components/ui/badge": {
            Badge: ({ children }) => h("span", null, children),
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({}),
        },
        "@/i18n/navigation": {
            Link: ({ children, href }) => h("a", { href }, children),
        },
        "@/lib/money": { formatEtb: v => `ETB ${Number(v).toFixed(2)}` },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/context/services/superAdminApi": {
            useGetSuperAdminLiveOpsQuery: () => ({
                isLoading: false,
                isFetching: false,
                error: null,
                refetch: () => {},
                data: {
                    summary: {
                        openSessions: 6,
                        openOrders: 11,
                        unpaidBills: 3,
                        unpaidBillsAmount: 4850,
                        activeBranches: 3,
                        liveTenants: 1,
                        activeStaffClockedIn: 9,
                        preparingItems: 5,
                        readyItems: 3,
                        delayedItems: 1,
                        currencyCode: "ETB",
                    },
                    branches: [
                        {
                            branchId: "b1",
                            branchName: "Bole",
                            branchCode: "BOLE",
                            tenantId: "t1",
                            tenantName: "Mama's Kitchen",
                            status: "ACTIVE",
                            openSessions: 6,
                            openOrders: 11,
                            unpaidBills: 3,
                            unpaidAmount: 4850,
                            tableCount: 20,
                            clockedInStaff: 4,
                            kds: {
                                queued: 2,
                                preparing: 3,
                                ready: 3,
                                delayed: 1,
                            },
                            activeOrders: [
                                {
                                    orderId: "ord-1",
                                    confirmedAt: "2026-12-29T12:00:00.000Z",
                                    elapsedMinutes: 17,
                                    delayed: true,
                                    sourceType: "DINE_IN",
                                    sourceLabel: "Table 4",
                                    waiterName: "Dawit Alemu",
                                    billNumber: "B-1082",
                                    billStatus: "UNPAID",
                                    billTotal: 1420,
                                    amountPaid: 0,
                                    items: [
                                        {
                                            id: "oi-1",
                                            itemName: "Derek Tibs",
                                            quantity: 2,
                                            unitPrice: 710,
                                            stationName: "Kitchen",
                                            state: "PREPARING",
                                            elapsedMinutes: 17,
                                            isDelayed: true,
                                            modifiers: ["Extra Injera"],
                                            specialInstruction: "Extra spicy",
                                        },
                                    ],
                                },
                            ],
                        },
                        {
                            branchId: "b2",
                            branchName: "CMC",
                            branchCode: "CMC",
                            tenantId: "t1",
                            tenantName: "Mama's Kitchen",
                            status: "ACTIVE",
                            openSessions: 0,
                            openOrders: 0,
                            unpaidBills: 0,
                            unpaidAmount: 0,
                            tableCount: 20,
                            clockedInStaff: 2,
                            kds: {
                                queued: 0,
                                preparing: 0,
                                ready: 0,
                                delayed: 0,
                            },
                            activeOrders: [],
                        },
                    ],
                    pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
                },
            }),
        },
    };

    const { default: SuperAdminLiveOpsBoard } = loadModule(
        "src/domains/super-admin/ui/SuperAdminLiveOpsBoard.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(SuperAdminLiveOpsBoard)));

    assert.ok(el.textContent.includes("ETB 4850.00"));
    assert.ok(el.textContent.includes("Dawit Alemu"));
    assert.ok(el.textContent.includes("Derek Tibs"));
    assert.ok(el.textContent.includes("Extra Injera"));
    assert.ok(el.textContent.includes("Table 4"));

    // Toggle collapse on live Bole accordion
    const hideBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("superAdmin.liveOps.hideBtn"),
    );
    assert.ok(hideBtn);
    await act(async () => {
        hideBtn.click();
    });
    assert.ok(!el.textContent.includes("Derek Tibs"));
});
