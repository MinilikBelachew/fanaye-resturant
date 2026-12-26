"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryIngredient,
    InventoryItemKind,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import type { InventoryPreset } from "@/domains/inventory/application/inventoryPresets";
import {
    EmptyRow,
    Field,
    LoadingRow,
} from "@/domains/inventory/ui/board/InventoryBoardShared";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import {
    ItemImagePicker,
    ItemThumbnail,
} from "@/domains/inventory/ui/materials/ItemImagePicker";
import { formatEtb } from "@/lib/money";
import { Pencil, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Dispatch, FormEvent, SetStateAction } from "react";

type IngForm = {
    name: string;
    unit: string;
    itemKind: InventoryItemKind;
    unitCost: string;
    parLevel: string;
    initialQty: string;
    imageUrl: string;
    categoryId: string;
};

type Props = {
    isLoading: boolean;
    rows: InventoryIngredient[];
    showMoney: boolean;
    canManageCatalog: boolean;
    canCreateItem: boolean;
    canOperateCentral: boolean;
    isNetwork: boolean;
    stockTargetName: string;
    conversions: InventoryUnitConversion[];
    unitOptions: Array<{ code: string; name: string }>;
    dbCategories: Array<{
        id: string;
        name: string;
        code?: string | null;
        amharicName?: string | null;
    }>;
    addItemSheetOpen: boolean;
    setAddItemSheetOpen: (open: boolean) => void;
    ingForm: IngForm;
    setIngForm: Dispatch<SetStateAction<IngForm>>;
    creatingIsLoading: boolean;
    openingQty: number;
    openingValue: number;
    onCreateIngredient: (e: FormEvent) => void;
    onEdit: (row: InventoryIngredient) => void;
    onDelete: (row: InventoryIngredient) => void;
    setCategoryModalOpen: (open: boolean) => void;
};

