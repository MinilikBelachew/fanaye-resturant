import { test } from "node:test";
import assert from "node:assert/strict";
import { pagedLookup } from "../src/context/services/pagedLookup.ts";

for (const key of ["pagination", "meta"]) {
    test("loads every option using " + key, async () => {
        const rows = Array.from({ length: 231 }, (_, index) => index);
        const result = await pagedLookup(({ params: { page, limit } }) => {
            assert.equal(limit, 100);
            return {
                data: {
                    data: rows.slice((page - 1) * limit, page * limit),
                    [key]: { page, limit, total: rows.length, totalPages: 3 },
                },
            };
        }, "/options");
        assert.deepEqual(result.data.data, rows);
    });
}

test("table requests keep page metadata and filters", async () => {
    const params = { page: 2, limit: 25, q: "tea" };
    const data = { data: [1], pagination: { ...params, totalPages: 5 } };
    const result = await pagedLookup(
        request => {
            assert.deepEqual(request.params, params);
            return { data };
        },
        "/menu",
        params,
    );
    assert.equal(result.data, data);
});

test("a failed second page does not expose a partial list", async () => {
    const error = { status: 503 };
    const result = await pagedLookup(
        ({ params }) =>
            params.page === 1
                ? { data: { data: [1], meta: { page: 1, totalPages: 2 } } }
                : { error },
        "/options",
    );
    assert.deepEqual(result, { error });
});
