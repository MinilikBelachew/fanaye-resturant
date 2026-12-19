"use client";

import { useState } from "react";
import { api } from "@/context/services";
import { formatEtb } from "@/lib/money";

type Issue = {
    date: string;
    branch: string;
    code: string;
    bill: string | null;
    billId: string | null;
    orderId: string | null;
    itemId: string | null;
    employee: string | null;
    paymentId: string | null;
    payments?: {
        id: string;
        method: string;
        amount: string;
        status: string;
        collectedAt: string | null;
        collector: { employeeDisplayName: string };
    }[];
    item?: {
        itemNameSnapshot: string;
        quantity: number;
        cancellationReason: string | null;
        cancelledAt: string | null;
        cancelledBy: { employeeDisplayName: string } | null;
        cancellationRequests: {
            decidedAt: string;
            decidedBy: { employeeDisplayName: string } | null;
        }[];
    } | null;
    expected: string;
    actual: string;
    difference: string;
};
type Report = {
    billed: string;
    settled: string;
    outstanding: string;
    folio: string;
    collected: string;
    cancelled: string;
    issueCount: number;
    issues: Issue[];
    billCount: number;
    page: number;
    totalPages: number;
};
type Criteria = { tenantId?: string; from: string; to: string; page: number };
const auditApi = api.injectEndpoints({
    endpoints: builder => ({
        financialAudit: builder.query<{ data: Report }, Criteria>({
            query: params => ({
                url: params.tenantId
                    ? "/super-admin/financial-audit"
                    : "/daily-close/financial-audit",
                params,
            }),
            keepUnusedDataFor: 0,
        }),
    }),
});
const labels: Record<string, string> = {
    BILL_LINES: "Bill total differs from charged lines",
    CANCELLED_LINES: "Cancellation amount differs from removed lines",
    BILL_SUBTOTAL: "Subtotal and cancellations do not explain the bill",
    PAYMENT_BALANCE: "Recorded payment balance differs from settlements",
    SETTLEMENT: "Settlement differs from bill",
    CANCELLED_CHARGE: "Cancelled or excluded item still charged",
    PENDING_APPROVAL: "Order change awaits approval",
    UNBILLED_ITEM: "Item missing from the bill",
    ITEM_PRICE: "Line and item values differ",
    PAYMENT_DATE_OR_BILL:
        "Payment has a different business date or no valid bill",
    INVENTORY_REVERSAL: "Inventory reversal incomplete",
    DUPLICATE_RECEIPT: "Transfer proof reused",
    DUPLICATE_CHARGE: "Item charged more than once",
    SAVED_CASH: "Saved cash differs from settled payments",
    SAVED_TRANSFER: "Saved transfers differ from verified payments",
    SAVED_CLOSE: "Saved sales differ from current bills",
};

