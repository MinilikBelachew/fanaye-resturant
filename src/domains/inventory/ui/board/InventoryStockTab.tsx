"use client";

import { useTranslations } from "next-intl";
import type {
    InventoryBalanceRow,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import {
    EmptyRow,
    LoadingRow,
} from "@/domains/inventory/ui/board/InventoryBoardShared";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { formatEtb, formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";

function StockStatus({
    isLow,
    lowLabel,
    okLabel,
}: {
    isLow: boolean;
    lowLabel: string;
    okLabel: string;
}) {
    return (
        <span
            className={cn(
                "text-[11px] font-medium",
                isLow ? "text-amber-600" : "text-emerald-600",
            )}
        >
            {isLow ? lowLabel : okLabel}
        </span>
    );
}

export default function InventoryStockTab({
    isLoading,
    rows,
    showMoney,
    conversions,
}: {
    isLoading: boolean;
    rows: InventoryBalanceRow[];
    showMoney: boolean;
    conversions: InventoryUnitConversion[];
}) {
    const t = useTranslations("inventory");

    if (isLoading) {
        return (
            <div className="overflow-hidden rounded-2xl border border-hairline">
                <LoadingRow />
            </div>
        );
    }

    if (rows.length === 0) {
        return (
            <div className="overflow-hidden rounded-2xl border border-hairline">
                <table className="w-full text-left text-[13px]">
                    <tbody>
                        <EmptyRow
                            text={t("emptyStock")}
                            colSpan={showMoney ? 6 : 4}
                        />
                    </tbody>
                </table>
            </div>
        );
    }

    return (
        <>
            {/* Mobile: stacked cards */}
            <div className="space-y-2 md:hidden">
                {rows.map(row => {
                    const value =
                        row.stockValue ?? row.onHandQty * row.unitCost;
                    return (
                        <article
                            key={row.ingredientId}
                            className="rounded-2xl border border-hairline bg-card p-3 shadow-xs"
                        >
                            <div className="flex items-start gap-3">
                                <ItemThumbnail
                                    src={row.imageUrl}
                                    name={row.name}
                                    className="size-10 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-[13px] font-semibold text-foreground">
                                                {row.name}
                                            </p>
                                            {row.category ? (
                                                <p className="truncate text-[11px] text-slate-gray">
                                                    {row.category.name}
                                                </p>
                                            ) : null}
                                        </div>
                                        <StockStatus
                                            isLow={row.isLowStock}
                                            lowLabel={t("statusLow")}
                                            okLabel={t("statusOk")}
                                        />
                                    </div>
                                    <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                                        <div className="min-w-0">
                                            <dt className="text-slate-gray">
                                                {t("colOnHand")}
                                            </dt>
                                            <dd className="truncate font-medium tabular-nums text-foreground">
                                                {formatStockWithConversion(
                                                    row.onHandQty,
                                                    row.unit,
                                                    conversions,
                                                )}
                                            </dd>
                                        </div>
                                        <div className="min-w-0">
                                            <dt className="text-slate-gray">
                                                {t("colPar")}
                                            </dt>
                                            <dd className="truncate font-medium tabular-nums text-foreground">
                                                {formatQty(row.parLevel)}{" "}
                                                {row.unit}
                                            </dd>
                                        </div>
                                        {showMoney ? (
                                            <>
                                                <div className="min-w-0">
                                                    <dt className="text-slate-gray">
                                                        {t("colCost")}
                                                    </dt>
                                                    <dd className="truncate tabular-nums text-foreground">
                                                        {formatEtb(
                                                            row.unitCost,
                                                        )}
                                                        <span className="text-slate-gray">
                                                            {" "}
                                                            / {row.unit}
                                                        </span>
                                                    </dd>
                                                </div>
                                                <div className="min-w-0">
                                                    <dt className="text-slate-gray">
                                                        {t("colValue")}
                                                    </dt>
                                                    <dd className="truncate font-semibold tabular-nums text-foreground">
                                                        {formatEtb(value)}
                                                    </dd>
                                                </div>
                                            </>
                                        ) : null}
                                    </dl>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>

            {/* Desktop / tablet: table */}
            <div className="hidden overflow-hidden rounded-2xl border border-hairline md:block">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-[13px]">
                        <thead className="bg-surface-ivory text-slate-gray">
                            <tr>
                                <th className="px-4 py-3 font-medium">
                                    {t("colIngredient")}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t("colOnHand")}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t("colPar")}
                                </th>
                                {showMoney ? (
                                    <>
                                        <th className="px-4 py-3 font-medium">
                                            {t("colCost")}
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            {t("colValue")}
                                        </th>
                                    </>
                                ) : null}
                                <th className="px-4 py-3 font-medium">
                                    {t("colStatus")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(row => (
                                <tr
                                    key={row.ingredientId}
                                    className="border-t border-hairline"
                                >
                                    <td className="px-4 py-3 font-medium">
                                        <div className="flex items-center gap-3">
                                            <ItemThumbnail
                                                src={row.imageUrl}
                                                name={row.name}
                                                className="size-9"
                                            />
                                            <div>
                                                <span className="font-medium text-foreground">
                                                    {row.name}
                                                </span>
                                                {row.category ? (
                                                    <span className="block text-[11px] text-slate-gray">
                                                        {row.category.name}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 tabular-nums">
                                        {formatStockWithConversion(
                                            row.onHandQty,
                                            row.unit,
                                            conversions,
                                        )}
                                    </td>
                                    <td className="px-4 py-3 tabular-nums">
                                        {formatQty(row.parLevel)} {row.unit}
                                    </td>
                                    {showMoney ? (
                                        <>
                                            <td className="px-4 py-3 tabular-nums text-slate-gray">
                                                {formatEtb(row.unitCost)}
                                                <span className="text-[11px]">
                                                    {" "}
                                                    / {row.unit}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 font-medium tabular-nums">
                                                {formatEtb(
                                                    row.stockValue ??
                                                        row.onHandQty *
                                                            row.unitCost,
                                                )}
                                            </td>
                                        </>
                                    ) : null}
                                    <td className="px-4 py-3">
                                        <StockStatus
                                            isLow={row.isLowStock}
                                            lowLabel={t("statusLow")}
                                            okLabel={t("statusOk")}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
