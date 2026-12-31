"use client";

import {
    Calendar,
    Clock,
    ExternalLink,
    MapPin,
    Receipt,
    UserRound,
    Utensils,
} from "lucide-react";
import type { DataTableColumn } from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import type {
    FbReportDailyVolume,
    FbReportHourlyPoint,
    FbReportItemOrderInstance,
    FbReportSoldItem,
    FbReportStockVarianceRow,
} from "@/context/services/managerReportsApi";
import { imageForDish } from "@/domains/catalog/application/menuImages";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { formatFbDateTime } from "./fbReportFormat";

type FbTranslateFn = (
    key: string,
    values?: Record<string, string | number>,
) => string;

export function buildVarianceColumns(
    t: FbTranslateFn,
): DataTableColumn<FbReportStockVarianceRow>[] {
    return [
        {
            id: "name",
            header: t("columns.ingredient"),
            sortValue: row => row.name,
            cell: row => (
                <div>
                    <span className="font-medium text-foreground">
                        {row.name}
                    </span>
                    <span className="ml-1.5 text-[11px] text-slate-gray">
                        ({row.unit})
                    </span>
                </div>
            ),
        },
        {
            id: "theoreticalQty",
            header: t("columns.expectedUsage"),
            sortValue: row => row.theoreticalQty,
            className: "text-right font-mono text-xs",
            headerClassName: "text-right",
            cell: row => `${row.theoreticalQty} ${row.unit}`,
        },
        {
            id: "wasteQty",
            header: t("columns.loggedWaste"),
            sortValue: row => row.wasteQty,
            className:
                "text-right font-mono text-xs text-amber-700 dark:text-amber-300",
            headerClassName: "text-right",
            cell: row => `${row.wasteQty} ${row.unit}`,
        },
        {
            id: "countAdjustQty",
            header: t("columns.countAdjust"),
            sortValue: row => row.countAdjustQty,
            className: "text-right font-mono text-xs",
            headerClassName: "text-right",
            cell: row =>
                row.countAdjustQty === 0
                    ? "0"
                    : `${row.countAdjustQty > 0 ? "+" : ""}${row.countAdjustQty} ${row.unit}`,
        },
        {
            id: "actualQty",
            header: t("columns.actualUsage"),
            sortValue: row => row.actualQty,
            className:
                "text-right font-mono text-xs font-semibold text-foreground",
            headerClassName: "text-right",
            cell: row => `${row.actualQty} ${row.unit}`,
        },
        {
            id: "varianceCost",
            header: t("columns.varianceImpact"),
            sortValue: row => Math.abs(Number(row.varianceCost)),
            className: "text-right font-mono text-xs font-semibold",
            headerClassName: "text-right",
            cell: row => {
                const v = Number(row.varianceCost);
                return (
                    <span
                        className={cn(
                            v > 0
                                ? "text-destructive"
                                : v < 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-muted-foreground",
                        )}
                    >
                        {v > 0 ? `+${formatEtb(v)}` : formatEtb(v)}
                    </span>
                );
            },
        },
    ];
}

export function buildHourlyColumns(
    t: FbTranslateFn,
): DataTableColumn<FbReportHourlyPoint>[] {
    return [
        {
            id: "hour",
            header: t("columns.hour"),
            sortValue: row => row.hourLabel,
            className: "font-mono text-xs font-semibold text-foreground",
            cell: row => row.hourLabel,
        },
        {
            id: "items",
            header: t("columns.itemsOrdered"),
            sortValue: row => row.itemCount,
            className: "text-right font-mono text-xs",
            headerClassName: "text-right",
            cell: row => row.itemCount,
        },
        {
            id: "revenue",
            header: t("columns.revenue"),
            sortValue: row => Number(row.revenue),
            className:
                "text-right font-mono text-xs font-semibold text-foreground",
            headerClassName: "text-right",
            cell: row => formatEtb(Number(row.revenue)),
        },
        {
            id: "avgPrep",
            header: t("columns.avgPrep"),
            sortValue: row => row.avgPrepMinutes ?? 0,
            className: "text-right font-mono text-xs text-muted-foreground",
            headerClassName: "text-right",
            cell: row =>
                row.avgPrepMinutes != null
                    ? t("columns.minValue", { count: row.avgPrepMinutes })
                    : "—",
        },
        {
            id: "delayed",
            header: t("columns.delayed"),
            sortValue: row => row.delayedCount,
            className: "text-right font-mono text-xs",
            headerClassName: "text-right",
            cell: row =>
                row.delayedCount > 0 ? (
                    <span className="rounded-full bg-destructive-soft px-2 py-0.5 text-[11px] font-semibold text-destructive">
                        {row.delayedCount}
                    </span>
                ) : (
                    <span className="text-muted-foreground">0</span>
                ),
        },
    ];
}

