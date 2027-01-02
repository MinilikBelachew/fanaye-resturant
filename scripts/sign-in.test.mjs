import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/en/sign-in" });
Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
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
const enShared = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/shared.json", import.meta.url),
        "utf8",
    ),
);

function getByPath(obj, path) {
    return path
        .split(".")
        .reduce(
            (acc, part) =>
                acc && typeof acc === "object" ? acc[part] : undefined,
            obj,
        );
}

function makeTranslator(ns) {
    const base = ns ? getByPath(enShared, ns) : enShared;
    const format = (tmpl, values) =>
        typeof tmpl === "string" && values
            ? tmpl.replace(/\{(\w+)\}/g, (_, k) =>
                  String(values[k] ?? `{${k}}`),
              )
            : tmpl;
    const fn = (key, values) => {
        const val =
            base && typeof base === "object" ? getByPath(base, key) : undefined;
        return typeof val === "string" ? format(val, values) : key;
    };
    fn.has = key =>
        Boolean(
            base &&
                typeof base === "object" &&
                getByPath(base, key) !== undefined,
        );
    fn.rich = (key, values = {}) => {
        const val =
            base && typeof base === "object" ? getByPath(base, key) : undefined;
        if (typeof val !== "string") return key;
        const formatted = format(val, values);
        const parts = formatted.split(/(<strong>.*?<\/strong>)/g);
        return parts.map((part, idx) =>
            part.startsWith("<strong>") &&
            part.endsWith("</strong>") &&
            typeof values.strong === "function"
                ? h("span", { key: idx }, values.strong(part.slice(8, -9)))
                : part,
        );
    };
    return fn;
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

test("SignInPage preserves terminal pairing, PIN keypad/kiosk flow, multi-tenant disambiguation, credentials login, and first-time setup", async t => {
    localStorage.clear();
    const routes = [];
    const pinLogins = [];
    const credLogins = [];
    const setupCalls = [];
    const mockRouter = {
        push: url => routes.push(["push", url]),
        replace: url => routes.push(["replace", url]),
    };

    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: makeTranslator,
        },
        "@/context/hooks": {
            useAppDispatch: () => () => {},
            useAppSelector: () => null,
        },
        "@/context/services/authApi": {
            usePinLoginMutation: () => [
                arg => ({
                    unwrap: async () => {
                        pinLogins.push(arg);
                        if (arg.pin === "2222" && !arg.staffId) {
                            throw {
                                error: "MULTIPLE_TENANTS_FOUND",
                                matches: [
                                    {
                                        tenantId: "t-fanaye",
                                        tenantName: "Fanaye Bole",
                                        userId: "u-1",
                                        displayName: "Meron",
                                        role: "CASHIER",
                                    },
                                ],
                            };
                        }
                        if (arg.pin === "8888") {
                            throw { message: "Invalid PIN" };
                        }
                        return {
                            context: {
                                roleCode: "WAITER",
                                stationCode: null,
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
            useLoginMutation: () => [
                arg => ({
                    unwrap: async () => {
                        credLogins.push(arg);
                        return {
                            context: {
                                roleCode: "MANAGER",
                                stationCode: null,
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
            useVerifyTenantMutation: () => [
                arg => ({
                    unwrap: async () => {
                        if (!arg.identifier) throw new Error("not paired");
                        return {
                            tenant: {
                                id: "t-fanaye",
                                name: "Fanaye Restaurant",
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/syncApi": {
            DEFAULT_CLOUD_SYNC_URL: loadModule("context/services/syncApi.ts", {
                "./index": { api: { injectEndpoints: () => ({}) } },
                "@/domains/identity/domain/authContext": {},
            }).DEFAULT_CLOUD_SYNC_URL,
            useFirstTimeSetupMutation: () => [
                arg => ({
                    unwrap: async () => {
                        setupCalls.push(arg);
                        return {
                            context: {
                                roleCode: "MANAGER",
                                tenantId: "t-cloud",
                                branchName: "Cloud Branch",
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/context/services/floorKioskApi": {
            unlockFloorKiosk: async ({ pin }) => {
                if (pin !== "8888") throw new Error("not floor pin");
                return {
                    kioskToken: "kiosk-tok",
                    tenantId: "t-fanaye",
                    branchName: "Bole Floor",
                };
            },
        },
        "@/domains/identity/application/homePath": {
            homePathForRole: role => `/${role}`,
        },
        "@/domains/identity/application/mapAuthToStaff": {
            mapRoleCodeToRole: roleCode => roleCode.toLowerCase(),
        },
        "@/domains/identity/application/signOut": {
            performSignOut: async () => {},
        },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: () => null,
        },
        "@/components/common/RestorchLogo": { RestorchLogo: noop },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/theme/LocaleSwitcher": {
            __esModule: true,
            default: noop,
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/components/ui/input": {
            Input: props => h("input", props),
        },
        "@/components/ui/label": {
            Label: ({ children, ...props }) => h("label", props, children),
        },
        "@/components/ui/dialog": {
            Dialog: ({ open, children }) =>
                open ? h("div", { "data-dialog": "open" }, children) : null,
            DialogContent: ({ children, ...props }) =>
                h("div", props, children),
            DialogHeader: ({ children, ...props }) => h("div", props, children),
            DialogTitle: ({ children, ...props }) => h("h2", props, children),
            DialogDescription: ({ children, ...props }) =>
                h("p", props, children),
        },
        "@/i18n/navigation": {
            Link: ({ children, href }) => h("a", { href }, children),
            useRouter: () => mockRouter,
        },
        "@/lib/avatarColors": {
            getAvatarSolidColor: () => "bg-amber-600 text-white",
        },
        "@/lib/toast": {
            toast: { success: noop, error: noop, info: noop },
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
    };

    const { default: SignInPage } = loadModule(
        "app/[locale]/(auth)/sign-in/page.tsx",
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
        root.render(h(SignInPage));
        await Promise.resolve();
    });

    // Starts unpaired -> Pair Terminal form visible
    assert.ok(container.textContent.includes("Pair This Terminal"));
    const pairInput = container.querySelector(
        `input[placeholder="e.g. Mama's Kitchen"]`,
    );
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(pairInput, "fanaye");
        pairInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await act(async () => {
        container
            .querySelector("form")
            .dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            );
        await Promise.resolve();
    });
    assert.equal(localStorage.getItem("terminal_tenant_id"), "t-fanaye");
    assert.ok(container.textContent.includes("Fanaye Restaurant"));

    // Test multi-tenant PIN disambiguation modal via keypad (2222)
    for (let i = 0; i < 4; i++) {
        const btn2 = Array.from(container.querySelectorAll("button")).find(
            b => b.textContent === "2",
        );
        await act(async () => {
            btn2.click();
            await Promise.resolve();
        });
    }
    assert.ok(container.textContent.includes("Select Restaurant"));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Fanaye Bole"))
            .click();
        await Promise.resolve();
    });
    assert.ok(routes.some(r => r[1] === "/waiter"));

    // Test floor kiosk PIN unlock -> shows Keep paired dialog -> Yes, Pair This Device
    const btnClear = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "Clear",
    );
    await act(async () => {
        btnClear.click();
    });
    for (let i = 0; i < 4; i++) {
        const btn8 = Array.from(container.querySelectorAll("button")).find(
            b => b.textContent === "8",
        );
        await act(async () => {
            btn8.click();
            await Promise.resolve();
        });
    }
    assert.ok(
        container.textContent.includes(
            "Keep this tablet paired as the Waiter Board?",
        ),
    );
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Yes, Pair This Device"))
            .click();
    });
    assert.equal(localStorage.getItem("restorch_floor_kiosk_paired"), "1");
    assert.ok(routes.some(r => r[1] === "/floor-kiosk"));

    // Switch to Manager credentials tab & submit
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Manager & Admin"))
            .click();
    });
    const emailInput = container.querySelector(
        'input[autocomplete="username"]',
    );
    const pwdInput = container.querySelector(
        'input[autocomplete="current-password"]',
    );
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(emailInput, "mgr@fanaye.com");
        emailInput.dispatchEvent(new window.Event("input", { bubbles: true }));
        setter.call(pwdInput, "secret123");
        pwdInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await act(async () => {
        container
            .querySelector("form")
            .dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            );
        await Promise.resolve();
    });
    assert.equal(credLogins[0].identifier, "mgr@fanaye.com");
    assert.ok(routes.some(r => r[1] === "/manager"));

    // Open First-Time Setup modal -> verify Cloud URL is prefilled & editable
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("First time setup on this PC?"))
            .click();
    });
    const setupUrlInput = container.querySelector("#setupCloudUrl");
    const setupEmailInput = container.querySelector("#setupEmail");
    const setupPwdInput = container.querySelector("#setupPassword");
    assert.ok(setupUrlInput);
    assert.equal(setupUrlInput.value, "https://restorch.com");

    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(setupUrlInput, "https://custom.restorch.com");
        setupUrlInput.dispatchEvent(
            new window.Event("input", { bubbles: true }),
        );
        setter.call(setupEmailInput, "ops.admin@restorch.com");
        setupEmailInput.dispatchEvent(
            new window.Event("input", { bubbles: true }),
        );
        setter.call(setupPwdInput, "pass1234");
        setupPwdInput.dispatchEvent(
            new window.Event("input", { bubbles: true }),
        );
    });
    await act(async () => {
        setupUrlInput
            .closest("form")
            .dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            );
        await Promise.resolve();
    });
    assert.equal(setupCalls[0].cloudUrl, "https://custom.restorch.com");
    assert.equal(setupCalls[0].email, "ops.admin@restorch.com");
});

test("SignIn split modules stay compact (< 500 lines each)", () => {
    const dir = new URL("../src/domains/identity/ui/sign-in/", import.meta.url);
    const files = [
        new URL("../src/domains/identity/ui/SignInView.tsx", import.meta.url),
        new URL("../src/app/[locale]/(auth)/sign-in/page.tsx", import.meta.url),
        ...readdirSync(dir)
            .filter(f => f.endsWith(".ts") || f.endsWith(".tsx"))
            .map(f => new URL(f, dir)),
    ];
    for (const fileUrl of files) {
        const lines = readFileSync(fileUrl, "utf8").split(/\r?\n/).length;
        assert.ok(lines < 500, `${fileUrl.pathname} has ${lines} lines`);
    }
});
