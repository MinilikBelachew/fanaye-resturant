"use client";

import { useTranslations } from "next-intl";
import type {
    InventoryLedgerRow,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import {
    EmptyRow,
    LoadingRow,
} from "@/domains/inventory/ui/board/InventoryBoardShared";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function InventoryLedgerTab({
    isLoading,
    rows,
    showMoney,
    conversions,
    inventoryBasePath,
    onOpenEntry,
    ledgerTypeLabel,
}: {
    isLoading: boolean;
    rows: InventoryLedgerRow[];
    showMoney: boolean;
    conversions: InventoryUnitConversion[];
    inventoryBasePath: string;
    onOpenEntry: (path: string) => void;
    ledgerTypeLabel: (type: string) => string;
}) {
    const t = useTranslations("inventory");

    if (isLoading) {
        return (
            <div className="space-y-3">
                <p className="text-[12px] text-slate-gray">{t("ledgerHint")}</p>
                <div className="overflow-hidden rounded-2xl border border-hairline">
                    <LoadingRow />
                </div>
            </div>
        );
    }

    if (rows.length === 0) {
        return (
            <div className="space-y-3">
                <p className="text-[12px] text-slate-gray">{t("ledgerHint")}</p>
                <div className="overflow-hidden rounded-2xl border border-hairline">
                    <table className="w-full text-left text-[13px]">
                        <tbody>
                            <EmptyRow
                                text={t("emptyLedger")}
                                colSpan={showMoney ? 7 : 5}
                            />
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <p className="text-[12px] text-slate-gray">{t("ledgerHint")}</p>

            {/* Mobile: stacked cards */}
            <div className="space-y-2 md:hidden">
                {rows.map(row => {
                    const unitCost = row.unitCost ?? row.unitCostSnapshot ?? 0;
                    const lineValue =
                        row.lineValue ?? row.quantityDelta * unitCost;
                    return (
                        <button
                            key={row.id}
                            type="button"
                            className="w-full rounded-2xl border border-hairline bg-card p-3 text-left shadow-xs transition-colors hover:bg-secondary/40"
                            onClick={() =>
                                onOpenEntry(
                                    `${inventoryBasePath}/ledger/${row.id}`,
                                )
                            }
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-semibold text-foreground">
                                        {row.ingredient.name}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-gray">
                                        {ledgerTypeLabel(row.entryType)}
                                        {row.location?.name
                                            ? ` · ${row.location.name}`
                                            : ""}
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        "shrink-0 text-[13px] font-semibold tabular-nums",
                                        row.quantityDelta < 0
                                            ? "text-destructive"
                                            : "text-foreground",
                                    )}
                                >
                                    {row.quantityDelta > 0 ? "+" : ""}
                                    {formatStockWithConversion(
                                        row.quantityDelta,
                                        row.ingredient.unit,
                                        conversions,
                                    )}
                                </span>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-gray">
                                <time dateTime={row.createdAt}>
                                    {new Date(row.createdAt).toLocaleString()}
                                </time>
                                {showMoney ? (
                                    <span
                                        className={cn(
                                            "font-medium tabular-nums",
                                            lineValue < 0
                                                ? "text-destructive"
                                                : "text-foreground",
                                        )}
                                    >
                                        {formatEtb(lineValue)}
                                    </span>
                                ) : null}
                            </div>
                        </button>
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
                                    {t("colWhen")}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t("colType")}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t("colIngredient")}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t("colDelta")}
                                </th>
                                {showMoney ? (
                                    <>
                                        <th className="px-4 py-3 font-medium">
                                            {t("colCost")}
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            {t("lineValue")}
                                        </th>
                                    </>
                                ) : null}
                                <th className="px-4 py-3 font-medium">
                                    {t("colStore")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(row => {
                                const unitCost =
                                    row.unitCost ?? row.unitCostSnapshot ?? 0;
                                const lineValue =
                                    row.lineValue ??
                                    row.quantityDelta * unitCost;
                                return (
                                    <tr
                                        key={row.id}
                                        className="cursor-pointer border-t border-hairline hover:bg-secondary/40"
                                        onClick={() =>
                                            onOpenEntry(
                                                `${inventoryBasePath}/ledger/${row.id}`,
                                            )
                                        }
                                    >
                                        <td className="px-4 py-3">
                                            {new Date(
                                                row.createdAt,
                                            ).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3">
                                            {ledgerTypeLabel(row.entryType)}
                                        </td>
                                        <td className="px-4 py-3">
                                            {row.ingredient.name}
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {row.quantityDelta > 0 ? "+" : ""}
                                            {formatStockWithConversion(
                                                row.quantityDelta,
                                                row.ingredient.unit,
                                                conversions,
                                            )}
                                        </td>
                                        {showMoney ? (
                                            <>
                                                <td className="px-4 py-3 tabular-nums text-slate-gray">
                                                    {formatEtb(unitCost)}
                                                </td>
                                                <td
                                                    className={cn(
                                                        "px-4 py-3 font-medium tabular-nums",
                                                        lineValue < 0
                                                            ? "text-destructive"
                                                            : "text-foreground",
                                                    )}
                                                >
                                                    {formatEtb(lineValue)}
                                                </td>
                                            </>
                                        ) : null}
                                        <td className="px-4 py-3 text-slate-gray">
                                            {row.location?.name ?? "—"}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
