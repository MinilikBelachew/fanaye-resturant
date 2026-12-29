import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const SRC_ROOT = new URL("../src/", import.meta.url);
const requireFromRoot = createRequire(
    new URL("../package.json", import.meta.url),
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
        return requireFromRoot(id);
    };
    new Function("exports", "require", outputText)(exports, resolve);
    return exports;
}

const periodHelpers = loadTs("domains/finance/ui/payroll/payrollPeriod.ts");

test("ethBounds maps Ethiopian months across Gregorian month boundaries and Pagume leap years", () => {
    const tahsas2019 = periodHelpers.ethBounds(2019, 4, false);
    assert.equal(tahsas2019.label, "Tahsas 2019");
    assert.equal(tahsas2019.periodStart, "2026-12-10");
    assert.equal(tahsas2019.periodEnd, "2027-01-08");

    const pagume2019 = periodHelpers.ethBounds(2019, 13, true);
    assert.equal(pagume2019.label, "ጳጉሜ 2019");
    assert.equal(pagume2019.periodStart, "2027-09-06");
    assert.equal(pagume2019.periodEnd, "2027-09-11");
});

test("shiftEthPeriod wraps Pagume (13) to Meskerem (1) of next year and backward", () => {
    assert.deepEqual(periodHelpers.shiftEthPeriod(2019, 13, 1), {
        year: 2020,
        month: 1,
    });
    assert.deepEqual(periodHelpers.shiftEthPeriod(2019, 1, -1), {
        year: 2018,
        month: 13,
    });
});

test("computeEthiopianIncomeTaxClient implements Proclamation 1395/2025 progressive tax", () => {
    assert.equal(periodHelpers.computeEthiopianIncomeTaxClient(2000), 0);
    assert.equal(periodHelpers.computeEthiopianIncomeTaxClient(3500), 225);
    assert.equal(periodHelpers.computeEthiopianIncomeTaxClient(11400), 2070);
    assert.equal(periodHelpers.computeEthiopianIncomeTaxClient(18000), 4250);
});

test("previewLineTaxTotals enforces 600 ETB transport cap and 7%/11% pension in ETHIOPIAN_TAX mode", () => {
    const res = periodHelpers.previewLineTaxTotals({
        payrollMode: "ETHIOPIAN_TAX",
        pensionExempt: false,
        transportTaxExemptCap: 600,
        baseGross: 10000,
        transportAllowance: 1000,
        mealAllowance: 500,
        housingAllowance: 0,
        bonusAmount: 0,
        otAmount: 500,
        tipAmount: 300,
        absenceDeduction: 0,
        advanceDeduction: 1000,
        shortageDeduction: 0,
        otherDeductions: 0,
    });
    assert.equal(res.gross, 12300);
    assert.equal(res.taxableIncome, 11400);
    assert.equal(res.incomeTax, 2070);
    assert.equal(res.employeePension, 700);
    assert.equal(res.employerPension, 1100);
    assert.equal(res.net, 8530);

    const simple = periodHelpers.previewLineTaxTotals({
        payrollMode: "SIMPLE_NET",
        baseGross: 10000,
        transportAllowance: 1000,
        mealAllowance: 0,
        housingAllowance: 0,
        bonusAmount: 0,
        otAmount: 0,
        tipAmount: 0,
        absenceDeduction: 0,
        advanceDeduction: 0,
        shortageDeduction: 0,
        otherDeductions: 0,
    });
    assert.equal(simple.incomeTax, 0);
    assert.equal(simple.employeePension, 0);
    assert.equal(simple.net, 11000);
});
