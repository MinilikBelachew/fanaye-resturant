import { useEffect, useMemo, useState } from "react";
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
import { useIngredientLookup } from "@/domains/inventory/ui/board/useInventoryLookup";
import { useGetStationsQuery } from "@/context/services/stationsApi";
import {
    formatDietaryTagLabel,
    normalizeDietaryTag,
} from "@/domains/catalog/application/dietaryTags";
import {
    catalogModifiersToApi,
    filePublicUrl,
} from "@/domains/catalog/application/mapAdminMenu";
import type {
    ModifierGroup,
    ModifierGroupKind,
    ModifierOption,
} from "@/domains/catalog/domain/modifiers";
import { STATION_IDS } from "@/domains/fulfillment/domain/station";
import { createId } from "@/lib/ids";
import { toast } from "@/lib/toast";
import { buildMenuItemFormSchema } from "@/lib/validators/catalog";
import { useTranslations } from "next-intl";
import {
    type AddMenuItemSheetProps,
    type ConfirmDialogState,
    isPersistedId,
    DEFAULT_STATION_META,
    stationIconForName,
} from "./menuItemEditor";

export function useMenuItemEditor({
    isOpen,
    onClose,
    initialItem,
}: AddMenuItemSheetProps) {
    const t = useTranslations("menuSheets");
    const tCommon = useTranslations("common");
    const tValidation = useTranslations("validation");
    const tDietary = useTranslations("dietaryTags");
    const tStations = useTranslations("stationDefaults");
    const dietaryLabels = {
        FASTING: tDietary("FASTING"),
        VEGETARIAN: tDietary("VEGETARIAN"),
        SPICY: tDietary("SPICY"),
        CHEF_PICK: tDietary("CHEF_PICK"),
    };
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

    const {
        rows: ingredientOptions,
        pageRows: ingredientSearchRows,
        isFetching: searchingIngredients,
        controls: ingredientControls,
        remember,
    } = useIngredientLookup(undefined, !isOpen);
    const libraryGroups = libraryData?.data ?? [];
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
    const [requiresPreparation, setRequiresPreparation] = useState(true);
    const [category, setCategory] = useState(() => tStations("kitchenName"));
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
            ingredientName?: string;
            baseUnit?: string;
            quantityPerServing: string;
            unit: string;
        }>
    >([]);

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

    const filteredRecipeIngredients = ingredientSearchRows;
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
            setRequiresPreparation(initialItem.requiresPreparation !== false);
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
                    ingredientName: line.ingredientName,
                    baseUnit: line.ingredientUnit ?? line.unit ?? "",
                    quantityPerServing: String(line.quantityPerServing),
                    unit: line.unit ?? line.ingredientUnit ?? "",
                })),
            );
        } else {
            setName("");
            setDescription("");
            setPrice("250");
            setStationId(defaultStationId);
            setRequiresPreparation(true);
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
        toast.success(
            t("dietaryTagUpdated"),
            formatDietaryTagLabel(trimmed, dietaryLabels),
        );
        setEditingTag(null);
    }

    async function handleDeleteDietaryTag(tagToDelete: string) {
        setConfirmDialog({
            title: t("removeDietaryTagTitle"),
            body: t("removeDietaryTagBody", {
                tag: formatDietaryTagLabel(tagToDelete, dietaryLabels),
            }),
            confirmLabel: t("removeConfirm"),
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
                    formatDietaryTagLabel(tagToDelete, dietaryLabels),
                );
                setConfirmDialog(null);
            },
        });
    }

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
            toast.fromUnknown(err, t("categoryUpdateError"));
        }
    }

    async function handleDeleteCategory(id: string, name: string) {
        if (id === "__new__") return;
        setConfirmDialog({
            title: t("removeCategoryTitle"),
            body: t("removeCategoryBody", { name }),
            confirmLabel: t("removeConfirm"),
            danger: true,
            onConfirm: async () => {
                try {
                    await deleteCategory({ id }).unwrap();
                    if (category === name) setCategory("");
                    toast.success(t("categoryRemoved"), name);
                    setConfirmDialog(null);
                } catch (err) {
                    toast.fromUnknown(err, t("categoryRemoveError"));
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

    function toggleRecipeIngredient(
        ingredientId: string,
        unit: string,
        ingredientName?: string,
    ) {
        remember(ingredientId);
        setRecipeLines(rows => {
            if (rows.some(r => r.ingredientId === ingredientId)) {
                return rows.filter(r => r.ingredientId !== ingredientId);
            }
            return [
                ...rows,
                {
                    ingredientId,
                    ingredientName,
                    baseUnit: unit ?? "",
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
            title: t("markSoldOutTitle"),
            body: t("markSoldOutBody", { name: initialItem.name }),
            confirmLabel: t("markSoldOutTitle"),
            danger: true,
            onConfirm: () => {
                void markSoldOut({ id: initialItem.id })
                    .then(() => {
                        toast.success(t("itemMarkedSoldOut"), initialItem.name);
                        setConfirmDialog(null);
                        onClose();
                    })
                    .catch(err =>
                        toast.fromUnknown(err, t("couldNotUpdateItem")),
                    );
            },
        });
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const parsed = buildMenuItemFormSchema(tValidation).safeParse({
            name,
            description,
            price,
            stationId: requiresPreparation ? stationId : "",
            requiresPreparation,
            category,
            expectedPrepMinutes: requiresPreparation
                ? expectedPrepMinutes === ""
                    ? 10
                    : expectedPrepMinutes
                : 0,
            available,
        });
        if (!parsed.success) {
            const message =
                parsed.error.issues[0]?.message || t("checkFormFields");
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
                values.description ||
                (values.requiresPreparation
                    ? t("defaultDescription", { name: values.name })
                    : values.name),
            price: finalPrice,
            requiresPreparation: values.requiresPreparation,
            preparationStationId: values.requiresPreparation
                ? values.stationId
                : null,
            categoryName:
                values.category ||
                newCategoryName.trim() ||
                (values.requiresPreparation
                    ? stations.find(s => s.id === values.stationId)?.name ||
                      tStations("kitchenName")
                    : t("packagingStation")),
            expectedPrepMinutes: values.requiresPreparation
                ? values.expectedPrepMinutes
                : undefined,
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
            const message = t("saveItemError");
            setSubmitError(message);
            toast.fromUnknown(err, message);
        }
    }

    const saving = creating || updating || uploading;
    const matchingStation = stations.find(s => s.id === stationId);
    const stationLabel = !requiresPreparation
        ? t("packagingStation")
        : matchingStation?.name || tStations("kitchenName");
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

    return {
        isOpen,
        onClose,
        initialItem,
        t,
        tCommon,
        editingCategory,
        setEditingCategory,
        editingCategoryDraft,
        setEditingCategoryDraft,
        uploading,
        ingredientOptions,
        ingredientControls,
        searchingIngredients,
        libraryGroups,
        stations,
        name,
        setName,
        description,
        setDescription,
        price,
        setPrice,
        stationId,
        requiresPreparation,
        setRequiresPreparation,
        category,
        setCategory,
        expectedPrepMinutes,
        setExpectedPrepMinutes,
        available,
        setAvailable,
        badge,
        setBadge,
        newDietaryTag,
        setNewDietaryTag,
        editingTag,
        setEditingTag,
        editingTagDraft,
        setEditingTagDraft,
        submitError,
        selectedLibraryIds,
        modifierGroups,
        recipeLines,
        setRecipeLines,
        recipePickerOpen,
        setRecipePickerOpen,
        newGroupName,
        setNewGroupName,
        newGroupKind,
        setNewGroupKind,
        targetGroupId,
        setTargetGroupId,
        optionName,
        setOptionName,
        optionDelta,
        setOptionDelta,
        newCategoryName,
        setNewCategoryName,
        confirmDialog,
        setConfirmDialog,
        categoryOptions,
        filteredRecipeIngredients,
        dietaryTags,
        addDietaryTagFromSheet,
        handleSaveTagName,
        handleDeleteDietaryTag,
        handleStationChange,
        handleAddCategory,
        handleSaveCategoryName,
        handleDeleteCategory,
        handleAddGroup,
        handleRemoveGroup,
        handleAddOption,
        handleRemoveOption,
        toggleLibraryGroup,
        toggleRecipeIngredient,
        updateRecipeLine,
        handleDeleteItem,
        handleSubmit,
        saving,
        stationLabel,
        StationIcon,
        effectiveImage,
        onPickUpload,
        clearImage,
    };
}
export type MenuItemEditorState = ReturnType<typeof useMenuItemEditor>;
