"use client";

import type {
    ChangeEvent,
    Dispatch,
    FormEvent,
    ReactNode,
    RefObject,
    SetStateAction,
} from "react";
import { Plus, ShoppingBag, Store, Trash2, UploadCloud, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryIngredient,
    InventoryLocation,
    InventoryVendor,
} from "@/context/services/inventoryApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatEtb } from "@/lib/money";
import { makePurchaseLine, type PurchaseLine } from "./purchaserTypes";

type VendorFormState = {
    type: string;
    name: string;
    phone: string;
};

type NewBuySideSheetProps = {
    open: boolean;
    onClose: () => void;
    onSubmit: (e: FormEvent) => void;
    locations: InventoryLocation[];
    selectedLocationId: string;
    onSelectLocationId: (id: string) => void;
    vendorFormOpen: boolean;
    onToggleVendorForm: () => void;
    vendorForm: VendorFormState;
    setVendorForm: Dispatch<SetStateAction<VendorFormState>>;
    isCreatingVendor: boolean;
    onCreateVendor: () => void;
    vendorControls: ReactNode;
    vendorId: string;
    activeVendors: InventoryVendor[];
    onChooseVendor: (value: string) => void;
    ingredientControls: ReactNode;
    ingredients: InventoryIngredient[];
    lines: PurchaseLine[];
    setLines: Dispatch<SetStateAction<PurchaseLine[]>>;
    onUpdateLine: (id: string, patch: Partial<PurchaseLine>) => void;
    onIngredientChange: (lineId: string, ingId: string) => void;
    triedSubmit: boolean;
    validLinesCount: number;
    invoiceRef: string;
    onChangeInvoiceRef: (value: string) => void;
    note: string;
    onChangeNote: (value: string) => void;
    receiptInputId: string;
    receiptInputRef: RefObject<HTMLInputElement | null>;
    receiptUrl: string;
    onClearReceiptUrl: () => void;
    onReceiptFile: (e: ChangeEvent<HTMLInputElement>) => void;
    onPreviewReceipt: (url: string | null) => void;
    isUploadingReceipt: boolean;
    totalEstimated: number;
    isSubmitting: boolean;
};