export function buildSoldItemsColumns(
    onInspectDish: (row: FbReportSoldItem) => void,
    t: FbTranslateFn,
): DataTableColumn<FbReportSoldItem>[] {
    return [
        {
            id: "name",
            header: t("columns.dishBeverage"),
            sortValue: row => row.name,
            cell: row => {
                const img = imageForDish(row.name);
                return (
                    <div className="flex items-center gap-3 py-1">
                        {img ? (
                            <div className="size-9 rounded-full overflow-hidden border border-hairline shrink-0 bg-muted/40 shadow-2xs">
                                <img
                                    src={img}
                                    alt={row.name}
                                    className="size-full object-cover"
                                    onError={e => {
                                        (
                                            e.currentTarget
                                                .parentElement as HTMLElement
                                        ).style.display = "none";
                                    }}
                                />
                            </div>
                        ) : (
                            <div className="flex size-9 items-center justify-center rounded-full bg-secondary text-slate-gray border border-hairline shrink-0">
                                <Utensils className="size-3.5" />
                            </div>
                        )}
                        <div>
                            <button
                                type="button"
                                onClick={() => onInspectDish(row)}
                                className="font-semibold text-[13.5px] text-foreground hover:text-brand hover:underline text-left cursor-pointer transition-colors"
                            >
                                {row.name}
                            </button>
                            <p className="text-[11px] text-muted-foreground">
                                {row.station}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            id: "category",
            header: t("columns.category"),
            sortValue: row => row.categoryName,
            cell: row => (
                <span className="rounded-md bg-secondary/60 border border-hairline/80 px-2 py-0.5 text-[11px] font-medium text-foreground">
                    {row.categoryName}
                </span>
            ),
        },
        {
            id: "qty",
            header: t("columns.qtySold"),
            sortValue: row => row.quantitySold,
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <div className="text-right">
                    <span className="font-mono text-[13px] font-semibold text-foreground">
                        {t("columns.soldCount", { count: row.quantitySold })}
                    </span>
                    {(row.quantityWastedMistake ?? 0) > 0 ? (
                        <p className="font-mono text-[10.5px] font-medium text-amber-600 dark:text-amber-400">
                            +{row.quantityWastedMistake} mistake (
                            {row.totalPrepared ??
                                row.quantitySold +
                                    (row.quantityWastedMistake ?? 0)}{" "}
                            cooked)
                        </p>
                    ) : null}
                </div>
            ),
        },
        {
            id: "unitPrice",
            header: t("columns.unitPrice"),
            sortValue: row => Number(row.unitPrice),
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-xs text-muted-foreground">
                    {formatEtb(Number(row.unitPrice))}
                </span>
            ),
        },
        {
            id: "revenue",
            header: t("columns.totalRevenue"),
            sortValue: row => Number(row.revenue),
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-xs font-semibold text-foreground">
                    {formatEtb(Number(row.revenue))}
                </span>
            ),
        },
        {
            id: "margin",
            header: t("columns.grossMargin"),
            sortValue: row => row.marginPct,
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <div className="text-right">
                    <p className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        +{formatEtb(Number(row.profit))}
                    </p>
                    <p className="font-mono text-[10.5px] text-muted-foreground">
                        {row.marginPct}%
                    </p>
                </div>
            ),
        },
        {
            id: "actions",
            header: t("columns.detail"),
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onInspectDish(row)}
                    className="h-7 text-[11.5px] gap-1 font-medium hover:border-brand-border shadow-2xs"
                >
                    <span>{t("columns.inspect")}</span>
                    <ExternalLink className="size-3 opacity-60" />
                </Button>
            ),
        },
    ];
}

