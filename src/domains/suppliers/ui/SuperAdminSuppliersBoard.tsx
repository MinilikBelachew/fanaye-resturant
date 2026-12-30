"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
    Edit2,
    PackagePlus,
    Plus,
    Search,
    Sparkles,
    Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import {
    useCreateAdminSupplierMutation,
    useCreateSupplierProductMutation,
    useDeleteAdminSupplierMutation,
    useDeleteSupplierProductMutation,
    useListAdminSuppliersQuery,
    useListSupplierCatalogOptionsQuery,
    useSeedDefaultSuppliersMutation,
    useUpdateAdminSupplierMutation,
    useUpdateSupplierProductMutation,
    type SupplierItem,
    type SupplierProductItem,
} from "@/context/services/suppliersApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    type ProductFormState,
    type SupplierFormState,
    SupplierEditModal,
    SupplierProductModal,
} from "./SupplierAdminModals";
import {
    DeliveryBadge,
    ProductOfferCard,
    RatingBadge,
    SupplierContactStrip,
    SupplierLogo,
} from "./SupplierSharedParts";

const EMPTY_SUPPLIER_FORM: SupplierFormState = {
    name: "",
    logoUrl: "",
    contactPerson: "",
    phone: "",
    altPhone: "",
    whatsapp: "",
    email: "",
    website: "",
    city: "Addis Ababa",
    area: "",
    address: "",
    deliveryIncluded: true,
    deliveryNote: "",
    adminRating: "4.8",
    description: "",
    isVerified: true,
    isActive: true,
};

const EMPTY_PRODUCT_FORM: ProductFormState = {
    marketItemId: "",
    marketUnitId: "",
    name: "",
    photoUrl: "",
    unitLabel: "kg",
    price: "",
    discountPercent: "",
    discountPrice: "",
    deliveryMode: "inherit",
    minOrderNote: "",
    description: "",
    inStock: true,
    isActive: true,
};

