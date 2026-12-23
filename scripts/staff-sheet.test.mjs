import assert from "node:assert/strict";
import { test, after } from "node:test";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { Window } from "happy-dom";
import ts from "typescript";

const window = new Window();
Object.assign(globalThis, {
    window,
    HTMLElement: window.HTMLElement,
    document: window.document,
    sessionStorage: window.sessionStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
    requestAnimationFrame: fn => fn(),
});
after(() => window.close());
const require = createRequire(import.meta.url);
const { createRoot } = require("react-dom/client");
const { act, createElement: h } = require("react");
const rhf = require("react-hook-form");
const noop = () => null;
const source = new URL("../src/", import.meta.url);
const code = new Map();
function load(file, mocks, cache = new Map()) {
    const path = [".ts", ".tsx", "/index.ts"]
        .map(ext => new URL(file.href + ext))
        .find(existsSync);
    assert.ok(path, "Missing module " + file);
    if (cache.has(path.href)) return cache.get(path.href);
    if (!code.has(path.href))
        code.set(
            path.href,
            ts.transpileModule(readFileSync(path, "utf8"), {
                fileName: path.pathname,
                compilerOptions: {
                    jsx: ts.JsxEmit.ReactJSX,
                    module: ts.ModuleKind.CommonJS,
                    target: ts.ScriptTarget.ES2022,
                    esModuleInterop: true,
                },
            }).outputText,
        );
    const exports = {};
    cache.set(path.href, exports);
    function resolve(id) {
        if (id in mocks) return mocks[id];
        if (id.startsWith(".") || id.startsWith("@/"))
            return load(
                id.startsWith("@/")
                    ? new URL(id.slice(2), source)
                    : new URL(id, path),
                mocks,
                cache,
            );
        return require(id);
    }
    new Function("exports", "require", code.get(path.href))(exports, resolve);
    return exports;
}
const memberId = "a1111111-1111-4111-8111-111111111111";
const person = {
    id: memberId,
    name: "Sam",
    role: "cashier",
    email: "sam@example.org",
    active: true,
};
const shifts = ["am", "pm"].map((id, i) => ({
    id,
    name: id,
    startLocalTime: i ? "14:00" : "06:00",
    endLocalTime: i ? "22:00" : "14:00",
}));
const floor = {
    locations: [
        {
            id: "room",
            name: "Hall",
            tables: [
                { tableId: "free", displayName: "A" },
                {
                    tableId: "taken",
                    displayName: "B",
                    assignedWaiterMembershipId: "other",
                    assignedWaiterName: "Pat",
                },
            ],
        },
    ],
};
const branchKey = "fanaye.staffTargetBranchId";
async function mount(
    t,
    {
        edit = null,
        pending = false,
        session = {},
        role = "cashier",
        confirm = false,
        fail = "",
        locale = "en",
        stations = [],
        templates = shifts,
    } = {},
) {
    const state = {
        identity: {
            isAddEditOpen: true,
            editingStaff: edit,
            session: { roleCode: "OWNER_ADMIN", ...session },
        },
    };
    sessionStorage.clear();
    sessionStorage.setItem(branchKey, "branch");
    const events = [],
        errors = [],
        floorQueries = [];
    let data = { data: edit && !pending ? [edit] : [], shifts: templates };
    const mutation = name => () => [
        args => ({
            unwrap: async () => {
                events.push([name, args]);
                if (fail === name)
                    throw {
                        data: {
                            message: "Failed",
                            errors: { email: "In use" },
                        },
                    };
                return {
                    data: { id: memberId },
                    file: { id: "photo", path: "/photo.jpg" },
                };
            },
        }),
        { isLoading: false },
    ];
    const hooks = {
        useAdminStaffQuery: () => ({ data }),
        useAdminShiftFloorQuery: (args, options) => {
            floorQueries.push({ args, options });
            return { data: options.skip ? undefined : floor };
        },
        useCreateAdminStaffMutation: mutation("create"),
        useUpdateAdminStaffMutation: mutation("update"),
        useDeleteAdminStaffMutation: mutation("delete"),
        useCreateShiftDefinitionMutation: mutation("shift"),
        useSetWaiterTableCoverageMutation: mutation("coverage"),
    };
    const translate = (key, values) =>
        key === "stationRoleLabel" ? values.name : key;
    const forms = {};
    const mocks = {
        "react-hook-form": {
            ...rhf,
            useForm: opts => {
                const form = rhf.useForm(opts);
                forms[opts.defaultValues?.role ? "staff" : "shift"] = form;
                return form;
            },
        },
        "next-intl": {
            useTranslations: () => translate,
            useLocale: () => locale,
        },
        "@/context/hooks": {
            useAppSelector: pick => pick(state),
            useAppDispatch: () => event => events.push([event.type]),
        },
        "@/context/slices/identitySlice": {
            closeAddEditStaff: () => ({ type: "close" }),
        },
        "@/context/services/staffApi": hooks,
        "@/context/services/menuApi": {
            useUploadMenuImageMutation: mutation("upload"),
        },
        "@/context/services/stationsApi": {
            useGetStationsQuery: () => ({ data: stations }),
            useGetChefSettingsQuery: () => ({}),
        },
        "@/context/services/butcheryApi": {
            useGetButcherySettingsQuery: () => ({}),
        },
        "@/domains/catalog/application/menuImages": {
            filePublicUrl: path => path,
        },
        "@/components/ui/form": {
            Form: rhf.FormProvider,
            FormControl: "div",
            FormField: rhf.Controller,
            FormItem: "div",
            FormLabel: "label",
            FormMessage: noop,
        },
        "@/components/ui/button": {
            Button: ({ variant, size, ...props }) => h("button", props),
        },
        "@/components/ui/input": { Input: "input" },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/ui/ethiopian-phone-input": { EthiopianPhoneInput: noop },
        "@/components/custom/molecules/DualCalendarDateField": noop,
        "@/components/custom/molecules/ConfirmModal": {
            useConfirmModal: () => ({
                dialog: null,
                confirm: async () => {
                    events.push(["confirm"]);
                    return confirm;
                },
            }),
        },
        "@/domains/identity/ui/scheduling/DiningTableVisualCard": ({
            tableId,
            onToggle,
            selected,
        }) =>
            h(
                "button",
                { type: "button", onClick: onToggle, "aria-pressed": selected },
                tableId,
            ),
        "@/lib/toast": {
            toast: {
                success: noop,
                error: m => errors.push(m),
                fromUnknown: e => errors.push(e),
            },
        },
        "@/lib/utils": { cn: (...values) => values.filter(Boolean).join(" ") },
    };
    const Sheet = load(
        new URL("domains/identity/ui/staff-sheet", source),
        mocks,
    ).default;
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
        sessionStorage.clear();
    });
    const render = async () => act(async () => root.render(h(Sheet)));
    await render();
    const form = forms.staff;
    const set = async values =>
        act(async () => {
            for (const [key, value] of Object.entries(values))
                form.setValue(key, value, { shouldDirty: true });
        });
    if (!edit)
        await set({
            name: person.name,
            email: person.email,
            role,
            pin: "1234",
        });
    const click = async text => {
        const button = [...el.querySelectorAll("button")].find(
            b => b.textContent.trim() === text,
        );
        assert.ok(button, "Missing button " + text);
        await act(async () => button.click());
    };
    const submit = async () =>
        act(async () => {
            el.querySelector("#staff-form").dispatchEvent(
                new window.Event("submit", { bubbles: true, cancelable: true }),
            );
        });
    return {
        form,
        el,
        events,
        errors,
        click,
        submit,
        set,
        floorQueries,
        async refresh(rows) {
            data = { ...data, data: rows };
            await render();
        },
    };
}
test("create uses selected branch and first shift on all days", async t => {
    const m = await mount(t);
    await m.submit();
    assert.deepEqual(
        m.events.map(e => e[0]),
        ["create", "close"],
    );
    const payload = m.events[0][1];
    assert.equal(payload.branchId, "branch");
    assert.equal(payload.pin, "1234");
    assert.equal(payload.dayShifts.length, 7);
    assert.ok(payload.dayShifts.every(d => d.shiftDefinitionId === "am"));
    assert.equal(sessionStorage.getItem(branchKey), null);
});
test("editing without credentials preserves PIN and unsaved changes on refresh", async t => {
    const m = await mount(t, { edit: person });
    await m.set({ name: "Edited" });
    await m.refresh([{ ...person, hireDate: "2025-01-01" }]);
    assert.equal(m.form.getValues("name"), "Edited");
    await m.submit();
    assert.equal(m.events[0][0], "update");
    const { body, membershipId } = m.events[0][1];
    assert.equal(membershipId, memberId);
    assert.ok(!("pin" in body));
    assert.ok(!("password" in body));
});
test("manager promotion requires password and excludes PIN", async t => {
    const m = await mount(t, { edit: person });
    await m.set({ role: "manager" });
    await m.submit();
    assert.equal(m.events.length, 0);
    assert.ok(m.form.getFieldState("password").error);
    await m.set({ password: "TestOnly4Pass" });
    await m.submit();
    assert.equal(m.events[0][1].body.password, "TestOnly4Pass");
    assert.ok(!("pin" in m.events[0][1].body));
});
test("driver validates phone, trims vehicle details and omits target branch", async t => {
    const m = await mount(t, { role: "driver" });
    await m.submit();
    assert.equal(m.events.length, 0);
    await m.set({
        phone: "0912345678",
        licencePlate: " XY ",
        vehicleDesc: " Truck ",
    });
    await m.submit();
    const data = m.events[0][1];
    assert.equal(data.licencePlate, "XY");
    assert.equal(data.vehicleDesc, "Truck");
    assert.ok(!("branchId" in data));
});
test("active station maps to kitchen with station identity", async t => {
    const m = await mount(t, {
        role: "station:hot",
        stations: [
            { id: "hot", name: "Grill", code: "GRILL" },
            { id: "cold", name: "DisabledStation", enabled: false },
        ],
    });
    assert.doesNotMatch(m.el.textContent, /DisabledStation/);
    await m.submit();
    const data = m.events[0][1];
    assert.equal(data.role, "kitchen");
    assert.equal(data.stationCode, "GRILL");
    assert.equal(data.preparationStationId, "hot");
});
test("waiter ownership confirmation, selection and coverage writes", async t => {
    const m = await mount(t, { role: "waiter" });
    assert.equal(m.floorQueries.at(-1).options.pollingInterval, 15000);
    await m.click("taken");
    assert.equal(m.events[0][0], "confirm");
    await m.click("free");
    await m.submit();
    const changes = m.events.filter(e => e[0] === "coverage").map(e => e[1]);
    assert.equal(changes.length, 7);
    assert.deepEqual(
        changes.flatMap(x => x.tableIds),
        ["free"],
    );
    assert.ok(changes.every(c => c.membershipId === memberId));
});
test("roster mirrors table assignments across shift templates", async t => {
    const m = await mount(t, {
        role: "waiter",
        session: { waiterFloorMode: "ROSTER" },
    });
    await m.click("free");
    await m.submit();
    const changes = m.events.filter(e => e[0] === "coverage").map(e => e[1]);
    assert.deepEqual(
        changes
            .filter(c => c.tableIds.includes("free"))
            .map(c => c.shiftDefinitionId)
            .sort(),
        ["am", "pm"],
    );
});
test("delete requires explicit confirmation and uses membership ID", async t => {
    const m = await mount(t, { edit: person });
    await m.click("remove");
    assert.equal(m.events.length, 0);
    await m.click("deleteStaffButton");
    assert.deepEqual(m.events, [["delete", memberId], ["close"]]);
});
test("server validation keeps form open", async t => {
    const m = await mount(t, { fail: "create" });
    await m.submit();
    assert.deepEqual(
        m.events.map(e => e[0]),
        ["create"],
    );
    assert.ok(m.form.getFieldState("email").error);
});

