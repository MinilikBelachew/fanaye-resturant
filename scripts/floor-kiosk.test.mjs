import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/" });
Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    localStorage: window.localStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
const noop = () => null;
const REPO_SRC = new URL("../src/", import.meta.url);
const enWaiter = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/waiter.json", import.meta.url),
        "utf8",
    ),
);
function makeJsonTranslator(bundle = {}) {
    const fn = (key, values = {}) => {
        const raw = bundle[key];
        if (typeof raw !== "string") return key;
        return raw.replace(/\{(\w+)\}/g, (_, k) =>
            k in values ? String(values[k]) : `{${k}}`,
        );
    };
    return Object.assign(fn, {
        has: key => typeof bundle[key] === "string",
        rich: (key, values = {}) => fn(key, values),
    });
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

test("FloorKioskPage preserves waiter list, filters, PIN verification, live alerts, and exit/unpair", async t => {
    const routes = [];
    const pinLogins = [];
    const verifiedPayloads = [];
    const socketHandlers = {};

    localStorage.clear();
    localStorage.setItem("restorch_floor_kiosk_token", "kiosk-jwt-1");
    localStorage.setItem("restorch_floor_kiosk_tenant_id", "fanaye");
    localStorage.setItem("restorch_floor_kiosk_branch_name", "Bole");
    localStorage.setItem("restorch_floor_kiosk_paired", "1");

    t.after(() => localStorage.clear());

    const boardFixture = {
        branchName: "Bole Main",
        floorKioskViewMode: "WAITER_LIST",
        readyOverdueMinutes: 3,
        tables: [
            {
                id: "tbl-1",
                displayName: "T-01",
                locationName: "Main Hall",
                status: "OCCUPIED",
                isVip: true,
                assignedWaiterId: "w-1",
                assignedWaiterName: "Sara",
                oldestReadyAt: new Date(Date.now() - 10 * 60_000).toISOString(),
                readyItems: [{ id: "ri-1", name: "Kitfo", quantity: 1 }],
            },
            {
                id: "tbl-2",
                displayName: "T-02",
                locationName: "Patio",
                status: "AVAILABLE",
                isVip: false,
                assignedWaiterId: "w-1",
                assignedWaiterName: "Sara",
                oldestReadyAt: null,
                readyItems: [],
            },
        ],
    };

    const mockRouter = {
        push: url => routes.push(["push", url]),
        replace: url => routes.push(["replace", url]),
    };

    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns => makeJsonTranslator(enWaiter[ns]),
        },
        "socket.io-client": {
            io: () => ({
                on: (event, fn) => {
                    socketHandlers[event] = fn;
                },
                disconnect: () => {},
            }),
        },
        "@/context/env": { SOCKET_BASE_URL: "https://restorch.com" },
        "@/context/services/authApi": {
            usePinLoginMutation: () => [
                arg => ({
                    unwrap: async () => {
                        pinLogins.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/floorKioskApi": {
            fetchFloorKioskBoard: async () => boardFixture,
            verifyFloorKioskTableAccess: async (_token, payload) => {
                verifiedPayloads.push(payload);
                if (payload.pin === "9999") {
                    throw new Error("Invalid PIN");
                }
                return { tableId: payload.tableId };
            },
        },
        "@/i18n/navigation": {
            useRouter: () => mockRouter,
        },
        "@/lib/apiError": {
            asApiError: err => ({ message: err?.message }),
        },
        "@/lib/toast": {
            toast: { success: noop, error: noop },
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/lib/kitchenSound": {
            getSharedAudioContext: () => null,
        },
        "@/hooks/useCalendarMode": {
            useCalendarMode: () => ({ calendarMode: "gregorian" }),
            formatCalendarDateTime: () => "2026-12-23 19:00",
        },
        "@/components/common/RestorchLogo": { RestorchLogo: noop },
        "@/components/theme/ThemeSwitcher": { ThemeToggleButton: noop },
        "@/components/theme/LocaleSwitcher": { LocaleSwitcher: noop },
    };

    const { default: FloorKioskPage } = loadModule(
        "app/[locale]/floor-kiosk/page.tsx",
        mocks,
    );

    const intervals = new Set();
    const timeouts = new Set();
    const origSetInterval = window.setInterval.bind(window);
    const origSetTimeout = window.setTimeout.bind(window);
    window.setInterval = (fn, ms, ...args) => {
        const id = origSetInterval(fn, ms, ...args);
        intervals.add(id);
        return id;
    };
    window.setTimeout = (fn, ms, ...args) => {
        const id = origSetTimeout(fn, ms, ...args);
        timeouts.add(id);
        return id;
    };

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    t.after(async () => {
        for (const id of intervals) window.clearInterval(id);
        for (const id of timeouts) window.clearTimeout(id);
        window.setInterval = origSetInterval;
        window.setTimeout = origSetTimeout;
        await act(async () => {
            root.unmount();
        });
        container.remove();
    });

    await act(async () => {
        root.render(h(FloorKioskPage));
        await new Promise(r => origSetTimeout(r, 15));
    });

    assert.ok(container.textContent.includes("Bole Main"));
    assert.ok(container.textContent.includes("Paired Waiter Board"));
    assert.ok(container.textContent.includes("Waiters (1)"));
    assert.ok(container.textContent.includes("Sara"));

    // Live socket item.ready banner
    await act(async () => {
        socketHandlers["ops.notify"]?.({
            type: "item.ready",
            body: "T-01 Kitfo ready!",
        });
    });
    assert.ok(container.textContent.includes("T-01 Kitfo ready!"));

    // Click waiter -> drills down into waiter's tables
    const saraCard = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Sara"),
    );
    await act(async () => {
        saraCard.click();
    });
    assert.ok(container.textContent.includes("All Waiters"));
    assert.ok(container.textContent.includes("T-01"));
    assert.ok(container.textContent.includes("T-02"));

    // Filter pill Available -> hides T-01, keeps T-02
    const availBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "Available",
    );
    await act(async () => {
        availBtn.click();
    });
    const tableMain = container.querySelector("main");
    assert.equal(tableMain.textContent.includes("T-01"), false);
    assert.ok(tableMain.textContent.includes("T-02"));

    // Click table T-02 -> opens Waiter PIN keypad -> enter 1234 -> verifies & navigates
    const tbl2Btn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("T-02"),
    );
    await act(async () => {
        tbl2Btn.click();
    });
    assert.ok(container.textContent.includes("Shift Waiter: Sara"));
    for (const digit of ["1", "2", "3", "4"]) {
        const keyBtn = Array.from(container.querySelectorAll("button")).find(
            b => b.textContent === digit,
        );
        await act(async () => {
            keyBtn.click();
            await Promise.resolve();
        });
    }
    assert.deepEqual(verifiedPayloads[0], { tableId: "tbl-2", pin: "1234" });
    assert.deepEqual(pinLogins[0], {
        pin: "1234",
        tenantSlug: "fanaye",
        remember: false,
    });
    assert.ok(routes.some(r => r[1] === "/waiter/tables/tbl-2"));

    // Close PIN modal and test Unpair flow
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Exit / Lock"))
            .click();
    });
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Unpair This Tablet"))
            .click();
    });
    assert.equal(localStorage.getItem("restorch_floor_kiosk_token"), null);
    assert.equal(localStorage.getItem("restorch_floor_kiosk_paired"), null);
    assert.deepEqual(routes[routes.length - 1], ["replace", "/sign-in"]);
});

test("FloorKiosk split modules stay compact (< 500 lines each)", () => {
    const pageLines = readFileSync(
        new URL("../src/app/[locale]/floor-kiosk/page.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(pageLines <= 15, `floor-kiosk/page.tsx too large: ${pageLines}`);

    const viewLines = readFileSync(
        new URL("../src/domains/floor/ui/FloorKioskView.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(viewLines <= 200, `FloorKioskView.tsx too large: ${viewLines}`);

    const dir = new URL("../src/domains/floor/ui/kiosk/", import.meta.url);
    const files = readdirSync(dir).filter(
        name => name.endsWith(".ts") || name.endsWith(".tsx"),
    );
    assert.equal(files.length, 5);
    for (const file of files) {
        const lines = readFileSync(new URL(file, dir), "utf8").split(
            /\r?\n/,
        ).length;
        assert.ok(lines <= 500, `${file} is ${lines} lines (> 500)`);
    }
});
