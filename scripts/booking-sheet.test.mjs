import assert from "node:assert/strict";
import { after, test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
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

// Compile only local TSX. Keep the real component, hooks and payment conversion,
// substituting the API boundary and unrelated design-system controls.
function load(name, mocks, extra = "") {
    const file = new URL(
        "../src/domains/rooms/ui/" + name + ".tsx",
        import.meta.url,
    );
    const { outputText } = ts.transpileModule(
        readFileSync(file, "utf8") + extra,
        {
            fileName: file.pathname,
            compilerOptions: {
                jsx: ts.JsxEmit.ReactJSX,
                module: ts.ModuleKind.CommonJS,
                target: ts.ScriptTarget.ES2022,
                esModuleInterop: true,
            },
        },
    );
    const exports = {};
    const resolve = id => {
        if (id in mocks) return mocks[id];
        if (
            id === "react" ||
            id === "react/jsx-runtime" ||
            id === "lucide-react"
        )
            return require(id);
        throw Error("Missing test dependency: " + id);
    };
    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

const noop = () => null;
const controls = {
    "@/components/ui/input": { Input: "input" },
    "@/components/ui/label": { Label: "label" },
    "@/lib/utils": { cn: () => "" },
    "@/lib/money": { formatEtb: String },
    "@/domains/payments/ui/BankTransferCapture": noop,
};
const payments = load("RoomPaymentFields", controls);

async function mount(t, mode = "checkin", overrides = {}) {
    const calls = [],
        errors = [],
        uploaded = [];
    const room = {
        id: "r1",
        roomNumber: "101",
        status: "AVAILABLE",
        availableForDates: true,
        pricePerNight: 800,
        dayUseRate: 450,
        hourlyRate: 100,
        ...overrides,
    };
    const mutation = kind => () => [
        input => ({
            unwrap: async () => {
                calls.push([kind, input]);
                return { data: { id: "stay" } };
            },
        }),
        { isLoading: false },
    ];
    const mocks = {
        ...controls,
        "@/context/services/roomsApi": {
            useCheckInStayMutation: mutation("checkin"),
            useCreateReservationMutation: mutation("reserve"),
            useRoomAvailabilityQuery: () => ({ data: { data: [room] } }),
        },
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: () => [
                file => ({
                    unwrap: async () => {
                        uploaded.push(file);
                        return { file: { path: "/guest.jpg" } };
                    },
                }),
                {},
            ],
        },
        "@/domains/catalog/application/menuImages": { filePublicUrl: () => "" },
        "@/lib/toast": {
            toast: {
                success: noop,
                error: m => errors.push(m),
                fromUnknown: e => {
                    throw e;
                },
            },
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/molecules/DualCalendarDateField": noop,
        "@/components/ui/select": {
            Select: noop,
            SelectContent: noop,
            SelectItem: noop,
            SelectTrigger: noop,
            SelectValue: noop,
        },
        "./RoomPaymentFields": { ...payments, RoomPaymentFields: noop },
        "@/components/custom/organisms/DashboardFrame": noop,
        "@/components/custom/organisms/PageHeader": noop,
        "@/components/custom/organisms/DataTable": noop,
        "@/i18n/navigation": {},
        "@/context/hooks": {},
        "@/lib/ethiopian-calendar": {},
        "./StayFolioSheet": noop,
    };
    const { BookingSheet } = load(
        "FrontDeskBoard",
        mocks,
        "\nexport { BookingSheet };",
    );
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    t.after(async () => {
        await act(() => root.unmount());
        container.remove();
    });
    await act(() =>
        root.render(
            h(BookingSheet, {
                mode,
                open: true,
                rooms: [room],
                preselectedRoomId: room.id,
                breakfastEnabled: true,
                onClose: () => calls.push(["close"]),
                onCreated: id => calls.push(["created", id]),
            }),
        ),
    );
    const get = selector => container.querySelector(selector);
    const click = async el => act(() => el.click());
    const submit = () => click(get('button[type="submit"]'));
    return { calls, errors, uploaded, get, click, submit, container };
}

test("overnight check-in uses guest defaults and closes before reporting the stay", async t => {
    const { calls, submit } = await mount(t);
    await submit();
    assert.deepEqual(
        calls.map(c => c[0]),
        ["checkin", "close", "created"],
    );
    assert.equal(calls[2][1], "stay");
    const data = calls[0][1];
    assert.equal(data.guestName, "Guest");
    assert.equal(data.hotelRoomId, "r1");
    assert.equal(data.ratePerNight, 800);
    assert.equal(data.plannedCheckInAt, undefined);
    assert.match(data.plannedCheckOutAt, /T12:00:00$/);
    assert.equal(data.initialPayment, undefined);
});

test("reservation collects a deposit for a room free on future dates", async t => {
    const { calls, submit, get, click } = await mount(t, "reserve", {
        status: "OCCUPIED",
    });
    await click(get('input[type="checkbox"]'));
    await submit();
    const [kind, data] = calls[0];
    assert.equal(kind, "reserve");
    assert.equal(data.guestName, "Reserved guest");
    assert.match(data.plannedCheckInAt, /T14:00:00$/);
    assert.match(data.plannedCheckOutAt, /T12:00:00$/);
    assert.equal(data.depositPayment.amount, 800);
    assert.equal(data.depositPayment.paymentStage, "DEPOSIT");
    assert.ok(!("initialPayment" in data));
});

test("unavailable rooms cannot be checked in", async t => {
    const { get, calls } = await mount(t, "checkin", { status: "OCCUPIED" });
    assert.equal(get("form"), null);
    assert.deepEqual(calls, []);
});

test("hourly stays use the hourly rate and same-day time window", async t => {
    const { calls, submit, container, click } = await mount(t, "reserve");
    await click(
        [...container.querySelectorAll("button")].find(
            b => b.textContent.trim() === "Hourly",
        ),
    );
    await submit();
    const data = calls[0][1];
    assert.equal(data.stayMode, "DAY_USE");
    assert.equal(data.hourlyBilling, true);
    assert.equal(data.ratePerNight, 100);
    assert.equal(data.mealPlan, "NONE");
    assert.match(data.plannedCheckInAt, /T10:00:00$/);
    assert.equal(
        data.plannedCheckOutAt,
        data.plannedCheckInAt.slice(0, 10) + "T16:00:00",
    );
});

test("a missing payment amount blocks submission", async t => {
    const { get, click, submit, calls, errors } = await mount(t, "checkin", {
        pricePerNight: 0,
    });
    await click(get('input[type="checkbox"]'));
    await submit();
    assert.deepEqual(calls, []);
    assert.match(errors[0], /payment amount/);
});

test("ID upload sends the original file and passes its path to check-in", async t => {
    const { get, submit, calls, uploaded } = await mount(t);
    const file = new window.File(["fixture"], "id.png", { type: "image/png" });
    const input = get('input[type="file"]');
    Object.defineProperty(input, "files", {
        value: [file],
        configurable: true,
    });
    await act(async () => {
        input.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    assert.equal(uploaded[0], file);
    await submit();
    assert.equal(calls[0][1].guestIdImageUrl, "/guest.jpg");
});
