import assert from "node:assert/strict";
import test from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { createApi } from "@reduxjs/toolkit/query";
import { pollingOptions } from "../src/domains/notifications/application/pollingPolicy.ts";

test("inventory slows down when connected and can pause in hidden tabs", () => {
    assert.equal(pollingOptions(true, "inventory").pollingInterval, 60000);
    assert.equal(pollingOptions(false, "inventory").pollingInterval, 30000);
    assert.equal(
        pollingOptions(true, "inventory").skipPollingIfUnfocused,
        true,
    );
});

test("live subscriptions share a timer, keep polling while hidden and refresh on reconnect", async t => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
    let calls = 0;
    const api = createApi({
        baseQuery: async () => ({ data: ++calls }),
        tagTypes: ["Bill"],
        endpoints: build => ({
            bills: build.query({
                query: () => "/bills",
                providesTags: ["Bill"],
            }),
        }),
    });
    const store = configureStore({
        reducer: { [api.reducerPath]: api.reducer },
        middleware: getDefault => getDefault().concat(api.middleware),
    });
    const dispatch = store.dispatch;
    t.after(() => dispatch(api.util.resetApiState()));
    const advance = async ms => {
        t.mock.timers.tick(ms);
        await Promise.all(dispatch(api.util.getRunningQueriesThunk()));
        t.mock.timers.tick(1);
    };
    dispatch(api.internalActions.onFocusLost());
    const subscribe = () =>
        dispatch(
            api.endpoints.bills.initiate(undefined, {
                subscriptionOptions: pollingOptions(true, "live"),
            }),
        );
    const first = subscribe(),
        second = subscribe();
    await Promise.all([first, second]);
    await advance(1);
    await advance(9900);
    assert.equal(calls, 1);
    await advance(100);
    assert.equal(calls, 2);
    for (const sub of [first, second])
        sub.updateSubscriptionOptions(pollingOptions(false, "live"));
    await advance(1);
    await advance(4900);
    assert.equal(calls, 2);
    await advance(100);
    assert.equal(calls, 3);
    for (const sub of [first, second])
        sub.updateSubscriptionOptions(pollingOptions(true, "live"));
    dispatch(api.util.invalidateTags(["Bill"]));
    await advance(1);
    assert.equal(calls, 4);
    dispatch(api.internalActions.onOnline());
    await advance(1);
    assert.equal(calls, 5);
    dispatch(api.internalActions.onFocus());
    await advance(1);
    assert.equal(calls, 6);
});
