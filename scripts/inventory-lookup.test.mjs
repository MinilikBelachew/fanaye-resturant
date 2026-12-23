import test from "node:test";
import assert from "node:assert/strict";
import { lookupRows } from "../src/domains/inventory/ui/board/lookupRows.ts";
test("previous selections survive search and page changes", () => {
    const first = { id: "first" },
        second = { id: "second" };
    assert.deepEqual(lookupRows([second], [first], true), [second, first]);
    assert.deepEqual(lookupRows([], [first], true), [first]);
});
test("new values override stale selections and different locations stay separate", () => {
    const selected = { id: "a", qty: 2 },
        fresh = { id: "a", qty: 5 };
    assert.deepEqual(lookupRows([fresh], [selected], true), [fresh]);
    assert.deepEqual(lookupRows([], [selected], false), []);
});
