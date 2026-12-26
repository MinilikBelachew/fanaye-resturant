import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/en/super-admin/monitoring" });
Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    localStorage: window.localStorage,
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

test("SuperAdminMonitoringPage preserves infra overview, sockets, filters, bulk resolve, queues/data tabs, and error detail modal", async t => {
    const bulkCalls = [];
    const statusUpdates = [];
    const retryCalls = [];
    const probeCalls = [];
    const copiedTexts = [];

    Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: {
            clipboard: {
                writeText: async txt => copiedTexts.push(txt),
            },
        },
    });

    const overviewFixture = {
        overallStatus: "HEALTHY",
        checkedAt: new Date().toISOString(),
        infrastructure: {
            postgres: { status: "UP", latencyMs: 4 },
            redis: { status: "UP", latencyMs: 2 },
            process: {
                cpuPct: 12,
                memoryRssMb: 240,
                heapUsedMb: 90,
                heapTotalMb: 180,
                uptimeSec: 7260,
                nodeVersion: "22.24.0",
                dockerImage: "restorch:prod-1",
            },
            host: {
                hostname: "prod-node-1",
                platform: "linux",
                cpuPct: 24,
                cpuCount: 4,
                cpuModel: "AMD EPYC",
                memPct: 55,
                memUsedMb: 4400,
                memTotalMb: 8000,
                memFreeMb: 3600,
            },
        },
        errorsSummary: { open: 2, critical: 1, resolved: 9 },
        resourceHistory: [
            {
                label: "12:00",
                hostCpuPct: 20,
                processCpuPct: 10,
                hostMemPct: 50,
                heapUsedMb: 80,
                heapTotalMb: 160,
                opsSockets: 3,
                publicSockets: 5,
            },
        ],
        sockets: {
            ops: {
                status: "UP",
                connected: 3,
                rooms: 4,
                websocket: 3,
                polling: 0,
                acceptedCount: 10,
                rejectedCount: 0,
                emitCount: 42,
                lastEventType: "order.created",
                roles: { WAITER: 2, MANAGER: 1 },
                clients: [
                    {
                        id: "c-1",
                        displayName: "Meron",
                        roleCode: "WAITER",
                        connectedAt: new Date().toISOString(),
                        branchName: "Bole Main",
                    },
                ],
                recentEvents: [
                    {
                        at: new Date().toISOString(),
                        kind: "connect",
                        detail: "WAITER · Meron",
                    },
                ],
            },
            publicFeed: {
                status: "UP",
                connected: 5,
                broadcastCount: 12,
                lastEventType: "menu.updated",
                websocket: 5,
                polling: 0,
                recentEvents: [],
            },
        },
        trend: [{ date: "12-23", critical: 1, error: 2, warn: 1 }],
        queues: [
            { name: "order-sla", waiting: 0, active: 1, failed: 2, delayed: 0 },
        ],
        integrations: [
            { name: "Telegram", status: "UP", detail: "Bot active" },
        ],
        sync: { pendingOutboxCount: 4 },
        dataHealth: {
            staleOpenShifts: 1,
            staleUnpaidTables: 2,
            unverifiedTransfers: 3,
        },
    };

    const errRow = {
        id: "err-1",
        severity: "CRITICAL",
        source: "BACKEND_API",
        message: "Check constraint failed",
        method: "POST",
        path: "/shifts/force-close",
        errorCode: "23514",
        statusCode: 500,
        tenantName: "Fanaye",
        branchName: "Bole",
        userDisplayName: "Yonas",
        occurrenceCount: 4,
        lastSeenAt: new Date().toISOString(),
        status: "OPEN",
        stackTrace: "Error: boom at shifts.service.ts:12",
    };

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
                let base = enOps;
                if (ns) {
                    for (const p of String(ns).split(".")) {
                        base =
                            base && typeof base === "object"
                                ? base[p]
                                : undefined;
                    }
                }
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
        "@/context/hooks": {
            useAppSelector: sel => sel({ notifications: { connected: true } }),
        },
        "@/context/services/superAdminApi": {
            useGetSystemMonitoringOverviewQuery: () => ({
                data: overviewFixture,
                isFetching: false,
                refetch: async () => {},
            }),
            useLazyGetSystemMonitoringOverviewQuery: () => [
                arg => {
                    probeCalls.push(arg);
                    return Promise.resolve({ data: overviewFixture });
                },
                { data: undefined, isFetching: false },
            ],
            useGetSystemErrorsQuery: () => ({
                data: {
                    data: [errRow],
                    meta: { page: 1, totalPages: 1, total: 1 },
                },
                isFetching: false,
                refetch: async () => {},
            }),
            useGetSystemErrorDetailQuery: (_id, opts) => ({
                data: opts?.skip ? undefined : errRow,
            }),
            useGetSystemFailedQueueJobsQuery: (_arg, opts) => ({
                data: opts?.skip
                    ? undefined
                    : {
                          jobs: [
                              {
                                  id: "j-1",
                                  name: "sla-check",
                                  failedReason: "timeout",
                              },
                          ],
                      },
                refetch: async () => {},
            }),
            useUpdateSystemErrorStatusMutation: () => [
                arg => {
                    statusUpdates.push(arg);
                    return Promise.resolve({});
                },
                { isLoading: false },
            ],
            useBulkResolveSystemErrorsMutation: () => [
                arg => {
                    bulkCalls.push(arg);
                    return Promise.resolve({});
                },
                { isLoading: false },
            ],
            useRetrySystemFailedQueueJobsMutation: () => [
                arg => {
                    retryCalls.push(arg);
                    return Promise.resolve({});
                },
                { isLoading: false },
            ],
        },
        recharts: {
            ResponsiveContainer: ({ children }) =>
                h("div", { "data-chart": "responsive" }, children),
            LineChart: ({ children }) => h("div", null, children),
            BarChart: ({ children }) => h("div", null, children),
            CartesianGrid: () => null,
            XAxis: () => null,
            YAxis: () => null,
            Tooltip: () => null,
            Line: () => null,
            Bar: () => null,
        },
    };

    const timeouts = new Set();
    const origSetTimeout = window.setTimeout.bind(window);
    window.setTimeout = (fn, ms, ...args) => {
        const id = origSetTimeout(fn, ms, ...args);
        timeouts.add(id);
        return id;
    };

    const { default: MonitoringPage } = loadModule(
        "app/[locale]/(app)/super-admin/monitoring/page.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    t.after(async () => {
        for (const id of timeouts) window.clearTimeout(id);
        window.setTimeout = origSetTimeout;
        await act(async () => {
            root.unmount();
        });
        container.remove();
    });

    await act(async () => {
        root.render(h(MonitoringPage));
    });

    assert.ok(container.textContent.includes("System Status: HEALTHY"));
    assert.ok(container.textContent.includes("You are connected"));
    assert.ok(container.textContent.includes("Check constraint failed"));

    // Probe + Bulk resolve
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Run Live Probe"))
            .click();
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Resolve All Filtered"))
            .click();
    });
    assert.deepEqual(probeCalls[0], { probe: true });
    assert.equal(bulkCalls.length, 1);

    // Click row -> open Error Detail Modal -> Copy + Mark Resolved
    await act(async () => {
        container.querySelector("tbody tr").click();
    });
    assert.ok(container.textContent.includes("Stack Trace"));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Copy"))
            .click();
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Mark Resolved"))
            .click();
    });
    assert.equal(copiedTexts[0], "Error: boom at shifts.service.ts:12");
    assert.deepEqual(statusUpdates[0], { id: "err-1", status: "RESOLVED" });

    // Switch tabs -> Queues & Integrations -> Retry Failed -> Data Health
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Queues & Integrations"))
            .click();
    });
    assert.ok(container.textContent.includes("sla-check"));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Retry Failed"))
            .click();
    });
    assert.equal(retryCalls[0], "order-sla");

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Data Health"))
            .click();
    });
    assert.ok(container.textContent.includes("Pending Sync Outbox"));
});

test("SuperAdminMonitoring split modules stay compact (< 500 lines each)", () => {
    const dir = new URL(
        "../src/domains/tenancy/ui/monitoring/",
        import.meta.url,
    );
    const files = [
        new URL(
            "../src/domains/tenancy/ui/SystemMonitoringView.tsx",
            import.meta.url,
        ),
        new URL(
            "../src/app/[locale]/(app)/super-admin/monitoring/page.tsx",
            import.meta.url,
        ),
        ...readdirSync(dir)
            .filter(f => f.endsWith(".ts") || f.endsWith(".tsx"))
            .map(f => new URL(f, dir)),
    ];
    for (const fileUrl of files) {
        const lines = readFileSync(fileUrl, "utf8").split(/\r?\n/).length;
        assert.ok(lines < 500, `${fileUrl.pathname} has ${lines} lines`);
    }
});
