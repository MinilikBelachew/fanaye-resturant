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
    return (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${ns ? `${ns}.` : ""}${key}${suffix}`;
    };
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

test("ManagerPrintMenuPage & OwnerPrintMenuPage preserve branding, QR modes, categories, dark swatches, zoom, save, and PDF export", async () => {
    const savedConfigs = [];
    const pdfExports = [];
    const toasts = [];
    let loadingState = false;

    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/lib/money": {
            formatEtb: val => `ETB ${Number(val).toFixed(2)}`,
        },
        "@/lib/publicSiteUrl": {
            buildPublicSiteUrl: (slug, opts) =>
                `https://restorch.com/r/${slug}${opts?.path ?? ""}`,
        },
        "@/lib/toast": {
            toast: {
                success: (msg, desc) => toasts.push(["success", msg, desc]),
                error: msg => toasts.push(["error", msg]),
            },
        },
        "@/lib/pdfExport": {
            exportElementToPdf: async (el, opts) => {
                pdfExports.push({ id: el?.id, opts });
            },
        },
        "@/domains/catalog/application/mapAdminMenu": {
            adminMenuItemToCatalog: item => ({
                ...item,
                image: item.imageUrl ?? null,
            }),
            filePublicUrl: p => (p ? `https://cdn.example.com/${p}` : null),
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/common/GoldenClocheLogo": { GoldenClocheLogo: noop },
        "@/components/common/QrCodeSvg": {
            QrCodeSvg: ({ value }) => h("div", { "data-qr": value }),
        },
        "@/components/custom/organisms/DashboardFrame": {
            __esModule: true,
            default: ({ children }) => h("div", { "data-frame": "1" }, children),
        },
        "@/components/custom/organisms/PageHeader": {
            __esModule: true,
            default: ({ title }) => h("h2", null, title),
        },
        "@/components/custom/molecules/Skeletons": {
            StudioSkeleton: () => h("div", { "data-skeleton": "studio" }),
        },
        "@/components/ui/button": {
            Button: ({ children, variant: _v, size: _s, ...props }) =>
                h("button", { type: "button", ...props }, children),
        },
        "@/components/ui/input": {
            Input: props => h("input", props),
        },
        "@/components/ui/label": {
            Label: ({ children, ...props }) => h("label", props, children),
        },
        "@/context/services/qrMenuApi": {
            useGetAdminQrMenuConfigQuery: () => ({
                data: { allowGuestOrders: true },
                isLoading: loadingState,
            }),
            useGetAdminTablesQrQuery: () => ({
                data: {
                    slug: "fanaye",
                    tables: [
                        {
                            id: "tbl-1",
                            displayName: "Table 1",
                            locationName: "Main Hall",
                        },
                        {
                            id: "tbl-2",
                            displayName: "Table 2",
                            locationName: "Terrace",
                        },
                    ],
                },
            }),
            useUpdateAdminQrMenuConfigMutation: () => [
                payload => ({
                    unwrap: async () => {
                        savedConfigs.push(payload);
                        return payload;
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/menuApi": {
            useAdminMenuItemsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "m-1",
                            name: "Special Kitfo",
                            categoryName: "Mains",
                            price: "750",
                            description: "Spiced beef",
                            badge: "SPICY",
                            imageUrl: null,
                        },
                        {
                            id: "m-2",
                            name: "Shiro Tegamino",
                            categoryName: "Fasting",
                            price: "380",
                            description: "Chickpea stew",
                            badge: "FASTING",
                            imageUrl: null,
                        },
                    ],
                },
                isLoading: loadingState,
            }),
            useUploadMenuImageMutation: () => [
                file => ({
                    unwrap: async () => ({
                        file: { path: `uploads/${file.name}` },
                    }),
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/siteApi": {
            useGetTenantSiteQuery: () => ({
                data: {
                    data: {
                        tenantName: "Fanaye Dining",
                        theme: { logoUrl: "https://cdn.example.com/logo.png" },
                    },
                },
            }),
        },
    };

    const { default: ManagerPrintMenuPage } = loadModule(
        "app/[locale]/(app)/manager/print-menu/page.tsx",
        mocks,
    );
    const { default: OwnerPrintMenuPage } = loadModule(
        "app/[locale]/(app)/owner/print-menu/page.tsx",
        mocks,
    );
    assert.equal(typeof OwnerPrintMenuPage, "function");

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(h(ManagerPrintMenuPage));
    });

    const canvas = container.querySelector("#print-menu-canvas");
    assert.ok(canvas, "expected #print-menu-canvas");
    assert.equal(canvas.querySelector("h1").textContent, "Fanaye Dining");
    assert.ok(canvas.textContent.includes("Special Kitfo"));
    assert.ok(canvas.textContent.includes("Shiro Tegamino"));
    assert.ok(canvas.textContent.includes("ETB 750.00"));
    assert.equal(
        canvas.querySelector("[data-qr]").getAttribute("data-qr"),
        "https://restorch.com/r/fanaye/t/tbl-1",
    );

    // Edit title input and switch QR mode to universal, then back to table_specific with tbl-2
    const titleInput = container.querySelector(
        'input[placeholder="printMenuStudio.menuTitlePlaceholder"]',
    );
    await act(async () => {
        setControlValue(titleInput, "Evening Tasting");
    });
    assert.equal(canvas.querySelector("h1").textContent, "Evening Tasting");

    const universalBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("printMenuStudio.oneUniversal"),
    );
    await act(async () => {
        universalBtn.click();
    });
    assert.equal(
        canvas.querySelector("[data-qr]").getAttribute("data-qr"),
        "https://restorch.com/r/fanaye",
    );

    const tableSpecificBtn = Array.from(
        container.querySelectorAll("button"),
    ).find(b => b.textContent.includes("printMenuStudio.tableSpecific"));
    await act(async () => {
        tableSpecificBtn.click();
    });
    const tableSelect = container.querySelector("select");
    await act(async () => {
        setControlValue(tableSelect, "tbl-2");
    });
    assert.equal(
        canvas.querySelector("[data-qr]").getAttribute("data-qr"),
        "https://restorch.com/r/fanaye/t/tbl-2",
    );

    // Switch dark solid swatch
    const darkSwatchBtn = Array.from(
        container.querySelectorAll("button"),
    ).find(b => b.textContent.includes("printMenuStudio.obsidianSlate"));
    await act(async () => {
        darkSwatchBtn.click();
    });
    assert.ok(canvas.className.includes("text-slate-100"));

    // Toggle category filter -> hides unselected category, then reset restores all
    const mainsCatBtn = Array.from(
        container.querySelectorAll("button"),
    ).find(b => b.textContent.includes("Mains"));
    await act(async () => {
        mainsCatBtn.click();
    });
    assert.ok(canvas.textContent.includes("Special Kitfo"));
    assert.equal(canvas.textContent.includes("Shiro Tegamino"), false);

    const resetBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.trim() === "printMenuStudio.reset",
    );
    await act(async () => {
        resetBtn.click();
    });
    assert.ok(canvas.textContent.includes("Shiro Tegamino"));

    // Zoom controls
    const zoomInBtn = container.querySelector(
        'button[title="printMenuStudio.zoomIn"]',
    );
    await act(async () => {
        zoomInBtn.click();
    });
    assert.ok(container.textContent.includes("110%"));

    // Save config + PDF export
    const saveBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("common.save"),
    );
    await act(async () => {
        saveBtn.click();
        await Promise.resolve();
    });
    assert.deepEqual(savedConfigs, [
        {
            allowGuestOrders: true,
            welcomeMessage: "Evening Tasting",
            subtitle: "printMenuStudio.defaultSubtitle",
        },
    ]);
    assert.equal(toasts[0]?.[0], "success");

    const exportBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("common.exportPdf"),
    );
    await act(async () => {
        exportBtn.click();
        await new Promise(r => setTimeout(r, 150));
    });
    assert.equal(pdfExports.length, 1);
    assert.equal(pdfExports[0].id, "print-menu-canvas");
    assert.equal(pdfExports[0].opts.filename, "fanaye-table-2-menu.pdf");
    assert.equal(pdfExports[0].opts.fitSinglePage, true);

    // Loading skeleton branch
    loadingState = true;
    await act(async () => {
        root.render(h(OwnerPrintMenuPage));
    });
    assert.ok(container.querySelector('[data-skeleton="studio"]'));

    await act(async () => {
        root.unmount();
    });
    container.remove();
});

test("PrintMenu split modules stay compact (< 500 lines each)", () => {
    const pageLines = readFileSync(
        new URL("../src/app/[locale]/(app)/manager/print-menu/page.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(pageLines <= 15, `print-menu/page.tsx too large: ${pageLines}`);

    const dir = new URL("../src/domains/catalog/ui/print-menu/", import.meta.url);
    const files = readdirSync(dir).filter(
        name => name.endsWith(".ts") || name.endsWith(".tsx"),
    );
    for (const file of files) {
        const lines = readFileSync(new URL(file, dir), "utf8").split(
            /\r?\n/,
        ).length;
        assert.ok(lines <= 500, `${file} is ${lines} lines (> 500)`);
    }
});
