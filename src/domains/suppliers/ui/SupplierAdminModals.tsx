"use client";

import type { ChangeEvent, FormEvent } from "react";
import { Upload, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import type { SupplierCatalogOptionsResponse } from "@/context/services/suppliersApi";
import { formatEtb } from "@/lib/money";
import { supplierMediaUrl } from "./SupplierSharedParts";

export type SupplierFormState = {
    name: string;
    logoUrl: string;
    contactPerson: string;
    phone: string;
    altPhone: string;
    whatsapp: string;
    email: string;
    website: string;
    city: string;
    area: string;
    address: string;
    deliveryIncluded: boolean;
    deliveryNote: string;
    adminRating: string;
    description: string;
    isVerified: boolean;
    isActive: boolean;
};

export type ProductFormState = {
    marketItemId: string;
    marketUnitId: string;
    name: string;
    photoUrl: string;
    unitLabel: string;
    price: string;
    discountPercent: string;
    discountPrice: string;
    deliveryMode: "inherit" | "included" | "excluded";
    minOrderNote: string;
    description: string;
    inStock: boolean;
    isActive: boolean;
};

export function SupplierEditModal({
    open,
    isEditing,
    form,
    setForm,
    isSaving,
    isUploading,
    onUploadLogo,
    onSubmit,
    onClose,
}: {
    open: boolean;
    isEditing: boolean;
    form: SupplierFormState;
    setForm: React.Dispatch<React.SetStateAction<SupplierFormState>>;
    isSaving: boolean;
    isUploading: boolean;
    onUploadLogo: (e: ChangeEvent<HTMLInputElement>) => void;
    onSubmit: (e: FormEvent) => void;
    onClose: () => void;
}) {
    const t = useTranslations("suppliers");
    if (!open) return null;

    const previewSrc = supplierMediaUrl(form.logoUrl);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                    <h2 className="text-[16px] font-semibold text-foreground">
                        {isEditing
                            ? t("superAdmin.editSupplierTitle")
                            : t("superAdmin.addSupplierTitle")}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-[13px]"
                >
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-hairline bg-background p-3">
                        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-hairline bg-white p-1">
                            {previewSrc ? (
                                <img
                                    src={previewSrc}
                                    alt={form.name || "Logo"}
                                    className="h-full w-full object-contain"
                                />
                            ) : (
                                <span className="text-[11px] font-medium text-slate-gray">
                                    {t("superAdmin.noLogo")}
                                </span>
                            )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary">
                                    <Upload className="size-3.5" />
                                    <span>
                                        {isUploading
                                            ? t("superAdmin.uploading")
                                            : t("superAdmin.uploadLogo")}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        disabled={isUploading}
                                        onChange={onUploadLogo}
                                        className="hidden"
                                    />
                                </label>
                                {form.logoUrl ? (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setForm(s => ({
                                                ...s,
                                                logoUrl: "",
                                            }))
                                        }
                                        className="text-[12px] text-rose-600 hover:underline"
                                    >
                                        {t("superAdmin.removeImage")}
                                    </button>
                                ) : null}
                            </div>
                            <input
                                value={form.logoUrl}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        logoUrl: e.target.value,
                                    }))
                                }
                                placeholder={t("superAdmin.logoUrlPlaceholder")}
                                className="h-8 w-full rounded-lg border border-hairline bg-card px-2.5 text-[12px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldName")} *
                            </span>
                            <input
                                required
                                value={form.name}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        name: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldContactPerson")}
                            </span>
                            <input
                                value={form.contactPerson}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        contactPerson: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldPhone")}
                            </span>
                            <input
                                value={form.phone}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        phone: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldAltPhone")}
                            </span>
                            <input
                                value={form.altPhone}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        altPhone: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldWhatsapp")}
                            </span>
                            <input
                                value={form.whatsapp}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        whatsapp: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldEmail")}
                            </span>
                            <input
                                type="email"
                                value={form.email}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        email: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldWebsite")}
                            </span>
                            <input
                                value={form.website}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        website: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldCity")}
                            </span>
                            <input
                                value={form.city}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        city: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldArea")}
                            </span>
                            <input
                                value={form.area}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        area: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldAddress")}
                            </span>
                            <input
                                value={form.address}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        address: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                    </div>

                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-hairline bg-background p-3 sm:grid-cols-2">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="font-medium">
                                    {t("superAdmin.fieldDeliveryIncluded")}
                                </p>
                                <p className="text-[11px] text-slate-gray">
                                    {t("superAdmin.fieldDeliveryHint")}
                                </p>
                            </div>
                            <SettingsToggle
                                enabled={form.deliveryIncluded}
                                onToggle={() =>
                                    setForm(s => ({
                                        ...s,
                                        deliveryIncluded: !s.deliveryIncluded,
                                    }))
                                }
                            />
                        </div>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldAdminRating")}
                            </span>
                            <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="5"
                                value={form.adminRating}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        adminRating: e.target.value,
                                    }))
                                }
                                placeholder="4.8"
                                className="h-9 w-full rounded-xl border border-hairline bg-card px-3"
                            />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldDeliveryNote")}
                            </span>
                            <input
                                value={form.deliveryNote}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        deliveryNote: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-card px-3"
                            />
                        </label>
                    </div>

                    <label className="block space-y-1">
                        <span className="text-[12px] font-medium">
                            {t("superAdmin.fieldDescription")}
                        </span>
                        <textarea
                            rows={2}
                            value={form.description}
                            onChange={e =>
                                setForm(s => ({
                                    ...s,
                                    description: e.target.value,
                                }))
                            }
                            className="w-full rounded-xl border border-hairline bg-background p-2.5 text-[12px]"
                        />
                    </label>

                    <div className="flex flex-wrap items-center gap-6">
                        <label className="flex items-center gap-2 text-[12px]">
                            <input
                                type="checkbox"
                                checked={form.isVerified}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        isVerified: e.target.checked,
                                    }))
                                }
                            />
                            {t("superAdmin.fieldVerified")}
                        </label>
                        <label className="flex items-center gap-2 text-[12px]">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        isActive: e.target.checked,
                                    }))
                                }
                            />
                            {t("superAdmin.fieldActive")}
                        </label>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-hairline pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl border border-hairline px-4 text-[12px] font-medium text-foreground"
                        >
                            {t("common.cancel")}
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving || isUploading}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-[12px] font-semibold text-white disabled:opacity-50"
                        >
                            {isSaving ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : null}
                            {t("common.save")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export function SupplierProductModal({
    open,
    isEditing,
    supplierName,
    form,
    setForm,
    catalogOptions,
    isSaving,
    isUploading,
    onUploadPhoto,
    onSubmit,
    onClose,
}: {
    open: boolean;
    isEditing: boolean;
    supplierName: string;
    form: ProductFormState;
    setForm: React.Dispatch<React.SetStateAction<ProductFormState>>;
    catalogOptions?: SupplierCatalogOptionsResponse;
    isSaving: boolean;
    isUploading: boolean;
    onUploadPhoto: (e: ChangeEvent<HTMLInputElement>) => void;
    onSubmit: (e: FormEvent) => void;
    onClose: () => void;
}) {
    const t = useTranslations("suppliers");
    if (!open) return null;

    const previewSrc = supplierMediaUrl(form.photoUrl);
    const linkedItem = catalogOptions?.marketItems.find(
        m => m.id === form.marketItemId,
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                    <div>
                        <h2 className="text-[16px] font-semibold text-foreground">
                            {isEditing
                                ? t("superAdmin.editProductTitle")
                                : t("superAdmin.addProductTitle")}
                        </h2>
                        <p className="text-[11px] text-slate-gray">
                            {supplierName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-[13px]"
                >
                    <label className="block space-y-1">
                        <span className="text-[12px] font-medium">
                            {t("superAdmin.linkMarketItemLabel")}
                        </span>
                        <select
                            value={form.marketItemId}
                            onChange={e => {
                                const id = e.target.value;
                                const picked = catalogOptions?.marketItems.find(
                                    m => m.id === id,
                                );
                                setForm(s => ({
                                    ...s,
                                    marketItemId: id,
                                    name:
                                        !s.name && picked
                                            ? picked.name
                                            : s.name,
                                    marketUnitId:
                                        picked?.unitId ?? s.marketUnitId,
                                    unitLabel:
                                        !s.unitLabel && picked
                                            ? picked.unitCode
                                            : s.unitLabel,
                                    photoUrl:
                                        !s.photoUrl && picked?.photoUrl
                                            ? picked.photoUrl
                                            : s.photoUrl,
                                }));
                            }}
                            className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-[12px]"
                        >
                            <option value="">
                                {t("superAdmin.customProduceOption")}
                            </option>
                            {(catalogOptions?.marketItems ?? []).map(m => (
                                <option key={m.id} value={m.id}>
                                    {m.name} ({m.unitCode}
                                    {m.averagePrice != null
                                        ? ` · Avg ${formatEtb(m.averagePrice)}`
                                        : ""}
                                    )
                                </option>
                            ))}
                        </select>
                        {linkedItem?.averagePrice != null ? (
                            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                {t("superAdmin.marketBenchmarkHint", {
                                    avg: formatEtb(linkedItem.averagePrice),
                                    unit: linkedItem.unitCode,
                                })}
                            </p>
                        ) : null}
                    </label>

                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-background p-3">
                        <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-muted">
                            {previewSrc ? (
                                <img
                                    src={previewSrc}
                                    alt={form.name || "Product"}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <span className="text-[10px] text-slate-gray">
                                    {t("superAdmin.noPhoto")}
                                </span>
                            )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-card px-2.5 text-[12px] font-medium hover:bg-secondary">
                                <Upload className="size-3.5" />
                                <span>
                                    {isUploading
                                        ? t("superAdmin.uploading")
                                        : t("superAdmin.uploadPhoto")}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    disabled={isUploading}
                                    onChange={onUploadPhoto}
                                    className="hidden"
                                />
                            </label>
                            <input
                                value={form.photoUrl}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        photoUrl: e.target.value,
                                    }))
                                }
                                placeholder="/images/inventory/teff.jpg"
                                className="h-8 w-full rounded-lg border border-hairline bg-card px-2.5 text-[12px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="space-y-1 sm:col-span-2">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldProductName")} *
                            </span>
                            <input
                                required
                                value={form.name}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        name: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldUnitLabel")} *
                            </span>
                            <input
                                required
                                value={form.unitLabel}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        unitLabel: e.target.value,
                                    }))
                                }
                                placeholder="kg, quintal (100 kg), pack (20 pcs)"
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldPrice")} *
                            </span>
                            <input
                                required
                                type="number"
                                step="0.01"
                                min="0"
                                value={form.price}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        price: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                            <span className="block text-[10px] text-slate-gray">
                                {t("superAdmin.priceQuoteHint")}
                            </span>
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldDiscountPercent")}
                            </span>
                            <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="99.9"
                                value={form.discountPercent}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        discountPercent: e.target.value,
                                        discountPrice: e.target.value
                                            ? ""
                                            : s.discountPrice,
                                    }))
                                }
                                placeholder="10"
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldDiscountPrice")}
                            </span>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={form.discountPrice}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        discountPrice: e.target.value,
                                        discountPercent: e.target.value
                                            ? ""
                                            : s.discountPercent,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldDeliveryOverride")}
                            </span>
                            <select
                                value={form.deliveryMode}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        deliveryMode: e.target.value as
                                            | "inherit"
                                            | "included"
                                            | "excluded",
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-[12px]"
                            >
                                <option value="inherit">
                                    {t("superAdmin.deliveryInherit")}
                                </option>
                                <option value="included">
                                    {t("deliveryIncluded")}
                                </option>
                                <option value="excluded">
                                    {t("deliveryNotIncluded")}
                                </option>
                            </select>
                        </label>
                        <label className="space-y-1">
                            <span className="text-[12px] font-medium">
                                {t("superAdmin.fieldMinOrder")}
                            </span>
                            <input
                                value={form.minOrderNote}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        minOrderNote: e.target.value,
                                    }))
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3"
                            />
                        </label>
                    </div>

                    <label className="block space-y-1">
                        <span className="text-[12px] font-medium">
                            {t("superAdmin.fieldDescription")}
                        </span>
                        <textarea
                            rows={2}
                            value={form.description}
                            onChange={e =>
                                setForm(s => ({
                                    ...s,
                                    description: e.target.value,
                                }))
                            }
                            className="w-full rounded-xl border border-hairline bg-background p-2.5 text-[12px]"
                        />
                    </label>

                    <div className="flex flex-wrap items-center gap-6">
                        <label className="flex items-center gap-2 text-[12px]">
                            <input
                                type="checkbox"
                                checked={form.inStock}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        inStock: e.target.checked,
                                    }))
                                }
                            />
                            {t("inStock")}
                        </label>
                        <label className="flex items-center gap-2 text-[12px]">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        isActive: e.target.checked,
                                    }))
                                }
                            />
                            {t("superAdmin.fieldActive")}
                        </label>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-hairline pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl border border-hairline px-4 text-[12px] font-medium text-foreground"
                        >
                            {t("common.cancel")}
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving || isUploading}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-[12px] font-semibold text-white disabled:opacity-50"
                        >
                            {isSaving ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : null}
                            {t("common.save")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