export function NewBuySideSheet({
    open,
    onClose,
    onSubmit,
    locations,
    selectedLocationId,
    onSelectLocationId,
    vendorFormOpen,
    onToggleVendorForm,
    vendorForm,
    setVendorForm,
    isCreatingVendor,
    onCreateVendor,
    vendorControls,
    vendorId,
    activeVendors,
    onChooseVendor,
    ingredientControls,
    ingredients,
    lines,
    setLines,
    onUpdateLine,
    onIngredientChange,
    triedSubmit,
    validLinesCount,
    invoiceRef,
    onChangeInvoiceRef,
    note,
    onChangeNote,
    receiptInputId,
    receiptInputRef,
    receiptUrl,
    onClearReceiptUrl,
    onReceiptFile,
    onPreviewReceipt,
    isUploadingReceipt,
    totalEstimated,
    isSubmitting,
}: NewBuySideSheetProps) {
    const t = useTranslations("purchaser");

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
            <div className="hidden flex-1 md:block" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-2xl flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-3 sm:px-6 sm:py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                            <ShoppingBag className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
                                {t("sheetTitle")}
                            </h2>
                            <p className="text-[12px] text-slate-gray">
                                {t("sheetSubtitle")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
                        {/* Store Target */}
                        {locations.length > 1 ? (
                            <div>
                                <label className="mb-1.5 block text-[12px] font-semibold text-foreground">
                                    {t("deliverToLabel")}
                                </label>
                                <InventoryNiceSelect
                                    value={selectedLocationId}
                                    placeholder={t("deliverToPlaceholder")}
                                    options={locations.map(l => ({
                                        value: l.id,
                                        label:
                                            l.type === "MAIN_WAREHOUSE"
                                                ? `${l.name} (${t("mainWarehouseTag")})`
                                                : l.branch?.name
                                                  ? `${l.name} · ${l.branch.name}`
                                                  : l.name,
                                    }))}
                                    onChange={onSelectLocationId}
                                />
                            </div>
                        ) : locations[0] ? (
                            <div className="flex items-center gap-2 rounded-xl border border-hairline bg-secondary/40 px-3 py-2 text-[12px]">
                                <Store className="size-4 text-primary" />
                                <span>
                                    {t("deliveringTo")}{" "}
                                    <strong className="text-foreground">
                                        {locations[0].name}
                                    </strong>
                                </span>
                            </div>
                        ) : null}

                        {/* Vendor Select + Inline Add Vendor */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[12px] font-semibold text-foreground">
                                    {t("vendorSectionTitle")}
                                </label>
                                <button
                                    type="button"
                                    onClick={onToggleVendorForm}
                                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                                >
                                    <Plus className="size-3.5" />
                                    {vendorFormOpen
                                        ? t("cancelNewVendor")
                                        : t("addVendorBtn")}
                                </button>
                            </div>

                            {vendorFormOpen ? (
                                <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:grid-cols-3">
                                    <select
                                        value={vendorForm.type}
                                        onChange={e =>
                                            setVendorForm(p => ({
                                                ...p,
                                                type: e.target.value,
                                            }))
                                        }
                                        className="h-9 rounded-lg border border-hairline bg-background px-2.5 text-[13px]"
                                    >
                                        <option value="FARM">
                                            {t("vendorTypeFarm")}
                                        </option>
                                        <option value="NEGADE">
                                            {t("vendorTypeNegade")}
                                        </option>
                                        <option value="OTHER">
                                            {t("vendorTypeOther")}
                                        </option>
                                    </select>
                                    <input
                                        value={vendorForm.name}
                                        onChange={e =>
                                            setVendorForm(p => ({
                                                ...p,
                                                name: e.target.value,
                                            }))
                                        }
                                        placeholder={t("vendorNamePlaceholder")}
                                        className="h-9 rounded-lg border border-hairline bg-background px-3 text-[13px]"
                                    />
                                    <div className="flex gap-2">
                                        <input
                                            value={vendorForm.phone}
                                            onChange={e =>
                                                setVendorForm(p => ({
                                                    ...p,
                                                    phone: e.target.value,
                                                }))
                                            }
                                            placeholder={t(
                                                "vendorPhonePlaceholder",
                                            )}
                                            className="h-9 flex-1 rounded-lg border border-hairline bg-background px-3 text-[13px]"
                                        />
                                        <button
                                            type="button"
                                            disabled={isCreatingVendor}
                                            onClick={onCreateVendor}
                                            className="inline-flex h-9 items-center rounded-lg bg-primary px-3 text-[12px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                                        >
                                            {isCreatingVendor ? (
                                                <RestorchSpinner className="size-3.5" />
                                            ) : (
                                                t("saveVendor")
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {vendorControls}
                                    <InventoryNiceSelect
                                        value={vendorId || "__none__"}
                                        placeholder={t("vendorPlaceholder")}
                                        options={[
                                            {
                                                value: "__none__",
                                                label: t("vendorWalkIn"),
                                            },
                                            ...activeVendors.map(v => ({
                                                value: v.id,
                                                label: v.phone
                                                    ? `${v.name} (${v.phone})`
                                                    : v.name,
                                            })),
                                        ]}
                                        onChange={onChooseVendor}
                                    />
                                </>
                            )}
                        </div>

                        {/* Purchased Items — pick existing catalog items only */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <label className="text-[12px] font-semibold text-foreground">
                                    {t("itemsBoughtLabel")}
                                </label>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setLines(prev => [
                                            ...prev,
                                            makePurchaseLine(),
                                        ])
                                    }
                                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                                >
                                    <Plus className="size-3.5" />
                                    {t("addItemLine")}
                                </button>
                            </div>

                            <div className="space-y-2.5">
                                {ingredientControls}
                                {lines.map((line, index) => {
                                    const selectedIng = ingredients.find(
                                        i => i.id === line.ingredientId,
                                    );

                                    return (
                                        <div
                                            key={line.id}
                                            className="space-y-2.5 rounded-xl border border-hairline bg-secondary/20 p-3"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                                    {t("itemLineTitle", {
                                                        num: index + 1,
                                                    })}
                                                </span>
                                                {lines.length > 1 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setLines(prev =>
                                                                prev.filter(
                                                                    l =>
                                                                        l.id !==
                                                                        line.id,
                                                                ),
                                                            )
                                                        }
                                                        className="rounded-lg p-1 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </button>
                                                ) : null}
                                            </div>

                                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                                                <div className="sm:col-span-5">
                                                    <InventoryNiceSelect
                                                        value={
                                                            line.ingredientId
                                                        }
                                                        placeholder={t(
                                                            "selectItemPlaceholder",
                                                        )}
                                                        options={ingredients.map(
                                                            i => ({
                                                                value: i.id,
                                                                label: `${i.name} (${i.unit})`,
                                                            }),
                                                        )}
                                                        onChange={v =>
                                                            onIngredientChange(
                                                                line.id,
                                                                v,
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <input
                                                        type="number"
                                                        min="0.0001"
                                                        step="any"
                                                        value={line.quantity}
                                                        onChange={e =>
                                                            onUpdateLine(
                                                                line.id,
                                                                {
                                                                    quantity:
                                                                        e.target
                                                                            .value,
                                                                },
                                                            )
                                                        }
                                                        placeholder={t(
                                                            "qtyPlaceholder",
                                                        )}
                                                        className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                                    />
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <UnitPicker
                                                        baseUnit={
                                                            selectedIng?.unit ||
                                                            line.unit ||
                                                            "kg"
                                                        }
                                                        value={
                                                            line.unit ||
                                                            selectedIng?.unit ||
                                                            ""
                                                        }
                                                        onChange={u =>
                                                            onUpdateLine(
                                                                line.id,
                                                                {
                                                                    unit: u,
                                                                },
                                                            )
                                                        }
                                                        disabled={!selectedIng}
                                                    />
                                                </div>
                                                <div className="sm:col-span-3">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        value={line.unitCost}
                                                        onChange={e =>
                                                            onUpdateLine(
                                                                line.id,
                                                                {
                                                                    unitCost:
                                                                        e.target
                                                                            .value,
                                                                },
                                                            )
                                                        }
                                                        placeholder={t(
                                                            "unitCostPlaceholder",
                                                        )}
                                                        className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {triedSubmit && validLinesCount === 0 ? (
                                <p className="text-[12px] text-rose-600">
                                    {t("errAtLeastOneItem")}
                                </p>
                            ) : null}
                        </div>

                        {/* Invoice Ref & Note */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-[12px] font-semibold text-foreground">
                                    {t("invoiceNumberLabel")}
                                </label>
                                <input
                                    value={invoiceRef}
                                    onChange={e =>
                                        onChangeInvoiceRef(e.target.value)
                                    }
                                    placeholder={t("optionalPlaceholder")}
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[12px] font-semibold text-foreground">
                                    {t("noteFieldLabel")}
                                </label>
                                <input
                                    value={note}
                                    onChange={e => onChangeNote(e.target.value)}
                                    placeholder={t("noteFieldPlaceholder")}
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                />
                            </div>
                        </div>

                        {/* Receipt Photo */}
                        <div className="space-y-2">
                            <label className="block text-[12px] font-semibold text-foreground">
                                {t("receiptPhotoLabel")}
                            </label>
                            <input
                                id={receiptInputId}
                                ref={receiptInputRef}
                                type="file"
                                accept="image/*"
                                onChange={onReceiptFile}
                                className="hidden"
                            />
                            {receiptUrl ? (
                                <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-secondary/30 p-3">
                                    <div className="flex items-center gap-3">
                                        <img
                                            src={filePublicUrl(receiptUrl)}
                                            alt={t("receiptPreviewTitle")}
                                            onClick={() =>
                                                onPreviewReceipt(
                                                    filePublicUrl(receiptUrl) ||
                                                        null,
                                                )
                                            }
                                            className="size-12 cursor-pointer rounded-lg border border-hairline object-cover"
                                        />
                                        <span className="text-[12px] font-medium text-foreground">
                                            {t("receiptAttached")}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onClearReceiptUrl}
                                        className="rounded-lg p-1.5 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </div>
                            ) : (
                                <label
                                    htmlFor={receiptInputId}
                                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-hairline bg-secondary/20 py-4 text-[13px] font-medium text-slate-gray hover:border-primary/40 hover:text-foreground"
                                >
                                    {isUploadingReceipt ? (
                                        <RestorchSpinner className="size-4" />
                                    ) : (
                                        <UploadCloud className="size-4 text-primary" />
                                    )}
                                    <span>
                                        {isUploadingReceipt
                                            ? t("uploadingPhoto")
                                            : t("uploadReceiptPhoto")}
                                    </span>
                                </label>
                            )}
                        </div>
                    </div>

                    {/* Sticky Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-background px-4 py-3 sm:px-6 sm:py-4">
                        <div>
                            <span className="text-[12px] text-slate-gray">
                                {t("estimatedTotal")}{" "}
                            </span>
                            <span className="text-[15px] font-bold tabular-nums text-foreground">
                                {formatEtb(totalEstimated)}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                            >
                                {t("cancel")}
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-[13px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                            >
                                {isSubmitting ? (
                                    <RestorchSpinner className="size-4" />
                                ) : null}
                                {t("submitToStorekeeper")}
                            </button>
                        </div>
                    </div>
                </form>
            </aside>
        </div>
    );
}

export function ReceiptLightbox({
    url,
    onClose,
}: {
    url: string | null;
    onClose: () => void;
}) {
    const t = useTranslations("purchaser");

    if (!url) return null;

    return (
        <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-background p-3 shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-[13px] font-semibold">
                        {t("receiptPreviewTitle")}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                <img
                    src={url}
                    alt={t("receiptPreviewTitle")}
                    className="max-h-[80vh] w-full rounded-xl object-contain"
                />
            </div>
        </div>
    );
}
