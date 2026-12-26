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

const enButchery = JSON.parse(
    readFileSync(
        new URL("../src/locales/en/butchery.json", import.meta.url),
        "utf8",
    ),
);

function formatMsg(template, vars = {}) {
    return String(template).replace(/\{(\w+)\}/g, (_, k) =>
        vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
    );
}

function makeTranslations(ns = "") {
    if (ns === "butcheryExtra" && enButchery.butcheryExtra) {
        const table = enButchery.butcheryExtra;
        return (key, vars) =>
            key in table ? formatMsg(table[key], vars) : `${ns}.${key}`;
    }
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

function submitForm(form) {
    const propsKey = Object.keys(form).find(k => k.startsWith("__reactProps"));
    if (propsKey && typeof form[propsKey]?.onSubmit === "function") {
        form[propsKey].onSubmit({ preventDefault() {} });
        return;
    }
    form.dispatchEvent(
        new window.Event("submit", { bubbles: true, cancelable: true }),
    );
}

test("ButcheryPage & ButcheryBoard handle table jobs, ticket printing, takeaway sales, approvals, kitchen orders, and cash tab", async t => {
    const calls = [];
    const toasts = [];
    let settings = {
        butcheryEnabled: true,
        canSell: true,
        isApproveOnly: false,
        butcherTicketsEnabled: true,
    };

    const origPrompt = window.prompt;
    window.prompt = () => "Out of stock";
    t.after(() => {
        window.prompt = origPrompt;
    });

    const mocks = {
        "next-intl": {
            useLocale: () => "en",
            useTranslations: ns => makeTranslations(ns),
        },
        "@/lib/utils": {
            cn: (...xs) => xs.filter(Boolean).join(" "),
        },
        "@/lib/money": {
            formatEtb: val => `ETB ${Number(val).toFixed(2)}`,
        },
        "@/lib/paymentBanks": {
            paymentBankLabel: bank => (bank ?? "CBE").toUpperCase(),
        },
        "@/lib/toast": {
            toast: {
                success: (a, b) => toasts.push(["success", a, b]),
                error: a => toasts.push(["error", a]),
                fromUnknown: (_e, fallback) => toasts.push(["error", fallback]),
            },
        },
        "@/domains/catalog/application/menuImages": {
            filePublicUrl: p => p || "",
            IMAGE_KEY_TO_URL: {},
            imageForDish: () => undefined,
        },
        "@/domains/notifications/application/useRealtimePollMs": {
            usePollingOptions: () => ({ pollingInterval: 5000 }),
        },
        "@/domains/butchery/ui/printButcherTicket": {
            formatMeatWaitLabel: () => "3m ago",
        },
        "@/domains/butchery/ui/ButcheryCashHandoverPanel": {
            ButcheryCashHandoverPanel: () =>
                h("div", { "data-cash-handover": "1" }),
        },
        "@/domains/butchery/ui/ButcherTicketPreview": {
            __esModule: true,
            default: ({ open, tickets, onClose, onPrinted }) =>
                open
                    ? h(
                          "div",
                          { "data-ticket-preview": tickets.length },
                          tickets.map(tk => tk.ticketNumber).join(","),
                          h(
                              "button",
                              {
                                  type: "button",
                                  onClick: () => {
                                      onPrinted(tickets.map(tk => tk.orderItemId));
                                      onClose();
                                  },
                              },
                              "Confirm Printed",
                          ),
                      )
                    : null,
        },
        "@/domains/payments/ui/BankTransferCapture": {
            __esModule: true,
            default: ({ onChange, value }) =>
                h("input", {
                    "data-transfer-ref": "1",
                    value: value.referenceNumber,
                    onChange: e =>
                        onChange({
                            ...value,
                            referenceNumber: e.target.value,
                        }),
                }),
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DashboardFrame": {
            __esModule: true,
            default: ({ children }) => h("div", { "data-frame": "1" }, children),
        },
        "@/components/ui/button": {
            Button: ({ children, variant: _v, size: _s, ...props }) =>
                h("button", { type: props.type ?? "button", ...props }, children),
        },
        "@/components/ui/input": {
            Input: props => h("input", props),
        },
        "@/context/hooks": {
            useAppSelector: () => ({ id: "me-1", role: "butcher" }),
        },
        "@/domains/ordering/application/selectors": {
            selectCurrentStaff: s => s,
        },
        "@/context/services/butcheryApi": {
            useGetButcherySettingsQuery: () => ({
                data: settings,
                isLoading: false,
            }),
            useListButcheryMenuItemsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "item-1",
                            name: "Prime Kitfo Cut",
                            price: 650,
                            categoryName: "Beef",
                        },
                        {
                            id: "item-2",
                            name: "Ribeye Cut",
                            price: 800,
                            categoryName: "Steaks",
                        },
                    ],
                },
            }),
            useListTableMeatJobsQuery: () => ({
                data: {
                    data: [
                        {
                            orderItemId: "job-1",
                            orderId: "ord-1",
                            itemName: "Special Tibs",
                            quantity: 2,
                            confirmedAt: "2026-12-23T15:00:00.000Z",
                            version: 1,
                            tableDisplayName: "T-05",
                            waiterName: "Sara",
                            stationName: "Butchery",
                            ticketNumber: null,
                            ticketIssuedAt: null,
                        },
                    ],
                },
                isLoading: false,
            }),
            useListTakeawayMeatSalesQuery: () => ({
                data: {
                    data: [
                        {
                            id: "sale-own",
                            saleNumber: "TW-01",
                            itemName: "Prime Kitfo Cut",
                            quantity: 1,
                            totalAmount: 650,
                            paymentMethod: "CASH",
                            status: "PENDING_APPROVAL",
                            createdByMembershipId: "me-1",
                            createdByName: "Me",
                        },
                        {
                            id: "sale-other",
                            saleNumber: "TW-02",
                            itemName: "Ribeye Cut",
                            quantity: 1,
                            totalAmount: 800,
                            paymentMethod: "TRANSFER",
                            transferChannel: "cbe",
                            status: "PENDING_APPROVAL",
                            createdByMembershipId: "other-2",
                            createdByName: "Dawit",
                        },
                    ],
                },
                isLoading: false,
            }),
            useListButcheryKitchenOrdersQuery: () => ({
                currentData: {
                    data: [
                        {
                            orderId: "ko-1",
                            confirmedAt: "2026-12-23T15:00:00.000Z",
                            createdByName: "Butcher",
                            tableSessionId: null,
                            tableDisplayName: null,
                            items: [
                                {
                                    orderItemId: "koi-1",
                                    itemName: "Prime Kitfo Cut",
                                    quantity: 1,
                                    unitPrice: 650,
                                    state: "QUEUED",
                                    stationName: "Butchery",
                                    ticketNumber: 42,
                                    ticketIssuedAt: "2026-12-23T15:01:00.000Z",
                                },
                            ],
                        },
                    ],
                    meta: { total: 1, page: 1, totalPages: 1 },
                },
                isFetching: false,
            }),
            useCreateTakeawayMeatSaleMutation: () => [
                args => ({
                    unwrap: async () => {
                        calls.push(["createTakeaway", args]);
                        return { data: { saleNumber: "TW-99" } };
                    },
                }),
                { isLoading: false },
            ],
            useApproveTakeawayMeatSaleMutation: () => [
                id => ({
                    unwrap: async () => {
                        calls.push(["approveSale", id]);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useRejectTakeawayMeatSaleMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(["rejectSale", arg]);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useCreateButcheryKitchenOrderMutation: () => [
                args => ({
                    unwrap: async () => {
                        calls.push(["createKitchen", args]);
                        return {
                            data: {
                                stationName: "Butchery",
                                itemName: "Ribeye Cut",
                                tickets: [
                                    {
                                        orderItemId: "koi-new",
                                        ticketNumber: 77,
                                        issuedAt: "2026-12-23T15:10:00.000Z",
                                    },
                                ],
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
            useMarkTableMeatReadyMutation: () => [
                id => ({
                    unwrap: async () => {
                        calls.push(["markReady", id]);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
            useIssueTableMeatTicketMutation: () => [
                id => ({
                    unwrap: async () => {
                        calls.push(["issueTicket", id]);
                        return {
                            data: {
                                ticketNumber: 12,
                                issuedAt: "2026-12-23T15:05:00.000Z",
                            },
                        };
                    },
                }),
                { isLoading: false },
            ],
            useMarkTableMeatTicketPrintedMutation: () => [
                id => {
                    calls.push(["markPrinted", id]);
                    return Promise.resolve();
                },
            ],
            useMarkTableMeatCantFulfillMutation: () => [
                arg => ({
                    unwrap: async () => {
                        calls.push(["cantFulfill", arg]);
                        return {};
                    },
                }),
                { isLoading: false },
            ],
        },
    };

    const { default: ButcheryPage } = loadModule(
        "app/[locale]/(app)/butchery/page.tsx",
        mocks,
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(h(ButcheryPage));
    });

    // Tables queue actions: Ticket -> preview -> Confirm Printed, Ready, Can't Fulfill
    assert.ok(container.textContent.includes("Special Tibs"));
    const issueBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("butchery.ticket"),
    );
    await act(async () => {
        issueBtn.click();
        await Promise.resolve();
    });
    assert.ok(container.querySelector('[data-ticket-preview="1"]'));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent === "Confirm Printed")
            .click();
    });
    assert.deepEqual(calls.slice(0, 2), [
        ["issueTicket", "job-1"],
        ["markPrinted", "job-1"],
    ]);

    const readyBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("butchery.meatReady"),
    );
    const cantBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("butchery.cantFulfill"),
    );
    await act(async () => {
        readyBtn.click();
        await Promise.resolve();
    });
    await act(async () => {
        cantBtn.click();
        await Promise.resolve();
    });
    assert.deepEqual(calls.slice(2, 4), [
        ["markReady", "job-1"],
        ["cantFulfill", { orderItemId: "job-1", reason: "Out of stock" }],
    ]);

    // Switch to Takeaway tab -> add item, choose TRANSFER + bank ref, submit, open history & approve other sale
    const takeawayTab = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("butchery.tabTakeaway"),
    );
    await act(async () => {
        takeawayTab.click();
    });
    const item1Btn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Prime Kitfo Cut"),
    );
    await act(async () => {
        item1Btn.click();
    });
    const transferBtn = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent === "butchery.payTransfer",
    );
    await act(async () => {
        transferBtn.click();
    });
    const refInput = container.querySelector('[data-transfer-ref="1"]');
    await act(async () => {
        setControlValue(refInput, "FT999");
    });
    await act(async () => {
        submitForm(container.querySelector("form"));
        await Promise.resolve();
    });
    const takeawayCall = calls.find(c => c[0] === "createTakeaway");
    assert.equal(takeawayCall[1].paymentMethod, "TRANSFER");
    assert.equal(takeawayCall[1].transferReference, "FT999");

    // Open Recent Takeaway collapsible -> own sale shows "Needs 2nd butcher", other sale shows Approve
    const recentBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("butchery.recentTakeaway"),
    );
    await act(async () => {
        recentBtn.click();
    });
    assert.ok(container.textContent.includes("Needs 2nd butcher"));
    await act(async () => {
        Array.from(container.querySelectorAll("button"))
            .find(b => b.textContent.includes("Approve"))
            .click();
        await Promise.resolve();
    });
    assert.deepEqual(calls[calls.length - 1], ["approveSale", "sale-other"]);

    // Switch to Kitchen Guest tab -> create order -> ticket preview opens (#77)
    const kitchenTab = Array.from(container.querySelectorAll("button")).find(
        b => b.textContent.includes("butchery.tabGuest"),
    );
    await act(async () => {
        kitchenTab.click();
    });
    const ribeyeBtn = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("Ribeye Cut"),
    );
    await act(async () => {
        ribeyeBtn.click();
    });
    await act(async () => {
        submitForm(container.querySelector("form"));
        await Promise.resolve();
    });
    assert.ok(container.querySelector('[data-ticket-preview="1"]'));
    assert.ok(container.textContent.includes("77"));

    // Cash tab renders handover panel
    const cashTab = Array.from(container.querySelectorAll("button")).find(b =>
        b.textContent.includes("butchery.tabCash"),
    );
    await act(async () => {
        cashTab.click();
    });
    assert.ok(container.querySelector('[data-cash-handover="1"]'));

    // Approve-only setting hides kitchen tab & renders approveOnlyBanner
    settings = {
        butcheryEnabled: true,
        canSell: false,
        isApproveOnly: true,
    };
    await act(async () => {
        root.render(h(ButcheryPage));
    });
    assert.ok(container.textContent.includes("butchery.approveOnlyBanner"));

    await act(async () => {
        root.unmount();
    });
    container.remove();
});

test("ButcheryBoard split modules stay compact (< 500 lines each)", () => {
    const pageLines = readFileSync(
        new URL("../src/app/[locale]/(app)/butchery/page.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(pageLines <= 15, `butchery/page.tsx too large: ${pageLines}`);

    const boardLines = readFileSync(
        new URL("../src/domains/butchery/ui/ButcheryBoard.tsx", import.meta.url),
        "utf8",
    ).split(/\r?\n/).length;
    assert.ok(boardLines <= 200, `ButcheryBoard.tsx too large: ${boardLines}`);

    const dir = new URL("../src/domains/butchery/ui/board/", import.meta.url);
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
