"use client";

import { Ban, ChevronRight, Replace } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ManagerReportsData } from "@/context/services/managerReportsApi";
import {
    ApprovalDecisionDonut,
    CancelledItemsBarChart,
    WaiterSalesBarChart,
} from "@/domains/reporting/ui/ManagerReportCharts";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { ReportStatGrid, type TReports } from "./ReportStatGrid";

export function WaitersReport({
    data,
    t,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["waiters"]>;
    t: TReports;
    basePath: string;
}) {
    return (
        <>
            <ReportStatGrid
                items={[
                    {
                        label: t("waiters.cardSales"),
                        value: formatEtb(Number(data.totalNetSales)),
                        accent: true,
                    },
                    {
                        label: t("waiters.cardOrders"),
                        value: String(data.totalOrders),
                    },
                    {
                        label: t("waiters.cardHours"),
                        value: `${data.totalHoursWorked}h`,
                    },
                    {
                        label: t("waiters.cardUndropped"),
                        value: formatEtb(Number(data.totalUndroppedCash)),
                    },
                ]}
            />
            <div className="grid gap-3 lg:grid-cols-5">
                <div className="lg:col-span-3">
                    <WaiterSalesBarChart
                        rows={data.rows}
                        title={t("charts.waiterSales")}
                        subtitle={t("charts.waiterSalesDesc")}
                        empty={t("empty")}
                        salesLabel={t("waiters.cardSales")}
                    />
                </div>
                <div className="overflow-hidden rounded-2xl border border-hairline bg-card lg:col-span-2">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                        <p className="text-[13px] font-medium">
                            {t("waiters.tableTitle")}
                        </p>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 rounded-full text-[12px]"
                            asChild
                        >
                            <Link href={`${basePath}/waiters`}>
                                {t("openBoard")}
                                <ChevronRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                    {data.rows.length === 0 ? (
                        <p className="px-4 py-10 text-center text-[13px] text-slate-gray">
                            {t("empty")}
                        </p>
                    ) : (
                        <div className="max-h-[280px] divide-y divide-hairline overflow-y-auto">
                            {data.rows.map(row => (
                                <Link
                                    key={row.waiterMembershipId}
                                    href={`${basePath}/waiters/${row.waiterMembershipId}`}
                                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/30"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-semibold text-brand">
                                            {row.waiterName
                                                .charAt(0)
                                                .toUpperCase()}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-foreground">
                                                {row.waiterName}
                                            </p>
                                            <p className="text-[12px] text-slate-gray">
                                                {row.ordersCreatedCount}{" "}
                                                {t("waiters.orders")} ·{" "}
                                                {row.hoursWorked}h
                                            </p>
                                        </div>
                                    </div>
                                    <p className="shrink-0 font-semibold tabular-nums text-brand">
                                        {formatEtb(
                                            Number(row.netAttributedSales),
                                        )}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

export function CancelsReport({
    data,
    t,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["cancels"]>;
    t: TReports;
    basePath: string;
}) {
    return (
        <>
            <ReportStatGrid
                items={[
                    {
                        label: t("cancels.cardCancelled"),
                        value: String(data.cancelledItemsCount),
                        hint: formatEtb(Number(data.cancelledItemsValue)),
                        accent: true,
                    },
                    {
                        label: t("cancels.cardApproved"),
                        value: String(data.approvedCount),
                        hint: `${data.approveRate}%`,
                    },
                    {
                        label: t("cancels.cardRejected"),
                        value: String(data.rejectedCount),
                        hint: `${data.rejectRate}%`,
                    },
                    {
                        label: t("cancels.cardPending"),
                        value: String(data.pendingCount),
                    },
                ]}
            />
            <div className="grid gap-3 lg:grid-cols-2">
                <ApprovalDecisionDonut
                    approved={data.approvedCount}
                    rejected={data.rejectedCount}
                    pending={data.pendingCount}
                    title={t("charts.decisions")}
                    subtitle={t("charts.decisionsDesc")}
                    empty={t("empty")}
                    labels={{
                        approved: t("cancels.cardApproved"),
                        rejected: t("cancels.cardRejected"),
                        pending: t("cancels.cardPending"),
                    }}
                />
                <CancelledItemsBarChart
                    items={data.topCancelledItems}
                    title={t("charts.topCancelled")}
                    subtitle={t("charts.topCancelledDesc")}
                    empty={t("empty")}
                    countLabel={t("cancels.count")}
                />
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
                <section className="rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-[13px] font-medium">
                            {t("cancels.byType")}
                        </h3>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 rounded-full text-[12px]"
                            asChild
                        >
                            <Link href={`${basePath}/approvals`}>
                                {t("openApprovals")}
                                <ChevronRight className="size-3.5" />
                            </Link>
                        </Button>
                    </div>
                    <div className="mt-3 space-y-2">
                        {data.byType.map(row => (
                            <div
                                key={row.type}
                                className="flex items-center justify-between rounded-xl border border-hairline px-3 py-2.5"
                            >
                                <div className="flex items-center gap-2">
                                    {row.type === "CANCELLATION" ? (
                                        <Ban className="size-3.5 text-destructive" />
                                    ) : (
                                        <Replace className="size-3.5 text-amber-600" />
                                    )}
                                    <span className="text-[13px] font-medium">
                                        {row.type === "CANCELLATION"
                                            ? t("cancels.cancellation")
                                            : t("cancels.change")}
                                    </span>
                                </div>
                                <div className="flex gap-2 text-[11px]">
                                    <Badge
                                        variant="success"
                                        className="rounded-full"
                                    >
                                        {row.approved}
                                    </Badge>
                                    <Badge
                                        variant="danger"
                                        className="rounded-full"
                                    >
                                        {row.rejected}
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
                <section className="rounded-2xl border border-hairline bg-card p-4">
                    <h3 className="text-[13px] font-medium">
                        {t("cancels.topItems")}
                    </h3>
                    {data.topCancelledItems.length === 0 ? (
                        <p className="mt-8 text-center text-[13px] text-slate-gray">
                            {t("empty")}
                        </p>
                    ) : (
                        <ul className="mt-3 space-y-2">
                            {data.topCancelledItems.map(item => (
                                <li
                                    key={item.itemName}
                                    className="flex items-center justify-between gap-3 text-[13px]"
                                >
                                    <span className="truncate font-medium">
                                        {item.itemName}
                                    </span>
                                    <span className="shrink-0 text-slate-gray">
                                        ×{item.count} ·{" "}
                                        {formatEtb(Number(item.value))}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}
