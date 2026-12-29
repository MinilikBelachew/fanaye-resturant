import assert from "node:assert/strict";
import { test, after } from "node:test";
import { createRequire } from "node:module";
import { Window } from "happy-dom";
import { load, source } from "./identity-test-utils.mjs";
const window = new Window();
Object.assign(globalThis, {
    window,
    HTMLElement: window.HTMLElement,
    document: window.document,
    sessionStorage: window.sessionStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
});
after(() => window.close());
const require = createRequire(import.meta.url);
const { createRoot } = require("react-dom/client");
const { act, createElement: h } = require("react");
const noop = () => null;
const shifts = ["am", "pm"].map((id, i) => ({
    id,
    name: i ? "Night" : "Morning",
    startLocalTime: "07:00",
    endLocalTime: "15:00",
}));
const days = "Mon Tue Wed Thu Fri Sat Sun".split(" ");
const waiter = {
    id: "staff1",
    name: "Mimi",
    active: true,
    roleCode: "WAITER",
    roleLabel: "Waiter",
    phone: "0912345678",
    employeeCode: " E1 ",
    basePay: 1200,
    workingDays: days,
    shiftCoverages: [],
    dayShifts: days.map(dayCode => ({
        dayCode,
        shiftDefinitionId: "am",
        shiftName: "Morning",
        startLocalTime: "07:00",
        endLocalTime: "15:00",
    })),
};
const assignment = "scheduling/AssignTablesSheet";
const directory = "staff/StaffDirectory";
const detail = "staff/StaffDetailBoard";
const matrix = "scheduling/StaffScheduleMatrix";
async function mount(
    t,
    path,
    { roster = false, confirm = false, props = {}, failed = false } = {},
) {
    const events = [],
        queries = [],
        floors = [];
    const mutation = name => () => [
        args => ({
            unwrap: async () => {
                events.push([name, args]);
                if (failed) throw Error("failed");
            },
        }),
        { isLoading: false },
    ];
    const data = {
        data: [waiter],
        shifts,
        pagination: { totalPages: 3, total: 42 },
    };
    const floor = {
        locations: [
            {
                id: "hall",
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
    const balances = {
        data: [
            {
                leaveTypeId: "annual",
                name: "Annual",
                defaultDays: 7,
                entitlementDays: 7,
            },
        ],
    };
    const mocks = {
        "next/dynamic": () => noop,
        "next-intl": { useLocale: () => "en", useTranslations: () => k => k },
        "@/components/custom/organisms/DashboardFrame": "main",
        "@/components/custom/organisms/PageHeader": noop,
        "@/components/common/RestorchSpinner": noop,
        "@/components/ui/button": {
            Button: ({ variant, size, ...props }) => h("button", props),
        },
        "@/components/ui/input": { Input: "input" },
        "@/components/ui/badge": { Badge: "span" },
        "@/components/ui/select": new Proxy({}, { get: () => noop }),
        "@/components/ui/form": { Form: noop },
        "@/i18n/navigation": { Link: "a" },
        "@/lib/money": { formatEtb: String },
        "@/lib/utils": { cn: (...v) => v.filter(Boolean).join(" ") },
        "@/lib/toast": {
            toast: {
                success: noop,
                error: noop,
                fromUnknown: () => events.push(["error"]),
            },
        },
        "@/context/hooks": {
            useAppSelector: fn =>
                fn({
                    identity: {
                        session: {
                            waiterFloorMode: roster ? "ROSTER" : "SHIFT",
                        },
                    },
                }),
            useAppDispatch: () => e => events.push([e]),
        },
        "@/context/slices/identitySlice": {
            openAddStaff: () => "add",
            openEditStaff: m => m,
        },
        "@/context/services/branchesApi": {
            useListBranchesQuery: () => ({
                data: { data: [{ id: "b", name: "North" }] },
            }),
        },
        "@/context/services/staffApi": {
            useAdminStaffQuery: (arg, opts) => {
                queries.push([arg, opts]);
                return { data, refetch: noop };
            },
            useAdminStaffDetailQuery: () => ({
                data: { data: waiter },
                refetch: noop,
            }),
            useAdminShiftFloorQuery: (arg, opts) => {
                floors.push([arg, opts]);
                return { data: floor };
            },
            useUpdateAdminStaffMutation: mutation("update"),
            useResetAdminStaffPinMutation: mutation("pin"),
            useResetAdminStaffPasswordMutation: mutation("password"),
            useDeleteAdminStaffMutation: mutation("delete"),
            useCreateShiftDefinitionMutation: mutation("shift"),
        },
        "@/context/services/hrApi": {
            useListStaffLeaveBalancesQuery: () => ({ data: balances }),
            useSetStaffLeaveOverridesMutation: mutation("leave"),
        },
        "@/context/services/paymentBanksApi": {
            useListPaymentBankCatalogQuery: () => ({ data: { data: [] } }),
        },
        "@/context/services/payrollApi": {
            useListStaffPayHistoryQuery: () => ({ data: { data: [] } }),
        },
        "@/context/services/shiftsApi": {
            useShiftDefinitionsQuery: () => ({ data: { data: shifts } }),
        },
        "@/context/services/stationsApi": {
            useGetChefSettingsQuery: () => ({}),
        },
        "@/lib/ethiopian-calendar": {
            getSavedCalendarMode: () => "GREGORIAN",
            formatDayCellLabel: () => ({ dayTitle: "day", dateNum: "1" }),
            formatWeekHeaderRange: () => "Week",
            formatEthiopianLocalTime: () => ({
                formattedAm: "am",
                formattedEn: "en",
            }),
        },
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
        }) => h("button", { type: "button", onClick: onToggle }, tableId),
        "@/domains/identity/ui/scheduling/AssignTablesSheet": noop,
    };
    const Board = load(
        new URL("domains/identity/ui/" + path, source),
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
    const params = Promise.resolve({ membershipId: waiter.id });
    const options =
        path === detail
            ? { params }
            : path === assignment
              ? {
                    waiter,
                    waiterMembershipId: waiter.id,
                    waiterName: waiter.name,
                    shifts,
                    isOpen: true,
                    onClose: () => events.push(["close"]),
                }
              : {};
    await act(async () => root.render(h(Board, { ...options, ...props })));
    const button = label =>
        [...el.querySelectorAll("button")].find(b =>
            b.textContent.trim().startsWith(label),
        );
    const click = async label => {
        assert.ok(button(label), "Missing " + label);
        await act(async () => button(label).click());
    };
    return { el, button, click, events, queries, floors };
}
test("directory paginates and starts at page one after changing role", async t => {
    const m = await mount(t, directory);
    assert.match(m.el.textContent, /Mimi/);
    await m.click("next");
    assert.equal(m.queries.at(-1)[0].page, 2);
    await m.click("tabWaitersTables");
    assert.deepEqual(m.queries.at(-1)[0], {
        limit: 20,
        page: 1,
        roleGroup: "waiters",
        search: undefined,
    });
});
test("registration requires a specific branch in multi-branch mode", async t => {
    const m = await mount(t, directory, { props: { multiBranch: true } });
    assert.equal(m.button("registerStaff").disabled, true);
    await m.click("North");
    await m.click("registerStaff");
    assert.equal(sessionStorage.getItem("fanaye.staffTargetBranchId"), "b");
    assert.deepEqual(m.events, [["add"]]);
});
test("staff details save trimmed HR data and clear default leave overrides", async t => {
    const m = await mount(t, detail);
    await m.click("saveHr");
    assert.equal(m.events[0][1].body.employeeCode, "E1");
    assert.equal(m.events[0][1].body.basePay, 1200);
    assert.equal(m.events[1][1].overrides[0].entitlementDays, null);
});
test("schedule renders both layouts and returns to current week", async t => {
    const m = await mount(t, matrix);
    assert.match(m.el.querySelector("article").textContent, /Mimi/);
    assert.match(m.el.querySelector("tbody").textContent, /Mimi/);
    await m.click("nextWeek");
    await m.click("jumpToToday");
    assert.ok(!m.button("jumpToToday"));
});
test("closed assignment sheet skips floor query", async t => {
    const m = await mount(t, assignment, { props: { isOpen: false } });
    assert.equal(m.el.innerHTML, "");
    assert.equal(m.floors.at(-1)[1].skip, true);
});
for (const roster of [false, true])
    test(
        roster
            ? "roster copies tables across shifts"
            : "shift saves only selected day and respects declined takeover",
        async t => {
            const m = await mount(t, assignment, { roster });
            await m.click("taken");
            await m.click("free");
            await m.click(roster ? "saveDaysTables" : "saveForShift");
            assert.deepEqual(
                m.events.map(e => e[0]),
                ["confirm", "update", "close"],
            );
            const { body } = m.events[1][1];
            assert.equal(body.dayShifts.length, 7);
            assert.deepEqual(
                body.tableCoverages.flatMap(c => c.tableIds),
                roster ? ["free", "free"] : ["free"],
            );
        },
    );
test("failed assignment stays open", async t => {
    const m = await mount(t, assignment, { failed: true });
    await m.click("saveForShift");
    assert.deepEqual(
        m.events.map(e => e[0]),
        ["update", "error"],
    );
});

test("older working-day records reopen on the first shift and preserve day-specific tables", async t => {
    const member = {
        ...waiter,
        dayShifts: [],
        workingDays: ["monday", " WED "],
        shiftCoverages: [
            {
                shiftDefinitionId: "am",
                dayCode: "Monday",
                tables: [{ tableId: "monday-only" }],
            },
            { shiftDefinitionId: "am", tables: [{ tableId: "default" }] },
        ],
    };
    const m = await mount(t, assignment, { props: { waiter: member } });
    await m.click("saveForShift");
    const body = m.events[0][1].body;
    assert.deepEqual(body.dayShifts, [
        { dayCode: "Mon", shiftDefinitionId: "am" },
        { dayCode: "Wed", shiftDefinitionId: "am" },
    ]);
    assert.deepEqual(
        body.tableCoverages.find(c => c.dayCode === "Mon").tableIds,
        ["monday-only"],
    );
    assert.deepEqual(
        body.tableCoverages.find(c => c.dayCode === "Wed").tableIds,
        ["default"],
    );
});
test("reopening a roster recovers tables recorded on a secondary shift", async t => {
    const member = {
        ...waiter,
        dayShifts: [],
        workingDays: [],
        shiftCoverages: [
            {
                shiftDefinitionId: "pm",
                dayCode: "Fri",
                tables: [{ tableId: "backup" }],
            },
        ],
    };
    const m = await mount(t, assignment, {
        roster: true,
        props: { waiter: member },
    });
    await m.click("saveDaysTables");
    const body = m.events[0][1].body;
    assert.deepEqual(body.dayShifts, [
        { dayCode: "Fri", shiftDefinitionId: "am" },
    ]);
    assert.deepEqual(
        body.tableCoverages
            .filter(c => c.tableIds.includes("backup"))
            .map(c => c.shiftDefinitionId)
            .sort(),
        ["am", "pm"],
    );
});
test("the directory keeps its extended edit roles while other staff views use the existing fallback", () => {
    const { directoryEditStaff, toLegacyStaff } = load(
        new URL("domains/identity/ui/staff/staffMember", source),
        {},
    );
    for (const roleCode of ["FNB_MANAGER", "CHEF", "SUPERVISOR", "BUTCHER"]) {
        const member = { ...waiter, roleCode };
        assert.equal(directoryEditStaff(member).role, roleCode.toLowerCase());
        assert.equal(toLegacyStaff(member).role, "waiter");
    }
    assert.equal(
        toLegacyStaff({ ...waiter, roleCode: "STATION_OPERATOR" }).role,
        "kitchen",
    );
});