export function buildDailyVolumeColumns(
    onViewDateOrders: (date: string) => void,
    t: FbTranslateFn,
): DataTableColumn<FbReportDailyVolume>[] {
    return [
        {
            id: "date",
            header: t("columns.date"),
            sortValue: row => row.date,
            cell: row => (
                <div className="flex items-center gap-2 py-0.5">
                    <Calendar className="size-3.5 text-brand" />
                    <div>
                        <p className="font-medium text-foreground text-[13px]">
                            {row.displayDate}
                        </p>
                        <p className="font-mono text-[10.5px] text-muted-foreground">
                            {row.date}
                        </p>
                    </div>
                </div>
            ),
        },
        {
            id: "totalItems",
            header: t("columns.totalSold"),
            sortValue: row => row.totalItems,
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-[13px] font-semibold text-foreground">
                    {t("columns.itemsCount", { count: row.totalItems })}
                </span>
            ),
        },
        {
            id: "foodCount",
            header: t("columns.foodDishes"),
            sortValue: row => row.foodCount,
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-xs text-amber-700 dark:text-amber-300">
                    🍲 {row.foodCount}
                </span>
            ),
        },
        {
            id: "beverageCount",
            header: t("columns.drinksBar"),
            sortValue: row => row.beverageCount,
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-xs text-blue-700 dark:text-blue-300">
                    ☕ {row.beverageCount}
                </span>
            ),
        },
        {
            id: "revenue",
            header: t("columns.revenue"),
            sortValue: row => Number(row.totalRevenue),
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-xs font-semibold text-foreground">
                    {formatEtb(Number(row.totalRevenue))}
                </span>
            ),
        },
        {
            id: "actions",
            header: t("columns.orders"),
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDateOrders(row.date)}
                    className="h-7 text-xs text-brand hover:text-brand-deep font-medium"
                >
                    <span>
                        {t("columns.viewOrders", { count: row.totalItems })}
                    </span>
                </Button>
            ),
        },
    ];
}

