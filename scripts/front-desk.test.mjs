import { test } from "node:test";
import assert from "node:assert/strict";
import {
    load,
    controls,
    payments,
    act,
    h,
    createRoot,
    noop,
} from "./rooms-test-utils.mjs";

async function mount(
    t,
    { roleCode = "RECEPTIONIST", openSessionId = null } = {},
) {
    const calls = [],
        errors = [];
    let history, booking, folio;
    const stay = {
        id: "stay",
        guestName: "Maya",
        roomNumber: "12",
        checkInAt: "2026-09-19T10:00:00",
        plannedCheckInAt: "2026-09-19T10:00:00",
        plannedCheckOutAt: "2026-09-21T12:00:00",
        nights: 2,
        stayMode: "OVERNIGHT",
        ratePerNight: 100,
        balanceRemaining: 150,
        totalDue: 200,
        amountPaid: 50,
        openSessionId,
    };
    const reservation = {
        ...stay,
        id: "reservation",
        guestName: "Dean",
        roomNumber: "11",
    };
    const rooms = [
        {
            roomNumber: "12",
            status: "OCCUPIED",
            stayId: stay.id,
            guestName: stay.guestName,
        },
        { roomNumber: "11", status: "AVAILABLE", nextReservation: reservation },
        { roomNumber: "8", status: "CLEANING" },
        { roomNumber: "7", status: "OOO" },
        { roomNumber: "3", status: "AVAILABLE" },
    ].map(room => ({
        ...room,
        id: "room" + room.roomNumber,
        sortOrder: 0,
        roomType: "STANDARD",
    }));
    const action = name => () => [
        args => ({
            unwrap: async () => {
                calls.push([name, args]);
                return { data: {} };
            },
        }),
        {},
    ];
    const mocks = {
        ...controls,
        "@/context/services/roomsApi": {
            useHotelRoomsQuery: () => ({ data: { data: rooms } }),
            useRoomStaysQuery: ({ status }) => ({
                data: { data: status === "RESERVED" ? [reservation] : [stay] },
            }),
            useRoomSettingsQuery: () => ({}),
            useRoomSummaryQuery: () => ({}),
            useCheckInReservationMutation: action("arrive"),
            useCheckOutStayMutation: action("leave"),
            useCancelRoomStayMutation: action("cancel"),
            useMarkRoomCleanMutation: action("clean"),
            useRedeemBreakfastMutation: action("breakfast"),
        },
        "@/lib/toast": {
            toast: {
                success: noop,
                error: m => errors.push(m),
                fromUnknown: e => {
                    throw e;
                },
            },
        },
        "@/context/hooks": {
            useAppSelector: selector =>
                selector({
                    identity: {
                        session: { roleCode, calendarPreference: "GREGORIAN" },
                    },
                }),
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DashboardFrame": ({ children }) =>
            children,
        "@/components/custom/organisms/PageHeader": noop,
        "@/components/custom/organisms/DataTable": props => {
            history = props;
            return null;
        },
        "@/i18n/navigation": {
            Link: "a",
            usePathname: () =>
                roleCode === "RECEPTIONIST"
                    ? "/receptionist"
                    : "/manager/front-desk",
        },
        "@/lib/ethiopian-calendar": { getEthiopianDateDetails: () => ({}) },
        "./BookingSheet": props => {
            booking = props;
            return null;
        },
        "./StayFolioSheet": props => {
            folio = props;
            return null;
        },
        "./RoomPaymentFields": { ...payments, RoomPaymentFields: noop },
    };
    const { default: Board } = load("FrontDeskBoard", mocks);
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });
    await act(() => root.render(h(Board)));
    const button = re =>
        [...el.querySelectorAll("button")].find(b =>
            re.test(b.textContent.trim()),
        );
    const click = async re => {
        const b = button(re);
        assert.ok(b, "Missing button " + re);
        await act(async () => b.click());
    };
    return {
        calls,
        errors,
        el,
        click,
        button,
        get booking() {
            return booking;
        },
        get folio() {
            return folio;
        },
        get history() {
            return history;
        },
    };
}

test("room actions route to walk-in, folio, housekeeping or an out-of-order warning", async t => {
    const desk = await mount(t);
    await desk.click(/^3Standard/i);
    assert.equal(desk.booking.preselectedRoomId, "room3");
    assert.equal(desk.booking.mode, "checkin");
    await act(() => desk.booking.onClose());
    await desk.click(/^12Standard/i);
    assert.equal(desk.folio.stayId, "stay");
    await act(() => desk.folio.onClose());
    await desk.click(/^8Standard/i);
    assert.deepEqual(desk.calls, [["clean", "room8"]]);
    await desk.click(/^7Standard/i);
    assert.match(desk.errors[0], /out of order/);
});
test("reservation check-in collects exactly the outstanding balance when requested", async t => {
    const desk = await mount(t);
    await desk.click(/^11Standard/i);
    await act(() =>
        desk.el.querySelector('form input[type="checkbox"]').click(),
    );
    await desk.click(/^Confirm check in/);
    const [action, data] = desk.calls[0];
    assert.equal(action, "arrive");
    assert.equal(data.stayId, "reservation");
    assert.equal(data.body.initialPayment.amount, 150);
    assert.equal(data.body.initialPayment.paymentStage, "CHECK_IN");
});
test("receptionist checkout collects the balance and leaves the room for cleaning", async t => {
    const desk = await mount(t);
    await desk.click(/^In House/);
    await desk.click(/^Check out$/);
    assert.doesNotMatch(desk.el.textContent, /Manager override/);
    await desk.click(/^Complete check out/);
    const [action, data] = desk.calls[0];
    assert.equal(action, "leave");
    assert.equal(data.finalPayment.paymentStage, "CHECK_OUT");
    assert.equal(data.finalPayment.amount, 150);
    assert.equal(data.markCleanImmediately, false);
    assert.equal(data.allowUnpaidOverride, undefined);
});
test("manager can see the unpaid balance override", async t => {
    const desk = await mount(t, { roleCode: "MANAGER" });
    await desk.click(/^In House/);
    await desk.click(/^Check out$/);
    assert.match(desk.el.textContent, /Manager override/);
});
test("an open food session blocks checkout", async t => {
    const desk = await mount(t, { openSessionId: "meal" });
    await desk.click(/^In House/);
    await desk.click(/^Check out$/);
    assert.equal(desk.button(/^Complete check out/).disabled, true);
    assert.equal(desk.calls.length, 0);
});
test("room filter and history pagination persist across tabs, search resets the page", async t => {
    const desk = await mount(t);
    await desk.click(/^Available/);
    assert.equal(desk.button(/^12Standard/i), undefined);
    await desk.click(/^Reservations/);
    assert.match(desk.el.textContent, /Dean/);
    await desk.click(/^Cleaning/);
    await desk.click(/^Mark clean/);
    assert.deepEqual(desk.calls, [["clean", "room8"]]);
    await desk.click(/^History/);
    await act(() => desk.history.pagination.onPageChange(3));
    await desk.click(/^Rooms/);
    assert.equal(desk.button(/^12Standard/i), undefined);
    assert.ok(desk.button(/^3Standard/i));
    await desk.click(/^History/);
    assert.equal(desk.history.pagination.page, 3);
    await act(() => desk.history.onSearchChange("Maya"));
    assert.equal(desk.history.pagination.page, 1);
    assert.equal(desk.history.searchQuery, "Maya");
    await act(() => desk.history.onRowClick(desk.history.data[0]));
    assert.equal(desk.folio.stayId, "stay");
});
