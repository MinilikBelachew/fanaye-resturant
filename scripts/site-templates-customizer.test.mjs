import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/en/owner/website" });
Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    HTMLSelectElement: window.HTMLSelectElement,
    HTMLTextAreaElement: window.HTMLTextAreaElement,
    KeyboardEvent: window.KeyboardEvent,
    localStorage: window.localStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());

const { act, createElement: h } = require("react");
const { createRoot } = require("react-dom/client");
const noop = () => null;
const REPO_SRC = new URL("../src/", import.meta.url);

const MOTION_ONLY_PROPS = new Set([
    "initial",
    "animate",
    "exit",
    "whileHover",
    "whileTap",
    "whileInView",
    "viewport",
    "transition",
    "variants",
]);

function makeMotionMock() {
    const motion = new Proxy(
        {},
        {
            get(_target, tag) {
                const Tag = String(tag);
                return function MotionStub(props) {
                    const clean = {};
                    for (const [k, v] of Object.entries(props ?? {})) {
                        if (!MOTION_ONLY_PROPS.has(k)) clean[k] = v;
                    }
                    return h(Tag, clean, props?.children);
                };
            },
        },
    );
    return {
        motion,
        useScroll: () => ({ scrollYProgress: { on: () => () => {} } }),
        useTransform: (_mv, _input, output) => output?.[0] ?? 0,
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
            const matchedKey = `@/${rel}`;
            if (matchedKey in mocks) return mocks[matchedKey];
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
                    const asAlias = `@/${candidate.pathname
                        .split("/src/")[1]
                        .replace(/\.tsx?$/, "")}`;
                    if (asAlias in mocks) return mocks[asAlias];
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

const SAMPLE_MENU = [
    {
        id: "m-1",
        name: "Tibs Special",
        description: "Sizzling prime beef with berbere butter.",
        price: 680,
        categoryName: "Mains",
        imageUrl: null,
    },
    {
        id: "m-2",
        name: "Shiro Tegamino",
        description: "Slow-simmered chickpea stew.",
        price: 390,
        categoryName: "Fasting",
        imageUrl: null,
    },
    {
        id: "m-3",
        name: "Macchiato Gold",
        description: "Single-origin highland espresso.",
        price: 160,
        categoryName: "Coffee",
        imageUrl: null,
    },
    {
        id: "m-4",
        name: "Club Platter",
        description: "Toasted triple-decker with crispy fries.",
        price: 540,
        categoryName: "Grill",
        imageUrl: null,
    },
];

const SAMPLE_PROFILE = {
    tagline: "Fresh hospitality every single day.",
    story: "Born in Addis with local grain and bold fire.",
    phone: "+251 911 223 344",
    email: "hello@fanaye.et",
    address: "Bole Medhanialem",
    city: "Addis Ababa",
    hours: "Mon - Sun 08:00 - 22:00",
    instagram: "https://instagram.com/fanaye",
};

function makeNextIntlMock() {
    const enShared = JSON.parse(
        readFileSync(
            new URL("../src/locales/en/shared.json", import.meta.url),
            "utf8",
        ),
    );
    const enOps = JSON.parse(
        readFileSync(
            new URL("../src/locales/en/ops.json", import.meta.url),
            "utf8",
        ),
    );
    const messages = { ...enShared, ...enOps };
    return {
        useLocale: () => "en",
        useTranslations: ns => {
            const section = ns
                ? ns
                      .split(".")
                      .reduce(
                          (acc, part) =>
                              acc && typeof acc === "object"
                                  ? acc[part]
                                  : undefined,
                          messages,
                      ) ?? {}
                : messages;
            return (key, values) => {
                const raw = key
                    .split(".")
                    .reduce(
                        (acc, part) =>
                            acc && typeof acc === "object"
                                ? acc[part]
                                : undefined,
                        section,
                    );
                let out = typeof raw === "string" ? raw : key;
                if (values) {
                    for (const [k, val] of Object.entries(values)) {
                        out = out.replaceAll(`{${k}}`, String(val));
                    }
                }
                return out;
            };
        },
    };
}

function makeTemplateMocks() {
    return {
        "next-intl": makeNextIntlMock(),
        "framer-motion": makeMotionMock(),
        "@/context/services/feedbackApi": {
            useGetPublicApprovedFeedbackQuery: () => ({
                data: { reviews: [] },
            }),
            useSubmitWebsiteFeedbackMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
        },
        "@/domains/catalog/application/mapAdminMenu": {
            filePublicUrl: raw => raw || "",
        },
        "@/domains/site/templates/SiteMenuExplorer": {
            __esModule: true,
            default: ({ title, items }) =>
                h(
                    "div",
                    { "data-menu-explorer": title },
                    `${title} (${items.length})`,
                ),
        },
        "@/lib/apiError": { asApiError: e => e },
        "@/lib/money": { formatEtb: v => `ETB ${v}` },
    };
}

test("TemplateCustomizer switches tabs, viewport, preview mode, reset & actions", async t => {
    const saved = [];
    const published = [];
    let backCount = 0;

    const mocks = {
        "next-intl": makeNextIntlMock(),
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/ui/button": {
            Button: ({ children, ...p }) => h("button", p, children),
        },
        "@/components/ui/input": { Input: p => h("input", p) },
        "@/components/ui/label": {
            Label: ({ children, ...p }) => h("label", p, children),
        },
        "@/components/ui/textarea": { Textarea: p => h("textarea", p) },
        "@/domains/site/puck/ImageUploadField": {
            ImageUploadField: ({ label }) =>
                h("div", { "data-upload-field": label }, label),
        },
        "@/domains/site/templates/SiteTemplateRenderer": {
            __esModule: true,
            default: ({ templateId, config, profile }) =>
                h(
                    "div",
                    {
                        "data-preview-template": templateId,
                        "data-tagline": profile?.tagline ?? "",
                    },
                    config.heroHeadline,
                ),
        },
        "@/lib/publicSiteUrl": {
            buildPublicSiteHost: s => `${s}.restorch.com`,
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
    };

    const { getTemplate } = loadModule(
        "domains/site/templates/restaurantTemplates.ts",
        mocks,
    );
    const { default: TemplateCustomizer } = loadModule(
        "domains/site/ui/TemplateCustomizer.tsx",
        mocks,
    );

    const fastConfig = getTemplate("fast-casual").defaultConfig;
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
            h(TemplateCustomizer, {
                templateId: "fast-casual",
                slug: "fanaye",
                tenantName: "Fanaye",
                initialConfig: { ...fastConfig, heroHeadline: "Custom Bold" },
                initialProfile: SAMPLE_PROFILE,
                publicUrl: "https://fanaye.restorch.com",
                isPublished: false,
                menuItems: SAMPLE_MENU,
                onSave: payload => saved.push(payload),
                onPublish: payload => published.push(payload),
                onBack: () => {
                    backCount += 1;
                },
            }),
        );
    });

    assert.ok(container.textContent.includes("Draft"));
    assert.ok(
        container.querySelector('[data-preview-template="fast-casual"]'),
    );
    assert.ok(container.textContent.includes("Custom Bold"));

    // Switch to Restaurant Info tab and verify shared profile fields appear
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Restaurant Info"))
            .click();
    });
    assert.ok(container.textContent.includes("Restaurant Story"));

    // Switch back to This Website and reset defaults
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("This Website"))
            .click();
    });
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Reset defaults"))
            .click();
    });
    assert.equal(
        container.querySelector('[data-preview-template="fast-casual"]')
            .textContent,
        fastConfig.heroHeadline,
    );

    // Toggle viewport & full preview
    await act(async () => {
        container.querySelector('button[title="tablet"]').click();
    });
    assert.ok(container.textContent.includes("tablet"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Full Preview"))
            .click();
    });
    assert.ok(container.textContent.includes("Show Editor"));

    // Trigger Save, Publish, Back
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Save Draft"))
            .click();
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Publish"))
            .click();
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("5 Websites"))
            .click();
    });
    assert.equal(saved.length, 1);
    assert.equal(published.length, 1);
    assert.equal(backCount, 1);
});

