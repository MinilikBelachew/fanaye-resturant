import assert from "node:assert/strict";
import { test } from "node:test";
import {
    load,
    controls,
    payments,
    act,
    h,
    createRoot,
    noop,
    window,
} from "./rooms-test-utils.mjs";

const folioFixture = {
    restaurantName: "Demo Hotel",
    branchName: "Main",
    stay: {
        id: "s1",
        hotelRoomId: "r1",
        roomNumber: "201",
        roomType: "DELUXE",
        guestName: "Kebede",
        guestPhone: "0911000000",
        adults: 2,
        kids: 0,
        status: "IN_HOUSE",
        stayMode: "OVERNIGHT",
        hourlyBilling: false,
        mealPlan: "NONE",
        ratePerNight: 1200,
        breakfastRatePerNight: 0,
        discountAmount: 0,
        nights: 2,
        hours: 0,
        checkInAt: "2026-12-20T14:00:00.000Z",
        plannedCheckInAt: "2026-12-20T14:00:00.000Z",
        plannedCheckOutAt: "2026-12-22T12:00:00.000Z",
        checkedOutAt: null,
        notes: "Quiet room",
        guestIdImageUrl: null,
        reservationCode: "RES-10",
    },
    totals: {
        roomChargesTotal: 2400,
        breakfastChargesTotal: 0,
        subtotal: 2400,
        discountTotal: 0,
        totalDue: 2400,
        amountPaid: 1000,
        balanceRemaining: 1400,
        paymentStatus: "PARTIAL",
    },
    charges: [],
    payments: [
        {
            id: "p1",
            paymentStage: "DEPOSIT",
            method: "CASH",
            amount: 1000,
            paidAt: "2026-12-20T14:05:00.000Z",
            collectedByName: "Cashier",
            voidedAt: null,
        },
    ],
    roomSessions: [
        {
            id: "rs1",
            status: "OPEN",
            waiterName: "Sara",
            items: [{ quantity: 2, itemName: "Tea" }],
        },
    ],
};

function makeMutation(calls, name) {
    return () => [
        args => ({
            unwrap: async () => {
                calls.push([name, args]);
                return {
                    data: { amountPosted: "180", roomNumber: "201" },
                };
            },
        }),
        { isLoading: false },
    ];
}

function setInputValue(input, value) {
    const propsKey = Object.keys(input).find(k =>
        k.startsWith("__reactProps"),
    );
    if (propsKey && typeof input[propsKey]?.onChange === "function") {
        input[propsKey].onChange({ target: { value } });
        return;
    }
    input.value = value;
    input.dispatchEvent(new window.Event("change", { bubbles: true }));
}

test("StayFolioSheet renders folio, collects payment, adds charge, posts food, and opens receipt/edit modals", async t => {
    const calls = [];
    const mocks = {
        ...controls,
        "@/context/services/roomsApi": {
            useStayFolioQuery: () => ({
                data: { data: folioFixture },
                isLoading: false,
                isFetching: false,
                refetch: noop,
            }),
            useHotelRoomsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "r1",
                            roomNumber: "201",
                            roomType: "DELUXE",
                            pricePerNight: 1200,
                            status: "OCCUPIED",
                        },
                    ],
                },
            }),
            useRecordStayPaymentMutation: makeMutation(calls, "pay"),
            useVoidStayPaymentMutation: makeMutation(calls, "voidPay"),
            useAddFolioChargeMutation: makeMutation(calls, "addCharge"),
            useVoidFolioChargeMutation: makeMutation(calls, "voidCharge"),
            useUpdateRoomStayMutation: makeMutation(calls, "updateStay"),
        },
        "@/context/services/billingApi": {
            usePostRoomSessionToFolioMutation: makeMutation(calls, "postFood"),
            useCloseRoomSessionMutation: makeMutation(calls, "closeFood"),
        },
        "@/domains/catalog/application/menuImages": { filePublicUrl: () => "" },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/lib/paymentBanks": { paymentBankLabel: x => x },
        "@/lib/toast": {
            toast: {
                success: noop,
                error: m => calls.push(["error", m]),
                fromUnknown: e => {
                    throw e;
                },
            },
        },
        "./RoomPaymentFields": {
            ...payments,
            RoomPaymentFields: ({ value }) =>
                h("span", { "data-amt": value.amount }),
            PaymentStatusBadge: noop,
            StayStatusBadge: noop,
        },
    };
    const { default: StayFolioSheet } = load("StayFolioSheet", mocks);
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });
    await act(() =>
        root.render(
            h(StayFolioSheet, {
                stayId: "s1",
                onClose: () => calls.push(["close"]),
                onRequestCheckOut: id => calls.push(["checkout", id]),
            }),
        ),
    );
    const btn = re =>
        [...el.querySelectorAll("button")].find(b =>
            re.test(b.textContent.trim()),
        );

    await act(async () => btn(/^Collect payment/).click());
    assert.equal(el.querySelector("[data-amt]")?.getAttribute("data-amt"), "1400");
    await act(async () => btn(/^Save payment$/).click());
    assert.equal(calls.at(-1)[0], "pay");
    assert.equal(calls.at(-1)[1].amount, 1400);

    await act(async () => btn(/^Add charge/).click());
    const inputs = el.querySelectorAll("form input");
    await act(async () => {
        setInputValue(inputs[0], "Laundry");
        setInputValue(inputs[2], "250");
    });
    await act(async () => {
        el.querySelector("form").dispatchEvent(
            new window.Event("submit", { bubbles: true, cancelable: true }),
        );
    });
    assert.equal(calls.at(-1)[0], "addCharge");
    assert.equal(calls.at(-1)[1].description, "Laundry");
    assert.equal(calls.at(-1)[1].unitAmount, 250);

    await act(async () => btn(/^Post to room folio$/).click());
    assert.deepEqual(calls.at(-1), ["postFood", "rs1"]);

    await act(async () => btn(/Receipt/).click());
    assert.ok(el.textContent.includes("Guest Folio Receipt"));
    await act(async () =>
        [...el.querySelectorAll('button[aria-label="Close"]')].at(-1).click(),
    );

    await act(async () => btn(/Edit/).click());
    assert.ok(el.textContent.includes("Edit / Extend Stay"));
    await act(async () => {
        el.querySelector("form").dispatchEvent(
            new window.Event("submit", { bubbles: true, cancelable: true }),
        );
    });
    assert.equal(calls.at(-1)[0], "updateStay");
});

