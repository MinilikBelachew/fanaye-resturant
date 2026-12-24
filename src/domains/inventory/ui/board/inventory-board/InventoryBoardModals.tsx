"use client";

import { Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryCategoryItem,
    InventoryIngredient,
    InventoryItemKind,
    InventoryLocation,
    InventoryUnit,
} from "@/context/services/inventoryApi";
import type { InventoryPreset } from "@/domains/inventory/application/inventoryPresets";
import { Field } from "@/domains/inventory/ui/board/InventoryBoardShared";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { CategoryManagerModal } from "@/domains/inventory/ui/materials/CategoryManagerModal";
import { DriverManagementModal } from "@/domains/inventory/ui/materials/DriverManagementModal";
import { ItemImagePicker } from "@/domains/inventory/ui/materials/ItemImagePicker";
import { UnitManagerModal } from "@/domains/inventory/ui/materials/UnitManagerModal";
import { VendorManagerSheet } from "@/domains/inventory/ui/materials/VendorManagerSheet";
import { cn } from "@/lib/utils";
import type {
    ConfirmDialogState,
    EditIngredientFormState,
} from "./inventoryBoardTypes";

type InventoryBoardModalsProps = {
    editingLocation: InventoryLocation | null;
    setEditingLocation: (loc: InventoryLocation | null) => void;
    editName: string;
    setEditName: (v: string) => void;
    editCode: string;
    setEditCode: (v: string) => void;
    onSaveLocationEdit: (e: React.FormEvent) => void;
    updatingLocationIsLoading: boolean;
    canOperateCentral: boolean;
    disablingMainIsLoading: boolean;
    onDisableMainWarehouse: () => void;

    editingIngredient: InventoryIngredient | null;
    setEditingIngredient: (ing: InventoryIngredient | null) => void;
    editIngForm: EditIngredientFormState;
    setEditIngForm: React.Dispatch<
        React.SetStateAction<EditIngredientFormState>
    >;
    onSaveIngredientEdit: (e: React.FormEvent) => void;
    updatingIngredientIsLoading: boolean;
    unitOptions: InventoryUnit[];
    dbCategories: InventoryCategoryItem[];
    showMoney: boolean;
    canEditOpeningStock: boolean;
    stockTargetName: string;

    confirmDialog: ConfirmDialogState | null;
    setConfirmDialog: (d: ConfirmDialogState | null) => void;
    confirmBusy: boolean;
    deletingIngredientIsLoading: boolean;
    deletingYieldIsLoading: boolean;
    yieldingIsLoading: boolean;
    updatingYieldIsLoading: boolean;
    onRunConfirm: () => void;

    categoryModalOpen: boolean;
    setCategoryModalOpen: (open: boolean) => void;
    onSelectCategoryFromModal: (categoryId: string) => void;
    unitModalOpen: boolean;
    setUnitModalOpen: (open: boolean) => void;
    vendorModalOpen: boolean;
    setVendorModalOpen: (open: boolean) => void;
    driverModalOpen: boolean;
    setDriverModalOpen: (open: boolean) => void;

    showDisableWarehouseModal: boolean;
    setShowDisableWarehouseModal: (open: boolean) => void;
    onExecuteDisableMainWarehouse: () => void;
};

