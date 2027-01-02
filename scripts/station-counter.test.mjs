import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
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
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
const REPO_ROOT = new URL("../", import.meta.url);
const stationsEn = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/stations.json", import.meta.url),
        "utf8",
    ),
);

function loadTsModule(relPath, mocks, cache = new Map()) {
    const fileUrl =
        relPath instanceof URL ? relPath : new URL(relPath, REPO_ROOT);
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
            const rel = `src/${id.slice(2)}`;
            const base = new URL(rel, REPO_ROOT);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadTsModule(candidate, mocks, cache);
                }
            }
        }
        if (id.startsWith(".")) {
            const base = new URL(id, fileUrl);
            for (const ext of [".tsx", ".ts", ""]) {
                const candidate = ext ? new URL(base.href + ext) : base;
                if (existsSync(candidate) && statSync(candidate).isFile()) {
                    return loadTsModule(candidate, mocks, cache);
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

function makeTranslations() {
    const dict = stationsEn.stationCounter;
    return (key, vars) => {
        let out = typeof dict[key] === "string" ? dict[key] : key;
        if (vars) {
            for (const [k, v] of Object.entries(vars)) {
                out = out.replaceAll(`{${k}}`, String(v));
            }
        }
        return out;
    };
}

function render(element) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() => {
        root.render(element);
    });
    return {
        container,
        text: () => container.textContent ?? "",
        unmount: () => {
            act(() => root.unmount());
            container.remove();
        },
    };
}

function loadCounterOrder() {
    return loadTsModule(
        "src/domains/fulfillment/ui/station-counter/CounterOrder.tsx",
        {
            "@/components/ui/button": {
                Button: ({ children, ...props }) =>
                    h("button", props, children),
            },
            "@/components/ui/input": {
                Input: props => h("input", props),
            },
            "@/lib/money": {
                formatEtb: value => `ETB ${Number(value ?? 0).toFixed(2)}`,
            },
            "@/lib/utils": {
                cn: (...xs) => xs.filter(Boolean).join(" "),
            },
        },
    ).default;
}

test("CounterOrder displays existing open-chair items and lets staff request bill directly when cart is empty", () => {
    const CounterOrder = loadCounterOrder();
    const t = makeTranslations();
    const requested = [];
    const openOrder = {
        id: "oo-1",
        destinationName: "Chair 1",
        estimatedTotal: "240.00",
        version: 3,
        items: [
            {
                id: "it-1",
                itemName: "Macchiato",
                quantity: 3,
                lineTotal: "240.00",
                state: "SERVED",
                modifiers: [],
            },
        ],
    };

    const view = render(
        h(CounterOrder, {
            counter: {
                t,
                submitting: false,
                requestingBill: false,
                search: "",
                setSearch: () => {},
                selectedCategory: "ALL",
                setSelectedCategory: () => {},
                cart: [],
                selectedChair: 1,
                sendToPrepQueue: false,
                setSendToPrepQueue: () => {},
                selectedChairOrder: openOrder,
                clearChairSelection: () => {},
                categories: ["ALL"],
                filteredItems: [],
                cartTotal: 0,
                cartCount: 0,
                openModifierPicker: () => {},
                updateQty: () => {},
                handleSubmitOrder: () => {},
                handleRequestBill: (order, opts) => {
                    requested.push({ id: order.id, opts });
                },
            },
        }),
    );

    try {
        assert.match(view.text(), /Already on Chair 1/);
        assert.match(view.text(), /3× Macchiato/);
        assert.match(view.text(), /ETB 240\.00/);

        const billBtn = Array.from(
            view.container.querySelectorAll("button"),
        ).find(b => b.textContent?.includes("Request Bill · ETB 240.00"));
        assert.ok(billBtn, "Request Bill button should be shown & enabled");
        assert.equal(billBtn.disabled, false);

        act(() => {
            billBtn.click();
        });
        assert.deepEqual(requested, [
            { id: "oo-1", opts: { navigateToTabs: true } },
        ]);
    } finally {
        view.unmount();
    }
});

test("CounterOrder shows combined total on Place & Request Full Bill when adding new items onto an open chair", () => {
    const CounterOrder = loadCounterOrder();
    const t = makeTranslations();
    const openOrder = {
        id: "oo-1",
        destinationName: "Chair 1",
        estimatedTotal: "240.00",
        version: 3,
        items: [
            {
                id: "it-1",
                itemName: "Macchiato",
                quantity: 3,
                lineTotal: "240.00",
                state: "SERVED",
                modifiers: [],
            },
        ],
    };

    const view = render(
        h(CounterOrder, {
            counter: {
                t,
                submitting: false,
                requestingBill: false,
                search: "",
                setSearch: () => {},
                selectedCategory: "ALL",
                setSelectedCategory: () => {},
                cart: [
                    {
                        key: "k1",
                        menuItem: { id: "m2", name: "Negroni", price: "90.00" },
                        quantity: 1,
                        modifierOptionIds: [],
                        modifierLabels: [],
                        modifierDelta: 0,
                        specialInstruction: "",
                    },
                ],
                selectedChair: 1,
                sendToPrepQueue: false,
                setSendToPrepQueue: () => {},
                selectedChairOrder: openOrder,
                clearChairSelection: () => {},
                categories: ["ALL"],
                filteredItems: [],
                cartTotal: 90,
                cartCount: 1,
                openModifierPicker: () => {},
                updateQty: () => {},
                handleSubmitOrder: () => {},
                handleRequestBill: () => {},
            },
        }),
    );

    try {
        assert.match(view.text(), /Already on Chair 1/);
        assert.match(view.text(), /3× Macchiato/);
        assert.match(view.text(), /Total bill for chair \(all orders\)/);
        assert.match(view.text(), /ETB 330\.00/);
        assert.match(view.text(), /Place & Request Full Bill · ETB 330\.00/);
    } finally {
        view.unmount();
    }
});
