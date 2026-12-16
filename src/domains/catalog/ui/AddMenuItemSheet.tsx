"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Check,
    Coffee,
    CookingPot,
    CupSoda,
    Edit2,
    ImagePlus,
    Plus,
    Save,
    Search,
    Trash2,
    Upload,
    UtensilsCrossed,
    X,
} from "lucide-react";
import { useAppSelector } from "@/context/hooks";
import {
    useAdminMenuMetaQuery,
    useAdminModifierGroupsQuery,
    useCreateAdminMenuItemMutation,
    useDeleteAdminCategoryMutation,
    useMarkMenuItemSoldOutMutation,
    useUpdateAdminCategoryMutation,
    useUpdateAdminMenuItemMutation,
    useUploadMenuImageMutation,
} from "@/context/services/menuApi";
import {
    useGetAdminQrMenuConfigQuery,
    useUpdateAdminQrMenuConfigMutation,
} from "@/context/services/qrMenuApi";
import { useListInventoryIngredientsQuery } from "@/context/services/inventoryApi";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { useGetStationsQuery } from "@/context/services/stationsApi";
import {
    formatDietaryTagLabel,
    normalizeDietaryTag,
} from "@/domains/catalog/application/dietaryTags";
import {
    catalogModifiersToApi,
    filePublicUrl,
} from "@/domains/catalog/application/mapAdminMenu";
import type { MenuItem } from "@/domains/catalog/domain/menu";
import type {
    ModifierGroup,
    ModifierGroupKind,
    ModifierOption,
} from "@/domains/catalog/domain/modifiers";
import { STATION_IDS } from "@/domains/fulfillment/domain/station";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createId } from "@/lib/ids";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { menuItemFormSchema } from "@/lib/validators/catalog";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface AddMenuItemSheetProps {
    isOpen: boolean;
    onClose: () => void;
    initialItem?: MenuItem | null;
}

type ConfirmDialogState = {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
    danger?: boolean;
};

function isPersistedId(id: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
    );
}

const DEFAULT_STATION_META: Record<
    string,
    {
        label: string;
        icon: typeof CookingPot;
        defaultPrepMin: number;
        color: string;
    }
> = {
    [STATION_IDS.kitchen]: {
        label: "Kitchen",
        icon: CookingPot,
        defaultPrepMin: 12,
        color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    },
    [STATION_IDS.barista]: {
        label: "Barista",
        icon: Coffee,
        defaultPrepMin: 5,
        color: "text-orange-600 bg-orange-500/10 border-orange-500/20",
    },
    [STATION_IDS.cakes]: {
        label: "Cakes",
        icon: UtensilsCrossed,
        defaultPrepMin: 4,
        color: "text-pink-600 bg-pink-500/10 border-pink-500/20",
    },
    [STATION_IDS.soft_drinks]: {
        label: "Soft Drinks",
        icon: CupSoda,
        defaultPrepMin: 2,
        color: "text-blue-600 bg-blue-500/10 border-blue-500/20",
    },
};

function stationIconForName(name: string) {
    const value = name.toLowerCase();
    if (value.includes("barista") || value.includes("coffee")) return Coffee;
    if (
        value.includes("cake") ||
        value.includes("pastry") ||
        value.includes("bakery")
    )
        return UtensilsCrossed;
    if (
        value.includes("soft") ||
        value.includes("drink") ||
        value.includes("beverage")
    )
        return CupSoda;
    return CookingPot;
}

