"use client";

import { useMemo } from "react";
import type { DataTableColumn } from "@/components/custom/organisms/DataTable";
import { Badge } from "@/components/ui/badge";
import type { TenantActivityDailyRow } from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { TenantActivityBoardState } from "./useTenantActivityBoard";

const KNOWN_DAILY_CLOSE_STATUSES = new Set([
    "LOCKED",
    "APPROVED",
    "PENDING",
    "OPEN",
]);

export function useDailyActivityColumns(
    effectiveTenantId: string | undefined,
    t: TenantActivityBoardState["t"],
): DataTableColumn<TenantActivityDailyRow>[] {
    return useMemo(
        () => [
            {
                id: "date",
                header: t("columns.businessDate"),
                sortValue: row => row.date,
                cell: row => (
                    <span className="whitespace-nowrap font-mono text-xs font-semibold text-foreground">
                        {row.date}
                    </span>
                ),
            },
            {
                id: "branch",
                header: effectiveTenantId
                    ? t("columns.branch")
                    : `${t("columns.branch")} / ${t("columns.restaurant")}`,
                sortValue: row => row.branchName,
                cell: row => (
                    <div className="min-w-[130px]">
                        <p className="text-xs font-semibold text-foreground">
                            {row.branchName}
                        </p>
                        {!effectiveTenantId ? (
                            <p className="text-[11px] text-muted-foreground">
                                {row.tenantName}
                            </p>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "gmv",
                header: t("columns.totalSalesGmv"),
                sortValue: row => row.totalGmv,
                cell: row => (
                    <span className="whitespace-nowrap font-mono text-xs font-bold tabular-nums text-foreground">
                        {formatEtb(row.totalGmv)}
                    </span>
                ),
            },
            {
                id: "cashDigital",
                header: t("columns.cashVsDigital"),
                sortValue: row => row.cashSales,
                cell: row => (
                    <div className="space-y-0.5 whitespace-nowrap font-mono text-[11.5px] tabular-nums">
                        <p className="text-emerald-600 dark:text-emerald-400">
                            {t("cash")}: {formatEtb(row.cashSales)}
                        </p>
                        <p className="text-sky-600 dark:text-sky-400">
                            {t("digitalTransfer")}:{" "}
                            {formatEtb(row.digitalSales)}
                        </p>
                    </div>
                ),
            },
            {
                id: "billsOrders",
                header: `${t("columns.billsOrders")} · ${t("columns.tablesShifts")}`,
                sortValue: row => row.ordersCount,
                cell: row => (
                    <div className="space-y-0.5 whitespace-nowrap text-xs">
                        <p className="font-medium text-foreground">
                            {row.paidBillsCount}/{row.billsCount}{" "}
                            {t("columns.billsSuffix")} · {row.ordersCount}{" "}
                            {t("columns.ordersSuffix")}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            {row.tableSessionsCount}{" "}
                            {t("columns.tableVisitsSuffix")} · {row.shiftsCount}{" "}
                            {t("columns.shiftsSuffix")}
                        </p>
                    </div>
                ),
            },
            {
                id: "dropsExpenses",
                header: t("columns.dropsExpenses"),
                sortValue: row => row.cashDropsTotal,
                cell: row => (
                    <div className="space-y-0.5 whitespace-nowrap font-mono text-[11.5px] tabular-nums text-muted-foreground">
                        <p>
                            {t("columns.dropsPrefix")}{" "}
                            {formatEtb(row.cashDropsTotal)}
                        </p>
                        {row.expensesTotal > 0 ? (
                            <p className="text-rose-600 dark:text-rose-400">
                                {t("columns.expPrefix")}{" "}
                                {formatEtb(row.expensesTotal)}
                            </p>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "dailyClose",
                header: t("columns.dailyClose"),
                sortValue: row => row.dailyCloseStatus,
                cell: row => (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Badge
                            variant={
                                row.dailyCloseStatus === "LOCKED" ||
                                row.dailyCloseStatus === "APPROVED"
                                    ? "success"
                                    : "secondary"
                            }
                            className="text-[11px]"
                        >
                            {KNOWN_DAILY_CLOSE_STATUSES.has(
                                row.dailyCloseStatus,
                            )
                                ? t(
                                      `dailyCloseStatuses.${row.dailyCloseStatus}`,
                                  )
                                : row.dailyCloseStatus}
                        </Badge>
                        {row.cashVariance !== 0 ? (
                            <span
                                className={cn(
                                    "font-mono text-[11px]",
                                    row.cashVariance < 0
                                        ? "text-destructive"
                                        : "text-amber-600",
                                )}
                            >
                                ({row.cashVariance > 0 ? "+" : ""}
                                {formatEtb(row.cashVariance)})
                            </span>
                        ) : null}
                    </div>
                ),
            },
        ],
        [effectiveTenantId, t],
    );
}
