"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type { InventoryYieldTest } from "@/context/services/inventoryApi";
import {
    Field,
    IngredientSelect,
} from "@/domains/inventory/ui/board/InventoryBoardShared";
import {
    PrimaryActionButton,
    parsePositiveQty,
} from "@/domains/inventory/ui/board/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatEtb, formatQty } from "@/lib/money";
import { ChefHat, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Dispatch, FormEvent, SetStateAction } from "react";

type YieldForm = {
    ingredientId: string;
    purchasedQuantity: string;
    usableQuantity: string;
    unit: string;
    writeOffTrim: boolean;
    note: string;
};

type Props = {
    yieldForm: YieldForm;
    setYieldForm: Dispatch<SetStateAction<YieldForm>>;
    ingredientOptions: Array<{
        id: string;
        name: string;
        unit: string;
        unitCost?: number;
    }>;
    yieldTried: boolean;
    selectedYield:
        | { name: string; unit: string; unitCost: number }
        | null
        | undefined;
    yieldTrim: number;
    yieldPctPreview: number | null;
    yieldEpCostPreview: number | null;
    showMoney: boolean;
    yieldSheetOpen: boolean;
    editingYieldId: string | null;
    yieldTestsLoading: boolean;
    yieldTests: InventoryYieldTest[];
    yieldingIsLoading: boolean;
    updatingYieldIsLoading: boolean;
    onSubmitYield: (e: FormEvent) => void;
    onEditYield: (row: InventoryYieldTest) => void;
    onDeleteYield: (row: InventoryYieldTest) => void;
    onOpenNewYield: () => void;
    onCloseYieldSheet: () => void;
};

