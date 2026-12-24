"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { DataTableColumn } from "@/components/custom/organisms/DataTable";
import type { BranchAnalyticsItem } from "@/context/services/inventoryApi";
import { formatEtb, formatQty } from "@/lib/money";
import { Change24h, ItemSparkline, type MenuRow } from "./branchAnalyticsTypes";

export function useBranchAnalyticsColumns({
    showMoney,
    daysCount,
}: {
    showMoney: boolean;
    daysCount: number;
}) {
    const t = useTranslations("inventory");

    const columns = useMemo<DataTableColumn<BranchAnalyticsItem>[]>(
        () => [
            {
                id: "name",
                header: t("analyticsItem"),
                cardPrimary: true,
                cell: row => {
                    const kind =
                        row.itemKind === "PRODUCED"
                            ? t("itemKindProduced")
                            : row.itemKind === "FINISHED"
                              ? t("itemKindFinished")
                              : row.itemKind
                                ? t("itemKindRaw")
                                : null;
                    return (
                        <div>
                            <div className="font-medium text-foreground">
                                {row.name}
                            </div>
                            <div className="text-[11px] text-slate-gray">
                                {[row.unit, row.categoryName, kind]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </div>
                        </div>
                    );
                },
                sortValue: row => row.name,
            },
            {
                id: "onHand",
                header: t("analyticsOnHand"),
                cell: row => `${formatQty(row.onHandQty)} ${row.unit}`,
                sortValue: row => row.onHandQty,
                className: "whitespace-nowrap",
            },
            {
                id: "change24h",
                header: t("analyticsChange24h"),
                cell: row => (
                    <Change24h value={row.change24h} unit={row.unit} />
                ),
                sortValue: row => row.change24h,
                className: "whitespace-nowrap",
            },
            {
                id: "incoming",
                header: t("analyticsIncomingQty"),
                cell: row =>
                    row.incomingQty > 0
                        ? `${formatQty(row.incomingQty)} ${row.unit}`
                        : "—",
                sortValue: row => row.incomingQty,
                className: "whitespace-nowrap",
            },
            {
                id: "used",
                header: t("analyticsUsed"),
                cell: row => (
                    <div className="whitespace-nowrap">
                        <div className="text-foreground">
                            {formatQty(row.usedQty)} {row.unit}
                        </div>
                        {showMoney ? (
                            <div className="text-[11px] text-slate-gray">
                                {formatEtb(row.usedValue)}
                            </div>
                        ) : null}
                    </div>
                ),
                sortValue: row => row.usedQty,
            },
            {
                id: "waste",
                header: t("analyticsWaste"),
                cell: row => `${formatQty(row.wasteQty)} ${row.unit}`,
                sortValue: row => row.wasteQty,
                className: "whitespace-nowrap",
            },
            {
                id: "trend",
                header: t("analyticsTrend"),
                hideOnMobileCard: true,
                cell: row => <ItemSparkline values={row.dailyUsed} />,
            },
            {
                id: "usedFor",
                header: t("analyticsWhereUsed"),
                cell: row =>
                    row.usedBy.length === 0 ? (
                        <span className="text-slate-gray">—</span>
                    ) : (
                        <div className="flex flex-wrap gap-1">
                            {row.usedBy.slice(0, 3).map(u => (
                                <span
                                    key={u.label}
                                    className="rounded-md bg-surface-ivory px-1.5 py-0.5 text-[10px] text-slate-gray"
                                >
                                    {u.label} · {formatQty(u.qty)}
                                </span>
                            ))}
                            {row.usedBy.length > 3 && (
                                <span className="text-[10px] text-slate-gray">
                                    +{row.usedBy.length - 3}
                                </span>
                            )}
                        </div>
                    ),
                hideable: true,
                defaultHidden: true,
                hideOnMobileCard: true,
            },
        ],
        [t, showMoney],
    );

    const menuColumns = useMemo<DataTableColumn<MenuRow>[]>(
        () => [
            {
                id: "menuName",
                header: t("analyticsMenuItems"),
                cell: row => (
                    <div>
                        <div className="font-medium text-foreground">
                            {row.menuName}
                        </div>
                        {showMoney ? (
                            <div className="text-[11px] text-slate-gray">
                                {formatEtb(row.menuValue)}
                            </div>
                        ) : null}
                    </div>
                ),
                sortValue: row => row.menuName,
            },
            {
                id: "ingredient",
                header: t("analyticsIngredient"),
                cell: row => row.ingredientName,
                sortValue: row => row.ingredientName,
            },
            {
                id: "totalUsed",
                header: t("analyticsTotalUsed"),
                cell: row => `${formatQty(row.totalQty)} ${row.unit}`,
                sortValue: row => row.totalQty,
                className: "whitespace-nowrap",
            },
            {
                id: "avgPerDay",
                header: t("analyticsAvgPerDay"),
                cell: row =>
                    `${formatQty(row.totalQty / daysCount)} ${row.unit}`,
                sortValue: row => row.totalQty / daysCount,
                className: "whitespace-nowrap",
            },
            ...(showMoney
                ? [
                      {
                          id: "value",
                          header: t("analyticsValue"),
                          cell: (row: MenuRow) => formatEtb(row.value),
                          sortValue: (row: MenuRow) => row.value,
                          className: "whitespace-nowrap",
                      } satisfies DataTableColumn<MenuRow>,
                  ]
                : []),
            {
                id: "trend",
                header: t("analyticsTrend"),
                cell: row => <ItemSparkline values={row.daily} />,
            },
        ],
        [t, daysCount, showMoney],
    );

    return { columns, menuColumns };
}
