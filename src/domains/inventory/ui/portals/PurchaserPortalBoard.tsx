"use client";
import { useVendorLookup } from "../board/useInventoryLookup";
import { useIngredientLookup } from "../board/useInventoryLookup";
import { InventoryPager } from "../board/InventoryPager";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
    Boxes,
    CheckCircle2,
    Clock,
    Image as ImageIcon,
    Plus,
    Receipt,
    RefreshCw,
    Search,
    ShoppingBag,
    Store,
    Trash2,
    UploadCloud,
    X,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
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
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatEtb, formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type MainTab = "purchases" | "catalog";
type StatusFilter = "ALL" | "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";

type PurchaseLine = {
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
    unitCost: string;
};

function makeLine(item?: InventoryIngredient): PurchaseLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: item?.id ?? "",
        quantity: "",
        unit: item?.unit ?? "",
        unitCost:
            item?.unitCost && Number(item.unitCost) > 0
                ? String(item.unitCost)
                : "",
    };
}

export default function PurchaserPortalBoard() {
    const t = useTranslations("purchaser");
    const pollMs = useRealtimePollMs(15_000);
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
        { pollingInterval: pollMs },
    );
    const { data: allCountsRes } = useListPurchaseHandoversQuery(
        { status: "ALL", limit: 1 },
        { pollingInterval: pollMs },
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
    const [lines, setLines] = useState<PurchaseLine[]>([makeLine()]);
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
        setLines([makeLine(presetItem)]);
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

    function formatDate(iso?: string | null) {
        if (!iso) return "—";
        return new Date(iso).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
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

    return (
        <div className="space-y-3 sm:space-y-5">
            {confirmDialog}
            {/* Hero Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-3 shadow-2xs sm:gap-4 sm:p-5">
                <div className="min-w-0 space-y-0.5 sm:space-y-1">
                    <h1 className="text-[16px] font-bold tracking-tight text-foreground sm:text-[20px]">
                        {t("pageTitle")}
                    </h1>
                    <p className="hidden text-[13px] text-slate-gray sm:block">
                        {t("pageSubtitle")}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            refetch();
                            refetchIngredients();
                        }}
                        disabled={isFetching}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-secondary sm:h-10 sm:px-3.5 sm:text-[13px]"
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                isFetching && "animate-spin",
                            )}
                        />
                        <span className="hidden sm:inline">{t("refresh")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => openNewBuySheet()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-[12px] font-semibold text-white shadow-xs hover:bg-primary/90 sm:h-10 sm:gap-2 sm:px-4 sm:text-[13px]"
                    >
                        <Plus className="size-4" />
                        {t("newBuy")}
                    </button>
                </div>
            </div>

            {/* Top View Tabs: My Purchases vs Already-Created Catalog Items */}
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto border-b border-hairline pb-3 sm:gap-2">
                <button
                    type="button"
                    onClick={() => setMainTab("purchases")}
                    className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors",
                        mainTab === "purchases"
                            ? "border-foreground bg-foreground text-background font-semibold"
                            : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <ShoppingBag className="size-3.5" />
                    <span>{t("tabPurchases")}</span>
                    {pendingCount > 0 ? (
                        <span
                            className={cn(
                                "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                                mainTab === "purchases"
                                    ? "bg-background/20 text-background"
                                    : "bg-amber-500/20 text-amber-700 dark:text-amber-300",
                            )}
                        >
                            {pendingCount}
                        </span>
                    ) : null}
                </button>
                <button
                    type="button"
                    onClick={() => setMainTab("catalog")}
                    className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors",
                        mainTab === "catalog"
                            ? "border-foreground bg-foreground text-background font-semibold"
                            : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <Boxes className="size-3.5" />
                    <span>{t("tabCatalog")}</span>
                    <span
                        className={cn(
                            "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                            mainTab === "catalog"
                                ? "bg-background/20 text-background"
                                : "bg-secondary text-slate-gray",
                        )}
                    >
                        {ingredientsRes?.meta.total ?? 0}
                    </span>
                </button>
            </div>

            {mainTab === "purchases" ? (
                <>
                    {/* Summary Strip */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                        <div className="rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-3.5">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                {t("statWaiting")}
                            </p>
                            <p className="mt-1 text-[18px] font-bold tabular-nums text-amber-600 sm:text-[22px] dark:text-amber-400">
                                {pendingCount}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-3.5">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                {t("statAccepted")}
                            </p>
                            <p className="mt-1 text-[18px] font-bold tabular-nums text-emerald-600 sm:text-[22px] dark:text-emerald-400">
                                {acceptedCount}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-3.5">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                {t("statRejected")}
                            </p>
                            <p className="mt-1 text-[18px] font-bold tabular-nums text-rose-600 sm:text-[22px] dark:text-rose-400">
                                {rejectedCount}
                            </p>
                        </div>
                    </div>

                    {/* Filters + Search */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {filterPills.map(pill => (
                                <button
                                    key={pill.id}
                                    type="button"
                                    onClick={() => setStatusFilter(pill.id)}
                                    className={cn(
                                        "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors sm:px-4 sm:text-[12px]",
                                        statusFilter === pill.id
                                            ? "border-foreground bg-foreground text-background font-semibold"
                                            : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                                    )}
                                >
                                    {pill.label}
                                </button>
                            ))}
                        </div>

                        <div className="relative w-full max-w-xs">
                            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                            <input
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder={t("searchPlaceholder")}
                                className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                            />
                        </div>
                    </div>

                    {/* Handovers List */}
                    {isLoading ? (
                        <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-16">
                            <RestorchSpinner className="size-6" />
                        </div>
                    ) : handovers.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-hairline bg-card p-12 text-center">
                            <ShoppingBag className="mx-auto size-9 text-slate-gray/60" />
                            <p className="mt-2.5 text-[15px] font-semibold text-foreground">
                                {t("emptyTitle")}
                            </p>
                            <p className="mt-1 text-[13px] text-slate-gray">
                                {t("emptyDesc")}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {handovers.map(h => {
                                const isPending = h.status === "PENDING";
                                const isAccepted = h.status === "ACCEPTED";
                                const isRejected = h.status === "REJECTED";
                                const isCancelled = h.status === "CANCELLED";
                                const publicReceipt = filePublicUrl(
                                    h.receiptUrl,
                                );

                                return (
                                    <div
                                        key={h.id}
                                        className={cn(
                                            "space-y-3 rounded-2xl border bg-card p-3 shadow-2xs sm:p-4",
                                            isRejected
                                                ? "border-rose-500/40"
                                                : "border-hairline",
                                        )}
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                                            isPending &&
                                                                "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                                            isAccepted &&
                                                                "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                                                            isRejected &&
                                                                "bg-rose-500/15 text-rose-700 dark:text-rose-300",
                                                            isCancelled &&
                                                                "bg-slate-500/15 text-slate-600 dark:text-slate-300",
                                                        )}
                                                    >
                                                        {isPending ? (
                                                            <Clock className="size-3" />
                                                        ) : isAccepted ? (
                                                            <CheckCircle2 className="size-3" />
                                                        ) : (
                                                            <XCircle className="size-3" />
                                                        )}
                                                        {isPending
                                                            ? t("statusWaiting")
                                                            : isAccepted
                                                              ? t(
                                                                    "statusAccepted",
                                                                )
                                                              : isCancelled
                                                                ? t(
                                                                      "statusCancelled",
                                                                  )
                                                                : t(
                                                                      "statusRejected",
                                                                  )}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-foreground">
                                                        <Store className="size-3.5 text-slate-gray" />
                                                        {h.location.name}
                                                    </span>
                                                    <span className="text-[11px] text-slate-gray">
                                                        {formatDate(
                                                            h.createdAt,
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-gray">
                                                    {h.vendor ? (
                                                        <span>
                                                            {t("vendorLabel")}{" "}
                                                            <strong className="text-foreground">
                                                                {h.vendor.name}
                                                            </strong>
                                                        </span>
                                                    ) : (
                                                        <span>
                                                            {t("noVendor")}
                                                        </span>
                                                    )}
                                                    {h.invoiceRef ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Receipt className="size-3.5" />
                                                            {t("invoiceShort", {
                                                                ref: h.invoiceRef,
                                                            })}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {publicReceipt ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPreviewReceiptUrl(
                                                                publicReceipt,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-secondary/50 px-2.5 py-1.5 text-[12px] font-medium text-foreground hover:bg-secondary"
                                                    >
                                                        <ImageIcon className="size-3.5 text-primary" />
                                                        {t("receiptBtn")}
                                                    </button>
                                                ) : null}
                                                {h.totalAmount > 0 ? (
                                                    <span className="rounded-xl bg-secondary/70 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-foreground">
                                                        {formatEtb(
                                                            h.totalAmount,
                                                        )}
                                                    </span>
                                                ) : null}
                                                {isPending ? (
                                                    <button
                                                        type="button"
                                                        disabled={isCancelling}
                                                        onClick={() =>
                                                            void handleCancelPurchase(
                                                                h.id,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/35 bg-destructive/10 px-2.5 py-1.5 text-[12px] font-semibold text-destructive hover:bg-destructive/15 disabled:opacity-50"
                                                    >
                                                        {t("cancelPurchase")}
                                                    </button>
                                                ) : null}
                                            </div>
                                        </div>

                                        <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                                            {h.lines.map(line => (
                                                <div
                                                    key={line.id}
                                                    className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <ItemThumbnail
                                                            src={
                                                                line.ingredientImageUrl
                                                            }
                                                            name={
                                                                line.ingredientName
                                                            }
                                                            className="size-8 rounded-lg"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="truncate font-medium text-foreground">
                                                                {
                                                                    line.ingredientName
                                                                }
                                                            </p>
                                                            {line.unitCost !=
                                                            null ? (
                                                                <p className="text-[11px] text-slate-gray">
                                                                    {formatEtb(
                                                                        line.unitCost,
                                                                    )}{" "}
                                                                    /{" "}
                                                                    {line.unit}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <p className="font-semibold tabular-nums text-foreground">
                                                            {formatQty(
                                                                line.quantity,
                                                            )}{" "}
                                                            {line.unit}
                                                        </p>
                                                        {line.lineTotal !=
                                                        null ? (
                                                            <p className="text-[11px] tabular-nums text-slate-gray">
                                                                {formatEtb(
                                                                    line.lineTotal,
                                                                )}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {h.note ? (
                                            <p className="text-[12px] text-slate-gray">
                                                {t("noteLabel", {
                                                    note: h.note,
                                                })}
                                            </p>
                                        ) : null}

                                        {isRejected ? (
                                            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-300">
                                                <strong>
                                                    {t("rejectedBannerLabel")}
                                                </strong>{" "}
                                                {h.rejectionReason ||
                                                    t("rejectedDefaultReason")}
                                            </div>
                                        ) : null}

                                        {isAccepted && h.decidedBy ? (
                                            <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                                                {t("acceptedByMeta", {
                                                    name: h.decidedBy.name,
                                                    date: formatDate(
                                                        h.decidedAt,
                                                    ),
                                                })}
                                            </p>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            ) : (
                /* Already-created catalog items view */
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 flex-1">
                            <div className="relative w-full sm:max-w-xs">
                                <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                                <input
                                    value={catalogSearch}
                                    onChange={e => {
                                        setCatalogPage(1);
                                        setCatalogSearch(e.target.value);
                                    }}
                                    placeholder={t("catalogSearchPlaceholder")}
                                    className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                                />
                            </div>
                            <div className="min-w-[12rem]">
                                <InventoryNiceSelect
                                    value={catalogCategoryId || "__all__"}
                                    placeholder={t("allCategories")}
                                    options={[
                                        {
                                            value: "__all__",
                                            label: t("allCategories"),
                                        },
                                        ...categories.map(c => ({
                                            value: c.id,
                                            label: c.amharicName
                                                ? `${c.name} (${c.amharicName})`
                                                : c.name,
                                        })),
                                    ]}
                                    onChange={v => {
                                        setCatalogPage(1);
                                        setCatalogCategoryId(
                                            v === "__all__" ? "" : v,
                                        );
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    <InventoryPager
                        page={catalogPage}
                        pages={ingredientsRes?.meta.totalPages ?? 1}
                        setPage={setCatalogPage}
                    />
                    {ingredientsLoading ? (
                        <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                            <RestorchSpinner className="size-6" />
                        </div>
                    ) : filteredCatalogItems.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-hairline bg-card p-12 text-center">
                            <Boxes className="mx-auto size-9 text-slate-gray/60" />
                            <p className="mt-2.5 text-[15px] font-semibold text-foreground">
                                {t("emptyCatalogTitle")}
                            </p>
                            <p className="mt-1 text-[13px] text-slate-gray">
                                {t("emptyCatalogDesc")}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredCatalogItems.map(item => (
                                <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-3.5 shadow-2xs"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <ItemThumbnail
                                            src={item.imageUrl}
                                            name={item.name}
                                            className="size-11 rounded-xl"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-[13px] font-semibold text-foreground">
                                                {item.name}
                                            </p>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-gray">
                                                <span>{item.unit}</span>
                                                {item.category?.name ? (
                                                    <span className="rounded-full bg-secondary px-2 py-0.2 text-[10px]">
                                                        {item.category.name}
                                                    </span>
                                                ) : null}
                                                {Number(item.unitCost) > 0 ? (
                                                    <span>
                                                        ·{" "}
                                                        {formatEtb(
                                                            item.unitCost,
                                                        )}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => openNewBuySheet(item)}
                                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-primary/10 px-3 text-[12px] font-semibold text-primary hover:bg-primary/20"
                                    >
                                        <Plus className="size-3.5" />
                                        {t("buyItemAction")}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Right Slide-Over Side Sheet */}
            {sheetOpen ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <div
                        className="hidden flex-1 md:block"
                        onClick={() => setSheetOpen(false)}
                    />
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
                                onClick={() => setSheetOpen(false)}
                                className="rounded-full p-2 text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmitHandover}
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
                                            placeholder={t(
                                                "deliverToPlaceholder",
                                            )}
                                            options={locations.map(l => ({
                                                value: l.id,
                                                label:
                                                    l.type === "MAIN_WAREHOUSE"
                                                        ? `${l.name} (${t("mainWarehouseTag")})`
                                                        : l.branch?.name
                                                          ? `${l.name} · ${l.branch.name}`
                                                          : l.name,
                                            }))}
                                            onChange={setSelectedLocationId}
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
                                            onClick={() =>
                                                setVendorFormOpen(prev => !prev)
                                            }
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
                                                placeholder={t(
                                                    "vendorNamePlaceholder",
                                                )}
                                                className="h-9 rounded-lg border border-hairline bg-background px-3 text-[13px]"
                                            />
                                            <div className="flex gap-2">
                                                <input
                                                    value={vendorForm.phone}
                                                    onChange={e =>
                                                        setVendorForm(p => ({
                                                            ...p,
                                                            phone: e.target
                                                                .value,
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
                                                    onClick={handleCreateVendor}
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
                                            {vendorLookup.controls}
                                            <InventoryNiceSelect
                                                value={vendorId || "__none__"}
                                                placeholder={t(
                                                    "vendorPlaceholder",
                                                )}
                                                options={[
                                                    {
                                                        value: "__none__",
                                                        label: t(
                                                            "vendorWalkIn",
                                                        ),
                                                    },
                                                    ...activeVendors.map(v => ({
                                                        value: v.id,
                                                        label: v.phone
                                                            ? `${v.name} (${v.phone})`
                                                            : v.name,
                                                    })),
                                                ]}
                                                onChange={v => {
                                                    vendorLookup.choose(v);
                                                    setVendorId(
                                                        v === "__none__"
                                                            ? ""
                                                            : v,
                                                    );
                                                }}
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
                                                    makeLine(),
                                                ])
                                            }
                                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                                        >
                                            <Plus className="size-3.5" />
                                            {t("addItemLine")}
                                        </button>
                                    </div>

                                    <div className="space-y-2.5">
                                        {controls}
                                        {lines.map((line, index) => {
                                            const selectedIng =
                                                ingredients.find(
                                                    i =>
                                                        i.id ===
                                                        line.ingredientId,
                                                );

                                            return (
                                                <div
                                                    key={line.id}
                                                    className="space-y-2.5 rounded-xl border border-hairline bg-secondary/20 p-3"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                                            {t(
                                                                "itemLineTitle",
                                                                {
                                                                    num:
                                                                        index +
                                                                        1,
                                                                },
                                                            )}
                                                        </span>
                                                        {lines.length > 1 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setLines(
                                                                        prev =>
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
                                                                    handleIngredientChange(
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
                                                                value={
                                                                    line.quantity
                                                                }
                                                                onChange={e =>
                                                                    updateLine(
                                                                        line.id,
                                                                        {
                                                                            quantity:
                                                                                e
                                                                                    .target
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
                                                                    updateLine(
                                                                        line.id,
                                                                        {
                                                                            unit: u,
                                                                        },
                                                                    )
                                                                }
                                                                disabled={
                                                                    !selectedIng
                                                                }
                                                            />
                                                        </div>
                                                        <div className="sm:col-span-3">
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                step="any"
                                                                value={
                                                                    line.unitCost
                                                                }
                                                                onChange={e =>
                                                                    updateLine(
                                                                        line.id,
                                                                        {
                                                                            unitCost:
                                                                                e
                                                                                    .target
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

                                    {triedSubmit && validLines.length === 0 ? (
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
                                                setInvoiceRef(e.target.value)
                                            }
                                            placeholder={t(
                                                "optionalPlaceholder",
                                            )}
                                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-[12px] font-semibold text-foreground">
                                            {t("noteFieldLabel")}
                                        </label>
                                        <input
                                            value={note}
                                            onChange={e =>
                                                setNote(e.target.value)
                                            }
                                            placeholder={t(
                                                "noteFieldPlaceholder",
                                            )}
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
                                        onChange={handleReceiptFile}
                                        className="hidden"
                                    />
                                    {receiptUrl ? (
                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-secondary/30 p-3">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={filePublicUrl(
                                                        receiptUrl,
                                                    )}
                                                    alt={t(
                                                        "receiptPreviewTitle",
                                                    )}
                                                    onClick={() =>
                                                        setPreviewReceiptUrl(
                                                            filePublicUrl(
                                                                receiptUrl,
                                                            ) || null,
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
                                                onClick={() =>
                                                    setReceiptUrl("")
                                                }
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
                                        onClick={() => setSheetOpen(false)}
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
            ) : null}

            {/* Receipt Lightbox */}
            {previewReceiptUrl ? (
                <div
                    className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                    onClick={() => setPreviewReceiptUrl(null)}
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
                                onClick={() => setPreviewReceiptUrl(null)}
                                className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                        <img
                            src={previewReceiptUrl}
                            alt={t("receiptPreviewTitle")}
                            className="max-h-[80vh] w-full rounded-xl object-contain"
                        />
                    </div>
                </div>
            ) : null}
        </div>
    );
}
