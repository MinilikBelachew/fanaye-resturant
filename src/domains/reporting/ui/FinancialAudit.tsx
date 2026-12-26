"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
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
const ISSUE_LABEL_KEYS = new Set([
    "BILL_LINES",
    "CANCELLED_LINES",
    "BILL_SUBTOTAL",
    "PAYMENT_BALANCE",
    "SETTLEMENT",
    "CANCELLED_CHARGE",
    "PENDING_APPROVAL",
    "UNBILLED_ITEM",
    "ITEM_PRICE",
    "PAYMENT_DATE_OR_BILL",
    "INVENTORY_REVERSAL",
    "DUPLICATE_RECEIPT",
    "DUPLICATE_CHARGE",
    "SAVED_CASH",
    "SAVED_TRANSFER",
    "SAVED_CLOSE",
]);

export default function FinancialAudit({
    initialDate,
    tenants,
}: {
    initialDate: string;
    tenants?: { id: string; name: string }[];
}) {
    const t = useTranslations("financialAudit");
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
                {t("summaryTitle")}
            </summary>
            <div className="mt-4 flex flex-wrap items-end gap-3">
                {tenants && (
                    <label>
                        {t("restaurantLabel")}
                        <select
                            value={tenantId}
                            onChange={e => setTenantId(e.target.value)}
                            className="mt-1 block rounded-lg border border-hairline bg-card p-2"
                        >
                            <option value="">{t("selectRestaurant")}</option>
                            {tenants.map(tenant => (
                                <option key={tenant.id} value={tenant.id}>
                                    {tenant.name}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                <label>
                    {t("fromLabel")}
                    <input
                        type="date"
                        value={from}
                        onChange={e => setFrom(e.target.value)}
                        className="mt-1 block rounded-lg border border-hairline bg-card p-2"
                    />
                </label>
                <label>
                    {t("throughLabel")}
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
                    {isFetching ? t("checkingBtn") : t("runAuditBtn")}
                </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
                {t("rangeHint")}
            </p>
            {isError ? (
                <p role="alert" className="mt-3 text-red-600">
                    {t("loadError")}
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
                            ? t("findingsCount", { count: report.issueCount })
                            : t("noDiscrepancies")}{" "}
                        · {t("billsCount", { count: report.billCount })}
                    </div>
                    <dl className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                        {[
                            [t("metricNetBilled"), report.billed],
                            [t("metricPayments"), report.settled],
                            [t("metricFolios"), report.folio],
                            [t("metricOutstanding"), report.outstanding],
                            [t("metricCancelled"), report.cancelled],
                            [t("metricCollected"), report.collected],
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
                        {t("footnote")}
                    </p>
                    {report.issues.map((row, i) => (
                        <details
                            key={i}
                            className="rounded-lg border border-hairline p-3"
                        >
                            <summary className="cursor-pointer">
                                {row.date} · {row.branch} ·{" "}
                                {row.bill || t("orderReview")} ·{" "}
                                {ISSUE_LABEL_KEYS.has(row.code)
                                    ? t(`labels.${row.code}`)
                                    : row.code}
                            </summary>
                            <div className="mt-2 space-y-1 break-words text-xs">
                                {row.code !== "INVENTORY_REVERSAL" &&
                                    row.code !== "PENDING_APPROVAL" && (
                                        <p>
                                            {t("amountsLine", {
                                                expected: formatEtb(
                                                    Number(row.expected),
                                                ),
                                                actual: formatEtb(
                                                    Number(row.actual),
                                                ),
                                                difference: formatEtb(
                                                    Number(row.difference),
                                                ),
                                            })}
                                        </p>
                                    )}
                                {row.employee && (
                                    <p>
                                        {t("waiterLine", {
                                            name: row.employee,
                                        })}
                                    </p>
                                )}
                                {row.item && (
                                    <>
                                        <p>
                                            {row.item.quantity} ×{" "}
                                            {row.item.itemNameSnapshot}
                                        </p>
                                        {row.item.cancelledAt && (
                                            <p>
                                                {t("cancelledByLine", {
                                                    name:
                                                        row.item.cancelledBy
                                                            ?.employeeDisplayName ??
                                                        t("unknownStaff"),
                                                    date: new Date(
                                                        row.item.cancelledAt,
                                                    ).toLocaleString(),
                                                })}{" "}
                                                · {row.item.cancellationReason}
                                            </p>
                                        )}
                                        {row.item.cancellationRequests.map(
                                            request => (
                                                <p key={request.decidedAt}>
                                                    {t("approvedByLine", {
                                                        name:
                                                            request.decidedBy
                                                                ?.employeeDisplayName ??
                                                            t("unknownStaff"),
                                                        date: new Date(
                                                            request.decidedAt,
                                                        ).toLocaleString(),
                                                    })}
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
                                {row.orderId && (
                                    <p>
                                        {t("orderIdLine", { id: row.orderId })}
                                    </p>
                                )}
                                {row.itemId && (
                                    <p>{t("itemIdLine", { id: row.itemId })}</p>
                                )}
                                {row.billId && (
                                    <p>{t("billIdLine", { id: row.billId })}</p>
                                )}
                                {row.paymentId && (
                                    <p>
                                        {t("paymentIdLine", {
                                            id: row.paymentId,
                                        })}
                                    </p>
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
                                {t("previous")}
                            </button>
                            <span>
                                {report.page} / {report.totalPages}
                            </span>
                            <button
                                type="button"
                                disabled={report.page >= report.totalPages}
                                onClick={() => load(report.page + 1)}
                            >
                                {t("next")}
                            </button>
                        </div>
                    )}
                </div>
            ) : null}
        </details>
    );
}