export default function AddMenuItemSheet({
    isOpen,
    onClose,
    initialItem,
}: AddMenuItemSheetProps) {
    const t = useTranslations("menuSheets");
    const tCommon = useTranslations("common");
    const reduxStations = useAppSelector(state => state.station.stations);
    const { data: dbStations } = useGetStationsQuery(undefined, {
        skip: !isOpen,
    });
    const { data: metaData } = useAdminMenuMetaQuery(undefined, {
        skip: !isOpen,
    });
    const { data: libraryData } = useAdminModifierGroupsQuery(undefined, {
        skip: !isOpen,
    });
    const [createItem, { isLoading: creating }] =
        useCreateAdminMenuItemMutation();
    const [updateItem, { isLoading: updating }] =
        useUpdateAdminMenuItemMutation();
    const [updateCategory] = useUpdateAdminCategoryMutation();
    const [deleteCategory] = useDeleteAdminCategoryMutation();
    const [editingCategory, setEditingCategory] = useState<{
        id: string;
        name: string;
    } | null>(null);
    const [editingCategoryDraft, setEditingCategoryDraft] = useState("");
    const [markSoldOut] = useMarkMenuItemSoldOutMutation();
    const [uploadImage, { isLoading: uploading }] =
        useUploadMenuImageMutation();
    const { data: qrConfig } = useGetAdminQrMenuConfigQuery(undefined, {
        skip: !isOpen,
    });
    const [updateQrConfig] = useUpdateAdminQrMenuConfigMutation();

    const { data: inventoryIngredients } = useListInventoryIngredientsQuery(
        { page: 1, limit: 100, status: "ACTIVE" },
        { skip: !isOpen },
    );

    const libraryGroups = libraryData?.data ?? [];
    const ingredientOptions = useMemo(
        () => inventoryIngredients?.data ?? [],
        [inventoryIngredients?.data],
    );

    const stations = useMemo(() => {
        if (dbStations && dbStations.length > 0) {
            return dbStations
                .filter(st => st.enabled !== false && st.status !== "DISABLED")
                .map(st => ({
                    id: st.id,
                    name: st.name,
                    avgPrepMin:
                        st.avgPrepMin || st.defaultDelayThresholdMinutes || 10,
                }));
        }

        if (reduxStations && reduxStations.length > 0) {
            return reduxStations
                .filter(st => st.enabled !== false && st.status !== "DISABLED")
                .map(st => {
                    const backendMatch = (metaData?.data.stations ?? []).find(
                        b =>
                            b.name.toLowerCase() === st.name.toLowerCase() ||
                            b.id === st.id,
                    );
                    return {
                        id: backendMatch?.id || st.id,
                        name: st.name,
                        avgPrepMin: st.avgPrepMin || 10,
                    };
                });
        }

        return (metaData?.data.stations ?? []).map(station => ({
            id: station.id,
            name: station.name,
            avgPrepMin:
                DEFAULT_STATION_META[
                    station.name.toLowerCase().includes("barista")
                        ? STATION_IDS.barista
                        : station.name.toLowerCase().includes("cake")
                          ? STATION_IDS.cakes
                          : station.name.toLowerCase().includes("soft")
                            ? STATION_IDS.soft_drinks
                            : STATION_IDS.kitchen
                ]?.defaultPrepMin ?? 10,
        }));
    }, [dbStations, reduxStations, metaData]);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState<string>("250");
    const [stationId, setStationId] = useState<string>("");
    const [category, setCategory] = useState("Kitchen");
    const [expectedPrepMinutes, setExpectedPrepMinutes] = useState<number | "">(
        12,
    );
    const [imageFileId, setImageFileId] = useState<string | null>(null);
    const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(
        null,
    );
    const [available, setAvailable] = useState(true);
    const [badge, setBadge] = useState<string | null>(null);
    const [newDietaryTag, setNewDietaryTag] = useState("");
    const [localDietaryTags, setLocalDietaryTags] = useState<string[]>([]);
    const [editingTag, setEditingTag] = useState<string | null>(null);
    const [editingTagDraft, setEditingTagDraft] = useState("");
    const [submitError, setSubmitError] = useState("");

    const [selectedLibraryIds, setSelectedLibraryIds] = useState<string[]>([]);
    const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
    const [recipeLines, setRecipeLines] = useState<
        Array<{
            ingredientId: string;
            quantityPerServing: string;
            unit: string;
        }>
    >([]);
    const [recipeSearch, setRecipeSearch] = useState("");
    const [recipePickerOpen, setRecipePickerOpen] = useState(false);
    const [newGroupName, setNewGroupName] = useState("");
    const [newGroupKind, setNewGroupKind] =
        useState<ModifierGroupKind>("included");

    const [targetGroupId, setTargetGroupId] = useState<string | null>(null);
    const [optionName, setOptionName] = useState("");
    const [optionDelta, setOptionDelta] = useState<string>("0");
    const [newCategoryName, setNewCategoryName] = useState("");
    const [confirmDialog, setConfirmDialog] =
        useState<ConfirmDialogState | null>(null);

    const categories = useMemo(
        () => metaData?.data.categories ?? [],
        [metaData],
    );

    // Keep a freshly typed category visible even before it is saved.
    const categoryOptions = useMemo(() => {
        const names = categories.map(c => c.name);
        if (category && !names.includes(category)) {
            return [
                ...categories,
                { id: "__new__", name: category, sortOrder: -1 },
            ];
        }
        return categories;
    }, [categories, category]);

    const filteredRecipeIngredients = useMemo(() => {
        const q = recipeSearch.trim().toLowerCase();
        if (!q) return ingredientOptions;
        return ingredientOptions.filter(ing =>
            ing.name.toLowerCase().includes(q),
        );
    }, [ingredientOptions, recipeSearch]);

    useEffect(() => {
        if (!isOpen) return;
        const defaultStationId =
            initialItem?.stationId ||
            stations[0]?.id ||
            metaData?.data.stations[0]?.id ||
            "";
        if (initialItem) {
            setName(initialItem.name);
            setDescription(initialItem.description);
            setPrice(String(initialItem.price));
            setStationId(initialItem.stationId || defaultStationId);
            setCategory(initialItem.category);
            setExpectedPrepMinutes(initialItem.expectedPreparationMinutes);
            setImageFileId(initialItem.imageFileId ?? null);
            setUploadPreviewUrl(initialItem.image || null);
            setAvailable(initialItem.available);
            setBadge(initialItem.badge ?? null);
            const attached = initialItem.modifierGroups || [];
            setSelectedLibraryIds(
                attached.map(group => group.id).filter(isPersistedId),
            );
            setModifierGroups(
                attached.filter(group => !isPersistedId(group.id)),
            );
            setRecipeLines(
                (initialItem.recipeLines ?? []).map(line => ({
                    ingredientId: line.ingredientId,
                    quantityPerServing: String(line.quantityPerServing),
                    unit: line.unit ?? "",
                })),
            );
        } else {
            setName("");
            setDescription("");
            setPrice("250");
            setStationId(defaultStationId);
            setCategory(metaData?.data.categories[0]?.name || "");
            setExpectedPrepMinutes(stations[0]?.avgPrepMin || 12);
            setImageFileId(null);
            setUploadPreviewUrl(null);
            setAvailable(true);
            setBadge(null);
            setSelectedLibraryIds([]);
            setModifierGroups([]);
            setRecipeLines([]);
        }
        setSubmitError("");
        setNewDietaryTag("");
        setEditingTag(null);
        setEditingTagDraft("");
        setNewGroupName("");
        setOptionName("");
        setOptionDelta("0");
        setTargetGroupId(null);
        setRecipeSearch("");
        setRecipePickerOpen(false);
    }, [initialItem, isOpen, stations, metaData]);

    useEffect(() => {
        if (!isOpen) return;
        setLocalDietaryTags(qrConfig?.enabledDietaryTags || []);
    }, [isOpen, qrConfig]);

    const dietaryTags = useMemo(() => {
        const tags = [...localDietaryTags];
        if (badge && !tags.some(t => t.toLowerCase() === badge.toLowerCase())) {
            tags.unshift(badge);
        }
        return tags;
    }, [localDietaryTags, badge]);

    async function addDietaryTagFromSheet() {
        const tag = normalizeDietaryTag(newDietaryTag);
        if (!tag) return;
        const nextTags = localDietaryTags.some(
            t => t.toLowerCase() === tag.toLowerCase(),
        )
            ? localDietaryTags
            : [...localDietaryTags, tag];
        setLocalDietaryTags(nextTags);
        setBadge(tag);
        setNewDietaryTag("");
        setEditingTag(null);
        setEditingTagDraft("");
        if (qrConfig) {
            try {
                await updateQrConfig({
                    ...qrConfig,
                    enabledDietaryTags: nextTags,
                }).unwrap();
            } catch {
                // Tag stays local for this save; QR settings can sync later.
            }
        }
    }

    async function handleSaveTagName(oldTag: string) {
        const trimmed = normalizeDietaryTag(editingTagDraft);
        if (!trimmed) {
            setEditingTag(null);
            return;
        }
        if (trimmed.toLowerCase() === oldTag.toLowerCase()) {
            setEditingTag(null);
            return;
        }

        const nextTags = localDietaryTags.map(t =>
            t.toLowerCase() === oldTag.toLowerCase() ? trimmed : t,
        );
        if (!nextTags.some(t => t.toLowerCase() === trimmed.toLowerCase())) {
            nextTags.push(trimmed);
        }
        setLocalDietaryTags(nextTags);

        if (badge?.toLowerCase() === oldTag.toLowerCase()) {
            setBadge(trimmed);
        }

        if (qrConfig) {
            try {
                await updateQrConfig({
                    ...qrConfig,
                    enabledDietaryTags: nextTags,
                }).unwrap();
            } catch {
                // Keep local
            }
        }
        toast.success(t("dietaryTagUpdated"), formatDietaryTagLabel(trimmed));
        setEditingTag(null);
    }

    async function handleDeleteDietaryTag(tagToDelete: string) {
        setConfirmDialog({
            title: "Remove Dietary Tag",
            body: `Are you sure you want to remove the tag "${formatDietaryTagLabel(tagToDelete)}"?`,
            confirmLabel: "Remove",
            danger: true,
            onConfirm: async () => {
                const nextTags = localDietaryTags.filter(
                    tItem => tItem.toLowerCase() !== tagToDelete.toLowerCase(),
                );
                setLocalDietaryTags(nextTags);
                if (badge?.toLowerCase() === tagToDelete.toLowerCase()) {
                    setBadge(null);
                }
                if (qrConfig) {
                    try {
                        await updateQrConfig({
                            ...qrConfig,
                            enabledDietaryTags: nextTags,
                        }).unwrap();
                    } catch {
                        // Keep local
                    }
                }
                toast.success(
                    t("dietaryTagRemoved"),
                    formatDietaryTagLabel(tagToDelete),
                );
                setConfirmDialog(null);
            },
        });
    }

    if (!isOpen) return null;

    function handleStationChange(newStationId: string) {
        setStationId(newStationId);
        const matchingStation = stations.find(s => s.id === newStationId);
        if (matchingStation) {
            setExpectedPrepMinutes(matchingStation.avgPrepMin || 10);
        } else if (DEFAULT_STATION_META[newStationId]) {
            setExpectedPrepMinutes(
                DEFAULT_STATION_META[newStationId].defaultPrepMin,
            );
        }
    }

    function handleAddCategory() {
        const name = newCategoryName.trim();
        if (!name) return;
        setCategory(name);
        setNewCategoryName("");
    }

    async function handleSaveCategoryName(id: string) {
        const trimmed = editingCategoryDraft.trim();
        if (!trimmed) return;
        try {
            await updateCategory({ id, name: trimmed }).unwrap();
            if (category === editingCategory?.name) {
                setCategory(trimmed);
            }
            toast.success(t("categoryUpdated"), trimmed);
            setEditingCategory(null);
        } catch (err) {
            toast.fromUnknown(err, "Could not update category.");
        }
    }

    async function handleDeleteCategory(id: string, name: string) {
        if (id === "__new__") return;
        setConfirmDialog({
            title: "Remove Category",
            body: `Are you sure you want to remove the category "${name}"? This will unassign it from all items.`,
            confirmLabel: "Remove",
            danger: true,
            onConfirm: async () => {
                try {
                    await deleteCategory({ id }).unwrap();
                    if (category === name) setCategory("");
                    toast.success(t("categoryRemoved"), name);
                    setConfirmDialog(null);
                } catch (err) {
                    toast.fromUnknown(err, "Could not remove category.");
                }
            },
        });
    }

    function handleAddGroup() {
        if (!newGroupName.trim()) return;
        const newGroup: ModifierGroup = {
            id: createId("modgroup"),
            name: newGroupName.trim(),
            kind: newGroupKind,
            min: 0,
            max: newGroupKind === "choice" ? 1 : 5,
            options: [],
        };
        setModifierGroups(prev => [...prev, newGroup]);
        setNewGroupName("");
        setTargetGroupId(newGroup.id);
    }

    function handleRemoveGroup(groupId: string) {
        setModifierGroups(prev => prev.filter(g => g.id !== groupId));
        if (targetGroupId === groupId) setTargetGroupId(null);
    }

    function handleAddOption(groupId: string) {
        if (!optionName.trim()) return;
        const delta = Number(optionDelta) || 0;
        const optName = optionName.trim();
        const targetGroup = modifierGroups.find(g => g.id === groupId);

        const newOption: ModifierOption = {
            id: createId("modopt"),
            name: optName,
            ticketLabel:
                targetGroup?.kind === "included"
                    ? `No ${optName.toLowerCase()}`
                    : optName,
            priceDelta: delta,
        };

        setModifierGroups(prev =>
            prev.map(g => {
                if (g.id !== groupId) return g;
                return {
                    ...g,
                    options: [...g.options, newOption],
                };
            }),
        );
        setOptionName("");
        setOptionDelta("0");
    }

    function handleRemoveOption(groupId: string, optionId: string) {
        setModifierGroups(prev =>
            prev.map(g => {
                if (g.id !== groupId) return g;
                return {
                    ...g,
                    options: g.options.filter(opt => opt.id !== optionId),
                };
            }),
        );
    }

    function toggleLibraryGroup(groupId: string) {
        setSelectedLibraryIds(prev =>
            prev.includes(groupId)
                ? prev.filter(id => id !== groupId)
                : [...prev, groupId],
        );
    }

    function toggleRecipeIngredient(ingredientId: string, unit: string) {
        setRecipeLines(rows => {
            if (rows.some(r => r.ingredientId === ingredientId)) {
                return rows.filter(r => r.ingredientId !== ingredientId);
            }
            return [
                ...rows,
                {
                    ingredientId,
                    quantityPerServing: "0.25",
                    unit: unit ?? "",
                },
            ];
        });
    }

    function updateRecipeLine(
        index: number,
        patch: Partial<{
            quantityPerServing: string;
            unit: string;
        }>,
    ) {
        setRecipeLines(rows =>
            rows.map((r, i) => (i === index ? { ...r, ...patch } : r)),
        );
    }

    function handleDeleteItem() {
        if (!initialItem) return;
        setConfirmDialog({
            title: "Mark Sold Out",
            body: `Mark "${initialItem.name}" as sold out? It will be removed from the active floor menu.`,
            confirmLabel: "Mark Sold Out",
            danger: true,
            onConfirm: () => {
                void markSoldOut({ id: initialItem.id })
                    .then(() => {
                        toast.success(t("itemMarkedSoldOut"), initialItem.name);
                        setConfirmDialog(null);
                        onClose();
                    })
                    .catch(err =>
                        toast.fromUnknown(err, "Could not update menu item."),
                    );
            },
        });
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const parsed = menuItemFormSchema.safeParse({
            name,
            description,
            price,
            stationId,
            category,
            expectedPrepMinutes:
                expectedPrepMinutes === "" ? 10 : expectedPrepMinutes,
            available,
        });
        if (!parsed.success) {
            const message =
                parsed.error.issues[0]?.message || "Check the form fields.";
            setSubmitError(message);
            toast.error(t("validationFailed"), message);
            return;
        }
        setSubmitError("");

        const values = parsed.data;
        const finalPrice = Math.max(0, Number(values.price) || 0).toFixed(2);
        const body = {
            name: values.name,
            description:
                values.description || `${values.name} prepared fresh to order.`,
            price: finalPrice,
            preparationStationId: values.stationId,
            categoryName:
                values.category ||
                newCategoryName.trim() ||
                stations.find(s => s.id === values.stationId)?.name ||
                "Kitchen",
            expectedPrepMinutes: values.expectedPrepMinutes,
            available: values.available,
            badge: badge?.trim() ? badge.trim().slice(0, 40) : null,
            ...(imageFileId
                ? { imageFileId }
                : initialItem && !uploadPreviewUrl
                  ? { imageFileId: null }
                  : {}),
            modifierGroupIds: selectedLibraryIds,
            modifierGroups: catalogModifiersToApi(modifierGroups),
            recipeLines: recipeLines
                .filter(l => l.ingredientId && Number(l.quantityPerServing) > 0)
                .map(l => ({
                    ingredientId: l.ingredientId,
                    quantityPerServing: Number(l.quantityPerServing),
                    ...(l.unit ? { unit: l.unit } : {}),
                })),
        };

        try {
            if (initialItem) {
                await updateItem({
                    id: initialItem.id,
                    body: {
                        ...body,
                        expectedVersion: initialItem.version,
                    },
                }).unwrap();
                toast.success(t("menuItemUpdated"), values.name);
            } else {
                await createItem(body).unwrap();
                toast.success(t("menuItemCreated"), values.name);
            }
            onClose();
        } catch (err) {
            const message =
                "Could not save menu item. Check the API is running and you are signed in as manager.";
            setSubmitError(message);
            toast.fromUnknown(err, message);
        }
    }

    const saving = creating || updating || uploading;
    const matchingStation = stations.find(s => s.id === stationId);
    const stationLabel = matchingStation?.name || "Kitchen";
    const StationIcon = stationIconForName(stationLabel);
    const effectiveImage = uploadPreviewUrl;

    async function onPickUpload(file: File | null) {
        if (!file) return;
        setSubmitError("");
        try {
            const uploaded = await uploadImage(file).unwrap();
            setImageFileId(uploaded.file.id);
            setUploadPreviewUrl(
                filePublicUrl(uploaded.file.path) || URL.createObjectURL(file),
            );
            toast.success(t("imageUploaded"));
        } catch (err) {
            setSubmitError(t("imageUploadError"));
            toast.fromUnknown(err, t("imageUploadError"));
        }
    }

    function clearImage() {
        setImageFileId(null);
        setUploadPreviewUrl(null);
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
            {/* Click outside to close */}
            <div className="flex-1" onClick={onClose} aria-hidden="true" />

            {/* Slide-over panel */}
            <div className="relative flex h-full w-full max-w-xl flex-col border-l border-hairline bg-card animate-in slide-in-from-right duration-200">
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-hairline bg-surface-ivory px-5 py-3.5">
                    <h2 className="text-[16px] font-semibold text-foreground">
                        {initialItem ? t("editMenuItem") : t("addMenuItem")}
                    </h2>
                    <div className="flex items-center gap-1.5">
                        {initialItem ? (
                            <button
                                type="button"
                                onClick={handleDeleteItem}
                                className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-red-50 hover:text-destructive"
                                title={t("deleteItem")}
                            >
                                <Trash2 className="size-4" />
                            </button>
                        ) : null}
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                {/* Form Body */}
                <form
                    id="add-menu-item-form"
                    noValidate
                    onSubmit={handleSubmit}
                    className="sidebar-scroll flex-1 space-y-5 overflow-y-auto p-5"
                >
                    {/* Item Details */}
                    <div className="space-y-3.5">
                        <div>
                            <div className="flex items-center justify-between">
                                <label className="text-[13px] font-medium text-foreground">
                                    {t("itemName")}{" "}
                                    <span className="text-destructive">*</span>
                                </label>
                                <span
                                    className={cn(
                                        "text-[11px]",
                                        name.length >= 80
                                            ? "font-semibold text-destructive"
                                            : "text-slate-gray",
                                    )}
                                >
                                    {name.length}/80
                                </span>
                            </div>
                            <Input
                                required
                                maxLength={80}
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder={t("itemNamePlaceholder")}
                                className="mt-1 h-10 rounded-[10px] bg-card text-[13px]"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <label className="text-[13px] font-medium text-foreground">
                                    {t("description")}
                                </label>
                                <span
                                    className={cn(
                                        "text-[11px]",
                                        description.length >= 250
                                            ? "font-semibold text-destructive"
                                            : "text-slate-gray",
                                    )}
                                >
                                    {description.length}/250
                                </span>
                            </div>
                            <textarea
                                maxLength={250}
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                rows={2}
                                placeholder={t("descriptionPlaceholder")}
                                className="mt-1 w-full rounded-[10px] border border-input bg-card p-2.5 text-[13px] outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[13px] font-medium text-foreground">
                                    {t("basePrice")}{" "}
                                    <span className="text-destructive">*</span>
                                </label>
                                <div className="relative mt-1">
                                    <span className="absolute inset-y-0 left-3 flex items-center text-[12px] font-medium text-slate-gray">
                                        {tCommon("currency")}
                                    </span>
                                    <Input
                                        required
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={price}
                                        onChange={e => setPrice(e.target.value)}
                                        className="h-10 rounded-[10px] bg-card pl-11 text-[14px] font-medium"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-[13px] font-medium text-foreground">
                                    {t("prepTime")}
                                </label>
                                <div className="mt-1 flex items-center gap-1.5">
                                    <Input
                                        type="number"
                                        min="1"
                                        max="120"
                                        value={expectedPrepMinutes}
                                        onChange={e => {
                                            const val = e.target.value;
                                            if (val === "") {
                                                setExpectedPrepMinutes("");
                                            } else {
                                                const num = parseInt(val, 10);
                                                setExpectedPrepMinutes(
                                                    isNaN(num) ? "" : num,
                                                );
                                            }
                                        }}
                                        onBlur={() => {
                                            if (
                                                expectedPrepMinutes === "" ||
                                                Number(expectedPrepMinutes) < 1
                                            ) {
                                                setExpectedPrepMinutes(5);
                                            } else if (
                                                Number(expectedPrepMinutes) >
                                                120
                                            ) {
                                                setExpectedPrepMinutes(120);
                                            }
                                        }}
                                        className="h-10 rounded-[10px] bg-card text-[13px]"
                                    />
                                    <div className="flex gap-1 shrink-0">
                                        {[5, 10, 15].map(min => (
                                            <button
                                                key={min}
                                                type="button"
                                                onClick={() =>
                                                    setExpectedPrepMinutes(min)
                                                }
                                                className={cn(
                                                    "rounded-full border px-2 py-1 text-[11px] font-medium transition-colors",
                                                    Number(
                                                        expectedPrepMinutes,
                                                    ) === min
                                                        ? "border-brand bg-brand text-white"
                                                        : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                                                )}
                                            >
                                                {min}m
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Dietary tag */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                            <label className="text-[13px] font-medium text-foreground">
                                {t("dietaryTag")}
                            </label>
                            <span className="text-[11px] text-slate-gray">
                                {t("dietaryTagHint")}
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => setBadge(null)}
                                className={cn(
                                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                                    !badge
                                        ? "border-brand bg-brand text-white"
                                        : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                                )}
                            >
                                {t("dietaryTagNone")}
                            </button>
                            {dietaryTags.map(tag => (
                                <div
                                    key={tag}
                                    className={cn(
                                        "group relative flex items-center overflow-hidden rounded-full border transition-colors",
                                        badge === tag
                                            ? "border-brand bg-brand text-white"
                                            : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    {editingTag === tag ? (
                                        <div
                                            className="flex items-center gap-1 px-2 py-0.5"
                                            onClick={e => e.stopPropagation()}
                                        >
                                            <input
                                                type="text"
                                                value={editingTagDraft}
                                                onChange={e =>
                                                    setEditingTagDraft(
                                                        e.target.value,
                                                    )
                                                }
                                                onKeyDown={e => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        void handleSaveTagName(
                                                            tag,
                                                        );
                                                    } else if (
                                                        e.key === "Escape"
                                                    ) {
                                                        setEditingTag(null);
                                                    }
                                                }}
                                                className="w-24 rounded border border-brand bg-background px-1.5 py-0.5 text-[11px] text-foreground focus:outline-none"
                                                autoFocus
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleSaveTagName(tag)
                                                }
                                                className="rounded p-0.5 hover:bg-black/10 text-emerald-600 dark:text-emerald-400"
                                                title="Save"
                                            >
                                                <Check className="size-3" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setEditingTag(null)
                                                }
                                                className="rounded p-0.5 hover:bg-black/10 text-muted-foreground"
                                                title="Cancel"
                                            >
                                                <X className="size-3" />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => setBadge(tag)}
                                                className="px-2.5 py-1 text-[11px] font-medium"
                                            >
                                                {formatDietaryTagLabel(tag)}
                                            </button>
                                            <div className="flex h-full items-center">
                                                <button
                                                    type="button"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        setEditingTag(tag);
                                                        setEditingTagDraft(tag);
                                                    }}
                                                    className={cn(
                                                        "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                                        badge === tag
                                                            ? "text-white/80 hover:text-white"
                                                            : "text-slate-gray hover:text-foreground",
                                                    )}
                                                    title="Rename tag"
                                                >
                                                    <Edit2 className="size-2.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        void handleDeleteDietaryTag(
                                                            tag,
                                                        );
                                                    }}
                                                    className={cn(
                                                        "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                                        badge === tag
                                                            ? "text-white/80 hover:text-white"
                                                            : "text-slate-gray hover:text-destructive",
                                                    )}
                                                    title="Delete tag"
                                                >
                                                    <X className="size-2.5" />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <Input
                                value={newDietaryTag}
                                onChange={e => setNewDietaryTag(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        void addDietaryTagFromSheet();
                                    }
                                }}
                                placeholder={t("dietaryTagAddPlaceholder")}
                                maxLength={40}
                                className="h-9 flex-1 rounded-[10px] bg-card text-[12px]"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={!normalizeDietaryTag(newDietaryTag)}
                                onClick={() => void addDietaryTagFromSheet()}
                                className="h-9 shrink-0 gap-1 shadow-none"
                            >
                                <Plus className="size-3.5" />
                                {t("dietaryTagAdd")}
                            </Button>
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Category */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                            <label className="text-[13px] font-medium text-foreground">
                                {t("category")}
                            </label>
                            <span className="text-[11px] text-slate-gray">
                                {t("categoryHint")}
                            </span>
                        </div>

                        {categoryOptions.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {categoryOptions.map(cat => (
                                    <div
                                        key={cat.id}
                                        className={cn(
                                            "group relative flex items-center overflow-hidden rounded-full border transition-colors",
                                            category === cat.name
                                                ? "border-brand bg-brand text-white"
                                                : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {editingCategory?.id === cat.id ? (
                                            <div
                                                className="flex items-center gap-1 px-2 py-0.5"
                                                onClick={e =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <input
                                                    type="text"
                                                    value={editingCategoryDraft}
                                                    onChange={e =>
                                                        setEditingCategoryDraft(
                                                            e.target.value,
                                                        )
                                                    }
                                                    onKeyDown={e => {
                                                        if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            void handleSaveCategoryName(
                                                                cat.id,
                                                            );
                                                        } else if (
                                                            e.key === "Escape"
                                                        ) {
                                                            setEditingCategory(
                                                                null,
                                                            );
                                                        }
                                                    }}
                                                    className="w-24 rounded border border-brand bg-background px-1.5 py-0.5 text-[11px] text-foreground focus:outline-none"
                                                    autoFocus
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleSaveCategoryName(
                                                            cat.id,
                                                        )
                                                    }
                                                    className="rounded p-0.5 hover:bg-black/10 text-emerald-600 dark:text-emerald-400"
                                                    title="Save"
                                                >
                                                    <Check className="size-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingCategory(null)
                                                    }
                                                    className="rounded p-0.5 hover:bg-black/10 text-muted-foreground"
                                                    title="Cancel"
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setCategory(cat.name)
                                                    }
                                                    className="px-2.5 py-1 text-[11px] font-medium"
                                                >
                                                    {cat.name}
                                                </button>
                                                {cat.id !== "__new__" && (
                                                    <div className="flex h-full items-center">
                                                        <button
                                                            type="button"
                                                            onClick={e => {
                                                                e.stopPropagation();
                                                                setEditingCategory(
                                                                    {
                                                                        id: cat.id,
                                                                        name: cat.name,
                                                                    },
                                                                );
                                                                setEditingCategoryDraft(
                                                                    cat.name,
                                                                );
                                                            }}
                                                            className={cn(
                                                                "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                                                category ===
                                                                    cat.name
                                                                    ? "text-white/80 hover:text-white"
                                                                    : "text-slate-gray hover:text-foreground",
                                                            )}
                                                            title="Rename category"
                                                        >
                                                            <Edit2 className="size-2.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={e => {
                                                                e.stopPropagation();
                                                                void handleDeleteCategory(
                                                                    cat.id,
                                                                    cat.name,
                                                                );
                                                            }}
                                                            className={cn(
                                                                "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                                                category ===
                                                                    cat.name
                                                                    ? "text-white/80 hover:text-white"
                                                                    : "text-slate-gray hover:text-destructive",
                                                            )}
                                                            title="Delete category"
                                                        >
                                                            <X className="size-3" />
                                                        </button>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-[12px] text-slate-gray">
                                {t("categoryEmpty")}
                            </p>
                        )}

                        <div className="flex gap-2">
                            <Input
                                value={newCategoryName}
                                onChange={e =>
                                    setNewCategoryName(e.target.value)
                                }
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleAddCategory();
                                    }
                                }}
                                placeholder={t("categoryAddPlaceholder")}
                                maxLength={120}
                                className="h-9 flex-1 rounded-[10px] bg-card text-[12px]"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={!newCategoryName.trim()}
                                onClick={handleAddCategory}
                                className="h-9 shrink-0 gap-1 shadow-none"
                            >
                                <Plus className="size-3.5" />
                                {t("categoryAdd")}
                            </Button>
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Fulfillment Station */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <label className="text-[13px] font-medium text-foreground">
                                {t("prepStation")}
                            </label>
                            <span className="text-[11px] text-slate-gray">
                                {t("destinationKds")}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {stations.map(st => {
                                const Icon = stationIconForName(st.name);
                                const isSelected = stationId === st.id;
                                const label = st.name || t("stationFallback");
                                const prepMin = st.avgPrepMin || 10;

                                return (
                                    <button
                                        key={st.id}
                                        type="button"
                                        onClick={() =>
                                            handleStationChange(st.id)
                                        }
                                        className={cn(
                                            "flex flex-col items-center justify-center gap-1.5 rounded-[12px] border p-2.5 text-center transition-all",
                                            isSelected
                                                ? "border-brand bg-accent/60 ring-1 ring-brand"
                                                : "border-hairline bg-card hover:border-slate-300 hover:bg-secondary/40",
                                        )}
                                    >
                                        <Icon
                                            className={cn(
                                                "size-5",
                                                isSelected
                                                    ? "text-brand"
                                                    : "text-slate-gray",
                                            )}
                                        />
                                        <span className="text-[12px] font-medium">
                                            {label}
                                        </span>
                                        <span className="text-[10px] text-slate-gray">
                                            ~{prepMin}m
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        {stations.length === 0 ? (
                            <p className="text-[12px] text-slate-gray">
                                {t("loadingStations")}
                            </p>
                        ) : null}
                    </div>

                    <hr className="border-hairline" />

                    {/* Image upload */}
                    <div className="space-y-2.5">
                        <label className="text-[13px] font-medium text-foreground">
                            {t("dishPhoto")}
                        </label>
                        <p className="text-[12px] text-slate-gray">
                            {t("dishPhotoHint")}
                        </p>

                        <div className="overflow-hidden rounded-[14px] border border-hairline bg-surface-ivory">
                            <div className="relative aspect-[16/10] bg-secondary/40">
                                {effectiveImage ? (
                                    <>
                                        <img
                                            src={effectiveImage}
                                            alt={name || t("dishPreview")}
                                            className="size-full object-cover"
                                        />
                                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/55 to-transparent p-3 pt-10">
                                            <div className="min-w-0">
                                                <p className="truncate text-[13px] font-semibold text-white">
                                                    {name || t("itemName")}
                                                </p>
                                                <p className="text-[12px] text-white/85">
                                                    {formatEtb(
                                                        Number(price) || 0,
                                                    )}{" "}
                                                    · {stationLabel}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={clearImage}
                                                className="shrink-0 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-foreground"
                                            >
                                                {t("remove")}
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <label className="flex size-full cursor-pointer flex-col items-center justify-center gap-2 px-4 text-center transition-colors hover:bg-secondary/60">
                                        <span className="flex size-12 items-center justify-center rounded-full border border-dashed border-brand-border bg-brand-soft text-brand">
                                            {uploading ? (
                                                <Upload className="size-5 animate-pulse" />
                                            ) : (
                                                <ImagePlus className="size-5" />
                                            )}
                                        </span>
                                        <span className="text-[13px] font-medium text-foreground">
                                            {uploading
                                                ? t("uploading")
                                                : t("clickToUpload")}
                                        </span>
                                        <span className="text-[11px] text-slate-gray">
                                            {t("uploadHint")}
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/gif"
                                            className="sr-only"
                                            disabled={uploading}
                                            onChange={event => {
                                                const file =
                                                    event.target.files?.[0] ??
                                                    null;
                                                void onPickUpload(file);
                                            }}
                                        />
                                    </label>
                                )}
                            </div>
                            {effectiveImage ? (
                                <div className="border-t border-hairline bg-card px-3 py-2">
                                    <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-brand">
                                        <Upload className="size-3.5" />
                                        {t("replacePhoto")}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/gif"
                                            className="sr-only"
                                            disabled={uploading}
                                            onChange={event => {
                                                const file =
                                                    event.target.files?.[0] ??
                                                    null;
                                                void onPickUpload(file);
                                            }}
                                        />
                                    </label>
                                </div>
                            ) : null}
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Modifiers & Customizations */}
                    <div className="space-y-3">
                        <div>
                            <label className="text-[13px] font-medium text-foreground">
                                {t("optionsModifiers")}
                            </label>
                            <p className="text-[12px] text-slate-gray">
                                {t("optionsModifiersHint")}
                            </p>
                        </div>

                        {libraryGroups.length > 0 ? (
                            <div className="space-y-2">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-gray">
                                    {t("savedGroups")}
                                </p>
                                <div className="space-y-1.5">
                                    {libraryGroups.map(group => {
                                        const selected =
                                            selectedLibraryIds.includes(
                                                group.id,
                                            );
                                        return (
                                            <button
                                                key={group.id}
                                                type="button"
                                                onClick={() =>
                                                    toggleLibraryGroup(group.id)
                                                }
                                                className={cn(
                                                    "flex w-full items-start gap-3 rounded-[12px] border px-3 py-2.5 text-left transition-colors",
                                                    selected
                                                        ? "border-brand bg-brand-soft"
                                                        : "border-hairline bg-card hover:bg-secondary/40",
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px]",
                                                        selected
                                                            ? "border-brand bg-brand text-white"
                                                            : "border-input bg-card",
                                                    )}
                                                >
                                                    {selected ? "✓" : ""}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="flex flex-wrap items-center gap-2">
                                                        <span className="text-[13px] font-semibold">
                                                            {group.name}
                                                        </span>
                                                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] capitalize text-slate-gray">
                                                            {group.kind}
                                                        </span>
                                                    </span>
                                                    <span className="mt-0.5 block text-[11px] text-slate-gray">
                                                        {group.options
                                                            .map(o => o.name)
                                                            .join(" · ") ||
                                                            t("noOptions")}
                                                    </span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <p className="rounded-[12px] border border-dashed border-hairline bg-secondary/20 px-3 py-2 text-[12px] text-slate-gray">
                                {t("noSavedGroups")}
                            </p>
                        )}

                        <div className="space-y-2.5 rounded-[14px] border border-hairline p-3.5">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-[13px] font-semibold">
                                        Recipe (per serving)
                                    </p>
                                    <p className="text-[11px] text-slate-gray">
                                        Optional. Pick the ingredients used in
                                        one serving — stock deducts
                                        automatically when this dish is ordered.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant={
                                        recipePickerOpen
                                            ? "secondary"
                                            : "outline"
                                    }
                                    size="sm"
                                    onClick={() => setRecipePickerOpen(v => !v)}
                                >
                                    <Plus className="size-3.5" />
                                    {recipePickerOpen
                                        ? "Done"
                                        : recipeLines.length > 0
                                          ? `Add / edit (${recipeLines.length})`
                                          : "Add ingredients"}
                                </Button>
                            </div>

                            {recipePickerOpen ? (
                                <div className="overflow-hidden rounded-[12px] border border-hairline bg-card">
                                    <div className="relative border-b border-hairline">
                                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-gray" />
                                        <input
                                            value={recipeSearch}
                                            onChange={e =>
                                                setRecipeSearch(e.target.value)
                                            }
                                            placeholder={t("searchIngredients")}
                                            className="h-9 w-full bg-transparent pr-2.5 pl-8 text-[12px] outline-none"
                                        />
                                    </div>
                                    <div className="max-h-56 overflow-y-auto p-1.5">
                                        {filteredRecipeIngredients.length ===
                                        0 ? (
                                            <p className="px-2 py-3 text-[12px] text-slate-gray">
                                                {t("noIngredientsMatch")}
                                            </p>
                                        ) : (
                                            filteredRecipeIngredients.map(
                                                ing => {
                                                    const checked =
                                                        recipeLines.some(
                                                            r =>
                                                                r.ingredientId ===
                                                                ing.id,
                                                        );
                                                    return (
                                                        <div
                                                            key={ing.id}
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={() =>
                                                                toggleRecipeIngredient(
                                                                    ing.id,
                                                                    ing.unit,
                                                                )
                                                            }
                                                            onKeyDown={e => {
                                                                if (
                                                                    e.key ===
                                                                        "Enter" ||
                                                                    e.key ===
                                                                        " "
                                                                ) {
                                                                    e.preventDefault();
                                                                    toggleRecipeIngredient(
                                                                        ing.id,
                                                                        ing.unit,
                                                                    );
                                                                }
                                                            }}
                                                            className={cn(
                                                                "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-secondary",
                                                                checked &&
                                                                    "bg-brand-soft",
                                                            )}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                                                                    checked
                                                                        ? "border-primary bg-primary text-primary-foreground"
                                                                        : "border-hairline bg-background",
                                                                )}
                                                            >
                                                                {checked ? (
                                                                    <Check
                                                                        className="size-3"
                                                                        strokeWidth={
                                                                            3
                                                                        }
                                                                    />
                                                                ) : null}
                                                            </span>
                                                            <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                                                                {ing.name}
                                                            </span>
                                                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-slate-gray">
                                                                {ing.unit}
                                                            </span>
                                                        </div>
                                                    );
                                                },
                                            )
                                        )}
                                    </div>
                                </div>
                            ) : null}

                            {recipeLines.length === 0 ? (
                                <p className="text-[12px] text-slate-gray">
                                    No recipe lines — stock will not deplete for
                                    this dish.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {recipeLines.map((line, index) => {
                                        const ingredient =
                                            ingredientOptions.find(
                                                i => i.id === line.ingredientId,
                                            );
                                        return (
                                            <div
                                                key={line.ingredientId}
                                                className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-card px-2 py-1.5"
                                            >
                                                <span className="min-w-[8rem] flex-1 truncate text-[12px] font-medium">
                                                    {ingredient?.name ??
                                                        "Ingredient"}
                                                </span>
                                                <input
                                                    type="number"
                                                    min={0.0001}
                                                    step="any"
                                                    value={
                                                        line.quantityPerServing
                                                    }
                                                    onChange={e =>
                                                        updateRecipeLine(
                                                            index,
                                                            {
                                                                quantityPerServing:
                                                                    e.target
                                                                        .value,
                                                            },
                                                        )
                                                    }
                                                    className="h-9 w-24 rounded-lg border border-hairline bg-background px-2 text-[12px]"
                                                />
                                                <UnitPicker
                                                    compact
                                                    baseUnit={
                                                        ingredient?.unit ?? ""
                                                    }
                                                    value={
                                                        line.unit ||
                                                        ingredient?.unit ||
                                                        ""
                                                    }
                                                    onChange={v =>
                                                        updateRecipeLine(
                                                            index,
                                                            { unit: v },
                                                        )
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setRecipeLines(rows =>
                                                            rows.filter(
                                                                (_, i) =>
                                                                    i !== index,
                                                            ),
                                                        )
                                                    }
                                                    className="rounded-lg p-2 text-slate-gray hover:bg-secondary"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {modifierGroups.length > 0 ? (
                            <div className="space-y-2.5">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-gray">
                                    {t("newForThisDish")}
                                </p>
                                {modifierGroups.map(group => (
                                    <div
                                        key={group.id}
                                        className="rounded-[12px] border border-hairline bg-surface-ivory p-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground capitalize">
                                                    {group.kind}
                                                </span>
                                                <h4 className="text-[13px] font-semibold text-foreground">
                                                    {group.name}
                                                </h4>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleRemoveGroup(group.id)
                                                }
                                                className="text-slate-gray hover:text-destructive"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </div>

                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            {group.options.map(opt => (
                                                <span
                                                    key={opt.id}
                                                    className="flex items-center gap-1.5 rounded-full border border-hairline bg-card px-2.5 py-0.5 text-[11px]"
                                                >
                                                    <span>{opt.name}</span>
                                                    {opt.priceDelta > 0 ? (
                                                        <span className="font-semibold text-brand">
                                                            +ETB{" "}
                                                            {opt.priceDelta}
                                                        </span>
                                                    ) : null}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemoveOption(
                                                                group.id,
                                                                opt.id,
                                                            )
                                                        }
                                                        className="text-slate-gray hover:text-destructive"
                                                    >
                                                        <X className="size-3" />
                                                    </button>
                                                </span>
                                            ))}
                                        </div>

                                        <div className="mt-2.5 flex items-center gap-2 border-t border-hairline pt-2">
                                            <Input
                                                placeholder={t(
                                                    "optionNamePlaceholder",
                                                )}
                                                value={
                                                    targetGroupId === group.id
                                                        ? optionName
                                                        : ""
                                                }
                                                onFocus={() =>
                                                    setTargetGroupId(group.id)
                                                }
                                                onChange={e => {
                                                    setTargetGroupId(group.id);
                                                    setOptionName(
                                                        e.target.value,
                                                    );
                                                }}
                                                className="h-8 rounded-[8px] bg-card text-[12px]"
                                            />
                                            {group.kind === "extra" ? (
                                                <div className="relative w-24 shrink-0">
                                                    <span className="absolute inset-y-0 left-2 flex items-center text-[10px] text-slate-gray">
                                                        +ETB
                                                    </span>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        placeholder="0"
                                                        value={
                                                            targetGroupId ===
                                                            group.id
                                                                ? optionDelta
                                                                : "0"
                                                        }
                                                        onChange={e =>
                                                            setOptionDelta(
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="h-8 rounded-[8px] bg-card pl-9 text-[12px]"
                                                    />
                                                </div>
                                            ) : null}
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="secondary"
                                                onClick={() =>
                                                    handleAddOption(group.id)
                                                }
                                                className="h-8 shrink-0 rounded-full px-3 text-[11px]"
                                            >
                                                <Plus className="size-3" />
                                                {t("add")}
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : null}

                        <div className="rounded-[12px] border border-dashed border-hairline bg-secondary/30 p-2.5">
                            <p className="mb-2 text-[11px] text-slate-gray">
                                {t("createGroupForDish")}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                                <Input
                                    placeholder={t("groupNameExample")}
                                    value={newGroupName}
                                    onChange={e =>
                                        setNewGroupName(e.target.value)
                                    }
                                    className="h-8 rounded-[8px] bg-card text-[12px]"
                                />
                                <select
                                    value={newGroupKind}
                                    onChange={e =>
                                        setNewGroupKind(
                                            e.target.value as ModifierGroupKind,
                                        )
                                    }
                                    className="h-8 rounded-[8px] border border-input bg-card px-2 text-[11px]"
                                >
                                    <option value="included">
                                        {t("includedHold")}
                                    </option>
                                    <option value="extra">
                                        {t("extraPrice")}
                                    </option>
                                    <option value="choice">
                                        {t("singleChoice")}
                                    </option>
                                </select>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleAddGroup}
                                    disabled={!newGroupName.trim()}
                                    className="h-8 shrink-0 rounded-full px-3 text-[11px]"
                                >
                                    {t("createGroup")}
                                </Button>
                            </div>
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Availability toggle */}
                    <div className="flex items-center justify-between rounded-[12px] border border-hairline bg-surface-ivory p-3">
                        <div>
                            <p className="text-[13px] font-medium text-foreground">
                                {t("activeOnFloor")}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {available
                                    ? t("waitersCanOrder")
                                    : t("markedSoldOut")}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAvailable(!available)}
                            className={cn(
                                "flex h-6 w-11 items-center rounded-full transition-colors p-0.5",
                                available ? "bg-emerald-600" : "bg-slate-300",
                            )}
                        >
                            <div
                                className={cn(
                                    "size-5 rounded-full bg-white shadow-xs transition-transform",
                                    available
                                        ? "translate-x-5"
                                        : "translate-x-0",
                                )}
                            />
                        </button>
                    </div>
                </form>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-between border-t border-hairline bg-surface-ivory px-5 py-3.5">
                    <div className="flex items-center gap-2">
                        <Badge
                            variant="secondary"
                            className="flex items-center gap-1 text-[11px]"
                        >
                            <StationIcon className="size-3 text-brand" />
                            {stationLabel}
                        </Badge>
                        <span className="text-[13px] font-semibold text-foreground">
                            {formatEtb(Number(price) || 0)}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 rounded-full px-4 text-[13px]"
                        >
                            {t("cancel")}
                        </Button>
                        <Button
                            type="submit"
                            form="add-menu-item-form"
                            disabled={!name.trim() || !stationId || saving}
                            className="h-9 flex items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] text-white hover:bg-brand-deep"
                        >
                            {saving ? (
                                t("saving")
                            ) : initialItem ? (
                                <>
                                    <Save className="size-3.5" />
                                    {t("saveChanges")}
                                </>
                            ) : (
                                <>
                                    <Plus className="size-3.5" />
                                    {t("addMenuItem")}
                                </>
                            )}
                        </Button>
                    </div>
                </div>
                {submitError ? (
                    <p className="border-t border-hairline px-5 py-2 text-[12px] text-red-600">
                        {submitError}
                    </p>
                ) : null}

                {/* Confirm Dialog */}
                {confirmDialog ? (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-hairline bg-card p-5 shadow-xl animate-in fade-in zoom-in duration-200">
                            <div>
                                <h3 className="text-[15px] font-semibold text-foreground">
                                    {confirmDialog.title}
                                </h3>
                                <p className="mt-2 text-[13px] leading-relaxed text-slate-gray">
                                    {confirmDialog.body}
                                </p>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <Button
                                    variant="ghost"
                                    onClick={() => setConfirmDialog(null)}
                                    className="h-9 rounded-lg text-[13px]"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={() =>
                                        void confirmDialog.onConfirm()
                                    }
                                    className={cn(
                                        "h-9 rounded-lg px-5 text-[13px] text-white",
                                        confirmDialog.danger
                                            ? "bg-rose-600 hover:bg-rose-700"
                                            : "bg-brand hover:bg-brand-deep",
                                    )}
                                >
                                    {confirmDialog.confirmLabel}
                                </Button>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
