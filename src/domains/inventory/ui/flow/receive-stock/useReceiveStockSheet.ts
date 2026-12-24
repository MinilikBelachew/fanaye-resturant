"use client";

import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
    type MouseEvent,
} from "react";
import { useTranslations } from "next-intl";
import {
    useCreateVendorMutation,
    useListInventoryLocationsQuery,
    useReceiveInventoryStockBatchMutation,
} from "@/context/services/inventoryApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { toast } from "@/lib/toast";
import {
    useIngredientLookup,
    useVendorLookup,
} from "../../board/useInventoryLookup";
import {
    mkReceiveLine,
    type ReceiveLine,
    type ReceiveStockSheetProps,
} from "./receiveStockTypes";

export function useReceiveStockSheet({
    open,
    onClose,
    locationId,
    onSuccess,
}: Pick<
    ReceiveStockSheetProps,
    "open" | "onClose" | "locationId" | "onSuccess"
>) {
    const t = useTranslations("inventory");
    const [receiveStockBatch, { isLoading: isSubmitting }] =
        useReceiveInventoryStockBatchMutation();
    const [uploadImage, { isLoading: isUploadingReceipt }] =
        useUploadMenuImageMutation();

    const { data: locationsRes } = useListInventoryLocationsQuery(undefined, {
        skip: !open,
    });
    const targetLocationId = locationId || locationsRes?.data?.[0]?.id;
    const targetLocation = locationsRes?.data?.find(
        l => l.id === targetLocationId,
    );

    const {
        rows: resolvedIngredients,
        remember,
        controls,
    } = useIngredientLookup(targetLocationId, !open);
    const fileInputId = useId();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const isSubmittingRef = useRef(false);

    // Vendors
    const vendorLookup = useVendorLookup(
        !open,
        targetLocation?.type === "MAIN_WAREHOUSE"
            ? { scope: "CENTRAL" }
            : { branchId: targetLocation?.branchId ?? undefined },
    );
    const [createVendor, { isLoading: isCreatingVendor }] =
        useCreateVendorMutation();
    const activeVendors = useMemo(() => {
        const list = vendorLookup.rows.filter(v => v.status === "ACTIVE");
        if (!targetLocation) return list;
        if (targetLocation.type === "MAIN_WAREHOUSE") {
            return list.filter(v => !v.branchId);
        }
        return list.filter(
            v => !v.branchId || v.branchId === targetLocation.branchId,
        );
    }, [vendorLookup.rows, targetLocation]);

    // Header-level state
    const [vendorId, setVendorId] = useState("");
    const [vendorFormOpen, setVendorFormOpen] = useState(false);
    const [vendorForm, setVendorForm] = useState({
        type: "FARM",
        name: "",
        phone: "",
    });
    const [invoiceRef, setInvoiceRef] = useState("");
    const [note, setNote] = useState("");
    const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
    const [previewReceiptOpen, setPreviewReceiptOpen] = useState(false);
    const [triedSubmit, setTriedSubmit] = useState(false);

    // Line items state
    const [lines, setLines] = useState<ReceiveLine[]>([mkReceiveLine()]);

    const selectedVendor = useMemo(
        () => activeVendors.find(v => v.id === vendorId) ?? null,
        [activeVendors, vendorId],
    );

    // Reset form when opened
    useEffect(() => {
        if (!open) return;
        setVendorId("");
        setVendorFormOpen(false);
        setVendorForm({ type: "FARM", name: "", phone: "" });
        setInvoiceRef("");
        setNote("");
        setReceiptUrl(null);
        setTriedSubmit(false);
        setPreviewReceiptOpen(false);
        setLines([mkReceiveLine()]);
    }, [open]);

    // Handle Escape key to close
    useEffect(() => {
        if (!open) return;
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    async function handleReceiptFile(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (
            !file.type.startsWith("image/") &&
            file.type !== "application/pdf"
        ) {
            toast.error("Please upload a receipt image (JPG, PNG, WEBP).");
            return;
        }
        try {
            const res = await uploadImage(file).unwrap();
            const rawPath = res?.file?.path || "";
            const normalizedPath = rawPath.replace(/\\/g, "/");
            if (normalizedPath) {
                setReceiptUrl(normalizedPath);
                toast.success("Receipt photo uploaded successfully");
            }
        } catch {
            toast.error("Could not upload receipt image. Please try again.");
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    function updateLine(id: string, patch: Partial<ReceiveLine>) {
        setLines(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
    }

    function handleIngredientChange(lineId: string, ingId: string) {
        remember(ingId);
        const item = resolvedIngredients.find(i => i.id === ingId);
        setLines(prev =>
            prev.map(l =>
                l.id === lineId
                    ? {
                          ...l,
                          ingredientId: ingId,
                          unit: item?.unit ?? "",
                          unitCost:
                              item?.unitCost &&
                              Number(item.unitCost) > 0 &&
                              !l.unitCost
                                  ? String(item.unitCost)
                                  : l.unitCost,
                      }
                    : l,
            ),
        );
    }

    function addLine() {
        setLines(prev => [...prev, mkReceiveLine()]);
    }

    function removeLine(id: string) {
        setLines(prev =>
            prev.length > 1 ? prev.filter(l => l.id !== id) : prev,
        );
    }

    const validLines = lines.filter(
        l => l.ingredientId && parseFloat(l.quantity) > 0,
    );
    const invoiceTotal = lines.reduce((sum, l) => {
        const q = parseFloat(l.quantity) || 0;
        const c = parseFloat(l.unitCost) || 0;
        return sum + q * c;
    }, 0);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setTriedSubmit(true);

        if (isSubmitting || isSubmittingRef.current) return;

        if (validLines.length === 0) {
            toast.error(
                t("errAtLeastOneItem") ||
                    "Add at least one item with a valid quantity",
            );
            return;
        }

        isSubmittingRef.current = true;
        try {
            await receiveStockBatch({
                vendorId: vendorId || undefined,
                locationId: targetLocationId || undefined,
                invoiceRef: invoiceRef.trim() || undefined,
                note: note.trim() || undefined,
                receiptUrl: receiptUrl || undefined,
                items: validLines.map(l => ({
                    ingredientId: l.ingredientId,
                    quantity: parseFloat(l.quantity),
                    unit: l.unit || undefined,
                    unitCost:
                        parseFloat(l.unitCost) > 0
                            ? parseFloat(l.unitCost)
                            : undefined,
                })),
            }).unwrap();

            toast.success(
                t("toastStockReceived") || "Stock received successfully!",
            );
            onSuccess?.();
            onClose();
        } catch (err: unknown) {
            const errAny = err as {
                data?: { message?: unknown };
                message?: string;
            };
            const rawMsg = errAny?.data?.message || errAny?.message;
            const message = Array.isArray(rawMsg)
                ? rawMsg.join(", ")
                : typeof rawMsg === "string"
                  ? rawMsg
                  : t("errReceive") || "Failed to receive stock delivery.";
            toast.error(message);
        } finally {
            isSubmittingRef.current = false;
        }
    }

    async function handleCreateVendor(e?: FormEvent | MouseEvent) {
        if (e) e.preventDefault();
        const trimmedName = vendorForm.name.trim();
        if (!trimmedName) return;
        try {
            const res = await createVendor({
                type: vendorForm.type,
                name: trimmedName,
                phone: vendorForm.phone.trim() || undefined,
                branchId: targetLocation?.branchId ?? undefined,
            }).unwrap();
            const created = res?.data ?? res;
            if (created?.id) {
                vendorLookup.pin(res.data);
                setVendorId(created.id);
            }
            setVendorFormOpen(false);
            setVendorForm({ type: "FARM", name: "", phone: "" });
            toast.success(t("vendorsToastCreated") || "Vendor created");
        } catch (err) {
            toast.fromUnknown(
                err,
                t("vendorsErrSave") || "Could not save vendor.",
            );
        }
    }

    return {
        t,
        isSubmitting,
        isUploadingReceipt,
        resolvedIngredients,
        controls,
        fileInputId,
        fileInputRef,
        vendorLookup,
        isCreatingVendor,
        activeVendors,
        vendorId,
        setVendorId,
        vendorFormOpen,
        setVendorFormOpen,
        vendorForm,
        setVendorForm,
        invoiceRef,
        setInvoiceRef,
        note,
        setNote,
        receiptUrl,
        setReceiptUrl,
        previewReceiptOpen,
        setPreviewReceiptOpen,
        triedSubmit,
        lines,
        selectedVendor,
        validLines,
        invoiceTotal,
        handleReceiptFile,
        updateLine,
        handleIngredientChange,
        addLine,
        removeLine,
        handleSubmit,
        handleCreateVendor,
    };
}
