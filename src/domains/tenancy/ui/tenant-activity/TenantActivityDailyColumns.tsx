"use client";

import { useMemo } from "react";
import type { DataTableColumn } from "@/components/custom/organisms/DataTable";
import { Badge } from "@/components/ui/badge";
import type { TenantActivityDailyRow } from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { TenantActivityBoardState } from "./useTenantActivityBoard";

export function useDailyActivityColumns(
    effectiveTenantId: string | undefined,
    t: TenantActivityBoardState["t"],
    isAm: boolean,
): DataTableColumn<TenantActivityDailyRow>[] {
    return useMemo(
        () => [
            {
                id: "date",
                header: t("columns.businessDate"),
                sortValue: row => row.date,
                cell: row => (
                    <span className="font-mono text-[12.5px] font-semibold text-foreground">
                        {row.date}
                    </span>
                ),
            },
            ...(!effectiveTenantId
                ? [
                      {
                          id: "tenant",
                          header: t("columns.restaurant"),
                          sortValue: (row: TenantActivityDailyRow) =>
                              row.tenantName,
                          cell: (row: TenantActivityDailyRow) => (
                              <span className="text-[13px] font-medium text-foreground">
                                  {row.tenantName}
                              </span>
                          ),
                      },
                  ]
                : []),
            {
                id: "branch",
                header: t("columns.branch"),
                sortValue: row => row.branchName,
                cell: row => (
                    <span className="text-[13px] font-medium text-foreground">
                        {row.branchName}
                    </span>
                ),
            },
            {
                id: "gmv",
                header: t("columns.totalSalesGmv"),
                sortValue: row => row.totalGmv,
                cell: row => (
                    <span className="font-semibold text-[13px] tabular-nums text-foreground">
                        {formatEtb(row.totalGmv)}
                    </span>
                ),
            },
            {
                id: "cashDigital",
                header: t("columns.cashVsDigital"),
                sortValue: row => row.cashSales,
                cell: row => (
                    <div className="text-[12px] tabular-nums">
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            {t("cash")}: {formatEtb(row.cashSales)}
                        </span>
                        <span className="mx-1.5 text-slate-gray">·</span>
                        <span className="font-medium text-blue-600 dark:text-blue-400">
                            {t("digitalTransfer")}:{" "}
                            {formatEtb(row.digitalSales)}
                        </span>
                    </div>
                ),
            },
            {
                id: "billsOrders",
                header: t("columns.billsOrders"),
                sortValue: row => row.billsCount,
                cell: row => (
                    <div className="text-[12px] text-foreground">
                        <span className="font-medium">
                            {row.paidBillsCount}/{row.billsCount}{" "}
                            {t("columns.billsSuffix")}
                        </span>
                        <span className="mx-1 text-slate-gray">·</span>
                        <span className="text-slate-gray">
                            {row.ordersCount} {t("columns.ordersSuffix")}
                        </span>
                    </div>
                ),
            },
            {
                id: "tablesShifts",
                header: t("columns.tablesShifts"),
                sortValue: row => row.tableSessionsCount,
                cell: row => (
                    <div className="text-[12px] text-slate-gray">
                        <span>
                            {row.tableSessionsCount}{" "}
                            {t("columns.tableVisitsSuffix")}
                        </span>
                        <span className="mx-1">·</span>
                        <span>
                            {row.shiftsCount} {t("columns.shiftsSuffix")}
                        </span>
                    </div>
                ),
            },
            {
                id: "dropsExpenses",
                header: t("columns.dropsExpenses"),
                sortValue: row => row.cashDropsTotal,
                cell: row => (
                    <div className="text-[12px] tabular-nums text-slate-gray">
                        <span>
                            {t("columns.dropsPrefix")}{" "}
                            {formatEtb(row.cashDropsTotal)}
                        </span>
                        {row.expensesTotal > 0 ? (
                            <>
                                <span className="mx-1">·</span>
                                <span className="text-rose-600 dark:text-rose-400">
                                    {t("columns.expPrefix")}{" "}
                                    {formatEtb(row.expensesTotal)}
                                </span>
                            </>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "dailyClose",
                header: t("columns.dailyClose"),
                sortValue: row => row.dailyCloseStatus,
                cell: row => (
                    <div className="flex items-center gap-1.5">
                        <Badge
                            variant={
                                row.dailyCloseStatus === "LOCKED" ||
                                row.dailyCloseStatus === "APPROVED"
                                    ? "success"
                                    : "secondary"
                            }
                            className="text-[11px]"
                        >
                            {isAm
                                ? row.dailyCloseStatus === "LOCKED"
                                    ? "የተቆለፈ"
                                    : row.dailyCloseStatus === "APPROVED"
                                      ? "የጸደቀ"
                                      : row.dailyCloseStatus === "PENDING"
                                        ? "በመጠባበቅ ላይ"
                                        : row.dailyCloseStatus === "OPEN"
                                          ? "ክፍት"
                                          : row.dailyCloseStatus
                                : row.dailyCloseStatus}
                        </Badge>
                        {row.cashVariance !== 0 ? (
                            <span
                                className={cn(
                                    "text-[11px] font-mono",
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
        [effectiveTenantId, t, isAm],
    );
}