export default function SuperAdminSuppliersBoard() {
    const t = useTranslations("suppliers");
    const [search, setSearch] = useState("");
    const [supplierModalOpen, setSupplierModalOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(
        null,
    );
    const [supplierForm, setSupplierForm] =
        useState<SupplierFormState>(EMPTY_SUPPLIER_FORM);

    const [productModalSupplier, setProductModalSupplier] =
        useState<SupplierItem | null>(null);
    const [editingProduct, setEditingProduct] =
        useState<SupplierProductItem | null>(null);
    const [productForm, setProductForm] =
        useState<ProductFormState>(EMPTY_PRODUCT_FORM);

    const { data, isLoading } = useListAdminSuppliersQuery(
        search.trim() ? { search: search.trim() } : undefined,
    );
    const { data: catalogOptions } = useListSupplierCatalogOptionsQuery();

    const [createSupplier, { isLoading: isCreatingSupplier }] =
        useCreateAdminSupplierMutation();
    const [updateSupplier, { isLoading: isUpdatingSupplier }] =
        useUpdateAdminSupplierMutation();
    const [deleteSupplier] = useDeleteAdminSupplierMutation();
    const [createProduct, { isLoading: isCreatingProduct }] =
        useCreateSupplierProductMutation();
    const [updateProduct, { isLoading: isUpdatingProduct }] =
        useUpdateSupplierProductMutation();
    const [deleteProduct] = useDeleteSupplierProductMutation();
    const [seedDefaults, { isLoading: isSeeding }] =
        useSeedDefaultSuppliersMutation();
    const [uploadImage, { isLoading: isUploading }] =
        useUploadMenuImageMutation();

    const suppliers = data?.items ?? [];

    function openAddSupplier() {
        setEditingSupplier(null);
        setSupplierForm(EMPTY_SUPPLIER_FORM);
        setSupplierModalOpen(true);
    }

    function openEditSupplier(s: SupplierItem) {
        setEditingSupplier(s);
        setSupplierForm({
            name: s.name,
            logoUrl: s.logoUrl ?? "",
            contactPerson: s.contactPerson ?? "",
            phone: s.phone ?? "",
            altPhone: s.altPhone ?? "",
            whatsapp: s.whatsapp ?? "",
            email: s.email ?? "",
            website: s.website ?? "",
            city: s.city ?? "",
            area: s.area ?? "",
            address: s.address ?? "",
            deliveryIncluded: s.deliveryIncluded,
            deliveryNote: s.deliveryNote ?? "",
            adminRating: s.adminRating != null ? String(s.adminRating) : "",
            description: s.description ?? "",
            isVerified: s.isVerified,
            isActive: s.isActive,
        });
        setSupplierModalOpen(true);
    }

    function openAddProduct(s: SupplierItem) {
        setProductModalSupplier(s);
        setEditingProduct(null);
        setProductForm(EMPTY_PRODUCT_FORM);
    }

    function openEditProduct(s: SupplierItem, p: SupplierProductItem) {
        setProductModalSupplier(s);
        setEditingProduct(p);
        setProductForm({
            marketItemId: p.marketItemId ?? "",
            marketUnitId: p.marketUnitId ?? "",
            name: p.name,
            photoUrl: p.photoUrl ?? "",
            unitLabel: p.unitLabel,
            price: String(p.price),
            discountPercent:
                p.discountPercent != null && p.discountPrice == null
                    ? String(p.discountPercent)
                    : p.discountPercent != null
                      ? String(p.discountPercent)
                      : "",
            discountPrice:
                p.discountPrice != null ? String(p.discountPrice) : "",
            deliveryMode:
                p.deliveryOverride === null
                    ? "inherit"
                    : p.deliveryOverride
                      ? "included"
                      : "excluded",
            minOrderNote: p.minOrderNote ?? "",
            description: p.description ?? "",
            inStock: p.inStock,
            isActive: p.isActive,
        });
    }

    async function uploadAsset(
        e: ChangeEvent<HTMLInputElement>,
        onPath: (path: string) => void,
    ) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const res = await uploadImage(file).unwrap();
            onPath(res.file.path);
            toast.success(t("superAdmin.toastUploaded"));
        } catch (err) {
            toast.fromUnknown(err, t("superAdmin.errUpload"));
        } finally {
            e.target.value = "";
        }
    }

    async function handleSaveSupplier(e: FormEvent) {
        e.preventDefault();
        const adminRatingNum =
            supplierForm.adminRating.trim() !== ""
                ? Number(supplierForm.adminRating)
                : null;
        const payload = {
            name: supplierForm.name.trim(),
            logoUrl: supplierForm.logoUrl.trim() || null,
            contactPerson: supplierForm.contactPerson.trim() || null,
            phone: supplierForm.phone.trim() || null,
            altPhone: supplierForm.altPhone.trim() || null,
            whatsapp: supplierForm.whatsapp.trim() || null,
            email: supplierForm.email.trim() || null,
            website: supplierForm.website.trim() || null,
            city: supplierForm.city.trim() || null,
            area: supplierForm.area.trim() || null,
            address: supplierForm.address.trim() || null,
            deliveryIncluded: supplierForm.deliveryIncluded,
            deliveryNote: supplierForm.deliveryNote.trim() || null,
            adminRating:
                adminRatingNum != null && !Number.isNaN(adminRatingNum)
                    ? adminRatingNum
                    : null,
            description: supplierForm.description.trim() || null,
            isVerified: supplierForm.isVerified,
            isActive: supplierForm.isActive,
        };
        try {
            if (editingSupplier) {
                await updateSupplier({
                    id: editingSupplier.id,
                    body: payload,
                }).unwrap();
                toast.success(t("superAdmin.toastSupplierUpdated"));
            } else {
                await createSupplier(payload).unwrap();
                toast.success(t("superAdmin.toastSupplierCreated"));
            }
            setSupplierModalOpen(false);
        } catch (err) {
            toast.fromUnknown(err, t("superAdmin.errSaveSupplier"));
        }
    }

    async function handleSaveProduct(e: FormEvent) {
        e.preventDefault();
        if (!productModalSupplier) return;
        const priceNum = Number(productForm.price);
        const pctNum =
            productForm.discountPercent.trim() !== ""
                ? Number(productForm.discountPercent)
                : null;
        const discPriceNum =
            productForm.discountPrice.trim() !== ""
                ? Number(productForm.discountPrice)
                : null;
        const deliveryIncluded =
            productForm.deliveryMode === "inherit"
                ? null
                : productForm.deliveryMode === "included";

        const body = {
            marketItemId: productForm.marketItemId || null,
            marketUnitId: productForm.marketUnitId || null,
            name: productForm.name.trim(),
            photoUrl: productForm.photoUrl.trim() || null,
            unitLabel: productForm.unitLabel.trim(),
            price: priceNum,
            discountPercent: discPriceNum == null ? pctNum : null,
            discountPrice: discPriceNum,
            deliveryIncluded,
            minOrderNote: productForm.minOrderNote.trim() || null,
            description: productForm.description.trim() || null,
            inStock: productForm.inStock,
            isActive: productForm.isActive,
        };
        try {
            if (editingProduct) {
                await updateProduct({
                    productId: editingProduct.id,
                    body,
                }).unwrap();
                toast.success(t("superAdmin.toastProductUpdated"));
            } else {
                await createProduct({
                    supplierId: productModalSupplier.id,
                    body,
                }).unwrap();
                toast.success(t("superAdmin.toastProductCreated"));
            }
            setProductModalSupplier(null);
        } catch (err) {
            toast.fromUnknown(err, t("superAdmin.errSaveProduct"));
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative min-w-[220px] flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-gray" />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-card pl-9 pr-3 text-[13px]"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        disabled={isSeeding}
                        onClick={async () => {
                            try {
                                const res = await seedDefaults().unwrap();
                                toast.success(
                                    t("superAdmin.toastSeeded", {
                                        count: res.insertedSuppliers,
                                    }),
                                );
                            } catch (err) {
                                toast.fromUnknown(err, t("superAdmin.errSeed"));
                            }
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50"
                    >
                        <Sparkles className="size-3.5 text-amber-600" />
                        {t("superAdmin.seedDefaultsBtn")}
                    </button>
                    <button
                        type="button"
                        onClick={openAddSupplier}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-[12px] font-semibold text-white hover:bg-primary/90"
                    >
                        <Plus className="size-3.5" />
                        {t("superAdmin.addSupplierBtn")}
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-14">
                    <RestorchSpinner className="size-6" />
                </div>
            ) : suppliers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center text-[13px] text-slate-gray">
                    {t("empty")}
                </div>
            ) : (
                <div className="space-y-4">
                    {suppliers.map(s => (
                        <section
                            key={s.id}
                            className={cn(
                                "rounded-2xl border bg-card p-4 sm:p-5 space-y-4",
                                s.isActive
                                    ? "border-hairline"
                                    : "border-dashed border-rose-500/40 opacity-80",
                            )}
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-3">
                                    <SupplierLogo
                                        name={s.name}
                                        logoUrl={s.logoUrl}
                                        size="lg"
                                    />
                                    <div className="min-w-0 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-[16px] font-bold text-foreground">
                                                {s.name}
                                            </h3>
                                            <RatingBadge
                                                averageRating={s.averageRating}
                                                ratingCount={s.ratingCount}
                                                verified={s.isVerified}
                                                verifiedLabel={t("verified")}
                                                reviewsLabel={t(
                                                    "reviewsCount",
                                                    {
                                                        count: s.ratingCount,
                                                    },
                                                )}
                                            />
                                            <DeliveryBadge
                                                included={s.deliveryIncluded}
                                                includedLabel={t(
                                                    "deliveryIncluded",
                                                )}
                                                notIncludedLabel={t(
                                                    "deliveryNotIncluded",
                                                )}
                                            />
                                        </div>
                                        {s.description ? (
                                            <p className="max-w-3xl text-[12px] leading-relaxed text-slate-gray">
                                                {s.description}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openAddProduct(s)}
                                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary/10 px-2.5 text-[12px] font-semibold text-primary hover:bg-primary/15"
                                    >
                                        <PackagePlus className="size-3.5" />
                                        {t("superAdmin.addProductBtn")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openEditSupplier(s)}
                                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-hairline px-2.5 text-[12px] font-medium text-foreground hover:bg-secondary"
                                    >
                                        <Edit2 className="size-3.5" />
                                        {t("common.edit")}
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={t("common.delete")}
                                        onClick={async () => {
                                            try {
                                                await deleteSupplier(
                                                    s.id,
                                                ).unwrap();
                                                toast.success(
                                                    t(
                                                        "superAdmin.toastSupplierDeleted",
                                                    ),
                                                );
                                            } catch (err) {
                                                toast.fromUnknown(
                                                    err,
                                                    t("superAdmin.errDelete"),
                                                );
                                            }
                                        }}
                                        className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                                    >
                                        <Trash2 className="size-3.5" />
                                    </button>
                                </div>
                            </div>

                            <SupplierContactStrip
                                supplier={s}
                                callLabel={t("call")}
                                whatsappLabel={t("whatsapp")}
                                emailLabel={t("email")}
                                websiteLabel={t("website")}
                            />

                            {s.deliveryNote ? (
                                <p className="text-[11px] text-slate-gray">
                                    {t("deliveryNotePrefix")}: {s.deliveryNote}
                                </p>
                            ) : null}

                            <div className="space-y-2 border-t border-hairline pt-3">
                                <p className="text-[12px] font-semibold text-foreground">
                                    {t("productsCount", {
                                        count: s.products.length,
                                    })}
                                </p>
                                {s.products.length === 0 ? (
                                    <p className="text-[12px] text-slate-gray">
                                        {t("superAdmin.noProductsYet")}
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                                        {s.products.map(p => (
                                            <ProductOfferCard
                                                key={p.id}
                                                product={p}
                                                labels={{
                                                    deliveryIncluded:
                                                        t("deliveryIncluded"),
                                                    deliveryNotIncluded: t(
                                                        "deliveryNotIncluded",
                                                    ),
                                                    inStock: t("inStock"),
                                                    outOfStock: t("outOfStock"),
                                                    quoteOnRequest:
                                                        t("quoteOnRequest"),
                                                    offBadge: pct =>
                                                        t("discountOffBadge", {
                                                            pct,
                                                        }),
                                                    marketAvgLabel: (
                                                        itemName,
                                                        avg,
                                                    ) =>
                                                        t(
                                                            "marketBenchmarkTag",
                                                            {
                                                                item: itemName,
                                                                avg,
                                                            },
                                                        ),
                                                }}
                                                adminActions={
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditProduct(
                                                                    s,
                                                                    p,
                                                                )
                                                            }
                                                            className="rounded-md border border-hairline px-2 py-1 text-[11px] font-medium hover:bg-secondary"
                                                        >
                                                            {t("common.edit")}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                try {
                                                                    await deleteProduct(
                                                                        p.id,
                                                                    ).unwrap();
                                                                    toast.success(
                                                                        t(
                                                                            "superAdmin.toastProductDeleted",
                                                                        ),
                                                                    );
                                                                } catch (err) {
                                                                    toast.fromUnknown(
                                                                        err,
                                                                        t(
                                                                            "superAdmin.errDelete",
                                                                        ),
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded-md border border-rose-500/30 px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-500/10"
                                                        >
                                                            {t("common.delete")}
                                                        </button>
                                                    </div>
                                                }
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>
                    ))}
                </div>
            )}

            <SupplierEditModal
                open={supplierModalOpen}
                isEditing={Boolean(editingSupplier)}
                form={supplierForm}
                setForm={setSupplierForm}
                isSaving={isCreatingSupplier || isUpdatingSupplier}
                isUploading={isUploading}
                onUploadLogo={e =>
                    void uploadAsset(e, path =>
                        setSupplierForm(s => ({ ...s, logoUrl: path })),
                    )
                }
                onSubmit={e => void handleSaveSupplier(e)}
                onClose={() => setSupplierModalOpen(false)}
            />

            <SupplierProductModal
                open={Boolean(productModalSupplier)}
                isEditing={Boolean(editingProduct)}
                supplierName={productModalSupplier?.name ?? ""}
                form={productForm}
                setForm={setProductForm}
                catalogOptions={catalogOptions}
                isSaving={isCreatingProduct || isUpdatingProduct}
                isUploading={isUploading}
                onUploadPhoto={e =>
                    void uploadAsset(e, path =>
                        setProductForm(s => ({ ...s, photoUrl: path })),
                    )
                }
                onSubmit={e => void handleSaveProduct(e)}
                onClose={() => setProductModalSupplier(null)}
            />
        </div>
    );
}