test("ManagerRoomsBoard renders stats, opens Add room drawer, and toggles settings", async t => {
    const calls = [];
    let tableProps;
    const mocks = {
        ...controls,
        "@/context/services/roomsApi": {
            useRoomSettingsQuery: () => ({
                data: {
                    data: {
                        roomServiceEnabled: true,
                        breakfastEntitlementEnabled: false,
                        breakfastValidFromLocal: "06:30",
                        breakfastValidToLocal: "10:30",
                    },
                },
                isLoading: false,
            }),
            useHotelRoomsQuery: () => ({
                data: {
                    data: [
                        {
                            id: "r1",
                            roomNumber: "101",
                            roomType: "STANDARD",
                            floor: "1",
                            wing: null,
                            pricePerNight: 1500,
                            dayUseRate: 0,
                            hourlyRate: 0,
                            breakfastRatePerNight: 0,
                            maxGuests: 2,
                            notes: null,
                            status: "AVAILABLE",
                            sortOrder: 0,
                            defaultWaiterMembershipId: null,
                            defaultWaiterName: null,
                            stayId: null,
                            guestName: null,
                            mealPlan: null,
                            upcomingReservationsCount: 0,
                            nextReservation: null,
                        },
                    ],
                },
                isLoading: false,
            }),
            useRoomWaitersQuery: () => ({ data: { data: [] } }),
            useRoomCoveragesQuery: () => ({ data: { data: [] } }),
            useUpdateRoomSettingsMutation: makeMutation(calls, "settings"),
            useMarkRoomCleanMutation: makeMutation(calls, "clean"),
            useArchiveHotelRoomMutation: makeMutation(calls, "archive"),
            useUpsertRoomCoverageMutation: makeMutation(calls, "cov"),
            useDeleteRoomCoverageMutation: makeMutation(calls, "delCov"),
            useCreateHotelRoomMutation: makeMutation(calls, "createRoom"),
            useUpdateHotelRoomMutation: makeMutation(calls, "updateRoom"),
        },
        "@/components/common/RestorchSpinner": { RestorchSpinner: noop },
        "@/components/custom/organisms/DashboardFrame": ({ children }) =>
            children,
        "@/components/custom/organisms/PageHeader": noop,
        "@/components/custom/organisms/DataTable": props => {
            tableProps = props;
            return null;
        },
        "@/lib/toast": {
            toast: {
                success: noop,
                error: m => calls.push(["error", m]),
                fromUnknown: e => {
                    throw e;
                },
            },
        },
        "@/i18n/navigation": {
            Link: "a",
            usePathname: () => "/manager/rooms",
            useRouter: () => ({ push: noop }),
        },
        "./RoomPaymentFields": {
            ...payments,
            ROOM_TYPE_OPTIONS: [{ value: "STANDARD", label: "Standard" }],
            RoomStatusBadge: noop,
        },
    };
    const { default: ManagerRoomsBoard } = load("ManagerRoomsBoard", mocks);
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    t.after(async () => {
        await act(() => root.unmount());
        el.remove();
    });
    await act(() => root.render(h(ManagerRoomsBoard)));

    assert.equal(tableProps.data.length, 1);
    const btn = re =>
        [...el.querySelectorAll("button")].find(b =>
            re.test(b.textContent.trim()),
        );

    await act(async () => btn(/^Add room$/).click());
    const rn = el.querySelector("#rn-number");
    await act(async () => {
        setInputValue(rn, "204");
        setInputValue(el.querySelector("#rn-price"), "1800");
    });
    await act(async () => {
        el.querySelector("form").dispatchEvent(
            new window.Event("submit", { bubbles: true, cancelable: true }),
        );
    });
    assert.equal(calls.at(-1)[0], "createRoom");
    assert.equal(calls.at(-1)[1].roomNumber, "204");
    assert.equal(calls.at(-1)[1].pricePerNight, 1800);

    await act(async () => btn(/^Settings & Coverage$/).click());
    const toggle = el.querySelector('button[role="switch"]');
    await act(async () => toggle.click());
    assert.deepEqual(calls.at(-1), [
        "settings",
        { roomServiceEnabled: false },
    ]);
});
