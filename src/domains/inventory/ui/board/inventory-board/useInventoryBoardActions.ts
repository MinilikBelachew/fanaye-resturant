"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    useCreateInventoryIngredientMutation,
    useCreateMainWarehouseMutation,
    useDeleteInventoryCountMutation,
    useDeleteInventoryIngredientMutation,
    useDeleteYieldTestMutation,
    useDisableMainWarehouseMutation,
    usePostInventoryCountMutation,
    usePostYieldTestMutation,
    useStartInventoryCountMutation,
    useUpdateInventoryCountLinesMutation,
    useUpdateInventoryIngredientMutation,
    useUpdateInventoryLocationMutation,
    useUpdateYieldTestMutation,
    useWasteInventoryStockMutation,
    type InventoryCountDetail,
    type InventoryIngredient,
    type InventoryItemKind,
    type InventoryLocation,
    type InventoryYieldTest,
} from "@/context/services/inventoryApi";
import { parsePositiveQty } from "@/domains/inventory/ui/board/InventoryFormControls";
import {
    HANDOVER_BANNER_KEY,
    STATION_BANNER_KEY,
    useDismissibleBanner,
} from "@/domains/inventory/ui/board/InventoryBoardShared";
import { formatEtb, formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import type {
    ConfirmDialogState,
    CountScope,
    EditIngredientFormState,
    NewIngredientFormState,
    WasteFormState,
    YieldFormState,
} from "./inventoryBoardTypes";

type UseInventoryBoardActionsArgs = {
    locationId: string;
    branchStores: InventoryLocation[];
    canEditOpeningStock: boolean;
    activeCountId: string | null;
    setActiveCountId: (id: string | null) => void;
    countScope: CountScope;
    selectedCountIngredientIds: string[];
    countDetailData?: InventoryCountDetail;
    ingredientOptions: InventoryIngredient[];
    selectStockLocation: (id: string) => void;
};

export function useInventoryBoardActions({
    locationId,
    branchStores,
    canEditOpeningStock,
    activeCountId,
    setActiveCountId,
    countScope,
    selectedCountIngredientIds,
    countDetailData,
    ingredientOptions,
    selectStockLocation,
}: UseInventoryBoardActionsArgs) {
    const t = useTranslations("inventory");

    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [unitModalOpen, setUnitModalOpen] = useState(false);
    const [vendorModalOpen, setVendorModalOpen] = useState(false);
    const [driverModalOpen, setDriverModalOpen] = useState(false);

    const [editingLocation, setEditingLocation] =
        useState<InventoryLocation | null>(null);
    const [editName, setEditName] = useState("");
    const [editCode, setEditCode] = useState("");

    const [editingIngredient, setEditingIngredient] =
        useState<InventoryIngredient | null>(null);
    const [editIngForm, setEditIngForm] = useState<EditIngredientFormState>({
        name: "",
        unit: "kg",
        itemKind: "RAW",
        unitCost: "",
        parLevel: "",
        openingQty: "",
        imageUrl: "",
        categoryId: "",
    });

    const [confirmDialog, setConfirmDialog] =
        useState<ConfirmDialogState | null>(null);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [wasteTried, setWasteTried] = useState(false);

    const [createIngredient, creating] = useCreateInventoryIngredientMutation();
    const [updateIngredient, updatingIngredient] =
        useUpdateInventoryIngredientMutation();
    const [deleteIngredient, deletingIngredient] =
        useDeleteInventoryIngredientMutation();
    const [createMainWarehouse, enablingMain] =
        useCreateMainWarehouseMutation();
    const [disableMainWarehouse, disablingMain] =
        useDisableMainWarehouseMutation();
    const [updateLocation, updatingLocation] =
        useUpdateInventoryLocationMutation();
    const [wasteStock, wasting] = useWasteInventoryStockMutation();
    const [postYieldTest, yielding] = usePostYieldTestMutation();
    const [updateYieldTest, updatingYield] = useUpdateYieldTestMutation();
    const [deleteYieldTest, deletingYield] = useDeleteYieldTestMutation();
    const [editingYieldId, setEditingYieldId] = useState<string | null>(null);
    const [yieldSheetOpen, setYieldSheetOpen] = useState(false);
    const [startCount, starting] = useStartInventoryCountMutation();
    const [updateLines, savingLines] = useUpdateInventoryCountLinesMutation();
    const [postCount, posting] = usePostInventoryCountMutation();
    const [deleteCount, deletingCount] = useDeleteInventoryCountMutation();

    const [ingForm, setIngForm] = useState<NewIngredientFormState>({
        name: "",
        unit: "kg",
        itemKind: "RAW",
        unitCost: "",
        parLevel: "",
        initialQty: "",
        imageUrl: "",
        categoryId: "",
    });
    const [wasteForm, setWasteForm] = useState<WasteFormState>({
        ingredientId: "",
        quantity: "",
        unit: "",
        note: "",
    });
    const [yieldTried, setYieldTried] = useState(false);
    const [yieldForm, setYieldForm] = useState<YieldFormState>({
        ingredientId: "",
        purchasedQuantity: "",
        usableQuantity: "",
        unit: "",
        writeOffTrim: true,
        note: "",
    });
    const [countEdits, setCountEdits] = useState<Record<string, string>>({});
    const [countUnits, setCountUnits] = useState<Record<string, string>>({});
    const [receiveSheetOpen, setReceiveSheetOpen] = useState(false);
    const [addItemSheetOpen, setAddItemSheetOpen] = useState(false);
    const [showDisableWarehouseModal, setShowDisableWarehouseModal] =
        useState(false);

    const handoverBanner = useDismissibleBanner(HANDOVER_BANNER_KEY);
    const stationBanner = useDismissibleBanner(STATION_BANNER_KEY);

    async function onCreateIngredient(e: React.FormEvent) {
        e.preventDefault();
        try {
            await createIngredient({
                name: ingForm.name.trim(),
                unit: ingForm.unit.trim() || "kg",
                itemKind: ingForm.itemKind,
                unitCost: Number(ingForm.unitCost) || 0,
                parLevel: Number(ingForm.parLevel) || 0,
                initialQty: Number(ingForm.initialQty) || 0,
                imageUrl: ingForm.imageUrl
                    ? ingForm.imageUrl.trim()
                    : undefined,
                categoryId: ingForm.categoryId || undefined,
                ...(locationId ? { locationId } : {}),
            }).unwrap();
            toast.success(t("toastIngredientCreated"), ingForm.name.trim());
            setIngForm({
                name: "",
                unit: "kg",
                itemKind: "RAW",
                unitCost: "",
                parLevel: "",
                initialQty: "",
                imageUrl: "",
                categoryId: "",
            });
            setAddItemSheetOpen(false);
        } catch (err) {
            toast.fromUnknown(err, t("errCreateIngredient"));
        }
    }

    function onDisableMainWarehouse() {
        setShowDisableWarehouseModal(true);
    }

    async function executeDisableMainWarehouse() {
        setShowDisableWarehouseModal(false);
        try {
            await disableMainWarehouse().unwrap();
            if (branchStores.length > 0 && branchStores[0]?.id) {
                selectStockLocation(branchStores[0].id);
            }
            toast.success(t("toastMainDisabledDefault"));
        } catch (err) {
            toast.fromUnknown(err, t("errDisableMainDefault"));
        }
    }

    async function onEnableMainWarehouse() {
        try {
            const res = await createMainWarehouse({
                name: t("mainWarehouseDefaultName"),
                code: "MAIN",
            }).unwrap();
            if (res?.data?.id) {
                selectStockLocation(res.data.id);
            }
            toast.success(t("toastMainEnabled"));
        } catch (err) {
            toast.fromUnknown(err, t("errEnableMain"));
        }
    }

    function openEditIngredient(row: InventoryIngredient) {
        setEditingIngredient(row);
        setEditIngForm({
            name: row.name,
            unit: row.unit || "kg",
            itemKind: (row.itemKind as InventoryItemKind) || "RAW",
            unitCost: String(row.unitCost ?? ""),
            parLevel: String(row.parLevel ?? ""),
            openingQty: String(row.openingQty ?? 0),
            imageUrl: row.imageUrl || "",
            categoryId: row.categoryId || "",
        });
    }

    async function onSaveIngredientEdit(e: React.FormEvent) {
        e.preventDefault();
        if (!editingIngredient) return;
        const parsedOpening = Number(editIngForm.openingQty);
        const initialOpening = editingIngredient.openingQty ?? 0;
        const includeOpeningEdit =
            canEditOpeningStock &&
            editIngForm.openingQty.trim() !== "" &&
            Number.isFinite(parsedOpening) &&
            parsedOpening >= 0 &&
            parsedOpening !== initialOpening;
        try {
            await updateIngredient({
                id: editingIngredient.id,
                body: {
                    name: editIngForm.name.trim(),
                    unit: editIngForm.unit,
                    itemKind: editIngForm.itemKind,
                    unitCost: Number(editIngForm.unitCost) || 0,
                    parLevel: Number(editIngForm.parLevel) || 0,
                    imageUrl: editIngForm.imageUrl
                        ? editIngForm.imageUrl.trim()
                        : null,
                    categoryId: editIngForm.categoryId || null,
                    ...(includeOpeningEdit
                        ? {
                              openingQty: parsedOpening,
                              ...(locationId ? { locationId } : {}),
                          }
                        : {}),
                },
            }).unwrap();
            toast.success(t("toastIngredientUpdated"));
            setEditingIngredient(null);
        } catch (err) {
            toast.fromUnknown(err, t("errUpdateIngredient"));
        }
    }

    function askDeleteIngredient(row: InventoryIngredient) {
        setConfirmDialog({
            title: t("deleteIngredientTitle"),
            body: t("deleteIngredientConfirm", { name: row.name }),
            confirmLabel: t("deleteIngredientAction"),
            danger: true,
            onConfirm: async () => {
                await deleteIngredient(row.id).unwrap();
                toast.success(t("toastIngredientDeleted"));
            },
        });
    }

    async function runConfirm() {
        if (!confirmDialog) return;
        setConfirmBusy(true);
        try {
            await confirmDialog.onConfirm();
            setConfirmDialog(null);
        } catch (err) {
            toast.fromUnknown(
                err,
                confirmDialog.danger
                    ? t("errConfirmAction")
                    : t("errConfirmAction"),
            );
        } finally {
            setConfirmBusy(false);
        }
    }

    function openEditLocation(loc: InventoryLocation) {
        setEditingLocation(loc);
        setEditName(loc.name);
        setEditCode(loc.code);
    }

    async function onSaveLocationEdit(e: React.FormEvent) {
        e.preventDefault();
        if (!editingLocation) return;
        try {
            await updateLocation({
                id: editingLocation.id,
                name: editName.trim(),
                code: editCode.trim() || undefined,
            }).unwrap();
            toast.success(t("toastStoreUpdated"));
            setEditingLocation(null);
        } catch (err) {
            toast.fromUnknown(err, t("errUpdateStore"));
        }
    }

    async function onWaste(e: React.FormEvent) {
        e.preventDefault();
        setWasteTried(true);
        const qty = parsePositiveQty(wasteForm.quantity);
        if (!wasteForm.ingredientId) {
            toast.error(t("errPickIngredient"));
            return;
        }
        if (qty == null) {
            toast.error(t("errQtyRequired"));
            return;
        }
        try {
            await wasteStock({
                ingredientId: wasteForm.ingredientId,
                quantity: qty,
                ...(wasteForm.unit ? { unit: wasteForm.unit } : {}),
                ...(locationId ? { locationId } : {}),
                note: wasteForm.note || undefined,
            }).unwrap();
            toast.success(t("toastWasteLogged"));
            setWasteForm({
                ingredientId: "",
                quantity: "",
                unit: "",
                note: "",
            });
            setWasteTried(false);
        } catch (err) {
            toast.fromUnknown(err, t("errWaste"));
        }
    }

    function resetYieldForm() {
        setYieldForm({
            ingredientId: "",
            purchasedQuantity: "",
            usableQuantity: "",
            unit: "",
            writeOffTrim: true,
            note: "",
        });
        setEditingYieldId(null);
        setYieldTried(false);
    }

    function openCreateYieldSheet() {
        resetYieldForm();
        setYieldSheetOpen(true);
    }

    function closeYieldSheet() {
        setYieldSheetOpen(false);
        resetYieldForm();
    }

    function beginEditYield(row: InventoryYieldTest) {
        setEditingYieldId(row.id);
        setYieldForm({
            ingredientId: row.ingredient.id,
            purchasedQuantity: String(row.purchasedQuantity),
            usableQuantity: String(row.usableQuantity),
            unit: row.unit ?? row.ingredient.unit,
            writeOffTrim: false,
            note: row.note ?? "",
        });
        setYieldTried(false);
        setYieldSheetOpen(true);
    }

    function askDeleteYield(row: InventoryYieldTest) {
        setConfirmDialog({
            title: t("confirmDeleteYieldTitle"),
            body: t("confirmDeleteYieldBody", {
                name: row.ingredient.name,
                yield: Number(row.yieldPercent).toFixed(1),
            }),
            confirmLabel: t("confirmDeleteYieldAction"),
            danger: true,
            onConfirm: async () => {
                await deleteYieldTest(row.id).unwrap();
                toast.success(t("toastYieldDeleted"));
                if (editingYieldId === row.id) closeYieldSheet();
            },
        });
    }

    function onYieldTest(e: React.FormEvent) {
        e.preventDefault();
        setYieldTried(true);
        const purchased = parsePositiveQty(yieldForm.purchasedQuantity);
        const usable = parsePositiveQty(yieldForm.usableQuantity);
        if (!yieldForm.ingredientId) {
            toast.error(t("errPickIngredient"));
            return;
        }
        if (purchased == null || usable == null) {
            toast.error(t("errQtyRequired"));
            return;
        }
        if (usable > purchased) {
            toast.error(t("errYieldUsableTooHigh"));
            return;
        }
        const yieldPct = (usable / purchased) * 100;
        const ingredientName =
            ingredientOptions.find(i => i.id === yieldForm.ingredientId)
                ?.name ?? "";

        setConfirmDialog({
            title: editingYieldId
                ? t("confirmUpdateYieldTitle")
                : t("confirmAddYieldTitle"),
            body: editingYieldId
                ? t("confirmUpdateYieldBody", {
                      name: ingredientName,
                      yield: yieldPct.toFixed(1),
                  })
                : t("confirmAddYieldBody", {
                      name: ingredientName,
                      yield: yieldPct.toFixed(1),
                      trim: formatQty(purchased - usable),
                  }),
            confirmLabel: editingYieldId
                ? t("confirmUpdateYieldAction")
                : t("confirmAddYieldAction"),
            onConfirm: async () => {
                if (editingYieldId) {
                    const res = await updateYieldTest({
                        id: editingYieldId,
                        body: {
                            purchasedQuantity: purchased,
                            usableQuantity: usable,
                            ...(yieldForm.unit ? { unit: yieldForm.unit } : {}),
                            note: yieldForm.note || null,
                        },
                    }).unwrap();
                    toast.success(
                        t("toastYieldUpdated"),
                        t("toastYieldDetail", {
                            yield: res.data.yieldPercent.toFixed(1),
                            epCost: formatEtb(res.data.epUnitCost),
                            trim: formatQty(res.data.trimQuantity),
                        }),
                    );
                } else {
                    const res = await postYieldTest({
                        ingredientId: yieldForm.ingredientId,
                        purchasedQuantity: purchased,
                        usableQuantity: usable,
                        ...(yieldForm.unit ? { unit: yieldForm.unit } : {}),
                        ...(locationId ? { locationId } : {}),
                        writeOffTrim: yieldForm.writeOffTrim,
                        note: yieldForm.note || undefined,
                    }).unwrap();
                    toast.success(
                        t("toastYieldPosted"),
                        t("toastYieldDetail", {
                            yield: res.data.yieldPercent.toFixed(1),
                            epCost: formatEtb(res.data.epUnitCost),
                            trim: formatQty(res.data.trimQuantity),
                        }),
                    );
                }
                closeYieldSheet();
            },
        });
    }

    async function onStartCount() {
        try {
            const res = await startCount({
                ...(locationId ? { locationId } : {}),
                scope: countScope,
                ...(countScope === "SELECTED"
                    ? { ingredientIds: selectedCountIngredientIds }
                    : {}),
            }).unwrap();
            setActiveCountId(res.data.id);
            setCountEdits({});
            setCountUnits({});
            toast.success(t("toastCountStarted"));
        } catch (err) {
            toast.fromUnknown(err, t("errStartCount"));
        }
    }

    async function onSaveCountLines() {
        if (!activeCountId || !countDetailData) return;
        const lines = countDetailData.lines
            .map(line => {
                const raw =
                    countEdits[line.ingredientId] ??
                    (line.countedQty != null ? String(line.countedQty) : "");
                if (raw === "") return null;
                const unit =
                    countUnits[line.ingredientId] ??
                    line.countedUnit ??
                    line.unit;
                return {
                    ingredientId: line.ingredientId,
                    countedQty: Number(raw),
                    ...(unit && unit !== line.unit ? { unit } : {}),
                };
            })
            .filter(Boolean) as Array<{
            ingredientId: string;
            countedQty: number;
            unit?: string;
        }>;
        try {
            await updateLines({ id: activeCountId, lines }).unwrap();
            toast.success(t("toastCountLinesSaved"));
        } catch (err) {
            toast.fromUnknown(err, t("errSaveLines"));
        }
    }

    async function onPostCount() {
        if (!activeCountId) return;
        try {
            await onSaveCountLines();
            await postCount(activeCountId).unwrap();
            toast.success(t("toastCountPosted"));
            setActiveCountId(null);
            setCountEdits({});
            setCountUnits({});
        } catch (err) {
            toast.fromUnknown(err, t("errPostCount"));
        }
    }

    async function onDeleteCount(id: string) {
        try {
            await deleteCount(id).unwrap();
            if (activeCountId === id) {
                setActiveCountId(null);
                setCountEdits({});
                setCountUnits({});
            }
            toast.success(t("toastCountDeleted"));
        } catch (err) {
            toast.fromUnknown(err, t("errDeleteCount"));
        }
    }

    const selectedWaste = ingredientOptions.find(
        i => i.id === wasteForm.ingredientId,
    );
    const wasteQty = Number(wasteForm.quantity) || 0;
    const wasteTotal = wasteQty * (selectedWaste?.unitCost ?? 0);

    const selectedYield = ingredientOptions.find(
        i => i.id === yieldForm.ingredientId,
    );
    const yieldPurchased = Number(yieldForm.purchasedQuantity) || 0;
    const yieldUsable = Number(yieldForm.usableQuantity) || 0;
    const yieldTrim = Math.max(0, yieldPurchased - yieldUsable);
    const yieldPctPreview =
        yieldPurchased > 0 && yieldUsable > 0
            ? (yieldUsable / yieldPurchased) * 100
            : null;
    const yieldEpCostPreview =
        yieldPctPreview != null && yieldPctPreview > 0 && selectedYield != null
            ? selectedYield.unitCost / (yieldPctPreview / 100)
            : null;

    const openingQty = Number(ingForm.initialQty) || 0;
    const openingCost = Number(ingForm.unitCost) || 0;
    const openingValue = openingQty * openingCost;

    return {
        categoryModalOpen,
        setCategoryModalOpen,
        unitModalOpen,
        setUnitModalOpen,
        vendorModalOpen,
        setVendorModalOpen,
        driverModalOpen,
        setDriverModalOpen,
        editingLocation,
        setEditingLocation,
        editName,
        setEditName,
        editCode,
        setEditCode,
        editingIngredient,
        setEditingIngredient,
        editIngForm,
        setEditIngForm,
        confirmDialog,
        setConfirmDialog,
        confirmBusy,
        wasteTried,
        creatingIsLoading: creating.isLoading,
        updatingIngredientIsLoading: updatingIngredient.isLoading,
        deletingIngredientIsLoading: deletingIngredient.isLoading,
        enablingMainIsLoading: enablingMain.isLoading,
        disablingMainIsLoading: disablingMain.isLoading,
        updatingLocationIsLoading: updatingLocation.isLoading,
        wastingIsLoading: wasting.isLoading,
        yieldingIsLoading: yielding.isLoading,
        updatingYieldIsLoading: updatingYield.isLoading,
        deletingYieldIsLoading: deletingYield.isLoading,
        editingYieldId,
        yieldSheetOpen,
        startingIsLoading: starting.isLoading,
        savingLinesIsLoading: savingLines.isLoading,
        postingIsLoading: posting.isLoading,
        deletingCountIsLoading: deletingCount.isLoading,
        ingForm,
        setIngForm,
        wasteForm,
        setWasteForm,
        yieldTried,
        yieldForm,
        setYieldForm,
        countEdits,
        setCountEdits,
        countUnits,
        setCountUnits,
        receiveSheetOpen,
        setReceiveSheetOpen,
        addItemSheetOpen,
        setAddItemSheetOpen,
        showDisableWarehouseModal,
        setShowDisableWarehouseModal,
        handoverBanner,
        stationBanner,
        onCreateIngredient,
        onDisableMainWarehouse,
        executeDisableMainWarehouse,
        onEnableMainWarehouse,
        openEditIngredient,
        onSaveIngredientEdit,
        askDeleteIngredient,
        runConfirm,
        openEditLocation,
        onSaveLocationEdit,
        onWaste,
        openCreateYieldSheet,
        closeYieldSheet,
        beginEditYield,
        askDeleteYield,
        onYieldTest,
        onStartCount,
        onSaveCountLines,
        onPostCount,
        onDeleteCount,
        selectedWaste,
        wasteQty,
        wasteTotal,
        selectedYield,
        yieldTrim,
        yieldPctPreview,
        yieldEpCostPreview,
        openingQty,
        openingValue,
    };
}