export default function FinancialAudit({
    initialDate,
    tenants,
}: {
    initialDate: string;
    tenants?: { id: string; name: string }[];
}) {
    const [tenantId, setTenantId] = useState("");
    const [from, setFrom] = useState(initialDate);
    const [to, setTo] = useState(initialDate);
    const [run, { currentData, isFetching, isError, originalArgs }] =
        auditApi.useLazyFinancialAuditQuery();
    const report =
        originalArgs?.from === from &&
        originalArgs?.to === to &&
        (originalArgs?.tenantId ?? "") === tenantId
            ? currentData?.data
            : undefined;
    const days = (Date.parse(to) - Date.parse(from)) / 86400000;
    const valid =
        days >= 0 &&
        days < 92 &&
        (!tenants || tenants.some(t => t.id === tenantId));
    const load = (page: number) =>
        void run({ tenantId: tenantId || undefined, from, to, page });
    return (
        <details className="rounded-xl border border-hairline bg-card p-4 text-sm">
            <summary className="cursor-pointer font-semibold">
                Financial reconciliation and history
            </summary>
            <div className="mt-4 flex flex-wrap items-end gap-3">
                {tenants && (
                    <label>
                        Restaurant
                        <select
                            value={tenantId}
                            onChange={e => setTenantId(e.target.value)}
                            className="mt-1 block rounded-lg border border-hairline bg-card p-2"
                        >
                            <option value="">Select a restaurant</option>
                            {tenants.map(t => (
                                <option key={t.id} value={t.id}>
                                    {t.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label>
                    From
                    <input
                        type="date"
                        value={from}
                        onChange={e => setFrom(e.target.value)}
                        className="mt-1 block rounded-lg border border-hairline bg-card p-2"
                    />
                </label>
                <label>
                    Through
                    <input
                        type="date"
                        value={to}
                        onChange={e => setTo(e.target.value)}
                        className="mt-1 block rounded-lg border border-hairline bg-card p-2"
                    />
                </label>
                <button
                    type="button"
                    className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
                    disabled={!valid || isFetching}
                    onClick={() => load(1)}
                >
                    {isFetching ? "Checking…" : "Run audit"}
                </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
                Check up to 92 days. Each review is logged. This report leaves
                financial records unchanged.
            </p>
            {isError ? (
                <p role="alert" className="mt-3 text-red-600">
                    Could not load the audit. Check your access and date range.
                </p>
            ) : report && valid && !isFetching ? (
                <div className="mt-4 space-y-3">
                    <div
                        role="status"
                        className={
                            report.issueCount
                                ? "font-semibold text-amber-600"
                                : "font-semibold text-emerald-600"
                        }
                    >
                        {report.issueCount
                            ? report.issueCount + " findings to review"
                            : "No discrepancies detected"}{" "}
                        · {report.billCount} bills
                    </div>
                    <dl className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                        {[
                            ["Net billed", report.billed],
                            ["Payments on these bills", report.settled],
                            ["Room folios", report.folio],
                            ["Outstanding", report.outstanding],
                            ["Cancelled items", report.cancelled],
                            ["Collected on calendar dates", report.collected],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="rounded-lg bg-secondary/50 p-3"
                            >
                                <dt className="text-xs text-muted-foreground">
                                    {label}
                                </dt>
                                <dd className="font-semibold tabular-nums">
                                    {formatEtb(Number(value))}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-xs text-muted-foreground">
                        Sales follow the business date. Calendar collections
                        include payments on earlier bills. Findings may overlap,
                        so their differences should not be added together.
                    </p>
                    {report.issues.map((row, i) => (
                        <details
                            key={i}
                            className="rounded-lg border border-hairline p-3"
                        >
                            <summary className="cursor-pointer">
                                {row.date} · {row.branch} ·{" "}
                                {row.bill || "Order review"} ·{" "}
                                {labels[row.code] ?? row.code}
                            </summary>
                            <div className="mt-2 space-y-1 break-words text-xs">
                                {row.code !== "INVENTORY_REVERSAL" &&
                                    row.code !== "PENDING_APPROVAL" && (
                                        <p>
                                            Expected{" "}
                                            {formatEtb(Number(row.expected))} ·
                                            Recorded{" "}
                                            {formatEtb(Number(row.actual))} ·
                                            Difference{" "}
                                            {formatEtb(Number(row.difference))}
                                        </p>
                                    )}
                                {row.employee && <p>Waiter · {row.employee}</p>}
                                {row.item && (
                                    <>
                                        <p>
                                            {row.item.quantity} ×{" "}
                                            {row.item.itemNameSnapshot}
                                        </p>
                                        {row.item.cancelledAt && (
                                            <p>
                                                Cancelled by{" "}
                                                {row.item.cancelledBy
                                                    ?.employeeDisplayName ??
                                                    "unknown"}{" "}
                                                ·{" "}
                                                {new Date(
                                                    row.item.cancelledAt,
                                                ).toLocaleString()}{" "}
                                                · {row.item.cancellationReason}
                                            </p>
                                        )}
                                        {row.item.cancellationRequests.map(
                                            request => (
                                                <p key={request.decidedAt}>
                                                    Approved by{" "}
                                                    {request.decidedBy
                                                        ?.employeeDisplayName ??
                                                        "unknown"}{" "}
                                                    ·{" "}
                                                    {new Date(
                                                        request.decidedAt,
                                                    ).toLocaleString()}
                                                </p>
                                            ),
                                        )}
                                    </>
                                )}
                                {row.payments?.map(payment => (
                                    <p key={payment.id}>
                                        {payment.method} ·{" "}
                                        {formatEtb(Number(payment.amount))} ·{" "}
                                        {payment.status} ·{" "}
                                        {payment.collector.employeeDisplayName}{" "}
                                        {payment.collectedAt &&
                                            new Date(
                                                payment.collectedAt,
                                            ).toLocaleString()}{" "}
                                        · {payment.id}
                                    </p>
                                ))}
                                {row.orderId && <p>Order · {row.orderId}</p>}
                                {row.itemId && <p>Item · {row.itemId}</p>}
                                {row.billId && <p>Bill · {row.billId}</p>}
                                {row.paymentId && (
                                    <p>Payment · {row.paymentId}</p>
                                )}
                            </div>
                        </details>
                    ))}
                    {report.totalPages > 1 && (
                        <div className="flex items-center justify-between">
                            <button
                                type="button"
                                disabled={report.page <= 1}
                                onClick={() => load(report.page - 1)}
                            >
                                Previous
                            </button>
                            <span>
                                {report.page} / {report.totalPages}
                            </span>
                            <button
                                type="button"
                                disabled={report.page >= report.totalPages}
                                onClick={() => load(report.page + 1)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            ) : null}
        </details>
    );
}
