"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    Check,
    ChevronDown,
    Coins,
    Download,
    FileSpreadsheet,
    FileText,
    MoreHorizontal,
    Printer,
    RefreshCw,
    XCircle,
} from "lucide-react";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    useApprovePayrollRunMutation,
    useCancelPayrollRunMutation,
    useGetPayrollRunQuery,
    useMarkPayrollPaidMutation,
    useRecalculatePayrollRunMutation,
    type PayrollLine,
} from "@/context/services/payrollApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    DistributeTipPoolSheet,
    LineAdjustmentsSheet,
} from "./PayrollAdjustmentsSheets";
import { AddTipSheet, LineEditSheet } from "./PayrollDialogs";
import { downloadPayrollBankCsv } from "./payrollExports";
import PayrollPdfModal, {
    type PayrollPdfModalRequest,
} from "./PayrollPdfModal";
import { formatEtb, round2, statusClass } from "./payrollPeriod";

const PAGE_SIZE = 10;

function otherRowDeductions(row: PayrollLine): number {
    return round2(
        (row.advanceDeduction ?? 0) +
            (row.shortageDeduction ?? 0) +
            (row.absenceDeduction ?? 0) +
            (row.otherDeductions ?? 0),
    );
}

export default function PayrollRunDetail({
    runId,
    onRunCancelled,
}: {
    runId: string;
    onRunCancelled: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const { data, isLoading } = useGetPayrollRunQuery(runId);
    const [approve, approving] = useApprovePayrollRunMutation();
    const [recalculate, recalculating] = useRecalculatePayrollRunMutation();
    const [cancelRun, cancelling] = useCancelPayrollRunMutation();
    const [markPaid, paying] = useMarkPayrollPaidMutation();

    const [editing, setEditing] = useState<PayrollLine | null>(null);
    const [tipping, setTipping] = useState<PayrollLine | null>(null);
    const [adjusting, setAdjusting] = useState<PayrollLine | null>(null);
    const [tipPoolOpen, setTipPoolOpen] = useState(false);
    const [payMethod, setPayMethod] = useState<"CASH" | "BANK">("CASH");
    const [page, setPage] = useState(1);
    const [menuLineId, setMenuLineId] = useState<string | null>(null);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [runActionsOpen, setRunActionsOpen] = useState(false);
    const [pdfRequest, setPdfRequest] = useState<PayrollPdfModalRequest | null>(
        null,
    );
    const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
    const [confirmCancel, setConfirmCancel] = useState(false);

    const run = data?.data;

    const unpaidLines = useMemo(
        () => run?.lines.filter(l => !l.paidAt) ?? [],
        [run],
    );
    const unpaidCount = unpaidLines.length;
    const paidCount = (run?.lines.length ?? 0) - unpaidCount;

    const selectedUnpaidIds = useMemo(
        () => unpaidLines.filter(l => selectedIds[l.id]).map(l => l.id),
        [selectedIds, unpaidLines],
    );

    const openShiftPeople = useMemo(
        () => run?.lines.filter(l => (l.openShiftCount ?? 0) > 0) ?? [],
        [run],
    );
    const pendingAbsencePeople = useMemo(
        () =>
            run?.lines.filter(
                l =>
                    l.absenceStatus === "PENDING" &&
                    (l.absentDays ?? 0) + (l.unpaidLeaveDays ?? 0) > 0,
            ) ?? [],
        [run],
    );

    useEffect(() => {
        setPage(1);
        setMenuLineId(null);
        setConfirmCancel(false);
        setRunActionsOpen(false);
    }, [runId, run?.lines.length]);

    useEffect(() => {
        setSelectedIds(prev => {
            if (Object.keys(prev).length === 0) return prev;
            const unpaidSet = new Set(unpaidLines.map(l => l.id));
            const next: Record<string, boolean> = {};
            let changed = false;
            for (const [id, val] of Object.entries(prev)) {
                if (val && unpaidSet.has(id)) {
                    next[id] = true;
                } else {
                    changed = true;
                }
            }
            return changed ? next : prev;
        });
    }, [unpaidLines]);

    async function payLine(line: PayrollLine) {
        try {
            await markPaid({
                runId,
                lineIds: [line.id],
                payMethod,
            }).unwrap();
            toast.success(t("markedPaid"), line.staffName);
            setMenuLineId(null);
        } catch (err) {
            toast.fromUnknown(err, t("markPaidFailed"));
        }
    }

    async function payBatch() {
        try {
            const targetingSelected = selectedUnpaidIds.length > 0;
            await markPaid({
                runId,
                ...(targetingSelected ? { lineIds: selectedUnpaidIds } : {}),
                payMethod,
            }).unwrap();
            toast.success(
                targetingSelected
                    ? t("selectedMarkedPaid", {
                          count: selectedUnpaidIds.length,
                      })
                    : t("allMarkedPaid"),
                payMethod,
            );
            setSelectedIds({});
        } catch (err) {
            toast.fromUnknown(err, t("markPaidFailed"));
        }
    }

    async function handleRecalculate() {
        try {
            await recalculate(runId).unwrap();
            toast.success(t("recalcSuccess"));
            setRunActionsOpen(false);
        } catch (err) {
            toast.fromUnknown(err, t("recalcFailed"));
        }
    }

    async function handleCancelRun() {
        try {
            await cancelRun(runId).unwrap();
            toast.success(t("cancelSuccess"));
            setConfirmCancel(false);
            setRunActionsOpen(false);
            onRunCancelled();
        } catch (err) {
            toast.fromUnknown(err, t("cancelFailed"));
        }
    }

    const canSelectRows =
        run != null &&
        run.status !== "PAID" &&
        run.status !== "CANCELLED" &&
        unpaidCount > 0;

    const showTaxCols =
        run?.payrollMode === "ETHIOPIAN_TAX" ||
        (run?.totalIncomeTax ?? 0) > 0 ||
        (run?.totalEmployeePension ?? 0) > 0;

    const allUnpaidSelected =
        unpaidCount > 0 && selectedUnpaidIds.length === unpaidCount;

    const toggleAllUnpaid = () => {
        if (allUnpaidSelected) {
            setSelectedIds({});
            return;
        }
        const next: Record<string, boolean> = {};
        for (const line of unpaidLines) {
            next[line.id] = true;
        }
        setSelectedIds(next);
    };

    const columns: DataTableColumn<PayrollLine>[] = useMemo(() => {
        const cols: DataTableColumn<PayrollLine>[] = [];

        if (canSelectRows) {
            cols.push({
                id: "select",
                header: t("colSelect"),
                hideable: false,
                hideOnMobileCard: true,
                className: "w-10",
                cell: row => {
                    if (row.paidAt) return null;
                    return (
                        <Checkbox
                            checked={Boolean(selectedIds[row.id])}
                            aria-label={t("selectRowAria", {
                                name: row.staffName,
                            })}
                            onCheckedChange={checked =>
                                setSelectedIds(prev => ({
                                    ...prev,
                                    [row.id]: Boolean(checked),
                                }))
                            }
                        />
                    );
                },
            });
        }

        cols.push(
            {
                id: "person",
                header: t("colPerson"),
                hideable: false,
                sortValue: row => row.staffName,
                cell: row => {
                    const missingDays =
                        (row.absentDays ?? 0) + (row.unpaidLeaveDays ?? 0);
                    const rowEditable =
                        run?.status !== "PAID" &&
                        run?.status !== "CANCELLED" &&
                        !row.paidAt;
                    return (
                        <div className="space-y-1">
                            <p className="font-medium text-foreground">
                                {row.staffName}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                {row.roleCode || "—"}
                                {row.notes ? ` · ${row.notes}` : ""}
                            </p>
                            {row.proratedNote ||
                            (row.openShiftCount ?? 0) > 0 ||
                            (missingDays > 0 &&
                                row.absenceStatus !== "NONE") ? (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                    {(row.openShiftCount ?? 0) > 0 ? (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                                            <AlertTriangle className="size-3" />
                                            {t("openShiftBadge", {
                                                count: row.openShiftCount ?? 0,
                                            })}
                                        </span>
                                    ) : null}
                                    {missingDays > 0 &&
                                    row.absenceStatus === "PENDING" ? (
                                        <button
                                            type="button"
                                            disabled={!rowEditable}
                                            onClick={() => setAdjusting(row)}
                                            className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-500/25 disabled:opacity-60 dark:text-amber-300 cursor-pointer"
                                        >
                                            {t("absentDetectedBadge", {
                                                count: missingDays,
                                            })}
                                        </button>
                                    ) : row.absenceStatus === "APPLIED" ? (
                                        <span className="inline-flex rounded-md bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                            {t("absentAppliedBadge")}
                                        </span>
                                    ) : row.absenceStatus === "EXCUSED" ? (
                                        <span className="inline-flex rounded-md bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                            {t("absentExcusedBadge")}
                                        </span>
                                    ) : null}
                                    {row.proratedNote ? (
                                        <span className="inline-flex rounded-md bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                            {row.proratedNote}
                                        </span>
                                    ) : null}
                                </div>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                id: "type",
                header: t("colType"),
                sortValue: row => row.payType || "",
                cell: row => (
                    <span className="text-[12px] text-muted-foreground">
                        {row.payType || "—"}
                        {row.payType === "HOURLY" && row.regularHours != null
                            ? ` · ${row.regularHours}h`
                            : row.payType === "DAILY"
                              ? ` · ${row.workedDays ?? 0}d`
                              : ""}
                    </span>
                ),
            },
            {
                id: "earnings",
                header: t("exportEarnings"),
                headerClassName: "text-right",
                className: "text-right tabular-nums",
                sortValue: row => row.gross,
                cell: row => {
                    const extras = [
                        (row.totalAllowances ?? 0) > 0
                            ? `${t("colAllowances")} ${row.totalAllowances}`
                            : null,
                        row.otAmount > 0
                            ? `${t("colOt")} ${row.otAmount}`
                            : null,
                        (row.tipAmount ?? 0) > 0
                            ? `${t("colTip")} ${row.tipAmount}`
                            : null,
                    ].filter(Boolean);
                    return (
                        <div>
                            <span className="font-medium text-foreground">
                                {formatEtb(row.gross)}
                            </span>
                            <span className="block text-[10px] text-muted-foreground">
                                {t("colBase")} {row.baseGross}
                                {extras.length > 0
                                    ? ` · ${extras.join(" · ")}`
                                    : ""}
                            </span>
                        </div>
                    );
                },
            },
            ...(showTaxCols
                ? [
                      {
                          id: "taxPension",
                          header: t("colTaxPension"),
                          headerClassName: "text-right",
                          className:
                              "text-right tabular-nums text-muted-foreground",
                          sortValue: (row: PayrollLine) =>
                              (row.incomeTax ?? 0) + (row.employeePension ?? 0),
                          cell: (row: PayrollLine) => {
                              const tax = row.incomeTax ?? 0;
                              const eePen = row.employeePension ?? 0;
                              const erPen = row.employerPension ?? 0;
                              const withheld = round2(tax + eePen);
                              return (
                                  <div>
                                      <span className="text-foreground">
                                          {withheld > 0
                                              ? formatEtb(withheld)
                                              : "—"}
                                      </span>
                                      <span className="block text-[10px] text-muted-foreground">
                                          {tax > 0
                                              ? `${t("taxShort")} ${tax}`
                                              : ""}
                                          {eePen > 0
                                              ? `${tax > 0 ? " · " : ""}${t("eePensionShort")} ${eePen}`
                                              : ""}
                                          {row.pensionExempt
                                              ? ` · ${t("pensionExemptBadge")}`
                                              : erPen > 0
                                                ? ` · ${t("erPensionShort")} ${erPen}`
                                                : ""}
                                      </span>
                                  </div>
                              );
                          },
                      },
                  ]
                : []),
            {
                id: "deduct",
                header: t("colOtherDeduct"),
                headerClassName: "text-right",
                className: "text-right tabular-nums text-muted-foreground",
                sortValue: row => otherRowDeductions(row),
                cell: row => {
                    const otherTotal = otherRowDeductions(row);
                    if (otherTotal <= 0) return "—";
                    const parts = [
                        (row.advanceDeduction ?? 0) > 0
                            ? `${t("advanceDeductionShort")} ${row.advanceDeduction}`
                            : null,
                        (row.shortageDeduction ?? 0) > 0
                            ? `${t("shortageDeductionShort")} ${row.shortageDeduction}`
                            : null,
                        (row.absenceDeduction ?? 0) > 0
                            ? `${t("absenceDeductionShort")} ${row.absenceDeduction}`
                            : null,
                        (row.otherDeductions ?? 0) > 0
                            ? `${t("otherDeductShort")} ${row.otherDeductions}`
                            : null,
                    ].filter(Boolean);
                    return (
                        <div>
                            <span className="text-foreground">
                                {formatEtb(otherTotal)}
                            </span>
                            {parts.length > 0 ? (
                                <span className="block text-[10px] text-muted-foreground">
                                    {parts.join(" · ")}
                                </span>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                id: "net",
                header: t("colNet"),
                headerClassName: "text-right",
                className: "text-right font-semibold tabular-nums",
                sortValue: row => row.net,
                cell: row => formatEtb(row.net),
            },
            {
                id: "paid",
                header: t("colPaid"),
                sortValue: row => (row.paidAt ? 1 : 0),
                cell: row =>
                    row.paidAt ? (
                        <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            {row.payMethod || t("paidFallback")}
                        </span>
                    ) : (
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                            {t("unpaid")}
                        </span>
                    ),
            },
            {
                id: "actions",
                header: "",
                hideable: false,
                className: "w-[1%] whitespace-nowrap",
                cell: row => {
                    if (!run || run.status === "CANCELLED") {
                        return null;
                    }
                    const canEdit = run.status !== "PAID" && !row.paidAt;
                    const canPay = run.status !== "PAID" && !row.paidAt;
                    return (
                        <LineActionsMenu
                            open={menuLineId === row.id}
                            onOpenChange={open =>
                                setMenuLineId(open ? row.id : null)
                            }
                            canEdit={canEdit}
                            canPay={canPay}
                            paying={paying.isLoading}
                            onEdit={() => {
                                setMenuLineId(null);
                                setEditing(row);
                            }}
                            onAdjustments={() => {
                                setMenuLineId(null);
                                setAdjusting(row);
                            }}
                            onAddTip={() => {
                                setMenuLineId(null);
                                setTipping(row);
                            }}
                            onPrintPayslip={() => {
                                setMenuLineId(null);
                                setPdfRequest({
                                    kind: "payslips",
                                    run,
                                    lines: [row],
                                });
                            }}
                            onMarkPaid={() => void payLine(row)}
                        />
                    );
                },
            },
        );

        return cols;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        canSelectRows,
        menuLineId,
        payMethod,
        paying.isLoading,
        run,
        runId,
        selectedIds,
        showTaxCols,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil((run?.lines.length ?? 0) / PAGE_SIZE),
    );
    const pageSafe = Math.min(page, totalPages);

    if (isLoading || !run) {
        return (
            <div className="rounded-2xl border border-hairline bg-card p-8 text-[13px] text-muted-foreground">
                {t("loadingRun")}
            </div>
        );
    }

    const scopeLabel = run.branchName || t("allBranchesShort");
    const calendarLabel =
        run.calendarMode === "GREGORIAN"
            ? t("calendarGregorianShort")
            : run.calendarMode === "ETHIOPIAN"
              ? t("calendarEthiopianShort")
              : null;
    const modeLabel =
        run.payrollMode === "ETHIOPIAN_TAX"
            ? t("modeEthiopianTaxShort")
            : run.payrollMode === "SIMPLE_NET"
              ? t("modeSimpleNetShort")
              : null;

    const taxAndEeTotal = round2(
        (run.totalIncomeTax ?? 0) + (run.totalEmployeePension ?? 0),
    );
    const otherDeductionsTotal = Math.max(
        0,
        round2(run.totalDeductions - taxAndEeTotal),
    );
    const currentStep =
        run.status === "PAID" ? 3 : run.status === "APPROVED" ? 2 : 1;

    return (
        <div className="space-y-4 rounded-2xl border border-hairline bg-card p-5">
            {/* Run Header & Primary Action */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
                            {run.label ||
                                `${run.periodStart} – ${run.periodEnd}`}
                        </h2>
                        <span
                            className={cn(
                                "rounded-md px-2 py-0.5 text-[10px] font-semibold",
                                statusClass(run.status),
                            )}
                        >
                            {run.status}
                        </span>
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground">
                            {scopeLabel}
                        </span>
                        {calendarLabel || modeLabel ? (
                            <span className="rounded-md border border-hairline px-2 py-0.5 text-[11px] text-muted-foreground">
                                {[calendarLabel, modeLabel]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </span>
                        ) : null}
                    </div>
                    <p className="text-[12px] text-muted-foreground">
                        {run.periodStart} – {run.periodEnd} ·{" "}
                        {t("peopleCount", { count: run.lineCount })}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {run.lines.length > 0 && run.status !== "CANCELLED" ? (
                        <RunExportMenu
                            open={exportMenuOpen}
                            onOpenChange={setExportMenuOpen}
                            onBankCsv={() => {
                                setExportMenuOpen(false);
                                downloadPayrollBankCsv(run, {
                                    staffName: t("colPerson"),
                                    tin: t("exportTin"),
                                    bankName: t("csvBankName"),
                                    accountNumber: t("exportBankAccount"),
                                    payMethod: t("colMethod"),
                                    netAmount: t("colNet"),
                                    period: t("colPeriod"),
                                    reference: t("csvReference"),
                                });
                            }}
                            onPrintPayslips={() => {
                                setExportMenuOpen(false);
                                setPdfRequest({
                                    kind: "payslips",
                                    run,
                                    lines: run.lines,
                                });
                            }}
                            onCashSignOff={() => {
                                setExportMenuOpen(false);
                                setPdfRequest({
                                    kind: "signoff",
                                    run,
                                });
                            }}
                        />
                    ) : null}

                    {run.status !== "PAID" && run.status !== "CANCELLED" ? (
                        <RunMoreActionsMenu
                            open={runActionsOpen}
                            onOpenChange={setRunActionsOpen}
                            canRecalc={run.status === "DRAFT"}
                            recalculating={recalculating.isLoading}
                            canTipPool={unpaidCount > 0}
                            canCancel={paidCount === 0}
                            cancelling={cancelling.isLoading}
                            confirmCancel={confirmCancel}
                            onRequestCancel={() => setConfirmCancel(true)}
                            onAbortCancel={() => setConfirmCancel(false)}
                            onRecalculate={() => void handleRecalculate()}
                            onOpenTipPool={() => {
                                setRunActionsOpen(false);
                                setTipPoolOpen(true);
                            }}
                            onConfirmCancel={() => void handleCancelRun()}
                        />
                    ) : null}

                    {unpaidCount > 0 ? (
                        <div className="flex rounded-lg border border-hairline p-0.5">
                            {(["CASH", "BANK"] as const).map(method => (
                                <button
                                    key={method}
                                    type="button"
                                    onClick={() => setPayMethod(method)}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                                        payMethod === method
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {method}
                                </button>
                            ))}
                        </div>
                    ) : null}

                    {run.status === "DRAFT" && run.lineCount > 0 ? (
                        <Button
                            type="button"
                            size="sm"
                            disabled={approving.isLoading}
                            onClick={async () => {
                                try {
                                    await approve(runId).unwrap();
                                    toast.success(t("runApproved"));
                                } catch (err) {
                                    toast.fromUnknown(err, t("approveFailed"));
                                }
                            }}
                        >
                            {approving.isLoading ? "…" : t("approve")}
                        </Button>
                    ) : null}

                    {unpaidCount > 0 ? (
                        <Button
                            type="button"
                            size="sm"
                            variant={
                                run.status === "APPROVED"
                                    ? "default"
                                    : "outline"
                            }
                            disabled={paying.isLoading}
                            onClick={() => void payBatch()}
                        >
                            {paying.isLoading
                                ? t("paying")
                                : selectedUnpaidIds.length > 0
                                  ? t("paySelected", {
                                        count: selectedUnpaidIds.length,
                                        method: payMethod,
                                    })
                                  : t("payAll", { method: payMethod })}
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* Clean 3-Step Workflow Progress Bar */}
            {run.status !== "CANCELLED" ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-secondary/20 px-3.5 py-2 text-[11px]">
                    {(
                        [
                            { step: 1, label: t("stepReviewDraft") },
                            { step: 2, label: t("stepApproved") },
                            { step: 3, label: t("stepPaid") },
                        ] as const
                    ).map((item, idx) => {
                        const completed =
                            currentStep > item.step ||
                            (item.step === 3 && currentStep === 3);
                        const active =
                            currentStep === item.step && item.step < 3;
                        return (
                            <div
                                key={item.step}
                                className="flex items-center gap-2"
                            >
                                <span
                                    className={cn(
                                        "inline-flex size-5 items-center justify-center rounded-full text-[10px] font-semibold",
                                        completed
                                            ? "bg-emerald-600 text-white"
                                            : active
                                              ? "bg-primary text-primary-foreground"
                                              : "bg-secondary text-muted-foreground",
                                    )}
                                >
                                    {completed ? (
                                        <Check className="size-3" />
                                    ) : (
                                        item.step
                                    )}
                                </span>
                                <span
                                    className={cn(
                                        active || completed
                                            ? "font-medium text-foreground"
                                            : "text-muted-foreground",
                                    )}
                                >
                                    {item.label}
                                </span>
                                {idx < 2 ? (
                                    <span className="text-muted-foreground/50">
                                        →
                                    </span>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            ) : null}

            {/* 4 Clean KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-hairline bg-background/60 px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {t("kpiGrossTitle")}
                    </p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-foreground">
                        {formatEtb(run.totalGross)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {[
                            (run.totalAllowances ?? 0) > 0
                                ? `${t("colAllowances")} ${formatEtb(run.totalAllowances ?? 0)}`
                                : null,
                            run.totalOt > 0
                                ? `${t("otLabel")} ${formatEtb(run.totalOt)}`
                                : null,
                            (run.totalTips ?? 0) > 0
                                ? `${t("tipsLabel")} ${formatEtb(run.totalTips)}`
                                : null,
                        ]
                            .filter(Boolean)
                            .join(" · ") || t("kpiBaseIncluded")}
                    </p>
                </div>

                {showTaxCols ? (
                    <div className="rounded-xl border border-hairline bg-background/60 px-4 py-3">
                        <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                            {t("kpiTaxPensionTitle")}
                        </p>
                        <p className="mt-1 text-[18px] font-semibold tabular-nums text-foreground">
                            {formatEtb(taxAndEeTotal)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {t("erPensionShort")}{" "}
                            {formatEtb(run.totalEmployerPension ?? 0)}
                        </p>
                    </div>
                ) : (
                    <div className="rounded-xl border border-hairline bg-background/60 px-4 py-3">
                        <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                            {t("kpiOtTipsTitle")}
                        </p>
                        <p className="mt-1 text-[18px] font-semibold tabular-nums text-foreground">
                            {formatEtb(round2(run.totalOt + run.totalTips))}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {t("otLabel")} {formatEtb(run.totalOt)} ·{" "}
                            {t("tipsLabel")} {formatEtb(run.totalTips)}
                        </p>
                    </div>
                )}

                <div className="rounded-xl border border-hairline bg-background/60 px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {t("kpiOtherDeductTitle")}
                    </p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-foreground">
                        {formatEtb(otherDeductionsTotal)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t("kpiOtherDeductHint")}
                    </p>
                </div>

                <div className="rounded-xl border border-hairline bg-background/60 px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {t("kpiNetPayoutTitle")}
                    </p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                        {formatEtb(run.totalNet)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {unpaidCount > 0
                            ? t("unpaidCount", { count: unpaidCount })
                            : t("kpiAllPaid")}
                    </p>
                </div>
            </div>

            {/* Smart Attention Callouts */}
            {run.status !== "PAID" &&
            run.status !== "CANCELLED" &&
            (openShiftPeople.length > 0 || pendingAbsencePeople.length > 0) ? (
                <div className="space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12px] text-amber-800 dark:text-amber-300">
                    {openShiftPeople.length > 0 ? (
                        <div className="flex items-start gap-2">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                            <span>
                                {t("openShiftBanner", {
                                    count: openShiftPeople.length,
                                })}
                            </span>
                        </div>
                    ) : null}
                    {pendingAbsencePeople.length > 0 ? (
                        <div className="flex items-start gap-2">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                            <span>
                                {t("pendingAbsencesBanner", {
                                    count: pendingAbsencePeople.length,
                                })}
                            </span>
                        </div>
                    ) : null}
                </div>
            ) : null}

            <DataTable
                columns={columns}
                data={run.lines}
                rowKey={row => row.id}
                searchPlaceholder={t("searchPeople")}
                searchText={row =>
                    `${row.staffName} ${row.roleCode || ""} ${row.payType || ""}`
                }
                headerActions={
                    canSelectRows ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-9 text-[12px]"
                            onClick={toggleAllUnpaid}
                        >
                            {allUnpaidSelected
                                ? t("clearSelection")
                                : t("selectAllUnpaid", { count: unpaidCount })}
                        </Button>
                    ) : undefined
                }
                empty={t("noPeopleRun")}
                pagination={{
                    page: pageSafe,
                    totalPages,
                    total: run.lines.length,
                    limit: PAGE_SIZE,
                    onPageChange: setPage,
                }}
            />

            {editing ? (
                <LineEditSheet
                    runId={runId}
                    line={editing}
                    payrollMode={run.payrollMode}
                    transportTaxExemptCap={run.transportTaxExemptCap}
                    onClose={() => setEditing(null)}
                />
            ) : null}

            {adjusting ? (
                <LineAdjustmentsSheet
                    runId={runId}
                    line={adjusting}
                    onClose={() => setAdjusting(null)}
                />
            ) : null}

            {tipping ? (
                <AddTipSheet
                    runId={runId}
                    line={tipping}
                    onClose={() => setTipping(null)}
                />
            ) : null}

            {tipPoolOpen ? (
                <DistributeTipPoolSheet
                    runId={runId}
                    selectedLineIds={selectedUnpaidIds}
                    unpaidCount={unpaidCount}
                    onClose={() => setTipPoolOpen(false)}
                />
            ) : null}

            {pdfRequest ? (
                <PayrollPdfModal
                    request={pdfRequest}
                    onClose={() => setPdfRequest(null)}
                />
            ) : null}
        </div>
    );
}

function RunMoreActionsMenu({
    open,
    onOpenChange,
    canRecalc,
    recalculating,
    canTipPool,
    canCancel,
    cancelling,
    confirmCancel,
    onRequestCancel,
    onAbortCancel,
    onRecalculate,
    onOpenTipPool,
    onConfirmCancel,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    canRecalc: boolean;
    recalculating: boolean;
    canTipPool: boolean;
    canCancel: boolean;
    cancelling: boolean;
    confirmCancel: boolean;
    onRequestCancel: () => void;
    onAbortCancel: () => void;
    onRecalculate: () => void;
    onOpenTipPool: () => void;
    onConfirmCancel: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: MouseEvent) {
            if (!ref.current?.contains(event.target as Node)) {
                onOpenChange(false);
            }
        }
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, [open, onOpenChange]);

    if (!canRecalc && !canTipPool && !canCancel) return null;

    return (
        <div className="relative" ref={ref}>
            <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onOpenChange(!open)}
                className="gap-1"
            >
                {t("runActionsBtn")}
                <ChevronDown className="size-3.5" />
            </Button>
            {open ? (
                <div className="absolute top-[calc(100%+4px)] right-0 z-40 min-w-[14.5rem] overflow-hidden rounded-xl border border-hairline bg-card py-1 shadow-subtle">
                    {canRecalc ? (
                        <button
                            type="button"
                            disabled={recalculating}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary disabled:opacity-50 cursor-pointer"
                            onClick={onRecalculate}
                        >
                            <RefreshCw
                                className={cn(
                                    "size-3.5 text-muted-foreground",
                                    recalculating && "animate-spin",
                                )}
                            />
                            {recalculating
                                ? t("recalculating")
                                : t("recalculate")}
                        </button>
                    ) : null}
                    {canTipPool ? (
                        <button
                            type="button"
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                            onClick={onOpenTipPool}
                        >
                            <Coins className="size-3.5 text-muted-foreground" />
                            {t("tipPoolBtn")}
                        </button>
                    ) : null}
                    {canCancel ? (
                        <>
                            <div className="my-1 border-t border-hairline" />
                            {confirmCancel ? (
                                <div className="space-y-2 px-3 py-2">
                                    <p className="text-[11px] font-medium text-destructive">
                                        {t("confirmCancelPrompt")}
                                    </p>
                                    <div className="flex gap-1.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="destructive"
                                            className="h-7 px-2 text-[11px]"
                                            disabled={cancelling}
                                            onClick={onConfirmCancel}
                                        >
                                            {cancelling
                                                ? "…"
                                                : t("confirmCancelBtn")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 px-2 text-[11px]"
                                            onClick={onAbortCancel}
                                        >
                                            {t("cancel")}
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-destructive hover:bg-destructive/10 cursor-pointer"
                                    onClick={onRequestCancel}
                                >
                                    <XCircle className="size-3.5" />
                                    {t("cancelRun")}
                                </button>
                            )}
                        </>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

function RunExportMenu({
    open,
    onOpenChange,
    onBankCsv,
    onPrintPayslips,
    onCashSignOff,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onBankCsv: () => void;
    onPrintPayslips: () => void;
    onCashSignOff: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: MouseEvent) {
            if (!ref.current?.contains(event.target as Node)) {
                onOpenChange(false);
            }
        }
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, [open, onOpenChange]);

    return (
        <div className="relative" ref={ref}>
            <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onOpenChange(!open)}
                className="gap-1.5"
            >
                <Download className="size-3.5" />
                {t("exportMenuBtn")}
            </Button>
            {open ? (
                <div className="absolute top-[calc(100%+4px)] right-0 z-40 min-w-[14rem] overflow-hidden rounded-xl border border-hairline bg-card py-1 shadow-subtle">
                    <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                        onClick={onPrintPayslips}
                    >
                        <Printer className="size-3.5 text-muted-foreground" />
                        {t("exportPrintPayslipsBtn")}
                    </button>
                    <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                        onClick={onCashSignOff}
                    >
                        <FileText className="size-3.5 text-muted-foreground" />
                        {t("exportCashSignOffBtn")}
                    </button>
                    <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                        onClick={onBankCsv}
                    >
                        <FileSpreadsheet className="size-3.5 text-muted-foreground" />
                        {t("exportBankCsvBtn")}
                    </button>
                </div>
            ) : null}
        </div>
    );
}

function LineActionsMenu({
    open,
    onOpenChange,
    canEdit,
    canPay,
    paying,
    onEdit,
    onAdjustments,
    onAddTip,
    onPrintPayslip,
    onMarkPaid,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    canEdit: boolean;
    canPay: boolean;
    paying: boolean;
    onEdit: () => void;
    onAdjustments: () => void;
    onAddTip: () => void;
    onPrintPayslip: () => void;
    onMarkPaid: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: MouseEvent) {
            if (!ref.current?.contains(event.target as Node)) {
                onOpenChange(false);
            }
        }
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, [open, onOpenChange]);

    return (
        <div className="relative flex justify-end" ref={ref}>
            <Button
                type="button"
                size="sm"
                variant="ghost"
                className="size-8 p-0"
                aria-label={t("moreActions")}
                onClick={e => {
                    e.stopPropagation();
                    onOpenChange(!open);
                }}
            >
                <MoreHorizontal className="size-4" />
            </Button>
            {open ? (
                <div className="absolute top-[calc(100%+4px)] right-0 z-40 min-w-[12.5rem] overflow-hidden rounded-xl border border-hairline bg-card py-1 shadow-subtle">
                    {canEdit ? (
                        <>
                            <button
                                type="button"
                                className="flex w-full px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                                onClick={e => {
                                    e.stopPropagation();
                                    onEdit();
                                }}
                            >
                                {t("editOtDeduct")}
                            </button>
                            <button
                                type="button"
                                className="flex w-full px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                                onClick={e => {
                                    e.stopPropagation();
                                    onAdjustments();
                                }}
                            >
                                {t("adjustmentsMenuBtn")}
                            </button>
                            <div className="my-1 border-t border-hairline" />
                            <button
                                type="button"
                                className="flex w-full px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                                onClick={e => {
                                    e.stopPropagation();
                                    onAddTip();
                                }}
                            >
                                {t("addTipBtn")}
                            </button>
                        </>
                    ) : null}
                    <button
                        type="button"
                        className="flex w-full px-3 py-2 text-left text-[12px] text-foreground hover:bg-secondary cursor-pointer"
                        onClick={e => {
                            e.stopPropagation();
                            onPrintPayslip();
                        }}
                    >
                        {t("printPayslipBtn")}
                    </button>
                    {canPay ? (
                        <>
                            {canEdit ? (
                                <div className="my-1 border-t border-hairline" />
                            ) : null}
                            <button
                                type="button"
                                disabled={paying}
                                className="flex w-full px-3 py-2 text-left text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50 cursor-pointer"
                                onClick={e => {
                                    e.stopPropagation();
                                    onMarkPaid();
                                }}
                            >
                                {t("markPaidBtn")}
                            </button>
                        </>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}
