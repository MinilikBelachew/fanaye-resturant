"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FileDown, Printer, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { useAppDispatch } from "@/context/hooks";
import {
    payrollApi,
    type PayrollLine,
    type PayrollRunDetail,
    type PayrollRunSummary,
} from "@/context/services/payrollApi";
import {
    exportElementsToMultiPagePdf,
    exportElementToPdf,
} from "@/lib/pdfExport";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    buildPayrollExportLabels,
    formatExportMoney,
    openPrintWindow,
    slugifyExportName,
    type PayrollExportLabels,
} from "./payrollExports";

export type PayrollPdfModalRequest =
    | {
          kind: "month-report";
          filterLabel: string;
          periodStart: string;
          periodEnd: string;
          scopeLabel: string;
          runs: PayrollRunSummary[];
      }
    | {
          kind: "payslips";
          run: PayrollRunDetail;
          lines: PayrollLine[];
      }
    | {
          kind: "signoff";
          run: PayrollRunDetail;
      };

export default function PayrollPdfModal({
    request,
    onClose,
}: {
    request: PayrollPdfModalRequest;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const dispatch = useAppDispatch();
    const labels = useMemo(
        () =>
            buildPayrollExportLabels(key => t(key as Parameters<typeof t>[0])),
        [t],
    );

    const [orientation, setOrientation] = useState<"portrait" | "landscape">(
        request.kind === "payslips" ? "portrait" : "landscape",
    );
    const [includeStaffLines, setIncludeStaffLines] = useState(true);
    const [exporting, setExporting] = useState(false);

    const [loadedRuns, setLoadedRuns] = useState<PayrollRunDetail[]>([]);
    const [loadingDetails, setLoadingDetails] = useState(
        request.kind === "month-report",
    );

    const singleReportRef = useRef<HTMLDivElement>(null);
    const payslipCardRefs = useRef<Array<HTMLDivElement | null>>([]);
    const printAreaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    const runIdsKey =
        request.kind === "month-report"
            ? request.runs.map(r => r.id).join(",")
            : "";

    useEffect(() => {
        if (request.kind !== "month-report") return;
        const ids = runIdsKey ? runIdsKey.split(",") : [];
        if (ids.length === 0) {
            setLoadedRuns([]);
            setLoadingDetails(false);
            return;
        }
        let cancelled = false;
        setLoadingDetails(true);
        Promise.all(
            ids.map(async id => {
                const sub = dispatch(
                    payrollApi.endpoints.getPayrollRun.initiate(id),
                );
                try {
                    const res = await sub.unwrap();
                    return res.data;
                } finally {
                    sub.unsubscribe();
                }
            }),
        )
            .then(details => {
                if (!cancelled) {
                    setLoadedRuns(details);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    toast.error(t("loadError"));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingDetails(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [dispatch, request.kind, runIdsKey, t]);

    const modalTitle =
        request.kind === "month-report"
            ? t("pdfModalReportTitle")
            : request.kind === "payslips"
              ? t("pdfModalPayslipsTitle")
              : t("pdfModalSignOffTitle");

    async function handleDownloadPdf() {
        setExporting(true);
        try {
            if (request.kind === "payslips") {
                const slug = slugifyExportName(
                    request.lines.length === 1
                        ? `${request.lines[0].staffName}-${request.run.label || request.run.periodStart}`
                        : `payslips-${request.run.label || request.run.periodStart}`,
                );
                const cards = payslipCardRefs.current.filter(
                    (el): el is HTMLDivElement => el != null,
                );
                if (cards.length === 1) {
                    await exportElementToPdf(cards[0], {
                        filename: `${slug}.pdf`,
                        orientation: "portrait",
                        fitSinglePage: true,
                        scale: 2.5,
                    });
                } else if (cards.length > 1) {
                    await exportElementsToMultiPagePdf(cards, {
                        filename: `${slug}.pdf`,
                        orientation: "portrait",
                        scale: 2.5,
                    });
                }
                return;
            }

            if (!singleReportRef.current) return;
            const nameSlug =
                request.kind === "signoff"
                    ? `signoff-${slugifyExportName(request.run.label || request.run.periodStart)}`
                    : `payroll-report-${slugifyExportName(request.scopeLabel)}-${slugifyExportName(request.filterLabel || request.periodStart)}`;
            await exportElementToPdf(singleReportRef.current, {
                filename: `${nameSlug}.pdf`,
                orientation,
                scale: 2,
            });
        } finally {
            setExporting(false);
        }
    }

    function handlePrint() {
        if (!printAreaRef.current) return;
        const ok = openPrintWindow(modalTitle, printAreaRef.current.innerHTML);
        if (!ok) {
            toast.info(t("pdfPrintPopupBlocked"));
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-6">
            <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
                    <div>
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {modalTitle}
                        </h3>
                        <p className="text-[12px] text-muted-foreground">
                            {request.kind === "month-report"
                                ? `${request.scopeLabel} · ${request.filterLabel} (${request.periodStart} – ${request.periodEnd})`
                                : `${request.run.branchName || t("allBranchesShort")} · ${request.run.label || `${request.run.periodStart} – ${request.run.periodEnd}`}`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {request.kind === "month-report" ? (
                            <div className="flex rounded-lg border border-hairline p-0.5 text-[11px]">
                                <button
                                    type="button"
                                    onClick={() => setIncludeStaffLines(true)}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                                        includeStaffLines
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {t("pdfIncludeLinesLabel")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIncludeStaffLines(false)}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                                        !includeStaffLines
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {t("pdfRunsSummaryOnly")}
                                </button>
                            </div>
                        ) : null}

                        {request.kind !== "payslips" ? (
                            <div className="flex rounded-lg border border-hairline p-0.5 text-[11px]">
                                {(["landscape", "portrait"] as const).map(
                                    dir => (
                                        <button
                                            key={dir}
                                            type="button"
                                            onClick={() => setOrientation(dir)}
                                            className={cn(
                                                "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                                                orientation === dir
                                                    ? "bg-secondary text-foreground"
                                                    : "text-muted-foreground hover:text-foreground",
                                            )}
                                        >
                                            {dir === "landscape"
                                                ? t("pdfOrientationLandscape")
                                                : t("pdfOrientationPortrait")}
                                        </button>
                                    ),
                                )}
                            </div>
                        ) : null}

                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handlePrint}
                            disabled={loadingDetails}
                            className="h-9 gap-1.5"
                        >
                            <Printer className="size-3.5" />
                            {t("pdfPrintBtn")}
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={exporting || loadingDetails}
                            onClick={() => void handleDownloadPdf()}
                            className="h-9 gap-1.5"
                        >
                            {exporting ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : (
                                <FileDown className="size-3.5" />
                            )}
                            {exporting
                                ? t("pdfDownloadingBtn")
                                : t("pdfDownloadBtn")}
                        </Button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary cursor-pointer"
                            aria-label="Close"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950/60 sm:p-6">
                    {loadingDetails ? (
                        <div className="flex min-h-[260px] items-center justify-center gap-2 text-[13px] text-muted-foreground">
                            <RestorchSpinner className="size-4" />
                            {t("pdfLoadingDetails")}
                        </div>
                    ) : (
                        <div
                            ref={printAreaRef}
                            className="mx-auto flex flex-col items-center gap-6"
                        >
                            {request.kind === "payslips" ? (
                                request.lines.map((line, idx) => (
                                    <div
                                        key={line.id}
                                        ref={el => {
                                            payslipCardRefs.current[idx] = el;
                                        }}
                                        className={cn(
                                            "payroll-print-sheet w-[794px] max-w-full rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm",
                                            request.lines.length > 1 &&
                                                "min-h-[1122px] flex flex-col justify-between",
                                        )}
                                    >
                                        <PayslipPaperCard
                                            run={request.run}
                                            line={line}
                                            labels={labels}
                                        />
                                    </div>
                                ))
                            ) : request.kind === "signoff" ? (
                                <div
                                    ref={singleReportRef}
                                    className="payroll-print-sheet w-full max-w-[1060px] rounded-xl border border-slate-200 bg-white p-7 text-slate-900 shadow-sm"
                                >
                                    <SignOffRegisterSheet
                                        run={request.run}
                                        labels={labels}
                                    />
                                </div>
                            ) : (
                                <div
                                    ref={singleReportRef}
                                    className="payroll-print-sheet w-full max-w-[1060px] rounded-xl border border-slate-200 bg-white p-7 text-slate-900 shadow-sm"
                                >
                                    <FilteredMonthReportSheet
                                        filterLabel={request.filterLabel}
                                        periodStart={request.periodStart}
                                        periodEnd={request.periodEnd}
                                        scopeLabel={request.scopeLabel}
                                        runs={
                                            loadedRuns.length > 0
                                                ? loadedRuns
                                                : request.runs
                                        }
                                        includeStaffLines={includeStaffLines}
                                        labels={labels}
                                        t={key =>
                                            t(key as Parameters<typeof t>[0])
                                        }
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function PayslipPaperCard({
    run,
    line,
    labels,
}: {
    run: PayrollRunDetail;
    line: PayrollLine;
    labels: PayrollExportLabels;
}) {
    const currency = run.currencyCode || "ETB";
    const isTaxMode = run.payrollMode === "ETHIOPIAN_TAX";

    const earnings: Array<[string, number]> = [
        [labels.baseSalary, line.baseGross],
        ...(Number(line.transportAllowance || 0) > 0
            ? [
                  [
                      labels.transportAllowance,
                      Number(line.transportAllowance),
                  ] as [string, number],
              ]
            : []),
        ...(Number(line.mealAllowance || 0) > 0
            ? [
                  [labels.mealAllowance, Number(line.mealAllowance)] as [
                      string,
                      number,
                  ],
              ]
            : []),
        ...(Number(line.housingAllowance || 0) > 0
            ? [
                  [labels.housingAllowance, Number(line.housingAllowance)] as [
                      string,
                      number,
                  ],
              ]
            : []),
        ...(Number(line.bonusAmount || 0) > 0
            ? [
                  [labels.bonusAmount, Number(line.bonusAmount)] as [
                      string,
                      number,
                  ],
              ]
            : []),
        ...(line.otAmount > 0
            ? [[labels.overtime, line.otAmount] as [string, number]]
            : []),
        ...(line.tipAmount > 0
            ? [[labels.tips, line.tipAmount] as [string, number]]
            : []),
    ];

    const deductions: Array<[string, number]> = [
        ...(isTaxMode || Number(line.incomeTax || 0) > 0
            ? [
                  [labels.incomeTax, Number(line.incomeTax || 0)] as [
                      string,
                      number,
                  ],
              ]
            : []),
        ...(isTaxMode || Number(line.employeePension || 0) > 0
            ? [
                  [
                      labels.employeePension,
                      Number(line.employeePension || 0),
                  ] as [string, number],
              ]
            : []),
        ...(Number(line.absenceDeduction || 0) > 0
            ? [
                  [labels.absenceDeduction, Number(line.absenceDeduction)] as [
                      string,
                      number,
                  ],
              ]
            : []),
        ...(Number(line.advanceDeduction || 0) > 0
            ? [
                  [labels.advanceDeduction, Number(line.advanceDeduction)] as [
                      string,
                      number,
                  ],
              ]
            : []),
        ...(Number(line.shortageDeduction || 0) > 0
            ? [
                  [
                      labels.shortageDeduction,
                      Number(line.shortageDeduction),
                  ] as [string, number],
              ]
            : []),
        ...(Number(line.otherDeductions || 0) > 0
            ? [
                  [labels.otherDeductions, Number(line.otherDeductions)] as [
                      string,
                      number,
                  ],
              ]
            : []),
    ];

    const accountText =
        [line.bankName, line.bankAccountNumber].filter(Boolean).join(" · ") ||
        "—";

    return (
        <div className="space-y-5">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                <div>
                    <h2 className="text-[20px] font-bold text-slate-900">
                        {labels.payslipTitle}
                    </h2>
                    <p className="text-[12px] text-slate-500">
                        {run.branchName || labels.allBranches}
                    </p>
                </div>
                <div className="text-right text-[12px]">
                    <p className="font-semibold text-slate-900">
                        {run.label || `${run.periodStart} – ${run.periodEnd}`}
                    </p>
                    <p className="text-slate-500">
                        {run.periodStart} – {run.periodEnd} ·{" "}
                        {line.paidAt ? "PAID" : run.status}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-[12px]">
                <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                        {labels.employee}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                        {line.staffName}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                        {labels.role} / {labels.payType}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                        {[line.roleCode, line.payType]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                        {labels.tin}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                        {line.tinNumber || "—"}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                        {labels.payMethod}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                        {line.payMethod || "—"}
                    </p>
                </div>
                <div className="col-span-2">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                        {labels.bankAccount}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                        {accountText}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-5 text-[12px]">
                <div>
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-slate-100 text-left text-[10px] uppercase tracking-wide text-slate-600">
                                <th className="px-2.5 py-2" colSpan={2}>
                                    {labels.earnings}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {earnings.map(([label, amt]) => (
                                <tr
                                    key={label}
                                    className="border-b border-slate-200"
                                >
                                    <td className="px-2.5 py-2">{label}</td>
                                    <td className="px-2.5 py-2 text-right tabular-nums">
                                        {formatExportMoney(amt, currency)}
                                    </td>
                                </tr>
                            ))}
                            <tr className="border-t-2 border-slate-900 font-bold">
                                <td className="px-2.5 py-2">
                                    {labels.grossPay}
                                </td>
                                <td className="px-2.5 py-2 text-right tabular-nums">
                                    {formatExportMoney(line.gross, currency)}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div>
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-slate-100 text-left text-[10px] uppercase tracking-wide text-slate-600">
                                <th className="px-2.5 py-2" colSpan={2}>
                                    {labels.deductions}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {deductions.length > 0 ? (
                                deductions.map(([label, amt]) => (
                                    <tr
                                        key={label}
                                        className="border-b border-slate-200"
                                    >
                                        <td className="px-2.5 py-2">{label}</td>
                                        <td className="px-2.5 py-2 text-right tabular-nums">
                                            {formatExportMoney(amt, currency)}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr className="border-b border-slate-200 text-slate-400">
                                    <td className="px-2.5 py-2" colSpan={2}>
                                        —
                                    </td>
                                </tr>
                            )}
                            <tr className="border-t-2 border-slate-900 font-bold">
                                <td className="px-2.5 py-2">
                                    {labels.totalDeductions}
                                </td>
                                <td className="px-2.5 py-2 text-right tabular-nums">
                                    {formatExportMoney(
                                        line.deductions,
                                        currency,
                                    )}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-900 px-4 py-3 text-[16px] font-bold text-white">
                <span>{labels.netPay}</span>
                <span className="tabular-nums">
                    {formatExportMoney(line.net, currency)}
                </span>
            </div>

            {isTaxMode ? (
                <p className="text-[11px] text-slate-500">
                    {labels.taxableIncome}:{" "}
                    {formatExportMoney(line.taxableIncome || 0, currency)} ·{" "}
                    {labels.employerPension}:{" "}
                    {formatExportMoney(line.employerPension || 0, currency)} (
                    {labels.employerCostNote})
                </p>
            ) : null}

            <div className="grid grid-cols-2 gap-10 pt-8 text-[11px] text-slate-600">
                <div className="border-t border-slate-400 pt-1.5">
                    {labels.preparedBySign} · {new Date().toLocaleDateString()}
                </div>
                <div className="border-t border-slate-400 pt-1.5">
                    {labels.employeeSign}
                </div>
            </div>
        </div>
    );
}

function SignOffRegisterSheet({
    run,
    labels,
}: {
    run: PayrollRunDetail;
    labels: PayrollExportLabels;
}) {
    const currency = run.currencyCode || "ETB";
    const totalTaxPension =
        Number(run.totalIncomeTax || 0) + Number(run.totalEmployeePension || 0);
    const totalAdj = Math.max(
        0,
        Number(run.totalDeductions || 0) - totalTaxPension,
    );

    return (
        <div className="space-y-4">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                <div>
                    <h2 className="text-[18px] font-bold text-slate-900">
                        {labels.signOffTitle}
                    </h2>
                    <p className="text-[12px] text-slate-500">
                        {run.branchName || labels.allBranches} ·{" "}
                        {run.label || `${run.periodStart} – ${run.periodEnd}`}
                    </p>
                </div>
                <div className="text-right text-[12px]">
                    <p className="font-semibold text-slate-900">
                        {run.periodStart} – {run.periodEnd}
                    </p>
                    <p className="text-slate-500">
                        {labels.status}: {run.status} · {labels.generatedAt}:{" "}
                        {new Date().toLocaleDateString()}
                    </p>
                </div>
            </div>

            <table className="w-full border-collapse text-[11px]">
                <thead>
                    <tr className="bg-slate-100 text-left text-[10px] uppercase tracking-wide text-slate-600">
                        <th className="px-2 py-2">#</th>
                        <th className="px-2 py-2">{labels.employee}</th>
                        <th className="px-2 py-2">{labels.tin}</th>
                        <th className="px-2 py-2">
                            {labels.payMethod} / {labels.bankAccount}
                        </th>
                        <th className="px-2 py-2 text-right">
                            {labels.grossPay}
                        </th>
                        <th className="px-2 py-2 text-right">
                            {labels.taxAndPensionCol}
                        </th>
                        <th className="px-2 py-2 text-right">
                            {labels.adjustmentsCol}
                        </th>
                        <th className="px-2 py-2 text-right">
                            {labels.netPay}
                        </th>
                        <th className="w-32 px-2 py-2">
                            {labels.signatureCol}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {run.lines.map((line, idx) => {
                        const taxPen =
                            Number(line.incomeTax || 0) +
                            Number(line.employeePension || 0);
                        const adj =
                            Number(line.absenceDeduction || 0) +
                            Number(line.advanceDeduction || 0) +
                            Number(line.shortageDeduction || 0) +
                            Number(line.otherDeductions || 0);
                        const account =
                            [
                                line.payMethod,
                                line.bankName,
                                line.bankAccountNumber,
                            ]
                                .filter(Boolean)
                                .join(" · ") || "CASH";
                        return (
                            <tr
                                key={line.id}
                                className="border-b border-slate-200"
                            >
                                <td className="px-2 py-2">{idx + 1}</td>
                                <td className="px-2 py-2">
                                    <span className="font-semibold text-slate-900">
                                        {line.staffName}
                                    </span>
                                    <span className="block text-[10px] text-slate-500">
                                        {line.roleCode || ""}
                                    </span>
                                </td>
                                <td className="px-2 py-2">
                                    {line.tinNumber || "—"}
                                </td>
                                <td className="px-2 py-2">{account}</td>
                                <td className="px-2 py-2 text-right tabular-nums">
                                    {formatExportMoney(line.gross, currency)}
                                </td>
                                <td className="px-2 py-2 text-right tabular-nums">
                                    {taxPen > 0
                                        ? formatExportMoney(taxPen, currency)
                                        : "—"}
                                </td>
                                <td className="px-2 py-2 text-right tabular-nums">
                                    {adj > 0
                                        ? formatExportMoney(adj, currency)
                                        : "—"}
                                </td>
                                <td className="px-2 py-2 text-right font-semibold tabular-nums">
                                    {formatExportMoney(line.net, currency)}
                                </td>
                                <td className="h-9 border-b border-slate-300 px-2 py-2" />
                            </tr>
                        );
                    })}
                    <tr className="border-t-2 border-slate-900 font-bold">
                        <td className="px-2 py-2.5" colSpan={4}>
                            {labels.totalLabel}
                        </td>
                        <td className="px-2 py-2.5 text-right tabular-nums">
                            {formatExportMoney(run.totalGross, currency)}
                        </td>
                        <td className="px-2 py-2.5 text-right tabular-nums">
                            {formatExportMoney(totalTaxPension, currency)}
                        </td>
                        <td className="px-2 py-2.5 text-right tabular-nums">
                            {formatExportMoney(totalAdj, currency)}
                        </td>
                        <td className="px-2 py-2.5 text-right tabular-nums">
                            {formatExportMoney(run.totalNet, currency)}
                        </td>
                        <td />
                    </tr>
                </tbody>
            </table>

            {Number(run.totalEmployerPension || 0) > 0 ? (
                <p className="text-[11px] text-slate-600">
                    {labels.employerPension}:{" "}
                    <strong>
                        {formatExportMoney(
                            Number(run.totalEmployerPension || 0),
                            currency,
                        )}
                    </strong>{" "}
                    ({labels.employerCostNote})
                </p>
            ) : null}

            <div className="grid grid-cols-2 gap-12 pt-8 text-[11px] text-slate-600">
                <div className="border-t border-slate-400 pt-1.5">
                    {labels.preparedBySign}
                </div>
                <div className="border-t border-slate-400 pt-1.5">
                    {labels.employeeSign}
                </div>
            </div>
        </div>
    );
}

function FilteredMonthReportSheet({
    filterLabel,
    periodStart,
    periodEnd,
    scopeLabel,
    runs,
    includeStaffLines,
    labels,
    t,
}: {
    filterLabel: string;
    periodStart: string;
    periodEnd: string;
    scopeLabel: string;
    runs: Array<PayrollRunSummary | PayrollRunDetail>;
    includeStaffLines: boolean;
    labels: PayrollExportLabels;
    t: (key: string) => string;
}) {
    const totals = runs.reduce(
        (acc, r) => {
            acc.people += r.lineCount;
            acc.gross += Number(r.totalGross || 0);
            acc.allow += Number(r.totalAllowances || 0);
            acc.ot += Number(r.totalOt || 0);
            acc.tips += Number(r.totalTips || 0);
            acc.tax += Number(r.totalIncomeTax || 0);
            acc.eePen += Number(r.totalEmployeePension || 0);
            acc.erPen += Number(r.totalEmployerPension || 0);
            acc.ded += Number(r.totalDeductions || 0);
            acc.net += Number(r.totalNet || 0);
            return acc;
        },
        {
            people: 0,
            gross: 0,
            allow: 0,
            ot: 0,
            tips: 0,
            tax: 0,
            eePen: 0,
            erPen: 0,
            ded: 0,
            net: 0,
        },
    );
    const employerTotalCost = totals.gross - totals.tips + totals.erPen;
    const currency = runs[0]?.currencyCode || "ETB";

    return (
        <div className="space-y-5">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
                <div>
                    <h2 className="text-[20px] font-bold text-slate-900">
                        {t("pdfModalReportTitle")}
                    </h2>
                    <p className="text-[12px] text-slate-500">
                        {t("pdfScopeFilter")}: {scopeLabel} ·{" "}
                        {filterLabel || `${periodStart} – ${periodEnd}`} (
                        {periodStart} – {periodEnd})
                    </p>
                </div>
                <div className="text-right text-[11px] text-slate-500">
                    <p>
                        {t("pdfRunsCountLabel")}: {runs.length}
                    </p>
                    <p>
                        {labels.generatedAt}: {new Date().toLocaleDateString()}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-5 gap-2.5 text-[11px]">
                <KpiBox
                    label={labels.grossPay}
                    value={formatExportMoney(totals.gross, currency)}
                />
                <KpiBox
                    label={labels.incomeTax}
                    value={formatExportMoney(totals.tax, currency)}
                />
                <KpiBox
                    label={`${labels.employeePension} + ${labels.employerPension}`}
                    value={formatExportMoney(
                        totals.eePen + totals.erPen,
                        currency,
                    )}
                />
                <KpiBox
                    label={labels.netPay}
                    value={formatExportMoney(totals.net, currency)}
                    highlight
                />
                <KpiBox
                    label={t("pdfTotalEmployerCost")}
                    value={formatExportMoney(employerTotalCost, currency)}
                />
            </div>

            <div>
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wide text-slate-700">
                    {t("pdfRunSummaryHeading")}
                </h3>
                <table className="w-full border-collapse text-[11px]">
                    <thead>
                        <tr className="bg-slate-100 text-left text-[10px] uppercase tracking-wide text-slate-600">
                            <th className="px-2 py-2">{labels.period}</th>
                            <th className="px-2 py-2">{labels.branch}</th>
                            <th className="px-2 py-2">{labels.status}</th>
                            <th className="px-2 py-2 text-right">
                                {labels.grossPay}
                            </th>
                            <th className="px-2 py-2 text-right">
                                {labels.incomeTax}
                            </th>
                            <th className="px-2 py-2 text-right">
                                {t("eePensionShort")}
                            </th>
                            <th className="px-2 py-2 text-right">
                                {t("erPensionShort")}
                            </th>
                            <th className="px-2 py-2 text-right">
                                {labels.deductions}
                            </th>
                            <th className="px-2 py-2 text-right">
                                {labels.netPay}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {runs.map(r => (
                            <tr
                                key={r.id}
                                className="border-b border-slate-200"
                            >
                                <td className="px-2 py-1.5 font-medium">
                                    {r.label ||
                                        `${r.periodStart} – ${r.periodEnd}`}
                                </td>
                                <td className="px-2 py-1.5">
                                    {r.branchName || labels.allBranches}
                                </td>
                                <td className="px-2 py-1.5">
                                    {r.status} ({r.lineCount})
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {formatExportMoney(r.totalGross, currency)}
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {formatExportMoney(
                                        r.totalIncomeTax || 0,
                                        currency,
                                    )}
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {formatExportMoney(
                                        r.totalEmployeePension || 0,
                                        currency,
                                    )}
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {formatExportMoney(
                                        r.totalEmployerPension || 0,
                                        currency,
                                    )}
                                </td>
                                <td className="px-2 py-1.5 text-right tabular-nums">
                                    {formatExportMoney(
                                        r.totalDeductions,
                                        currency,
                                    )}
                                </td>
                                <td className="px-2 py-1.5 text-right font-semibold tabular-nums">
                                    {formatExportMoney(r.totalNet, currency)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {includeStaffLines
                ? runs.map(run => {
                      const lines = "lines" in run ? run.lines : [];
                      if (lines.length === 0) return null;
                      return (
                          <div key={run.id} className="pt-2">
                              <h3 className="mb-1.5 text-[12px] font-bold text-slate-800">
                                  {t("pdfStaffLinesHeading")} —{" "}
                                  {run.branchName || labels.allBranches} (
                                  {run.label || run.periodStart})
                              </h3>
                              <table className="w-full border-collapse text-[10px]">
                                  <thead>
                                      <tr className="bg-slate-100 text-left uppercase text-slate-600">
                                          <th className="px-1.5 py-1.5">
                                              {labels.employee}
                                          </th>
                                          <th className="px-1.5 py-1.5">
                                              {labels.tin}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {labels.baseSalary}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {t("colAllowances")}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {labels.overtime} / {labels.tips}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {labels.incomeTax}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {t("eePensionShort")}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {t("erPensionShort")}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {labels.adjustmentsCol}
                                          </th>
                                          <th className="px-1.5 py-1.5 text-right">
                                              {labels.netPay}
                                          </th>
                                      </tr>
                                  </thead>
                                  <tbody>
                                      {lines.map(l => {
                                          const adj =
                                              Number(l.absenceDeduction || 0) +
                                              Number(l.advanceDeduction || 0) +
                                              Number(l.shortageDeduction || 0) +
                                              Number(l.otherDeductions || 0);
                                          return (
                                              <tr
                                                  key={l.id}
                                                  className="border-b border-slate-200"
                                              >
                                                  <td className="px-1.5 py-1.5 font-medium">
                                                      {l.staffName}{" "}
                                                      <span className="text-slate-500">
                                                          (
                                                          {l.roleCode ||
                                                              l.payType}
                                                          )
                                                      </span>
                                                  </td>
                                                  <td className="px-1.5 py-1.5">
                                                      {l.tinNumber || "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {formatExportMoney(
                                                          l.baseGross,
                                                          currency,
                                                      )}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {l.totalAllowances
                                                          ? formatExportMoney(
                                                                l.totalAllowances,
                                                                currency,
                                                            )
                                                          : "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {l.otAmount +
                                                          l.tipAmount >
                                                      0
                                                          ? formatExportMoney(
                                                                l.otAmount +
                                                                    l.tipAmount,
                                                                currency,
                                                            )
                                                          : "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {l.incomeTax
                                                          ? formatExportMoney(
                                                                l.incomeTax,
                                                                currency,
                                                            )
                                                          : "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {l.employeePension
                                                          ? formatExportMoney(
                                                                l.employeePension,
                                                                currency,
                                                            )
                                                          : "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {l.employerPension
                                                          ? formatExportMoney(
                                                                l.employerPension,
                                                                currency,
                                                            )
                                                          : "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right tabular-nums">
                                                      {adj > 0
                                                          ? formatExportMoney(
                                                                adj,
                                                                currency,
                                                            )
                                                          : "—"}
                                                  </td>
                                                  <td className="px-1.5 py-1.5 text-right font-semibold tabular-nums">
                                                      {formatExportMoney(
                                                          l.net,
                                                          currency,
                                                      )}
                                                  </td>
                                              </tr>
                                          );
                                      })}
                                  </tbody>
                              </table>
                          </div>
                      );
                  })
                : null}
        </div>
    );
}

function KpiBox({
    label,
    value,
    highlight,
}: {
    label: string;
    value: string;
    highlight?: boolean;
}) {
    return (
        <div
            className={cn(
                "rounded-lg border p-2.5",
                highlight
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-900",
            )}
        >
            <p
                className={cn(
                    "text-[9px] uppercase tracking-wide",
                    highlight ? "text-slate-300" : "text-slate-500",
                )}
            >
                {label}
            </p>
            <p className="mt-1 text-[13px] font-bold tabular-nums">{value}</p>
        </div>
    );
}