export default function InventoryYieldPanel({
    yieldForm,
    setYieldForm,
    ingredientOptions,
    yieldTried,
    selectedYield,
    yieldTrim,
    yieldPctPreview,
    yieldEpCostPreview,
    showMoney,
    yieldSheetOpen,
    editingYieldId,
    yieldTestsLoading,
    yieldTests,
    yieldingIsLoading,
    updatingYieldIsLoading,
    onSubmitYield,
    onEditYield,
    onDeleteYield,
    onOpenNewYield,
    onCloseYieldSheet,
}: Props) {
    const t = useTranslations("inventory");

    return (
        <>
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {t("registeredYields")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-slate-gray">
                            {t("yieldHint")}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onOpenNewYield}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[13px] font-semibold text-white hover:opacity-90"
                    >
                        <Plus className="size-4" />
                        {t("addYieldTest")}
                    </button>
                </div>

                {yieldTestsLoading ? (
                    <div className="flex min-h-[180px] items-center justify-center gap-2 rounded-2xl border border-hairline bg-card text-[13px] text-slate-gray">
                        <RestorchSpinner className="size-4" />
                        {t("loadingYields")}
                    </div>
                ) : yieldTests.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card px-4 py-12 text-center">
                        <ChefHat className="mx-auto size-9 text-amber-600/50" />
                        <p className="mt-3 text-[14px] font-medium text-foreground">
                            {t("emptyYields")}
                        </p>
                        <button
                            type="button"
                            onClick={onOpenNewYield}
                            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline px-3 text-[12px] font-semibold hover:bg-secondary"
                        >
                            <Plus className="size-3.5" />
                            {t("addYieldTest")}
                        </button>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                                <thead>
                                    <tr className="border-b border-hairline bg-secondary/50 text-[11px] font-medium uppercase tracking-wide text-slate-gray sm:text-[12px]">
                                        <th className="px-3 py-3 sm:px-5">
                                            {t("colName")}
                                        </th>
                                        <th className="px-3 py-3 sm:px-4">
                                            {t("fieldPurchasedQty")}
                                        </th>
                                        <th className="px-3 py-3 sm:px-4">
                                            {t("fieldUsableQty")}
                                        </th>
                                        <th className="px-3 py-3 sm:px-4">
                                            {t("yieldPercent")}
                                        </th>
                                        {showMoney ? (
                                            <th className="hidden px-3 py-3 sm:table-cell sm:px-4">
                                                {t("epUnitCost")}
                                            </th>
                                        ) : null}
                                        <th className="hidden px-3 py-3 md:table-cell md:px-4">
                                            {t("colWhen")}
                                        </th>
                                        <th className="px-3 py-3 text-right sm:px-5">
                                            {t("colActions")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {yieldTests.map(row => (
                                        <tr
                                            key={row.id}
                                            className="hover:bg-secondary/30"
                                        >
                                            <td className="px-3 py-3 font-medium sm:px-5">
                                                {row.ingredient.name}
                                                <span className="mt-0.5 block text-[11px] font-normal text-slate-gray">
                                                    {row.ingredient.unit}
                                                    {row.wroteOffTrim
                                                        ? ` · ${t("trimWrittenOff")}`
                                                        : ""}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3 tabular-nums sm:px-4">
                                                {formatQty(
                                                    row.purchasedQuantity,
                                                )}
                                            </td>
                                            <td className="px-3 py-3 tabular-nums sm:px-4">
                                                {formatQty(row.usableQuantity)}
                                            </td>
                                            <td className="px-3 py-3 font-semibold tabular-nums sm:px-4">
                                                {Number(
                                                    row.yieldPercent,
                                                ).toFixed(1)}
                                                %
                                            </td>
                                            {showMoney ? (
                                                <td className="hidden px-3 py-3 tabular-nums sm:table-cell sm:px-4">
                                                    {formatEtb(row.epUnitCost)}
                                                </td>
                                            ) : null}
                                            <td className="hidden px-3 py-3 text-slate-gray md:table-cell md:px-4">
                                                {new Date(
                                                    row.createdAt,
                                                ).toLocaleString()}
                                            </td>
                                            <td className="px-3 py-3 sm:px-5">
                                                <div className="flex items-center justify-end gap-0.5">
                                                    <button
                                                        type="button"
                                                        aria-label={t(
                                                            "editYield",
                                                        )}
                                                        className="rounded-lg p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                                                        onClick={() =>
                                                            onEditYield(row)
                                                        }
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={t(
                                                            "deleteYield",
                                                        )}
                                                        className="rounded-lg p-2 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                                        onClick={() =>
                                                            onDeleteYield(row)
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {yieldSheetOpen ? (
                    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200">
                        <button
                            type="button"
                            aria-label={t("closeAria")}
                            className="absolute inset-0 cursor-default"
                            onClick={onCloseYieldSheet}
                        />
                        <aside className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md">
                            <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3.5 sm:px-5">
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                                        <ChefHat className="size-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="truncate text-[15px] font-bold text-foreground">
                                            {editingYieldId
                                                ? t("yieldEditTitle")
                                                : t("yieldTitle")}
                                        </h3>
                                        <p className="truncate text-[11px] text-slate-gray">
                                            {t("yieldPriceHint")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={onCloseYieldSheet}
                                    className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                                >
                                    <X className="size-5" />
                                </button>
                            </div>

                            <form
                                onSubmit={onSubmitYield}
                                className="flex min-h-0 flex-1 flex-col"
                            >
                                <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5">
                                    <IngredientSelect
                                        label={t("fieldIngredient")}
                                        placeholder={t("selectIngredient")}
                                        value={yieldForm.ingredientId}
                                        options={ingredientOptions}
                                        error={
                                            yieldTried &&
                                            !yieldForm.ingredientId
                                                ? t("errPickIngredient")
                                                : undefined
                                        }
                                        onChange={v => {
                                            if (editingYieldId) return;
                                            setYieldForm(s => ({
                                                ...s,
                                                ingredientId: v,
                                                unit:
                                                    ingredientOptions.find(
                                                        i => i.id === v,
                                                    )?.unit ?? "",
                                            }));
                                        }}
                                    />
                                    <div className="space-y-1 text-[12px]">
                                        <span className="font-medium text-slate-gray">
                                            {t("colUnit")}
                                        </span>
                                        <UnitPicker
                                            baseUnit={selectedYield?.unit ?? ""}
                                            value={
                                                yieldForm.unit ||
                                                selectedYield?.unit ||
                                                ""
                                            }
                                            onChange={v =>
                                                setYieldForm(s => ({
                                                    ...s,
                                                    unit: v,
                                                }))
                                            }
                                            disabled={!selectedYield}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <Field
                                            label={t("fieldPurchasedQty")}
                                            value={yieldForm.purchasedQuantity}
                                            onChange={v =>
                                                setYieldForm(s => ({
                                                    ...s,
                                                    purchasedQuantity: v,
                                                }))
                                            }
                                            type="number"
                                            error={
                                                yieldTried &&
                                                parsePositiveQty(
                                                    yieldForm.purchasedQuantity,
                                                ) == null
                                                    ? t("errQtyRequired")
                                                    : undefined
                                            }
                                        />
                                        <Field
                                            label={t("fieldUsableQty")}
                                            value={yieldForm.usableQuantity}
                                            onChange={v =>
                                                setYieldForm(s => ({
                                                    ...s,
                                                    usableQuantity: v,
                                                }))
                                            }
                                            type="number"
                                            error={
                                                yieldTried &&
                                                parsePositiveQty(
                                                    yieldForm.usableQuantity,
                                                ) == null
                                                    ? t("errQtyRequired")
                                                    : undefined
                                            }
                                        />
                                    </div>
                                    {!editingYieldId ? (
                                        <label className="flex items-start gap-2 rounded-xl border border-hairline bg-secondary/30 px-3 py-2.5 text-[12px]">
                                            <input
                                                type="checkbox"
                                                checked={yieldForm.writeOffTrim}
                                                onChange={e =>
                                                    setYieldForm(s => ({
                                                        ...s,
                                                        writeOffTrim:
                                                            e.target.checked,
                                                    }))
                                                }
                                                className="mt-0.5 size-4 shrink-0 rounded border-hairline"
                                            />
                                            <span>
                                                {t("fieldWriteOffTrim")}
                                            </span>
                                        </label>
                                    ) : null}
                                    <Field
                                        label={t("colNote")}
                                        value={yieldForm.note}
                                        onChange={v =>
                                            setYieldForm(s => ({
                                                ...s,
                                                note: v,
                                            }))
                                        }
                                    />
                                    {yieldPctPreview != null &&
                                    selectedYield ? (
                                        <div className="space-y-1.5 rounded-xl bg-secondary/40 px-3 py-2.5 text-[12px]">
                                            <div className="flex justify-between gap-2">
                                                <span className="text-slate-gray">
                                                    {t("yieldPercent")}
                                                </span>
                                                <span className="font-semibold tabular-nums">
                                                    {yieldPctPreview.toFixed(1)}
                                                    %
                                                </span>
                                            </div>
                                            {showMoney ? (
                                                <>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-slate-gray">
                                                            {t("apUnitCost")}
                                                        </span>
                                                        <span className="tabular-nums">
                                                            {formatEtb(
                                                                selectedYield.unitCost,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between gap-2">
                                                        <span className="text-slate-gray">
                                                            {t("epUnitCost")}
                                                        </span>
                                                        <span className="font-semibold tabular-nums">
                                                            {yieldEpCostPreview !=
                                                            null
                                                                ? formatEtb(
                                                                      yieldEpCostPreview,
                                                                  )
                                                                : "—"}
                                                        </span>
                                                    </div>
                                                </>
                                            ) : null}
                                            <div className="flex justify-between gap-2">
                                                <span className="text-slate-gray">
                                                    {t("trimQty")}
                                                </span>
                                                <span className="tabular-nums">
                                                    {formatQty(yieldTrim)}{" "}
                                                    {selectedYield.unit}
                                                </span>
                                            </div>
                                        </div>
                                    ) : null}
                                </div>

                                <div className="flex flex-col-reverse gap-2 border-t border-hairline px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
                                    <button
                                        type="button"
                                        onClick={onCloseYieldSheet}
                                        className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium hover:bg-secondary"
                                    >
                                        {t("cancelEditYield")}
                                    </button>
                                    <PrimaryActionButton
                                        loading={
                                            yieldingIsLoading ||
                                            updatingYieldIsLoading
                                        }
                                        className="h-10 sm:min-w-[140px]"
                                    >
                                        {yieldingIsLoading ||
                                        updatingYieldIsLoading ? (
                                            <RestorchSpinner className="size-4" />
                                        ) : null}
                                        {editingYieldId
                                            ? t("saveYieldTest")
                                            : t("postYieldTest")}
                                    </PrimaryActionButton>
                                </div>
                            </form>
                        </aside>
                    </div>
                ) : null}
            </div>
        </>
    );
}
