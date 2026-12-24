"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import type {
    BranchAnalyticsItem,
    BranchAnalyticsMenuItem,
} from "@/context/services/inventoryApi";
import { formatEtb, formatQty } from "@/lib/money";
import { MiniStat } from "./branchAnalyticsTypes";

export function BranchAnalyticsModals({
    selected,
    onCloseSelected,
    menuSelected,
    onCloseMenuSelected,
    showMoney,
    trend,
}: {
    selected: BranchAnalyticsItem | null;
    onCloseSelected: () => void;
    menuSelected: BranchAnalyticsMenuItem | null;
    onCloseMenuSelected: () => void;
    showMoney: boolean;
    trend: { date: string; label: string }[];
}) {
    const t = useTranslations("inventory");

    return (
        <>
            {selected && (
                <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4">
                    <div className="my-8 w-full max-w-lg rounded-2xl border border-hairline bg-surface-card p-5 shadow-lg">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-base font-semibold text-foreground">
                                    {selected.name}
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-gray">
                                    {t("analyticsWhereUsed")}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={onCloseSelected}
                                className="rounded-lg p-1.5 text-slate-gray transition-colors hover:bg-surface-ivory hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                            <MiniStat
                                label={t("analyticsOnHand")}
                                value={`${formatQty(selected.onHandQty)} ${selected.unit}`}
                            />
                            <MiniStat
                                label={t("analyticsIncomingQty")}
                                value={`${formatQty(selected.incomingQty)} ${selected.unit}`}
                            />
                            <MiniStat
                                label={t("analyticsUsed")}
                                value={`${formatQty(selected.usedQty)} ${selected.unit}`}
                                sub={
                                    showMoney
                                        ? formatEtb(selected.usedValue)
                                        : undefined
                                }
                            />
                            <MiniStat
                                label={t("analyticsWaste")}
                                value={`${formatQty(selected.wasteQty)} ${selected.unit}`}
                                sub={
                                    showMoney
                                        ? formatEtb(selected.wasteValue)
                                        : undefined
                                }
                            />
                        </div>

                        <div className="mt-4">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-gray">
                                {t("analyticsWhereUsed")}
                            </h4>
                            {selected.usedBy.length === 0 ? (
                                <p className="mt-2 text-sm text-slate-gray">
                                    {t("analyticsNoBreakdown")}
                                </p>
                            ) : (
                                <ul className="mt-2 overflow-hidden rounded-xl border border-hairline">
                                    {selected.usedBy.map(u => (
                                        <li
                                            key={u.label}
                                            className="flex items-center justify-between gap-2 border-t border-hairline bg-canvas-cream px-3 py-2 text-sm first:border-t-0"
                                        >
                                            <span className="text-foreground">
                                                {u.label}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {formatQty(u.qty)}{" "}
                                                {selected.unit}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {menuSelected && (
                <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4">
                    <div className="my-8 w-full max-w-3xl rounded-2xl border border-hairline bg-surface-card p-5 shadow-lg">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-base font-semibold text-foreground">
                                    {menuSelected.name}
                                </h3>
                                {showMoney ? (
                                    <p className="mt-0.5 text-xs text-slate-gray">
                                        {t("analyticsValue")}:{" "}
                                        {formatEtb(menuSelected.value)}
                                    </p>
                                ) : null}
                            </div>
                            <button
                                type="button"
                                onClick={onCloseMenuSelected}
                                className="rounded-lg p-1.5 text-slate-gray transition-colors hover:bg-surface-ivory hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-[12px]">
                                <thead>
                                    <tr className="border-b border-hairline text-left">
                                        <th className="sticky left-0 bg-surface-card py-2 pr-3 font-medium whitespace-nowrap">
                                            {t("analyticsIngredient")}
                                        </th>
                                        {trend.map(d => (
                                            <th
                                                key={d.date}
                                                title={d.date}
                                                className="px-1.5 text-center text-[10px] font-normal text-slate-gray"
                                            >
                                                {d.label}
                                            </th>
                                        ))}
                                        <th className="py-2 pl-3 text-right font-medium whitespace-nowrap">
                                            {t("analyticsTotal")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {menuSelected.ingredients.map(ing => (
                                        <tr
                                            key={ing.ingredientId}
                                            className="border-b border-hairline last:border-b-0"
                                        >
                                            <td className="sticky left-0 bg-surface-card py-1.5 pr-3 font-medium whitespace-nowrap">
                                                {ing.name}{" "}
                                                <span className="text-slate-gray">
                                                    ({ing.unit})
                                                </span>
                                            </td>
                                            {ing.daily.map((v, i) => (
                                                <td
                                                    key={i}
                                                    className="px-1.5 py-1.5 text-center whitespace-nowrap"
                                                >
                                                    {v > 0 ? (
                                                        formatQty(v)
                                                    ) : (
                                                        <span className="text-slate-gray">
                                                            ·
                                                        </span>
                                                    )}
                                                </td>
                                            ))}
                                            <td className="py-1.5 pl-3 text-right font-semibold whitespace-nowrap">
                                                {formatQty(ing.totalQty)}{" "}
                                                {ing.unit}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
