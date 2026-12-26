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

function setControlValue(el, value) {
    const propsKey = Object.keys(el).find(k => k.startsWith("__reactProps"));
    if (propsKey && typeof el[propsKey]?.onChange === "function") {
        el[propsKey].onChange({ target: { value } });
        return;
    }
    el.value = value;
    el.dispatchEvent(new window.Event("change", { bubbles: true }));
}

test("GuestTableOrderingView preserves QR menu browsing, modifiers, cart/order, service bell, Wi-Fi, and feedback", async () => {
    const calls = [];
    const toasts = [];
    let isLoadingState = false;
    let errorState = null;

    const menuFixture = {
        tenant: { id: "t-1", name: "Fanaye Place", slug: "fanaye", currencyCode: "ETB" },
        table: {
            id: "tbl-5",
            displayName: "Table 5",
            displayNumber: "5",
            locationName: "Patio",
            status: "OCCUPIED",
        },
        config: {
            welcomeMessage: "Welcome to Fanaye",
            subtitle: "Freshly prepared",
            wifiSsid: "Fanaye_Guest",
            wifiRequiresPassword: true,
            allowGuestOrders: true,
            enabledDietaryTags: ["FASTING", "SPICY"],
        },
        categories: [
            { id: "c-1", name: "Mains", sortOrder: 1, itemsCount: 1 },
            { id: "c-2", name: "Drinks", sortOrder: 2, itemsCount: 1 },
        ],
        featuredItems: [
            {
                id: "m-1",
                name: "Special Kitfo",
                description: "Seasoned beef",
                price: "700",
                currencyCode: "ETB",
                badge: "SPICY",
                categoryId: "c-1",
                modifierGroups: [
                    {
                        id: "g-1",
                        name: "Heat",
                        required: true,
                        minSelections: 1,
                        maxSelections: 1,
                        options: [
                            { id: "o-mild", name: "Mild", priceDelta: "0", currencyCode: "ETB" },
                            { id: "o-hot", name: "Extra Hot", priceDelta: "50", currencyCode: "ETB" },
                        ],
                    },
                ],
            },
        ],
        items: [
            {
                id: "m-1",
                name: "Special Kitfo",
                description: "Seasoned beef",
                price: "700",
                currencyCode: "ETB",
                badge: "SPICY",
                categoryId: "c-1",
                modifierGroups: [
                    {
                        id: "g-1",
                        name: "Heat",
                        required: true,
                        minSelections: 1,
                        maxSelections: 1,
                        options: [
                            { id: "o-mild", name: "Mild", priceDelta: "0", currencyCode: "ETB" },
                            { id: "o-hot", name: "Extra Hot", priceDelta: "50", currencyCode: "ETB" },
                        ],
                    },
                ],
            },
            {
                id: "m-2",
                name: "Tej Honey Wine",
                description: "House brewed",
                price: "250",
                currencyCode: "ETB",
                badge: "FASTING",
                categoryId: "c-2",
                modifierGroups: [],
            },
        ],
        activeSession: {
            sessionId: "sess-1",
            status: "OPEN",
            openedAt: "2026-12-23T15:00:00.000Z",
            totalAmount: "700",
            items: [
                {
                    id: "oi-1",
                    name: "Special Kitfo",
                    quantity: 1,
                    state: "IN_PREPARATION",
                    price: "700",
                    createdAt: "2026-12-23T15:00:00.000Z",
                },
            ],
        },
    };

    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns => makeJsonTranslator(enWaiter[ns]),
        },
        "@/lib/apiError": {
            asApiError: err => ({ data: { message: err?.message } }),
        },
        "@/lib/money": {
            formatEtb: val => `ETB ${Number(val).toFixed(2)}`,
        },
        "@/lib/toast": {
            toast: {
                success: (a, b) => toasts.push(["success", a, b]),
                error: a => toasts.push(["error", a]),
            },
        },
        "@/domains/catalog/application/dietaryTags": {
            formatDietaryTagLabel: tag => tag,
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/ui/button": {
            Button: ({ children, variant: _v, size: _s, ...props }) =>
                h("button", { type: "button", ...props }, children),
        },
        "@/components/ui/input": { Input: props => h("input", props) },
        "@/context/services/feedbackApi": {
            useSubmitTableFeedbackMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(["feedback", arg]);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/qrMenuApi": {
            useGetPublicTableMenuQuery: arg => {
                calls.push(["menuQuery", arg]);
                return {
                    data: errorState ? undefined : menuFixture,
                    isLoading: isLoadingState,
                    error: errorState,
                    refetch: async () => {},
                };
            },
            useGetPublicTableSessionQuery: () => ({
                data: { activeSession: menuFixture.activeSession },
            }),
            useSubmitGuestOrderMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(["order", arg]);
                        return { estimatedWaitMinutes: 15 };
                    },
                }),
                { isLoading: false },
            ],
            useSubmitServiceRequestMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(["service", arg]);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: GuestTableOrderingView } = loadModule(
        "domains/ordering/ui/GuestTableOrderingView.tsx",
        mocks,
    );
    const { default: GuestTableOrderingPage } = loadModule(
        "app/[locale]/(root)/r/[slug]/t/[tableId]/page.tsx",
        {
            ...mocks,
            "@/domains/ordering/ui/GuestTableOrderingView": {
                __esModule: true,
                default: GuestTableOrderingView,
            },
        },
    );
    assert.equal(typeof GuestTableOrderingPage, "function");

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(
            h(GuestTableOrderingView, { slug: "fanaye", tableId: "tbl-5" }),
        );
    });

    assert.ok(container.textContent.includes("Welcome to Fanaye"));
    assert.ok(container.textContent.includes("Table 5 Active Order"));
    assert.ok(container.textContent.includes("Special Kitfo"));

    // Select item -> modifier modal opens with required group default (Mild), toggle Extra Hot (+50), set quantity 2, add to cart
    const dishTitle = Array.from(container.querySelectorAll("h3")).find(el =>
        el.textContent.includes("Special Kitfo"),
    );
    await act(async () => {
        dishTitle.closest("div.cursor-pointer").click();
    });
    const extraHotRow = Array.from(container.querySelectorAll("span")).find(
        el => el.textContent === "Extra Hot",
    );
    await act(async () => {
        extraHotRow.closest("div.cursor-pointer").click();
    });
    assert.ok(container.textContent.includes("ETB 750.00"));
    const addBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Add to Order"),
    );
    await act(async () => {
        addBtn.click();
    });

    // Review Order bar -> open cart drawer -> choose 4 diners -> submit order
    const reviewBar = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Review Order"),
    );
    await act(async () => {
        reviewBar.click();
    });
    const fourDinersBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "4",
    );
    await act(async () => {
        fourDinersBtn.click();
    });
    const sendBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Send Order to Kitchen"),
    );
    await act(async () => {
        sendBtn.click();
        await Promise.resolve();
    });
    const orderCall = calls.find(c => c[0] === "order");
    assert.equal(orderCall[1].slug, "fanaye");
    assert.equal(orderCall[1].tableId, "tbl-5");
    assert.equal(orderCall[1].body.customerCount, 4);
    assert.deepEqual(orderCall[1].body.items[0].modifiers, [
        { modifierOptionId: "o-hot" },
    ]);

    // Wi-Fi modal + Service Bell + Feedback modal
    const wifiBtn = container.querySelector('button[title="View Guest Wi-Fi"]');
    await act(async () => {
        wifiBtn.click();
    });
    assert.ok(container.textContent.includes("Fanaye_Guest"));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent === "Done")
            .click();
    });

    const serviceBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("Service"),
    );
    await act(async () => {
        serviceBtn.click();
    });
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Request Bill · Pay Telebirr"))
            .click();
        await Promise.resolve();
    });
    assert.deepEqual(calls.find(c => c[0] === "service")[1].body, {
        type: "REQUEST_BILL",
        paymentMethod: "TELEBIRR",
    });

    const feedbackBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("Leave Feedback"),
    );
    await act(async () => {
        feedbackBtn.click();
    });
    await act(async () => {
        container.querySelector('button[aria-label="5 star"]').click();
        setControlValue(container.querySelector("textarea"), "Great kitfo");
    });
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Submit Feedback"))
            .click();
        await Promise.resolve();
    });
    assert.equal(calls.find(c => c[0] === "feedback")[1].body.rating, 5);
    assert.ok(container.textContent.includes("Thank you!"));

    // Error state fallback
    errorState = new Error("missing");
    await act(async () => {
        root.render(
            h(GuestTableOrderingView, { slug: "fanaye", tableId: "tbl-5" }),
        );
    });
    assert.ok(container.textContent.includes("Table Not Found"));

    await act(async () => {
        root.unmount();
    });
    container.remove();
});

test("GuestTableOrdering split modules stay compact (< 500 lines each)", () => {
    const pageLines = readFileSync(
        new URL(
            "../src/app/[locale]/(root)/r/[slug]/t/[tableId]/page.tsx",
            import.meta.url,
        ),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(pageLines <= 20, `guest menu page.tsx too large: ${pageLines}`);

    const viewLines = readFileSync(
        new URL(
            "../src/domains/ordering/ui/GuestTableOrderingView.tsx",
            import.meta.url,
        ),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(
        viewLines <= 200,
        `GuestTableOrderingView.tsx too large: ${viewLines}`,
    );

    const dir = new URL(
        "../src/domains/ordering/ui/guest-menu/",
        import.meta.url,
    );
    const files = readdirSync(dir).filter(
        name => name.endsWith(".ts") || name.endsWith(".tsx"),
    );
    assert.equal(files.length, 6);
    for (const file of files) {
        const lines = readFileSync(new URL(file, dir), "utf8").split(
            /\r?\n/,
        ).length;
        assert.ok(lines <= 500, `${file} is ${lines} lines (> 500)`);
    }
});
