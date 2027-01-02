import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const REPO_ROOT = new URL("../", import.meta.url);

function loadTimedPricing() {
    const fileUrl = new URL(
        "src/domains/catalog/domain/timedPricing.ts",
        REPO_ROOT,
    );
    const { outputText } = ts.transpileModule(readFileSync(fileUrl, "utf8"), {
        fileName: fileUrl.pathname,
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
        },
    });
    const exports = {};
    new Function("exports", "require", outputText)(exports, () => ({}));
    return exports;
}

const { normalizeMenuPriceRule, menuPriceRuleToForm, previewItemPrice } =
    loadTimedPricing();

test("normalizeMenuPriceRule keeps distinct per-item fixedPrice values for edit hydration", () => {
    const normalized = normalizeMenuPriceRule({
        id: "rule-1",
        name: "Happy Hour",
        status: "ACTIVE",
        scheduleKind: "RECURRING",
        daysOfWeek: [1, 2, 3, 4, 5],
        startLocalTime: "16:00",
        endLocalTime: "18:00",
        adjustmentKind: "FIXED_PRICE",
        adjustmentValue: "50.00",
        scopeKind: "ITEMS",
        priority: 0,
        isActiveNow: true,
        createdAt: "2027-01-01T00:00:00.000Z",
        updatedAt: "2027-01-01T00:00:00.000Z",
        targets: [
            { menuItemId: "beer", menuCategoryId: null, fixedPrice: "50.00" },
            { menuItemId: "wine", menuCategoryId: null, fixedPrice: 90 },
            { menuItemId: "water", menuCategoryId: null, fixedPrice: null },
            { menuItemId: "tea", menuCategoryId: null, fixedPrice: "   " },
        ],
    });

    assert.deepEqual(normalized.targets, [
        { menuItemId: "beer", menuCategoryId: null, fixedPrice: "50.00" },
        { menuItemId: "wine", menuCategoryId: null, fixedPrice: "90" },
        { menuItemId: "water", menuCategoryId: null, fixedPrice: null },
        { menuItemId: "tea", menuCategoryId: null, fixedPrice: null },
    ]);
    assert.equal(
        normalized.targets.some(t => t.fixedPrice != null),
        true,
    );

    const hydratedPrices = Object.fromEntries(
        normalized.targets.flatMap(target =>
            target.menuItemId
                ? [
                      [
                          target.menuItemId,
                          target.fixedPrice ?? normalized.adjustmentValue,
                      ],
                  ]
                : [],
        ),
    );
    assert.deepEqual(hydratedPrices, {
        beer: "50.00",
        wine: "90",
        water: "50.00",
        tea: "50.00",
    });

    const form = menuPriceRuleToForm(normalized);
    assert.deepEqual(form.menuItemIds, ["beer", "wine", "water", "tea"]);
});

test("previewItemPrice computes independent adjusted prices per item", () => {
    assert.equal(previewItemPrice("120.00", "FIXED_PRICE", "50.00"), "50.00");
    assert.equal(previewItemPrice("180.00", "FIXED_PRICE", "90"), "90.00");
    assert.equal(previewItemPrice("100.00", "PERCENT_OFF", "25"), "75.00");
    assert.equal(previewItemPrice("100.00", "AMOUNT_ON", "15"), "115.00");
});
