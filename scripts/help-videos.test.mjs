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

function loadTsModule(relFromRoot, mocks, cache = new Map()) {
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

function makeTranslations(namespace = "") {
    const t = (key, vars) => {
        const suffix = vars ? `:${JSON.stringify(vars)}` : "";
        return `${namespace ? `${namespace}.` : ""}${key}${suffix}`;
    };
    t.has = () => true;
    return t;
}

test("roleAllowsPath allows /help for all roles and navForRole adds Support -> Help Videos", () => {
    const navMocks = {
        "@/context/hooks": { useAppSelector: () => null },
        "@/domains/identity/domain/role": {
            isStationRole: r =>
                ["kitchen", "barista", "cakes", "soft_drinks", "chef"].includes(
                    r,
                ),
        },
        "@/domains/identity/domain/ability": {
            canDo: () => true,
            canDoAny: () => true,
            canDoExact: () => true,
        },
    };

    const { roleAllowsPath } = loadTsModule(
        "src/domains/identity/application/homePath.ts",
        navMocks,
    );
    const { navForRole } = loadTsModule(
        "src/domains/identity/application/nav.ts",
        navMocks,
    );

    for (const role of [
        "owner",
        "manager",
        "waiter",
        "cashier",
        "kitchen",
        "barista",
        "store_manager",
        "purchaser",
        "driver",
        "dispatcher",
        "receptionist",
        "fnb_manager",
        "supervisor",
    ]) {
        assert.equal(roleAllowsPath(role, "/help"), true);
        assert.equal(roleAllowsPath(role, "/super-admin/help-videos"), false);
        const sections = navForRole(role);
        assert.ok(
            sections.some(s => s.items.some(i => i.href === "/help")),
            `Expected /help nav entry for role ${role}`,
        );
    }

    assert.equal(
        roleAllowsPath("super_admin", "/super-admin/help-videos"),
        true,
    );
    const saSections = navForRole("super_admin");
    assert.ok(
        saSections.some(s =>
            s.items.some(i => i.href === "/super-admin/help-videos"),
        ),
    );
});

test("HelpVideosCenter renders embedded YouTube iframe and filters playlist", async t => {
    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
            useLocale: () => "en",
        },
        "@/components/common/RestorchLoader": { RestorchLoader: noop },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/context/services/helpVideosApi": {
            useListRoleHelpVideosQuery: () => ({
                isLoading: false,
                isError: false,
                refetch: () => {},
                data: {
                    roleCode: "WAITER",
                    isAdminView: false,
                    items: [
                        {
                            id: "v1",
                            youtubeUrl:
                                "https://www.youtube.com/watch?v=PT8nvBQWiBw",
                            youtubeVideoId: "PT8nvBQWiBw",
                            title: "How Waiters Order Food",
                            titleAm: null,
                            description: "Ordering flow",
                            descriptionAm: null,
                            category: "WAITER_FLOOR",
                            durationLabel: "4:46",
                            targetRoles: ["OWNER_ADMIN", "MANAGER", "WAITER"],
                            isActive: true,
                            sortOrder: 1,
                        },
                        {
                            id: "v2",
                            youtubeUrl:
                                "https://www.youtube.com/watch?v=krjgGnisjY0",
                            youtubeVideoId: "krjgGnisjY0",
                            title: "Bill Request from Waiter Side",
                            titleAm: null,
                            description: null,
                            descriptionAm: null,
                            category: "OVERVIEW_REPORTS",
                            durationLabel: "2:38",
                            targetRoles: ["WAITER"],
                            isActive: true,
                            sortOrder: 2,
                        },
                    ],
                },
            }),
        },
    };

    const { default: HelpVideosCenter } = loadTsModule(
        "src/domains/help/ui/HelpVideosCenter.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(HelpVideosCenter)));
    const iframe = el.querySelector("iframe");
    assert.ok(iframe);
    assert.equal(
        iframe.getAttribute("src"),
        "https://www.youtube-nocookie.com/embed/PT8nvBQWiBw?rel=0",
    );
    assert.ok(el.textContent.includes("How Waiters Order Food"));
    assert.ok(el.textContent.includes("Bill Request from Waiter Side"));
    assert.ok(el.querySelector("select"));
    assert.ok(!el.textContent.includes("helpVideos.visibleToLabel"));
});

test("SuperAdminHelpVideosBoard allows role filtering, active toggle, and opening Add modal", async t => {
    const updates = [];
    const mocks = {
        "next-intl": {
            useTranslations: ns => makeTranslations(ns),
            useLocale: () => "en",
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/ui/button": {
            Button: ({ children, ...props }) => h("button", props, children),
        },
        "@/lib/apiError": {
            asApiError: e => ({ data: { message: e?.message } }),
        },
        "@/lib/toast": { toast: { success: () => {}, error: () => {} } },
        "@/lib/utils": { cn: (...xs) => xs.filter(Boolean).join(" ") },
        "@/context/services/helpVideosApi": {
            useListSuperAdminHelpVideosQuery: () => ({
                isLoading: false,
                isError: false,
                refetch: () => {},
                data: {
                    items: [
                        {
                            id: "v1",
                            youtubeUrl:
                                "https://www.youtube.com/watch?v=PT8nvBQWiBw",
                            youtubeVideoId: "PT8nvBQWiBw",
                            title: "How Waiters Order Food",
                            titleAm: null,
                            description: null,
                            descriptionAm: null,
                            category: "WAITER_FLOOR",
                            durationLabel: "4:46",
                            targetRoles: ["OWNER_ADMIN", "MANAGER", "WAITER"],
                            isActive: true,
                            sortOrder: 1,
                        },
                    ],
                },
            }),
            useCreateHelpVideoMutation: () => [
                () => ({ unwrap: async () => ({}) }),
                { isLoading: false },
            ],
            useUpdateHelpVideoMutation: () => [
                args => ({
                    unwrap: async () => {
                        updates.push(args);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useDeleteHelpVideoMutation: () => [
                () => ({ unwrap: async () => ({ deleted: true }) }),
            ],
            useSeedDefaultHelpVideosMutation: () => [
                () => ({ unwrap: async () => ({ inserted: 0 }) }),
                { isLoading: false },
            ],
        },
    };

    const { default: SuperAdminHelpVideosBoard } = loadTsModule(
        "src/domains/help/ui/SuperAdminHelpVideosBoard.tsx",
        mocks,
    );
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });

    await act(() => root.render(h(SuperAdminHelpVideosBoard)));
    const toggleBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("helpVideos.superAdmin.statusActive"),
    );
    assert.ok(toggleBtn);
    await act(async () => {
        toggleBtn.click();
    });
    assert.equal(updates.length, 1);
    assert.equal(updates[0].id, "v1");
    assert.equal(updates[0].body.isActive, false);

    const addBtn = [...el.querySelectorAll("button")].find(b =>
        b.textContent.includes("helpVideos.superAdmin.addVideoBtn"),
    );
    await act(async () => {
        addBtn.click();
    });
    assert.ok(el.textContent.includes("helpVideos.superAdmin.addModalTitle"));
});