test("FamilyKitchenSite opens dish modal and toggles full menu", async t => {
    const mocks = makeTemplateMocks();
    const { getTemplate } = loadModule(
        "domains/site/templates/restaurantTemplates.ts",
        mocks,
    );
    const { default: FamilyKitchenSite } = loadModule(
        "domains/site/templates/family-kitchen.tsx",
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
        root.render(
            h(FamilyKitchenSite, {
                slug: "fanaye",
                tenantName: "Fanaye Family",
                config: getTemplate("family-kitchen").defaultConfig,
                profile: SAMPLE_PROFILE,
                menuItems: SAMPLE_MENU,
            }),
        );
    });

    assert.ok(container.textContent.includes("Tibs Special"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("VIEW DETAILS"))
            .click();
    });
    assert.ok(container.textContent.includes("CLOSE DETAILS"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("CLOSE DETAILS"))
            .click();
    });
    assert.ok(!container.textContent.includes("CLOSE DETAILS"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("BROWSE ALL 4 DISHES"))
            .click();
    });
    assert.ok(container.querySelector('[data-menu-explorer="Full Kitchen Menu"]'));
});

test("CoffeeHouseSite renders signatures and toggles full menu", async t => {
    const mocks = makeTemplateMocks();
    const { getTemplate } = loadModule(
        "domains/site/templates/restaurantTemplates.ts",
        mocks,
    );
    const { default: CoffeeHouseSite } = loadModule(
        "domains/site/templates/coffee-house.tsx",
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
        root.render(
            h(CoffeeHouseSite, {
                slug: "fanaye",
                tenantName: "Fanaye Coffee",
                config: getTemplate("coffee-house").defaultConfig,
                profile: SAMPLE_PROFILE,
                menuItems: SAMPLE_MENU,
            }),
        );
    });

    assert.ok(container.textContent.includes("Macchiato Gold"));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("The full menu"))
            .click();
    });
    assert.ok(
        container.querySelector('[data-menu-explorer="Full Cafe & Bakery Menu"]'),
    );
});

