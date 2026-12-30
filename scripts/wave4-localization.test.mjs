import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const SRC_ROOT = new URL("../src/", import.meta.url);
const sharedEn = JSON.parse(
    readFileSync(new URL("../src/locales/en/shared.json", import.meta.url), "utf8"),
);
const sharedAm = JSON.parse(
    readFileSync(new URL("../src/locales/am/shared.json", import.meta.url), "utf8"),
);
const opsAm = JSON.parse(
    readFileSync(new URL("../src/locales/am/ops.json", import.meta.url), "utf8"),
);

function loadTs(relPath, cache = new Map()) {
    const fileUrl = new URL(relPath, SRC_ROOT);
    if (cache.has(fileUrl.href)) return cache.get(fileUrl.href);
    const { outputText } = ts.transpileModule(readFileSync(fileUrl, "utf8"), {
        fileName: fileUrl.pathname,
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
        },
    });
    const exports = {};
    cache.set(fileUrl.href, exports);
    const resolve = id => {
        if (id.startsWith("@/")) {
            return loadTs(id.slice(2) + ".ts", cache);
        }
        throw new Error(`Unexpected import ${id} in ${relPath}`);
    };
    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

const sharedCache = new Map();
const { setI18nRuntime } = loadTs("lib/i18nRuntime.ts", sharedCache);
const { localizeApiError } = loadTs("lib/localizeApiError.ts", sharedCache);
const { orderError } = loadTs("domains/floor/ui/order-menu/basket.ts", sharedCache);
const { localizeOpsNotification } = loadTs(
    "domains/notifications/application/localizeOpsNotification.ts",
    sharedCache,
);

test("localizeApiError translates exact codes, static strings, dynamic templates, and validators into Amharic", () => {
    setI18nRuntime("am", { ...sharedAm, ...opsAm });

    const billConflict = localizeApiError({
        code: "BILL_RECONCILIATION_REQUIRED",
        message:
            "The bill and its supporting records disagree. Ask a manager to reconcile them.",
    });
    assert.ok(billConflict.includes("ሂሳቡና"));
    assert.ok(!billConflict.includes("BILL_RECONCILIATION_REQUIRED"));

    const shortage = localizeApiError({
        message: 'Not enough "Teff" at Back Store (have 2, need 5).',
    });
    assert.ok(shortage.includes("Teff"));
    assert.ok(shortage.includes("2"));
    assert.ok(shortage.includes("5"));
    assert.ok(shortage.includes("በቂ"));

    const zeroStockDish = localizeApiError({
        code: "INSUFFICIENT_INGREDIENT_STOCK",
        message:
            'Not enough "Butter" at Kitchen store for "Special Tibs" (have 0 kg, need 0.5 kg).',
    });
    assert.ok(zeroStockDish.includes("Butter"));
    assert.ok(zeroStockDish.includes("Kitchen store"));
    assert.ok(zeroStockDish.includes("Special Tibs"));
    assert.ok(zeroStockDish.includes("0 kg"));
    assert.ok(zeroStockDish.includes("0.5 kg"));
    assert.ok(zeroStockDish.includes("በቂ"));

    const zeroStockOrderErr = orderError({
        data: {
            code: "INSUFFICIENT_INGREDIENT_STOCK",
            message:
                'Not enough "Butter" at Kitchen store for "Special Tibs" (have 0 kg, need 0.5 kg).',
        },
    });
    assert.equal(zeroStockOrderErr, zeroStockDish);

    const zeroStockCodeOnly = localizeApiError({
        code: "INSUFFICIENT_INGREDIENT_STOCK",
    });
    assert.equal(
        zeroStockCodeOnly,
        sharedAm.apiErrors.codes.INSUFFICIENT_INGREDIENT_STOCK,
    );

    const bankDue = localizeApiError({
        message:
            "Verified 400 ETB for this scan, but waiter entered 500 ETB. Short by 100 ETB. Bill still has 100 ETB remaining.",
    });
    assert.ok(bankDue.includes("400"));
    assert.ok(bankDue.includes("100"));

    const validator = localizeApiError({
        message: ["email must be an email"],
    });
    assert.ok(validator.includes("ኢሜይል"));

    const fallback = localizeApiError({});
    assert.ok(fallback.includes("እንደገና"));

    // Reset runtime clean after test
    setI18nRuntime("en", sharedEn);
});

test("localizeOpsNotification translates notification titles, bodies, and type labels in Amharic", () => {
    setI18nRuntime("am", { ...sharedAm, ...opsAm });

    const note = localizeOpsNotification({
        type: "bill.ready",
        title: "Bill Ready · Table 4",
        body: "Bill #B-102 for 450.00 ETB is ready at the cashier.",
    });
    assert.equal(note.typeLabel, "ሂሳብ ዝግጁ ነው");
    assert.ok(note.title.includes("Table 4"));
    assert.ok(note.title.includes("ሂሳብ"));
    assert.ok(note.body?.includes("#B-102"));
    assert.ok(note.body?.includes("450.00"));

    const kitchenDelay = localizeOpsNotification({
        type: "item.delayed",
        title: "Preparation Delay · Table 9",
        body: "2× Kitfo is overdue (22m elapsed, target was 15m)",
    });
    assert.equal(kitchenDelay.typeLabel, "የዝግጅት መዘግየት");
    assert.ok(kitchenDelay.body?.includes("2× Kitfo"));
    assert.ok(kitchenDelay.body?.includes("22"));
    assert.ok(kitchenDelay.body?.includes("15"));

    setI18nRuntime("en", sharedEn);
});
