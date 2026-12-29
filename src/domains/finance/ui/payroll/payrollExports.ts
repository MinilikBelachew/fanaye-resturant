import type { PayrollRunDetail } from "@/context/services/payrollApi";

export type PayrollExportLabels = {
    payslipTitle: string;
    signOffTitle: string;
    period: string;
    branch: string;
    allBranches: string;
    status: string;
    employee: string;
    role: string;
    payType: string;
    tin: string;
    bankAccount: string;
    payMethod: string;
    earnings: string;
    deductions: string;
    baseSalary: string;
    transportAllowance: string;
    mealAllowance: string;
    housingAllowance: string;
    bonusAmount: string;
    overtime: string;
    tips: string;
    grossPay: string;
    taxableIncome: string;
    incomeTax: string;
    employeePension: string;
    employerPension: string;
    absenceDeduction: string;
    advanceDeduction: string;
    shortageDeduction: string;
    otherDeductions: string;
    totalDeductions: string;
    netPay: string;
    employerCostNote: string;
    preparedBySign: string;
    employeeSign: string;
    signatureCol: string;
    taxAndPensionCol: string;
    adjustmentsCol: string;
    totalLabel: string;
    generatedAt: string;
};

/** Maps `financeExtra.payroll` translation keys to printable export labels. */
export function buildPayrollExportLabels(
    t: (key: string) => string,
): PayrollExportLabels {
    return {
        payslipTitle: t("exportPayslipTitle"),
        signOffTitle: t("exportSignOffTitle"),
        period: t("colPeriod"),
        branch: t("branchFilterLabel"),
        allBranches: t("allBranchesShort"),
        status: t("exportStatus"),
        employee: t("colPerson"),
        role: t("exportRole"),
        payType: t("colType"),
        tin: t("exportTin"),
        bankAccount: t("exportBankAccount"),
        payMethod: t("colMethod"),
        earnings: t("exportEarnings"),
        deductions: t("colDeduct"),
        baseSalary: t("colBase"),
        transportAllowance: t("transportAllowanceLabel"),
        mealAllowance: t("mealAllowanceLabel"),
        housingAllowance: t("housingAllowanceLabel"),
        bonusAmount: t("bonusAmountLabel"),
        overtime: t("colOt"),
        tips: t("colTip"),
        grossPay: t("previewGross"),
        taxableIncome: t("previewTaxable"),
        incomeTax: t("incomeTaxLabel"),
        employeePension: t("employeePensionLabel"),
        employerPension: t("employerPensionLabel"),
        absenceDeduction: t("absenceDeductionShort"),
        advanceDeduction: t("advanceDeductionShort"),
        shortageDeduction: t("shortageDeductionShort"),
        otherDeductions: t("otherDeductionsLabel"),
        totalDeductions: t("exportTotalDeductions"),
        netPay: t("colNet"),
        employerCostNote: t("exportEmployerCostNote"),
        preparedBySign: t("exportPreparedBySign"),
        employeeSign: t("exportEmployeeSign"),
        signatureCol: t("exportSignatureCol"),
        taxAndPensionCol: t("colTaxPension"),
        adjustmentsCol: t("exportAdjustmentsCol"),
        totalLabel: t("exportTotalLabel"),
        generatedAt: t("exportGeneratedAt"),
    };
}

export function formatExportMoney(
    amount: number,
    currencyCode = "ETB",
): string {
    const formatted = Number(amount || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return `${currencyCode} ${formatted}`;
}

export function slugifyExportName(raw: string): string {
    return (
        raw
            .toLowerCase()
            .replace(/[^a-z0-9]+/gi, "-")
            .replace(/^-+|-+$/g, "") || "payroll"
    );
}

/** Downloads a UTF-8 BOM CSV ready for Ethiopian banks / Telebirr bulk upload. */
export function downloadPayrollBankCsv(
    run: PayrollRunDetail,
    labels: {
        staffName: string;
        tin: string;
        bankName: string;
        accountNumber: string;
        payMethod: string;
        netAmount: string;
        period: string;
        reference: string;
    },
) {
    const headers = [
        labels.staffName,
        labels.tin,
        labels.bankName,
        labels.accountNumber,
        labels.payMethod,
        labels.netAmount,
        labels.period,
        labels.reference,
    ];
    const refLabel = run.label || `${run.periodStart} to ${run.periodEnd}`;
    const rows = run.lines
        .filter(line => line.net > 0)
        .map(line => [
            line.staffName,
            line.tinNumber || "",
            line.bankName || "",
            line.bankAccountNumber || "",
            line.payMethod || (line.bankAccountNumber ? "BANK" : "CASH"),
            Number(line.net).toFixed(2),
            `${run.periodStart}..${run.periodEnd}`,
            refLabel,
        ]);

    const escapeCsv = (val: string | number) => {
        const s = String(val ?? "");
        return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const csv =
        "\uFEFF" +
        [
            headers.map(escapeCsv).join(","),
            ...rows.map(r => r.map(escapeCsv).join(",")),
        ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-bank-${slugifyExportName(refLabel)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

/** Opens a real visible print window from rendered preview HTML (returns false if blocked). */
export function openPrintWindow(title: string, innerHtml: string): boolean {
    const win = window.open("", "_blank", "width=980,height=760");
    if (!win) return false;

    const safeTitle = title
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    background: #ffffff;
    color: #0f172a;
    font-family: "Noto Sans Ethiopic", "Nyala", "Segoe UI", system-ui, sans-serif;
  }
  .payroll-print-sheet {
    width: 100% !important;
    max-width: none !important;
    box-shadow: none !important;
    border-color: #cbd5e1 !important;
    page-break-after: always;
    break-after: page;
  }
  .payroll-print-sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; font-size: 11px; }
  th { background: #f8fafc; text-transform: uppercase; color: #475569; }
</style>
</head>
<body>${innerHtml}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
        win.print();
    }, 250);
    return true;
}