export default function InventoryIngredientsTab({
    isLoading: ingredientsIsLoading,
    rows,
    showMoney,
    canManageCatalog,
    canCreateItem,
    canOperateCentral,
    isNetwork,
    stockTargetName,
    conversions,
    unitOptions,
    dbCategories,
    addItemSheetOpen,
    setAddItemSheetOpen,
    ingForm,
    setIngForm,
    creatingIsLoading,
    openingQty,
    openingValue,
    onCreateIngredient,
    onEdit,
    onDelete,
    setCategoryModalOpen,
}: Props) {
    const t = useTranslations("inventory");

    const emptyColSpan = 3 + (showMoney ? 2 : 0) + (canManageCatalog ? 1 : 0);

    return (
        <>
            <div className="space-y-5">
                {ingredientsIsLoading ? (
                    <div className="overflow-hidden rounded-2xl border border-hairline">
                        <LoadingRow />
                    </div>
                ) : rows.length === 0 ? (
                    <div className="overflow-hidden rounded-2xl border border-hairline">
                        <table className="w-full text-left text-[13px]">
                            <tbody>
                                <EmptyRow
                                    text={t("emptyIngredients")}
                                    colSpan={emptyColSpan}
                                />
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <>
                        {/* Mobile: stacked cards */}
                        <div className="space-y-2 md:hidden">
                            {rows.map(row => (
                                <article
                                    key={row.id}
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
                                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                                        <span className="text-[11px] text-slate-gray">
                                                            {row.itemKind}
                                                        </span>
                                                        {row.category ? (
                                                            <span className="rounded-md bg-secondary/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-gray">
                                                                {
                                                                    row.category
                                                                        .name
                                                                }
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                                {canManageCatalog ? (
                                                    <div className="flex shrink-0 items-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            aria-label={t(
                                                                "editIngredient",
                                                            )}
                                                            className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                                                            onClick={() =>
                                                                onEdit(row)
                                                            }
                                                        >
                                                            <Pencil className="size-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            aria-label={t(
                                                                "deleteIngredient",
                                                            )}
                                                            className="rounded-lg p-1.5 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                                            onClick={() =>
                                                                onDelete(row)
                                                            }
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    </div>
                                                ) : null}
                                            </div>
                                            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                                                <div className="min-w-0">
                                                    <dt className="text-slate-gray">
                                                        {t("colUnit")}
                                                    </dt>
                                                    <dd className="truncate font-medium text-foreground">
                                                        {row.unit}
                                                    </dd>
                                                </div>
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
                                                                {row.standardYieldPercent !=
                                                                    null &&
                                                                row.standardYieldPercent >
                                                                    0 ? (
                                                                    <span className="mt-0.5 block text-[10px] text-slate-gray">
                                                                        {Number(
                                                                            row.standardYieldPercent,
                                                                        ).toFixed(
                                                                            0,
                                                                        )}
                                                                        % →{" "}
                                                                        {formatEtb(
                                                                            row.usableUnitCost ??
                                                                                row.unitCost,
                                                                        )}{" "}
                                                                        EP
                                                                    </span>
                                                                ) : null}
                                                            </dd>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <dt className="text-slate-gray">
                                                                {t("colValue")}
                                                            </dt>
                                                            <dd className="truncate font-semibold tabular-nums text-foreground">
                                                                {formatEtb(
                                                                    row.stockValue ??
                                                                        row.onHandQty *
                                                                            row.unitCost,
                                                                )}
                                                            </dd>
                                                        </div>
                                                    </>
                                                ) : null}
                                            </dl>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {/* Desktop / tablet: table */}
                        <div className="hidden overflow-hidden rounded-2xl border border-hairline md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[560px] text-left text-[13px]">
                                    <thead className="bg-surface-ivory text-slate-gray">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                {t("colName")}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t("colUnit")}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t("colOnHand")}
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
                                            {canManageCatalog ? (
                                                <th className="px-4 py-3 font-medium text-right">
                                                    {t("colActions")}
                                                </th>
                                            ) : null}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map(row => (
                                            <tr
                                                key={row.id}
                                                className="border-t border-hairline"
                                            >
                                                <td className="px-4 py-3 font-medium">
                                                    <div className="flex items-center gap-3">
                                                        <ItemThumbnail
                                                            src={row.imageUrl}
                                                            name={row.name}
                                                            className="size-10"
                                                        />
                                                        <div>
                                                            <span className="font-semibold text-foreground">
                                                                {row.name}
                                                            </span>
                                                            <div className="mt-0.5 flex items-center gap-1.5">
                                                                <span className="text-[11px] text-slate-gray">
                                                                    {
                                                                        row.itemKind
                                                                    }
                                                                </span>
                                                                {row.category ? (
                                                                    <span className="rounded-md bg-secondary/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-gray">
                                                                        {
                                                                            row
                                                                                .category
                                                                                .name
                                                                        }
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {row.unit}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums">
                                                    {formatStockWithConversion(
                                                        row.onHandQty,
                                                        row.unit,
                                                        conversions,
                                                    )}
                                                </td>
                                                {showMoney ? (
                                                    <>
                                                        <td className="px-4 py-3 tabular-nums text-slate-gray">
                                                            <span>
                                                                {formatEtb(
                                                                    row.unitCost,
                                                                )}
                                                            </span>
                                                            {row.standardYieldPercent !=
                                                                null &&
                                                            row.standardYieldPercent >
                                                                0 ? (
                                                                <span className="mt-0.5 block text-[10px] text-slate-gray">
                                                                    {Number(
                                                                        row.standardYieldPercent,
                                                                    ).toFixed(
                                                                        0,
                                                                    )}
                                                                    % →{" "}
                                                                    {formatEtb(
                                                                        row.usableUnitCost ??
                                                                            row.unitCost,
                                                                    )}{" "}
                                                                    EP
                                                                </span>
                                                            ) : null}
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
                                                {canManageCatalog ? (
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <button
                                                                type="button"
                                                                aria-label={t(
                                                                    "editIngredient",
                                                                )}
                                                                className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                                                                onClick={() =>
                                                                    onEdit(row)
                                                                }
                                                            >
                                                                <Pencil className="size-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                aria-label={t(
                                                                    "deleteIngredient",
                                                                )}
                                                                className="rounded-lg p-1.5 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                                                onClick={() =>
                                                                    onDelete(
                                                                        row,
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                ) : null}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}

                {canCreateItem && addItemSheetOpen ? (
                    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
                        <div
                            className="flex-1"
                            onClick={() => setAddItemSheetOpen(false)}
                            aria-hidden="true"
                        />
                        <aside className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-background shadow-xl animate-in slide-in-from-right duration-200">
                            <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                                <h3 className="text-[15px] font-semibold text-foreground">
                                    {t("addIngredient")}
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => setAddItemSheetOpen(false)}
                                    className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                                    aria-label={t("closeAria")}
                                >
                                    <X className="size-4" />
                                </button>
                            </div>
                            <form
                                onSubmit={onCreateIngredient}
                                className="flex-1 space-y-3 overflow-y-auto p-4"
                            >
                                {canOperateCentral && isNetwork ? (
                                    <p className="rounded-xl bg-secondary/50 px-3 py-2 text-[11px] text-slate-gray">
                                        {t("stockTargetHint", {
                                            name: stockTargetName,
                                        })}
                                    </p>
                                ) : null}
                                <div className="space-y-1 text-[12px]">
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium text-slate-gray">
                                            {t("fieldCategoryLabel")}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCategoryModalOpen(true)
                                            }
                                            className="text-[11px] text-emerald-600 hover:underline"
                                        >
                                            {t("newCategoryLink")}
                                        </button>
                                    </div>
                                    <InventoryNiceSelect
                                        value={ingForm.categoryId || "__none__"}
                                        placeholder={t(
                                            "selectCategoryPlaceholder",
                                        )}
                                        options={[
                                            {
                                                value: "__none__",
                                                label: t(
                                                    "selectCategoryPlaceholder",
                                                ),
                                            },
                                            ...dbCategories.map(c => ({
                                                value: c.id,
                                                label: c.amharicName
                                                    ? `${c.name} (${c.amharicName})`
                                                    : c.name,
                                            })),
                                        ]}
                                        onChange={v =>
                                            setIngForm(s => ({
                                                ...s,
                                                categoryId:
                                                    v === "__none__" ? "" : v,
                                            }))
                                        }
                                    />
                                </div>

                                <div className="space-y-1 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("fieldImage")}
                                    </span>
                                    <ItemImagePicker
                                        value={ingForm.imageUrl}
                                        onChange={url =>
                                            setIngForm(s => ({
                                                ...s,
                                                imageUrl: url,
                                            }))
                                        }
                                        itemName={ingForm.name}
                                        onSelectPreset={(
                                            preset: InventoryPreset,
                                        ) => {
                                            const matchingDbCat =
                                                dbCategories.find(
                                                    c =>
                                                        c.code ===
                                                        preset.category,
                                                );
                                            setIngForm(s => ({
                                                ...s,
                                                name: preset.name,
                                                unit: preset.unit,
                                                itemKind: preset.itemKind,
                                                imageUrl: preset.imageUrl,
                                                ...(matchingDbCat
                                                    ? {
                                                          categoryId:
                                                              matchingDbCat.id,
                                                      }
                                                    : {}),
                                            }));
                                        }}
                                    />
                                </div>
                                <Field
                                    label={t("fieldName")}
                                    value={ingForm.name}
                                    onChange={v =>
                                        setIngForm(s => ({ ...s, name: v }))
                                    }
                                    required
                                />
                                <div className="space-y-1 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("fieldUnit")}
                                    </span>
                                    <InventoryNiceSelect
                                        value={ingForm.unit}
                                        placeholder={t("fieldUnit")}
                                        options={
                                            unitOptions.length === 0
                                                ? [
                                                      {
                                                          value: "kg",
                                                          label: "kg",
                                                      },
                                                  ]
                                                : unitOptions.map(u => ({
                                                      value: u.code,
                                                      label: `${u.name} (${u.code})`,
                                                  }))
                                        }
                                        onChange={v =>
                                            setIngForm(s => ({
                                                ...s,
                                                unit: v,
                                            }))
                                        }
                                    />
                                    <span className="text-[11px] text-slate-gray">
                                        {t("fieldUnitHint")}
                                    </span>
                                </div>
                                <div className="space-y-1 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("fieldItemKind")}
                                    </span>
                                    <InventoryNiceSelect
                                        value={ingForm.itemKind}
                                        placeholder={t("fieldItemKind")}
                                        options={[
                                            {
                                                value: "RAW",
                                                label: t("itemKindRaw"),
                                            },
                                            {
                                                value: "PRODUCED",
                                                label: t("itemKindProduced"),
                                            },
                                            {
                                                value: "FINISHED",
                                                label: t("itemKindFinished"),
                                            },
                                        ]}
                                        onChange={v =>
                                            setIngForm(s => ({
                                                ...s,
                                                itemKind:
                                                    v as InventoryItemKind,
                                            }))
                                        }
                                    />
                                    <span className="text-[11px] text-slate-gray">
                                        {t("fieldItemKindHint")}
                                    </span>
                                </div>
                                {showMoney ? (
                                    <Field
                                        label={t("fieldUnitCost")}
                                        value={ingForm.unitCost}
                                        onChange={v =>
                                            setIngForm(s => ({
                                                ...s,
                                                unitCost: v,
                                            }))
                                        }
                                        type="number"
                                    />
                                ) : null}
                                <Field
                                    label={t("fieldParLevel")}
                                    hint={t("fieldParHint")}
                                    value={ingForm.parLevel}
                                    onChange={v =>
                                        setIngForm(s => ({
                                            ...s,
                                            parLevel: v,
                                        }))
                                    }
                                    type="number"
                                />
                                <Field
                                    label={t("fieldInitialQty")}
                                    hint={t("fieldInitialHint")}
                                    value={ingForm.initialQty}
                                    onChange={v =>
                                        setIngForm(s => ({
                                            ...s,
                                            initialQty: v,
                                        }))
                                    }
                                    type="number"
                                />
                                {showMoney && openingQty > 0 ? (
                                    <div className="rounded-xl bg-secondary/60 px-3 py-2 text-[12px]">
                                        <span className="text-slate-gray">
                                            {t("openingValue")}
                                        </span>
                                        <span className="ml-2 font-medium tabular-nums text-foreground">
                                            {formatEtb(openingValue)}
                                        </span>
                                    </div>
                                ) : null}
                                <button
                                    type="submit"
                                    disabled={creatingIsLoading}
                                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[13px] font-semibold text-white disabled:opacity-60"
                                >
                                    {creatingIsLoading ? (
                                        <RestorchSpinner className="size-4 " />
                                    ) : null}
                                    {t("create")}
                                </button>
                            </form>
                        </aside>
                    </div>
                ) : null}
            </div>
        </>
    );
}