test("late profile data cannot replace a dirty edit", async t => {
    const m = await mount(t, { edit: person, pending: true });
    await m.set({ name: "Edited" });
    await m.refresh([person]);
    assert.equal(m.form.getValues("name"), "Edited");
});
test("photo upload and removal update the form without saving the account", async t => {
    const m = await mount(t);
    const input = m.el.querySelector("input[type=file]");
    Object.defineProperty(input, "files", {
        value: [
            new window.File(["photo"], "avatar.jpg", { type: "image/jpeg" }),
        ],
    });
    await act(async () => {
        input.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    assert.equal(m.form.getValues("photoId"), "photo");
    await m.click("removePhoto");
    assert.ok(!m.form.getValues("photoId"));
    assert.deepEqual(
        m.events.map(e => e[0]),
        ["upload"],
    );
});
test("floor polling stops after leaving the waiter role", async t => {
    const m = await mount(t, { role: "waiter" });
    await m.set({ role: "cashier" });
    const { options } = m.floorQueries.at(-1);
    assert.equal(options.skip, true);
    assert.equal(options.pollingInterval, 0);
});
test("accepting a table takeover saves its assignment", async t => {
    const m = await mount(t, { role: "waiter", confirm: true });
    await m.click("taken");
    await m.submit();
    assert.deepEqual(
        m.events.filter(e => e[0] === "coverage").flatMap(e => e[1].tableIds),
        ["taken"],
    );
});