export function InventoryBoardModals({
    editingLocation,
    setEditingLocation,
    editName,
    setEditName,
    editCode,
    setEditCode,
    onSaveLocationEdit,
    updatingLocationIsLoading,
    canOperateCentral,
    disablingMainIsLoading,
    onDisableMainWarehouse,
    editingIngredient,
    setEditingIngredient,
    editIngForm,
    setEditIngForm,
    onSaveIngredientEdit,
    updatingIngredientIsLoading,
    unitOptions,
    dbCategories,
    showMoney,
    canEditOpeningStock,
    stockTargetName,
    confirmDialog,
    setConfirmDialog,
    confirmBusy,
    deletingIngredientIsLoading,
    deletingYieldIsLoading,
    yieldingIsLoading,
    updatingYieldIsLoading,
    onRunConfirm,
    categoryModalOpen,
    setCategoryModalOpen,
    onSelectCategoryFromModal,
    unitModalOpen,
    setUnitModalOpen,
    vendorModalOpen,
    setVendorModalOpen,
    driverModalOpen,
    setDriverModalOpen,
    showDisableWarehouseModal,
    setShowDisableWarehouseModal,
    onExecuteDisableMainWarehouse,
}: InventoryBoardModalsProps) {
    const t = useTranslations("inventory");

    return (
        <>
            {editingLocation ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <form
                        onSubmit={onSaveLocationEdit}
                        className="w-full max-w-md space-y-3 rounded-2xl border border-hairline bg-card p-5 shadow-xl"
                    >
                        <h3 className="text-[15px] font-semibold">
                            {t("editStoreTitle")}
                        </h3>
                        <p className="text-[12px] text-slate-gray">
                            {t("editStoreHint")}
                        </p>
                        <label className="block space-y-1 text-[12px]">
                            <span className="font-medium text-slate-gray">
                                {t("fieldStoreName")}
                            </span>
                            <input
                                required
                                value={editName}
                                onChange={e => setEditName(e.target.value)}
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                            />
                        </label>
                        <label className="block space-y-1 text-[12px]">
                            <span className="font-medium text-slate-gray">
                                {t("fieldStoreCode")}
                            </span>
                            <input
                                value={editCode}
                                onChange={e => setEditCode(e.target.value)}
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] uppercase"
                            />
                        </label>
                        <div className="flex items-center justify-between gap-2 pt-1">
                            {editingLocation.type === "MAIN_WAREHOUSE" &&
                            canOperateCentral ? (
                                <button
                                    type="button"
                                    disabled={disablingMainIsLoading}
                                    onClick={() => {
                                        setEditingLocation(null);
                                        onDisableMainWarehouse();
                                    }}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-[13px] font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-400"
                                >
                                    {disablingMainIsLoading ? (
                                        <RestorchSpinner className="size-3.5 " />
                                    ) : (
                                        <Trash2 className="size-3.5" />
                                    )}
                                    {t("disableMainAction") || "Turn off main"}
                                </button>
                            ) : null}
                            <div className="flex items-center gap-2 ml-auto">
                                <button
                                    type="button"
                                    className="h-10 rounded-xl border border-hairline px-3 text-[13px]"
                                    onClick={() => setEditingLocation(null)}
                                >
                                    {t("cancelEditStore")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={updatingLocationIsLoading}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 text-[13px] font-semibold text-white disabled:opacity-60"
                                >
                                    {updatingLocationIsLoading ? (
                                        <RestorchSpinner className="size-3.5 " />
                                    ) : null}
                                    {t("saveStore")}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            ) : null}

            {editingIngredient ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <form
                        onSubmit={onSaveIngredientEdit}
                        className="w-full max-w-md space-y-3 rounded-2xl border border-hairline bg-card p-5 shadow-xl"
                    >
                        <h3 className="text-[15px] font-semibold">
                            {t("editIngredientTitle")}
                        </h3>
                        <div className="space-y-1 text-[12px]">
                            <span className="font-medium text-slate-gray">
                                {t("fieldImage")}
                            </span>
                            <ItemImagePicker
                                value={editIngForm.imageUrl}
                                onChange={url =>
                                    setEditIngForm(s => ({
                                        ...s,
                                        imageUrl: url,
                                    }))
                                }
                                itemName={editIngForm.name}
                                onSelectPreset={(preset: InventoryPreset) => {
                                    setEditIngForm(s => ({
                                        ...s,
                                        imageUrl: preset.imageUrl,
                                    }));
                                }}
                            />
                        </div>
                        <Field
                            label={t("fieldName")}
                            value={editIngForm.name}
                            onChange={v =>
                                setEditIngForm(s => ({ ...s, name: v }))
                            }
                            required
                        />
                        <div className="space-y-1 text-[12px]">
                            <span className="font-medium text-slate-gray">
                                {t("fieldUnit")}
                            </span>
                            <InventoryNiceSelect
                                value={editIngForm.unit}
                                placeholder={t("fieldUnit")}
                                options={
                                    unitOptions.length === 0
                                        ? [{ value: "kg", label: "kg" }]
                                        : unitOptions.map(u => ({
                                              value: u.code,
                                              label: `${u.name} (${u.code})`,
                                          }))
                                }
                                onChange={v =>
                                    setEditIngForm(s => ({ ...s, unit: v }))
                                }
                            />
                        </div>
                        <div className="space-y-1 text-[12px]">
                            <span className="font-medium text-slate-gray">
                                {t("fieldItemKind")}
                            </span>
                            <InventoryNiceSelect
                                value={editIngForm.itemKind}
                                placeholder={t("fieldItemKind")}
                                options={[
                                    { value: "RAW", label: t("itemKindRaw") },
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
                                    setEditIngForm(s => ({
                                        ...s,
                                        itemKind: v as InventoryItemKind,
                                    }))
                                }
                            />
                        </div>
                        {showMoney ? (
                            <Field
                                label={t("fieldUnitCost")}
                                value={editIngForm.unitCost}
                                onChange={v =>
                                    setEditIngForm(s => ({
                                        ...s,
                                        unitCost: v,
                                    }))
                                }
                                type="number"
                            />
                        ) : null}
                        <Field
                            label={t("fieldParLevel")}
                            value={editIngForm.parLevel}
                            onChange={v =>
                                setEditIngForm(s => ({ ...s, parLevel: v }))
                            }
                            type="number"
                        />
                        {canEditOpeningStock ? (
                            <Field
                                label={t("fieldEditOpeningQty", {
                                    location: stockTargetName,
                                })}
                                hint={t("fieldEditOpeningHint")}
                                value={editIngForm.openingQty}
                                onChange={v =>
                                    setEditIngForm(s => ({
                                        ...s,
                                        openingQty: v,
                                    }))
                                }
                                type="number"
                            />
                        ) : null}
                        <div className="flex justify-end gap-2 pt-1">
                            <button
                                type="button"
                                className="h-10 rounded-xl border border-hairline px-3 text-[13px]"
                                onClick={() => setEditingIngredient(null)}
                            >
                                {t("cancelEditIngredient")}
                            </button>
                            <button
                                type="submit"
                                disabled={updatingIngredientIsLoading}
                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 text-[13px] font-semibold text-white disabled:opacity-60"
                            >
                                {updatingIngredientIsLoading ? (
                                    <RestorchSpinner className="size-3.5 " />
                                ) : null}
                                {t("saveIngredient")}
                            </button>
                        </div>
                    </form>
                </div>
            ) : null}

            {confirmDialog ? (
                <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-card p-5 shadow-xl">
                        <div>
                            <h3 className="text-[15px] font-semibold text-foreground">
                                {confirmDialog.title}
                            </h3>
                            <p className="mt-2 text-[13px] leading-relaxed text-slate-gray">
                                {confirmDialog.body}
                            </p>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={confirmBusy}
                                className="h-10 rounded-xl border border-hairline px-3.5 text-[13px]"
                                onClick={() => setConfirmDialog(null)}
                            >
                                {t("cancelConfirm")}
                            </button>
                            <button
                                type="button"
                                disabled={
                                    confirmBusy ||
                                    deletingIngredientIsLoading ||
                                    deletingYieldIsLoading ||
                                    yieldingIsLoading ||
                                    updatingYieldIsLoading
                                }
                                onClick={onRunConfirm}
                                className={cn(
                                    "inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold text-white disabled:opacity-60",
                                    confirmDialog.danger
                                        ? "bg-rose-600 hover:bg-rose-700"
                                        : "bg-emerald-600 hover:bg-emerald-700",
                                )}
                            >
                                {confirmBusy ? (
                                    <RestorchSpinner className="size-3.5 " />
                                ) : null}
                                {confirmDialog.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Edit Item Modal */}
            {editingIngredient ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <form
                        onSubmit={onSaveIngredientEdit}
                        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-hairline bg-card shadow-2xl overflow-hidden"
                    >
                        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
                            <h3 className="text-[16px] font-semibold text-foreground">
                                {t("editIngredient")}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setEditingIngredient(null)}
                                className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            <div className="space-y-1 text-[12px]">
                                <span className="font-medium text-slate-gray">
                                    {t("fieldImage")}
                                </span>
                                <ItemImagePicker
                                    value={editIngForm.imageUrl}
                                    onChange={url =>
                                        setEditIngForm(s => ({
                                            ...s,
                                            imageUrl: url,
                                        }))
                                    }
                                    itemName={editIngForm.name}
                                    onSelectPreset={preset => {
                                        const matchingDbCat = dbCategories.find(
                                            c => c.code === preset.category,
                                        );
                                        setEditIngForm(s => ({
                                            ...s,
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
                                value={editIngForm.name}
                                onChange={v =>
                                    setEditIngForm(s => ({ ...s, name: v }))
                                }
                                required
                            />

                            <div className="space-y-1 text-[12px]">
                                <div className="flex items-center justify-between">
                                    <span className="font-medium text-slate-gray">
                                        Category
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCategoryModalOpen(true)
                                        }
                                        className="text-[11px] text-emerald-600 hover:underline"
                                    >
                                        + New Category
                                    </button>
                                </div>
                                <InventoryNiceSelect
                                    value={editIngForm.categoryId || "__none__"}
                                    placeholder="Select category..."
                                    options={[
                                        {
                                            value: "__none__",
                                            label: "Select category...",
                                        },
                                        ...dbCategories.map(c => ({
                                            value: c.id,
                                            label: c.amharicName
                                                ? `${c.name} (${c.amharicName})`
                                                : c.name,
                                        })),
                                    ]}
                                    onChange={v =>
                                        setEditIngForm(s => ({
                                            ...s,
                                            categoryId:
                                                v === "__none__" ? "" : v,
                                        }))
                                    }
                                />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("fieldUnit")}
                                    </span>
                                    <InventoryNiceSelect
                                        value={editIngForm.unit}
                                        placeholder={t("fieldUnit")}
                                        options={
                                            unitOptions.length === 0
                                                ? [{ value: "kg", label: "kg" }]
                                                : unitOptions.map(u => ({
                                                      value: u.code,
                                                      label: `${u.name} (${u.code})`,
                                                  }))
                                        }
                                        onChange={v =>
                                            setEditIngForm(s => ({
                                                ...s,
                                                unit: v,
                                            }))
                                        }
                                    />
                                </div>

                                <div className="space-y-1 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("fieldItemKind")}
                                    </span>
                                    <InventoryNiceSelect
                                        value={editIngForm.itemKind}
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
                                            setEditIngForm(s => ({
                                                ...s,
                                                itemKind:
                                                    v as InventoryItemKind,
                                            }))
                                        }
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                {showMoney ? (
                                    <Field
                                        label={t("fieldUnitCost")}
                                        value={editIngForm.unitCost}
                                        onChange={v =>
                                            setEditIngForm(s => ({
                                                ...s,
                                                unitCost: v,
                                            }))
                                        }
                                        type="number"
                                    />
                                ) : null}

                                <Field
                                    label={t("fieldParLevel")}
                                    value={editIngForm.parLevel}
                                    onChange={v =>
                                        setEditIngForm(s => ({
                                            ...s,
                                            parLevel: v,
                                        }))
                                    }
                                    type="number"
                                />
                            </div>

                            {canEditOpeningStock ? (
                                <Field
                                    label={t("fieldEditOpeningQty", {
                                        location: stockTargetName,
                                    })}
                                    hint={t("fieldEditOpeningHint")}
                                    value={editIngForm.openingQty}
                                    onChange={v =>
                                        setEditIngForm(s => ({
                                            ...s,
                                            openingQty: v,
                                        }))
                                    }
                                    type="number"
                                />
                            ) : null}
                        </div>

                        <div className="flex justify-end gap-2 border-t border-hairline px-6 py-3 bg-secondary/20">
                            <button
                                type="button"
                                onClick={() => setEditingIngredient(null)}
                                className="rounded-xl border border-hairline bg-card px-4 py-2 text-[13px] font-medium hover:bg-secondary text-slate-gray"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={updatingIngredientIsLoading}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-[13px] font-semibold text-white shadow-xs disabled:opacity-60"
                            >
                                {updatingIngredientIsLoading ? (
                                    <RestorchSpinner className="size-4 " />
                                ) : null}
                                <span>{t("save")}</span>
                            </button>
                        </div>
                    </form>
                </div>
            ) : null}

            <CategoryManagerModal
                open={categoryModalOpen}
                onClose={() => setCategoryModalOpen(false)}
                onSelectCategory={cat => onSelectCategoryFromModal(cat.id)}
            />

            <UnitManagerModal
                open={unitModalOpen}
                onClose={() => setUnitModalOpen(false)}
            />

            <VendorManagerSheet
                open={vendorModalOpen}
                onClose={() => setVendorModalOpen(false)}
            />

            <DriverManagementModal
                open={driverModalOpen}
                onClose={() => setDriverModalOpen(false)}
            />

            {showDisableWarehouseModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-2xl border border-hairline bg-card p-6 shadow-2xl space-y-4">
                        <div className="space-y-1.5">
                            <h3 className="text-[15px] font-semibold text-foreground">
                                {t("disableMainConfirm") ||
                                    "Turn Off Main Warehouse?"}
                            </h3>
                            <p className="text-[13px] text-slate-gray leading-relaxed">
                                {
                                    "This switches back to restaurant stores only. The main warehouse must be empty with no pending transfers or supply requests."
                                }
                            </p>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowDisableWarehouseModal(false)
                                }
                                className="rounded-xl border border-hairline bg-card px-4 py-2 text-[13px] font-medium hover:bg-secondary text-foreground transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={disablingMainIsLoading}
                                onClick={onExecuteDisableMainWarehouse}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-[13px] font-semibold text-white shadow-xs disabled:opacity-60 transition-colors"
                            >
                                {disablingMainIsLoading
                                    ? "Disabling..."
                                    : t("disableMainAction") || "Turn off main"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
