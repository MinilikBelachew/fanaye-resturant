"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import {
    useCancelPurchaseHandoverMutation,
    useCreatePurchaseHandoverMutation,
    useCreateVendorMutation,
    useListInventoryCategoriesQuery,
    useListInventoryIngredientsQuery,
    useListInventoryLocationsQuery,
    useListPurchaseHandoversQuery,
    type InventoryIngredient,
} from "@/context/services/inventoryApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { toast } from "@/lib/toast";
import {
    useIngredientLookup,
    useVendorLookup,
} from "../../board/useInventoryLookup";
import {
    makePurchaseLine,
    type MainTab,
    type PurchaseLine,
    type StatusFilter,
} from "./purchaserTypes";

export function usePurchaserPortal() {
    const t = useTranslations("purchaser");
    const { confirm: askConfirm, dialog: confirmDialog } = useConfirmModal();
    const [mainTab, setMainTab] = useState<MainTab>("purchases");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [catalogSearch, setCatalogSearch] = useState("");
    const [catalogCategoryId, setCatalogCategoryId] = useState("");
    const [sheetOpen, setSheetOpen] = useState(false);
    const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(
        null,
    );

    const polling = usePollingOptions("live");
    const {
        data: handoversRes,
        isLoading,
        isFetching,
        refetch,
    } = useListPurchaseHandoversQuery(
        {
            status: statusFilter,
            ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
            limit: 50,
        },
        polling,
    );
    const { data: allCountsRes } = useListPurchaseHandoversQuery(
        { status: "ALL", limit: 1 },
        polling,
    );

    const { data: locationsRes } = useListInventoryLocationsQuery();
    const vendorLookup = useVendorLookup(!sheetOpen);
    const { data: categoriesRes } = useListInventoryCategoriesQuery();

    const locations = useMemo(
        () => locationsRes?.data ?? [],
        [locationsRes?.data],
    );
    const activeVendors = useMemo(
        () => vendorLookup.rows.filter(v => v.status === "ACTIVE"),
        [vendorLookup.rows],
    );
    const categories = categoriesRes?.data ?? [];

    const [selectedLocationId, setSelectedLocationId] = useState("");
    useEffect(() => {
        if (!selectedLocationId && locations.length > 0) {
            const main = locations.find(l => l.type === "MAIN_WAREHOUSE");
            setSelectedLocationId((main ?? locations[0]).id);
        }
    }, [locations, selectedLocationId]);

    const [catalogPage, setCatalogPage] = useState(1);
    const {
        data: ingredientsRes,
        isLoading: ingredientsLoading,
        refetch: refetchIngredients,
    } = useListInventoryIngredientsQuery({
        page: catalogPage,
        limit: 25,
        q: catalogSearch.trim() || undefined,
        categoryId: catalogCategoryId || undefined,
        locationId: selectedLocationId || undefined,
    });
    const filteredCatalogItems = ingredientsRes?.data ?? [];
    const {
        rows: ingredients,
        controls,
        remember,
    } = useIngredientLookup(selectedLocationId || undefined, !sheetOpen);

    // Form state inside New Buy side sheet
    const [vendorId, setVendorId] = useState("");
    const [invoiceRef, setInvoiceRef] = useState("");
    const [note, setNote] = useState("");
    const [receiptUrl, setReceiptUrl] = useState("");
    const [lines, setLines] = useState<PurchaseLine[]>([makePurchaseLine()]);
    const [triedSubmit, setTriedSubmit] = useState(false);

    // Inline "+ Add Vendor"
    const [vendorFormOpen, setVendorFormOpen] = useState(false);
    const [vendorForm, setVendorForm] = useState({
        type: "FARM",
        name: "",
        phone: "",
    });

    const receiptInputId = useId();
    const receiptInputRef = useRef<HTMLInputElement | null>(null);

    const [createHandover, { isLoading: isSubmitting }] =
        useCreatePurchaseHandoverMutation();
    const [createVendor, { isLoading: isCreatingVendor }] =
        useCreateVendorMutation();
    const [cancelHandover, { isLoading: isCancelling }] =
        useCancelPurchaseHandoverMutation();
    const [uploadImage, { isLoading: isUploadingReceipt }] =
        useUploadMenuImageMutation();

    const handovers = handoversRes?.data ?? [];
    const pendingCount = allCountsRes?.meta?.pendingCount ?? 0;

    useEffect(() => {
        if (!sheetOpen) return;
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") setSheetOpen(false);
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [sheetOpen]);

    function openNewBuySheet(presetItem?: InventoryIngredient) {
        setVendorId("");
        setInvoiceRef("");
        setNote("");
        setReceiptUrl("");
        setLines([makePurchaseLine(presetItem)]);
        setTriedSubmit(false);
        setVendorFormOpen(false);
        setVendorForm({ type: "FARM", name: "", phone: "" });
        setSheetOpen(true);
    }

    async function handleReceiptFile(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (
            !file.type.startsWith("image/") &&
            file.type !== "application/pdf"
        ) {
            toast.error(t("errInvalidReceiptType"));
            return;
        }
        try {
            const res = await uploadImage(file).unwrap();
            const rawPath = res?.file?.path || "";
            const normalized = rawPath.replace(/\\/g, "/");
            if (normalized) {
                setReceiptUrl(normalized);
                toast.success(t("toastReceiptUploaded"));
            }
        } catch {
            toast.error(t("errUploadReceipt"));
        } finally {
            if (receiptInputRef.current) receiptInputRef.current.value = "";
        }
    }

    async function handleCreateVendor() {
        if (!vendorForm.name.trim()) {
            toast.error(t("errEnterVendorName"));
            return;
        }
        try {
            const res = await createVendor({
                type: vendorForm.type as "FARM" | "NEGADE" | "OTHER",
                name: vendorForm.name.trim(),
                phone: vendorForm.phone.trim() || undefined,
            }).unwrap();
            if (res?.data?.id) {
                vendorLookup.pin(res.data);
                setVendorId(res.data.id);
            }
            setVendorFormOpen(false);
            setVendorForm({ type: "FARM", name: "", phone: "" });
            toast.success(t("toastVendorAdded"), res.data.name);
        } catch (err) {
            toast.fromUnknown(err, t("errAddVendor"));
        }
    }

    async function handleCancelPurchase(id: string) {
        const ok = await askConfirm({
            title: t("cancelPurchaseConfirmTitle"),
            body: t("cancelPurchaseConfirmBody"),
            confirmLabel: t("cancelPurchase"),
            cancelLabel: t("cancel"),
            danger: true,
        });
        if (!ok) return;
        try {
            await cancelHandover(id).unwrap();
            toast.success(t("toastPurchaseCancelled"));
        } catch (err) {
            toast.fromUnknown(err, t("errCancelPurchase"));
        }
    }

    function updateLine(id: string, patch: Partial<PurchaseLine>) {
        setLines(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
    }

    function handleIngredientChange(lineId: string, ingId: string) {
        remember(ingId);
        const item = ingredients.find(i => i.id === ingId);
        setLines(prev =>
            prev.map(l =>
                l.id === lineId
                    ? {
                          ...l,
                          ingredientId: ingId,
                          unit: item?.unit ?? "",
                          unitCost:
                              item?.unitCost && Number(item.unitCost) > 0
                                  ? String(item.unitCost)
                                  : l.unitCost,
                      }
                    : l,
            ),
        );
    }

    const validLines = lines.filter(
        l => l.ingredientId && parseFloat(l.quantity) > 0,
    );
    const totalEstimated = lines.reduce((sum, l) => {
        const q = parseFloat(l.quantity) || 0;
        const c = parseFloat(l.unitCost) || 0;
        return sum + q * c;
    }, 0);

    async function handleSubmitHandover(e: React.FormEvent) {
        e.preventDefault();
        setTriedSubmit(true);
        if (validLines.length === 0) {
            toast.error(t("errAtLeastOneItem"));
            return;
        }
        try {
            await createHandover({
                vendorId: vendorId || undefined,
                locationId: selectedLocationId || undefined,
                invoiceRef: invoiceRef.trim() || undefined,
                receiptUrl: receiptUrl || undefined,
                note: note.trim() || undefined,
                items: validLines.map(l => ({
                    ingredientId: l.ingredientId,
                    quantity: parseFloat(l.quantity),
                    unit: l.unit || undefined,
                    unitCost: l.unitCost ? parseFloat(l.unitCost) : undefined,
                })),
            }).unwrap();
            setSheetOpen(false);
            toast.success(t("toastHandoverSent"), t("toastHandoverSentDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errSubmitHandover"));
        }
    }

    const acceptedCount = handovers.filter(h => h.status === "ACCEPTED").length;
    const rejectedCount = handovers.filter(h => h.status === "REJECTED").length;

    const filterPills: Array<{ id: StatusFilter; label: string }> = [
        { id: "ALL", label: t("filterAll") },
        { id: "PENDING", label: t("filterWaiting") },
        { id: "ACCEPTED", label: t("filterAccepted") },
        { id: "REJECTED", label: t("filterRejected") },
        { id: "CANCELLED", label: t("filterCancelled") },
    ];

    return {
        t,
        confirmDialog,
        mainTab,
        setMainTab,
        statusFilter,
        setStatusFilter,
        searchQuery,
        setSearchQuery,
        catalogSearch,
        setCatalogSearch,
        catalogCategoryId,
        setCatalogCategoryId,
        sheetOpen,
        setSheetOpen,
        previewReceiptUrl,
        setPreviewReceiptUrl,
        isLoading,
        isFetching,
        refetch,
        locations,
        vendorLookup,
        activeVendors,
        categories,
        selectedLocationId,
        setSelectedLocationId,
        catalogPage,
        setCatalogPage,
        ingredientsRes,
        ingredientsLoading,
        refetchIngredients,
        filteredCatalogItems,
        ingredients,
        controls,
        vendorId,
        setVendorId,
        invoiceRef,
        setInvoiceRef,
        note,
        setNote,
        receiptUrl,
        setReceiptUrl,
        lines,
        setLines,
        triedSubmit,
        vendorFormOpen,
        setVendorFormOpen,
        vendorForm,
        setVendorForm,
        receiptInputId,
        receiptInputRef,
        isSubmitting,
        isCreatingVendor,
        isCancelling,
        isUploadingReceipt,
        handovers,
        pendingCount,
        openNewBuySheet,
        handleReceiptFile,
        handleCreateVendor,
        handleCancelPurchase,
        updateLine,
        handleIngredientChange,
        validLines,
        totalEstimated,
        handleSubmitHandover,
        acceptedCount,
        rejectedCount,
        filterPills,
    };
}