test("FastCasualSite toggles full menu, review carousel, and FAQ accordion", async t => {
    const mocks = makeTemplateMocks();
    const { getTemplate } = loadModule(
        "domains/site/templates/restaurantTemplates.ts",
        mocks,
    );
    const { default: FastCasualSite } = loadModule(
        "domains/site/templates/fast-casual.tsx",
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
        root.render(
            h(FastCasualSite, {
                slug: "fanaye",
                tenantName: "Fanaye Grill",
                config: getTemplate("fast-casual").defaultConfig,
                profile: SAMPLE_PROFILE,
                menuItems: SAMPLE_MENU,
            }),
        );
    });

    assert.ok(container.textContent.includes("EXPLORE OUR POPULAR DISHES"));
    assert.ok(container.textContent.includes("James Carter"));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("See All 4 Dishes"))
            .click();
    });
    assert.ok(container.querySelector('[data-menu-explorer="Full Grill Menu"]'));

    await act(async () => {
        container.querySelector('button[aria-label="Next review"]').click();
    });
    assert.ok(container.textContent.includes("Miriam K."));

    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Do you offer dine-in"))
            .click();
    });
    assert.ok(container.textContent.includes("catering platters"));
});

test("Site customizer & templates stay compact (< 500 lines each)", () => {
    const folders = [
        new URL("../src/domains/site/ui/customizer/", import.meta.url),
        new URL("../src/domains/site/templates/family-kitchen/", import.meta.url),
        new URL("../src/domains/site/templates/coffee-house/", import.meta.url),
        new URL("../src/domains/site/templates/fast-casual/", import.meta.url),
    ];
    const files = [
        new URL("../src/domains/site/ui/TemplateCustomizer.tsx", import.meta.url),
        new URL("../src/domains/site/templates/family-kitchen.tsx", import.meta.url),
        new URL("../src/domains/site/templates/coffee-house.tsx", import.meta.url),
        new URL("../src/domains/site/templates/fast-casual.tsx", import.meta.url),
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