export function buildOrderInstanceColumns(
    t: FbTranslateFn,
): DataTableColumn<FbReportItemOrderInstance>[] {
    return [
        {
            id: "confirmedAt",
            header: t("columns.time"),
            sortValue: row => new Date(row.confirmedAt).getTime(),
            cell: row => (
                <div className="flex items-center gap-1.5 py-0.5 text-xs">
                    <Clock className="size-3 text-muted-foreground shrink-0" />
                    <span className="font-mono text-foreground font-medium">
                        {formatFbDateTime(row.confirmedAt)}
                    </span>
                </div>
            ),
        },
        {
            id: "itemName",
            header: t("columns.dishBeverage"),
            sortValue: row => row.itemName,
            cell: row => {
                const img = imageForDish(row.itemName);
                return (
                    <div className="flex items-center gap-2.5 min-w-[150px]">
                        {img ? (
                            <div className="size-7 rounded-full overflow-hidden border border-hairline shrink-0 bg-muted/40 shadow-2xs">
                                <img
                                    src={img}
                                    alt={row.itemName}
                                    className="size-full object-cover"
                                    onError={e => {
                                        (
                                            e.currentTarget
                                                .parentElement as HTMLElement
                                        ).style.display = "none";
                                    }}
                                />
                            </div>
                        ) : null}
                        <div>
                            <span className="font-semibold text-foreground text-xs">
                                {row.itemName}
                            </span>
                            <span className="ml-1 text-[10.5px] text-muted-foreground">
                                ({row.categoryName})
                            </span>
                            {row.specialInstruction && (
                                <p className="mt-0.5 inline-flex items-center gap-1 rounded bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.2 text-[10px] font-medium text-amber-900 dark:text-amber-200">
                                    📝 {row.specialInstruction}
                                </p>
                            )}
                            {row.modifiers && row.modifiers.length > 0 && (
                                <p className="text-[10px] text-muted-foreground">
                                    {row.modifiers.join(", ")}
                                </p>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            id: "tableLabel",
            header: t("columns.tableLocation"),
            sortValue: row => row.tableLabel,
            cell: row => (
                <span className="inline-flex items-center gap-1 rounded-md bg-secondary/60 border border-hairline/80 px-2 py-0.5 text-foreground text-xs font-medium">
                    <MapPin className="size-3 text-brand shrink-0" />
                    {row.tableLabel}
                </span>
            ),
        },
        {
            id: "waiterName",
            header: t("columns.waiterServer"),
            sortValue: row => row.waiterName,
            cell: row => (
                <div className="flex items-center gap-1 text-xs text-foreground font-medium">
                    <UserRound className="size-3 text-slate-gray shrink-0" />
                    <span>{row.waiterName}</span>
                </div>
            ),
        },
        {
            id: "quantity",
            header: t("columns.qtyPrice"),
            sortValue: row => Number(row.totalPrice),
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <div className="text-right">
                    <span className="font-mono text-xs font-semibold text-foreground">
                        {row.quantity}× {formatEtb(Number(row.totalPrice))}
                    </span>
                    <p className="text-[10px] text-muted-foreground font-mono">
                        {t("columns.eachPrice", {
                            price: formatEtb(Number(row.unitPrice)),
                        })}
                    </p>
                </div>
            ),
        },
        {
            id: "receipt",
            header: t("columns.receiptNo"),
            sortValue: row => row.billNumber ?? "",
            cell: row => {
                if (!row.billNumber) {
                    return (
                        <span className="text-xs text-muted-foreground italic">
                            {t("columns.pending")}
                        </span>
                    );
                }
                return (
                    <div className="flex items-center gap-1">
                        <Receipt className="size-3 text-muted-foreground shrink-0" />
                        <div>
                            <span className="font-mono text-xs font-medium text-foreground">
                                {row.billNumber}
                            </span>
                            {row.billTotal && (
                                <p className="text-[10px] font-mono text-muted-foreground">
                                    {t("columns.totalPrefix", {
                                        amount: formatEtb(
                                            Number(row.billTotal),
                                        ),
                                    })}
                                </p>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            id: "payment",
            header: t("columns.payment"),
            sortValue: row => row.paymentStatus ?? "",
            className: "text-right",
            headerClassName: "text-right",
            cell: row => {
                const status = row.paymentStatus || "UNPAID";
                const isPaid = status === "PAID";
                const isPartial = status === "PARTIAL";
                return (
                    <div className="text-right">
                        <span
                            className={cn(
                                "inline-flex items-center rounded px-1.5 py-0.5 text-[10.5px] font-medium font-mono",
                                isPaid
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                                    : isPartial
                                      ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                                      : "bg-destructive-soft text-destructive border border-destructive-border",
                            )}
                        >
                            {isPaid
                                ? t("columns.statusPaid")
                                : isPartial
                                  ? t("columns.statusPartial")
                                  : t("columns.statusUnpaid")}
                        </span>
                        {row.amountPaid && (
                            <p className="mt-0.5 text-[10px] font-mono text-muted-foreground">
                                {t("columns.paidPrefix", {
                                    amount: formatEtb(Number(row.amountPaid)),
                                })}
                            </p>
                        )}
                        {row.paymentMethods &&
                            row.paymentMethods.length > 0 && (
                                <p className="text-[9.5px] text-muted-foreground">
                                    {row.paymentMethods.join(", ")}
                                </p>
                            )}
                    </div>
                );
            },
        },
    ];
}
