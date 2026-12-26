"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
    useCreateMarketCategoryMutation,
    useCreateMarketItemMutation,
    useCreateMarketReporterMutation,
    useCreateMarketUnitMutation,
    useCreateMarketplaceMutation,
    useUpdateMarketCategoryMutation,
    useUpdateMarketItemMutation,
    useUpdateMarketReporterStatusMutation,
    useUpdateMarketUnitMutation,
    useUpdateMarketplaceMutation,
    type MarketItem,
} from "@/context/services/marketPricesApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { toast } from "@/lib/toast";

interface CategoryOrUnitRef {
    id: string;
    isActive: boolean;
}

export function showMarketApiError(err: unknown, fallback: string) {
    const msg =
        (err as { data?: { message?: string } })?.data?.message ?? fallback;
    toast.error(msg);
}

export function useMarketPriceAdminMutations({
    categories,
    units,
}: {
    categories: CategoryOrUnitRef[];
    units: CategoryOrUnitRef[];
}) {
    const t = useTranslations("marketPrices");
    const [itemSheetOpen, setItemSheetOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<MarketItem | null>(null);
    const [itemName, setItemName] = useState("");
    const [itemCatId, setItemCatId] = useState("");
    const [itemUnitId, setItemUnitId] = useState("");
    const [itemPhotoUrl, setItemPhotoUrl] = useState("");
    const [itemDesc, setItemDesc] = useState("");
    const [itemFeatured, setItemFeatured] = useState(true);
    const [itemActive, setItemActive] = useState(true);

    const [reporterSheetOpen, setReporterSheetOpen] = useState(false);
    const [repName, setRepName] = useState("");
    const [repPhone, setRepPhone] = useState("");
    const [repEmail, setRepEmail] = useState("");
    const [repPassword, setRepPassword] = useState("");

    const [newMarketName, setNewMarketName] = useState("");
    const [newMarketArea, setNewMarketArea] = useState("");
    const [newCatName, setNewCatName] = useState("");
    const [newUnitCode, setNewUnitCode] = useState("");
    const [newUnitLabel, setNewUnitLabel] = useState("");

    const [createItem, { isLoading: isCreatingItem }] =
        useCreateMarketItemMutation();
    const [updateItem, { isLoading: isUpdatingItem }] =
        useUpdateMarketItemMutation();
    const [uploadPhoto, { isLoading: isUploadingPhoto }] =
        useUploadMenuImageMutation();

    const [createMarketplace] = useCreateMarketplaceMutation();
    const [updateMarketplace] = useUpdateMarketplaceMutation();
    const [createCategory] = useCreateMarketCategoryMutation();
    const [updateCategory] = useUpdateMarketCategoryMutation();
    const [createUnit] = useCreateMarketUnitMutation();
    const [updateUnit] = useUpdateMarketUnitMutation();

    const [createReporter, { isLoading: isCreatingReporter }] =
        useCreateMarketReporterMutation();
    const [updateReporterStatus] = useUpdateMarketReporterStatusMutation();

    const openAddItem = () => {
        setEditingItem(null);
        setItemName("");
        setItemCatId(
            categories.find(c => c.isActive)?.id ?? categories[0]?.id ?? "",
        );
        setItemUnitId(units.find(u => u.isActive)?.id ?? units[0]?.id ?? "");
        setItemPhotoUrl("");
        setItemDesc("");
        setItemFeatured(true);
        setItemActive(true);
        setItemSheetOpen(true);
    };

    const openEditItem = (item: MarketItem) => {
        setEditingItem(item);
        setItemName(item.name);
        setItemCatId(item.categoryId);
        setItemUnitId(item.unitId);
        setItemPhotoUrl(item.photoUrl ?? "");
        setItemDesc(item.description ?? "");
        setItemFeatured(item.isFeaturedOnLanding);
        setItemActive(item.isActive);
        setItemSheetOpen(true);
    };

    const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const res = await uploadPhoto(file).unwrap();
            setItemPhotoUrl(res.file.path);
            toast.success(t("toasts.photoUploaded"));
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.photoUploadFailed"));
        } finally {
            e.target.value = "";
        }
    };

    const handleSaveItem = async (e: FormEvent) => {
        e.preventDefault();
        try {
            if (editingItem) {
                await updateItem({
                    id: editingItem.id,
                    name: itemName.trim(),
                    categoryId: itemCatId,
                    unitId: itemUnitId,
                    photoUrl: itemPhotoUrl.trim() || undefined,
                    description: itemDesc.trim() || undefined,
                    isFeaturedOnLanding: itemFeatured,
                    isActive: itemActive,
                }).unwrap();
                toast.success(t("toasts.itemUpdated"));
            } else {
                await createItem({
                    name: itemName.trim(),
                    categoryId: itemCatId,
                    unitId: itemUnitId,
                    photoUrl: itemPhotoUrl.trim() || undefined,
                    description: itemDesc.trim() || undefined,
                    isFeaturedOnLanding: itemFeatured,
                }).unwrap();
                toast.success(t("toasts.itemAdded"));
            }
            setItemSheetOpen(false);
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.itemSaveFailed"));
        }
    };

    const handleAddMarketplace = async (e: FormEvent) => {
        e.preventDefault();
        if (!newMarketName.trim()) return;
        try {
            await createMarketplace({
                name: newMarketName.trim(),
                area: newMarketArea.trim() || undefined,
            }).unwrap();
            setNewMarketName("");
            setNewMarketArea("");
            toast.success(t("toasts.marketplaceAdded"));
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.marketplaceAddFailed"));
        }
    };

    const handleAddCategory = async (e: FormEvent) => {
        e.preventDefault();
        if (!newCatName.trim()) return;
        try {
            await createCategory({ name: newCatName.trim() }).unwrap();
            setNewCatName("");
            toast.success(t("toasts.categoryAdded"));
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.categoryAddFailed"));
        }
    };

    const handleAddUnit = async (e: FormEvent) => {
        e.preventDefault();
        if (!newUnitCode.trim() || !newUnitLabel.trim()) return;
        try {
            await createUnit({
                code: newUnitCode.trim(),
                label: newUnitLabel.trim(),
            }).unwrap();
            setNewUnitCode("");
            setNewUnitLabel("");
            toast.success(t("toasts.unitAdded"));
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.unitAddFailed"));
        }
    };

    const handleCreateReporter = async (e: FormEvent) => {
        e.preventDefault();
        try {
            await createReporter({
                displayName: repName.trim(),
                phone: repPhone.trim(),
                email: repEmail.trim() || undefined,
                password: repPassword.trim(),
            }).unwrap();
            toast.success(t("toasts.reporterCreated"));
            setReporterSheetOpen(false);
            setRepName("");
            setRepPhone("");
            setRepEmail("");
            setRepPassword("");
        } catch (err: unknown) {
            showMarketApiError(err, t("toasts.reporterCreateFailed"));
        }
    };

    return {
        itemSheetOpen,
        setItemSheetOpen,
        editingItem,
        itemName,
        setItemName,
        itemCatId,
        setItemCatId,
        itemUnitId,
        setItemUnitId,
        itemPhotoUrl,
        setItemPhotoUrl,
        itemDesc,
        setItemDesc,
        itemFeatured,
        setItemFeatured,
        itemActive,
        setItemActive,
        reporterSheetOpen,
        setReporterSheetOpen,
        repName,
        setRepName,
        repPhone,
        setRepPhone,
        repEmail,
        setRepEmail,
        repPassword,
        setRepPassword,
        newMarketName,
        setNewMarketName,
        newMarketArea,
        setNewMarketArea,
        newCatName,
        setNewCatName,
        newUnitCode,
        setNewUnitCode,
        newUnitLabel,
        setNewUnitLabel,
        isCreatingItem,
        isUpdatingItem,
        isUploadingPhoto,
        isCreatingReporter,
        openAddItem,
        openEditItem,
        handlePhotoChange,
        handleSaveItem,
        handleAddMarketplace,
        handleAddCategory,
        handleAddUnit,
        updateMarketplace,
        updateCategory,
        updateUnit,
        handleCreateReporter,
        updateReporterStatus,
    };
}
