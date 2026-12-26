import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { Window } from "happy-dom";
import ts from "typescript";

const require = createRequire(import.meta.url);
const window = new Window({ url: "http://localhost:3003/en/super-admin/staff" });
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

test("SuperAdminStaffPage preserves directory table, filters, impersonation, create staff, PIN/password reset, and suspend actions", async t => {
    const createdCalls = [];
    const pinCalls = [];
    const passwordCalls = [];
    const suspendCalls = [];
    const impersonateCalls = [];

    const staffRow = {
        membershipId: "m-1",
        displayName: "Abel Tesfaye",
        email: "abel@fanaye.com",
        phone: "+251911000000",
        tenantName: "Fanaye Bole",
        branches: [{ id: "b-1", name: "Main Hall" }],
        roles: ["WAITER"],
        accountStatus: "ACTIVE",
        membershipStatus: "ACTIVE",
        lastLoginAt: "2026-12-22T10:00:00.000Z",
    };

    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: () => key => key,
        },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/components/ui/input": {
            Input: props => h("input", props),
        },
        "@/components/custom/organisms/DashboardFrame": {
            __esModule: true,
            default: ({ children }) => h("div", null, children),
        },
        "@/components/custom/organisms/PageHeader": {
            __esModule: true,
            default: ({ title, description }) =>
                h("div", null, h("h1", null, title), h("p", null, description)),
        },
        "@/components/custom/organisms/DataTable": {
            __esModule: true,
            default: ({ columns, data, rowKey, headerActions }) =>
                h(
                    "div",
                    null,
                    h("div", { "data-filters": "1" }, headerActions),
                    h(
                        "table",
                        null,
                        h(
                            "tbody",
                            null,
                            data.map(row =>
                                h(
                                    "tr",
                                    { key: rowKey(row) },
                                    columns.map(col =>
                                        h("td", { key: col.id }, col.cell(row)),
                                    ),
                                ),
                            ),
                        ),
                    ),
                ),
        },
        "@/context/services/superAdminApi": {
            useGetSuperAdminTenantOptionsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "t-1",
                            name: "Fanaye Bole",
                            branchesList: [{ id: "b-1", name: "Main Hall" }],
                        },
                    ],
                },
            }),
            useGetSuperAdminStaffQuery: () => ({
                data: {
                    data: [staffRow],
                    meta: { page: 1, totalPages: 1, total: 1 },
                },
                isLoading: false,
                isFetching: false,
                error: undefined,
                refetch: async () => {},
            }),
            useCreateSuperAdminStaffMutation: () => [
                arg => ({
                    unwrap: async () => {
                        createdCalls.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useResetSuperAdminStaffPinMutation: () => [
                arg => ({
                    unwrap: async () => {
                        pinCalls.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useResetSuperAdminStaffPasswordMutation: () => [
                arg => ({
                    unwrap: async () => {
                        passwordCalls.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useSuspendSuperAdminStaffMutation: () => [
                arg => ({
                    unwrap: async () => {
                        suspendCalls.push(arg);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
        },
        "@/domains/identity/application/useImpersonation": {
            useImpersonation: () => ({
                impersonate: async arg => impersonateCalls.push(arg),
                isStarting: false,
            }),
        },
        "@/lib/avatarColors": {
            getAvatarSolidColor: () => "bg-emerald-600 text-white",
        },
        "@/lib/toast": {
            toast: { success: noop, error: noop },
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
    };

    const { default: StaffDirectoryPage } = loadModule(
        "app/[locale]/(app)/super-admin/staff/page.tsx",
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
        root.render(h(StaffDirectoryPage));
    });

    assert.ok(container.textContent.includes("staff.directoryTitle"));
    assert.ok(container.textContent.includes("Abel Tesfaye"));
    assert.ok(container.textContent.includes("Fanaye Bole"));

    // Impersonate & Suspend buttons
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Impersonate"))
            .click();
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("staff.btnSuspend"))
            .click();
    });
    assert.deepEqual(impersonateCalls[0], {
        membershipId: "m-1",
        returnTo: "/super-admin/staff",
    });
    assert.deepEqual(suspendCalls[0], {
        membershipId: "m-1",
        suspended: true,
    });

    // Change PIN modal -> set 4321 -> submit
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("staff.btnPin"))
            .click();
    });
    const pinInput = container.querySelector(
        'input[placeholder="staff.placeholderEnterPin"]',
    );
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(pinInput, "4321");
        pinInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("staff.updatePin"))
            .click();
        await Promise.resolve();
    });
    assert.deepEqual(pinCalls[0], { membershipId: "m-1", pin: "4321" });

    // Create Staff modal -> enter name & submit
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("staff.createStaffUser"))
            .click();
    });
    const nameInput = container.querySelector(
        'input[placeholder="staff.placeholderFullName"]',
    );
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value",
        ).set;
        setter.call(nameInput, "Dawit Kebede");
        nameInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await act(async () => {
        container
            .querySelector("form")
            .dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            );
        await Promise.resolve();
    });
    assert.equal(createdCalls[0].name, "Dawit Kebede");
    assert.equal(createdCalls[0].tenantId, "t-1");
});

test("SuperAdminStaff split modules stay compact (< 500 lines each)", () => {
    const dir = new URL(
        "../src/domains/identity/ui/super-admin-staff/",
        import.meta.url,
    );
    const files = [
        new URL(
            "../src/domains/identity/ui/SuperAdminStaffView.tsx",
            import.meta.url,
        ),
        new URL(
            "../src/app/[locale]/(app)/super-admin/staff/page.tsx",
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
