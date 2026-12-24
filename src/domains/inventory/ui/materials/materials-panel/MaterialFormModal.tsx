"use client";

import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";
import { Boxes, Check, Upload, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    useCreateInventoryMaterialMutation,
    useUpdateInventoryMaterialMutation,
    useUpsertMaterialBalanceMutation,
    type InventoryMaterial,
} from "@/context/services/inventoryApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    isCustomMaterialImage,
    MATERIAL_COUNT_UNITS,
    PRESET_MATERIAL_IMAGES,
} from "./materialPresets";

export function MaterialFormModal({
    isOpen,
    material,
    onSaved,
    onClose,
}: {
    isOpen: boolean;
    material?: InventoryMaterial | null;
    onSaved?: () => void;
    onClose: () => void;
}) {
    const t = useTranslations("inventory.materials");
    const isEdit = Boolean(material);
    const sheetTitleId = useId();
    const reusableId = useId();
    const photoInputId = useId();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [createMaterial, { isLoading: creating }] =
        useCreateInventoryMaterialMutation();
    const [updateMaterial, { isLoading: updating }] =
        useUpdateInventoryMaterialMutation();
    const [upsertBalance] = useUpsertMaterialBalanceMutation();
    const [uploadImage, { isLoading: isUploading }] =
        useUploadMenuImageMutation();

    const [name, setName] = useState(material?.name ?? "");
    const [nameTouched, setNameTouched] = useState(Boolean(material?.name));
    const [amharicName, setAmharicName] = useState(material?.amharicName ?? "");
    const [category, setCategory] = useState(material?.category ?? "CUTLERY");
    const [unit, setUnit] = useState(material?.unit ?? "pcs");
    const [isReusable, setIsReusable] = useState(material?.isReusable ?? true);
    const [imageUrl, setImageUrl] = useState(
        material?.imageUrl ?? "/images/materials/dinner-plate.jpg",
    );
    const [description, setDescription] = useState(material?.description ?? "");
    const [initialStock, setInitialStock] = useState("50");

    const unitOptions = useMemo(() => {
        const options = new Set<string>(MATERIAL_COUNT_UNITS);
        const current = unit.trim();
        if (current) options.add(current);
        return Array.from(options);
    }, [unit]);

    useEffect(() => {
        if (!isOpen) return;
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [isOpen, onClose]);

    function pickPreset(preset: (typeof PRESET_MATERIAL_IMAGES)[number]) {
        setImageUrl(preset.url);
        if (!nameTouched) setName(preset.label);
    }

    async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            toast.error("Please select a valid image file (PNG, JPG, WEBP).");
            return;
        }
        try {
            const res = await uploadImage(file).unwrap();
            if (res?.file?.path) {
                setImageUrl(res.file.path);
                toast.success("Photo uploaded");
            }
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Upload failed.";
            toast.error(message);
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!name.trim()) return;

        const finalImage = imageUrl.trim() || undefined;

        try {
            if (isEdit && material) {
                await updateMaterial({
                    id: material.id,
                    body: {
                        name: name.trim(),
                        amharicName: amharicName.trim() || undefined,
                        category,
                        unit: unit.trim() || "pcs",
                        isReusable,
                        imageUrl: finalImage,
                        description: description.trim() || undefined,
                    },
                }).unwrap();
                toast.success("Material updated.");
            } else {
                const res = await createMaterial({
                    name: name.trim(),
                    amharicName: amharicName.trim() || undefined,
                    category,
                    unit: unit.trim() || "pcs",
                    isReusable,
                    imageUrl: finalImage,
                    description: description.trim() || undefined,
                }).unwrap();

                const stockQty = Number(initialStock);
                if (stockQty > 0 && res?.data?.id) {
                    await upsertBalance({
                        materialId: res.data.id,
                        onHandQty: stockQty,
                    }).unwrap();
                }
                toast.success("Material saved.");
            }
            onSaved?.();
            onClose();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Failed to save material.";
            toast.error(message);
        }
    }

    if (!isOpen) return null;

    const showCustomPreview = isCustomMaterialImage(imageUrl);

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby={sheetTitleId}
                className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-background animate-in slide-in-from-right duration-300"
            >
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-8 items-center justify-center rounded-md border border-hairline text-brand">
                            <Boxes className="size-4" />
                        </span>
                        <div>
                            <h2
                                id={sheetTitleId}
                                className="text-[15px] font-semibold tracking-tight text-foreground"
                            >
                                {isEdit
                                    ? "Edit material"
                                    : "Register returnable material"}
                            </h2>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {isEdit
                                    ? "Update picture, names, and how you count stock."
                                    : "Pick a picture, name it, then save."}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5">
                        <div>
                            <span className="text-[12px] font-medium text-slate-gray">
                                1. Pick a picture
                            </span>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                Tap a preset — we fill the English name if you
                                have not typed your own.
                            </p>
                            <div className="mt-2 max-h-44 overflow-y-auto rounded-md border border-hairline">
                                <div className="grid grid-cols-5 gap-px bg-border/50 sm:grid-cols-6">
                                    {PRESET_MATERIAL_IMAGES.map(preset => {
                                        const active = imageUrl === preset.url;
                                        return (
                                            <button
                                                key={preset.url}
                                                type="button"
                                                onClick={() =>
                                                    pickPreset(preset)
                                                }
                                                className={cn(
                                                    "relative flex flex-col items-center gap-0.5 bg-background p-1 text-center transition-colors hover:bg-secondary/60",
                                                    active &&
                                                        "ring-1 ring-inset ring-brand",
                                                )}
                                            >
                                                <img
                                                    src={preset.url}
                                                    alt={preset.label}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="size-9 object-cover"
                                                />
                                                <span className="line-clamp-2 max-w-full text-[8px] font-medium leading-tight text-foreground">
                                                    {preset.label}
                                                </span>
                                                {active ? (
                                                    <span className="absolute right-0.5 top-0.5 rounded-full bg-brand p-0.5 text-white">
                                                        <Check className="size-2" />
                                                    </span>
                                                ) : null}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                <input
                                    ref={fileInputRef}
                                    id={photoInputId}
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={e => void handlePhotoUpload(e)}
                                />
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isUploading}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="h-8 gap-1.5 border-hairline text-[12px]"
                                >
                                    {isUploading ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : (
                                        <Upload className="size-3.5" />
                                    )}
                                    Upload your photo
                                </Button>
                            </div>
                            {showCustomPreview ? (
                                <div className="mt-2 flex items-center gap-2 rounded-md border border-hairline bg-secondary/30 p-2">
                                    <img
                                        src={imageUrl}
                                        alt="Uploaded"
                                        className="size-14 shrink-0 rounded-md border border-hairline object-cover"
                                    />
                                    <p className="text-[11px] text-slate-gray">
                                        Custom photo selected
                                    </p>
                                </div>
                            ) : null}
                        </div>

                        <div>
                            <span className="text-[12px] font-medium text-slate-gray">
                                2. Name &amp; details
                            </span>
                            <div className="mt-2 grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Name (English) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={e => {
                                            setNameTouched(true);
                                            setName(e.target.value);
                                        }}
                                        placeholder={t("namePlaceholder")}
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2.5 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Name (Amharic)
                                    </label>
                                    <input
                                        type="text"
                                        value={amharicName}
                                        onChange={e =>
                                            setAmharicName(e.target.value)
                                        }
                                        placeholder={t(
                                            "nameAmharicPlaceholder",
                                        )}
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2.5 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    />
                                </div>
                            </div>

                            {isEdit && material?.code ? (
                                <p className="mt-2 text-[11px] text-slate-gray">
                                    Item code:{" "}
                                    <span className="font-mono text-foreground">
                                        {material.code}
                                    </span>{" "}
                                    (auto)
                                </p>
                            ) : null}

                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Category
                                    </label>
                                    <select
                                        value={category}
                                        onChange={e =>
                                            setCategory(e.target.value)
                                        }
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    >
                                        <option value="CUTLERY">
                                            {t("categories.CUTLERY")}
                                        </option>
                                        <option value="CROCKERY">
                                            {t("categories.CROCKERY")}
                                        </option>
                                        <option value="GLASSWARE">
                                            {t("categories.GLASSWARE")}
                                        </option>
                                        <option value="TRAYS">
                                            {t("categories.TRAYS")}
                                        </option>
                                        <option value="WARMERS_CARRIERS">
                                            {t("categories.WARMERS_CARRIERS")}
                                        </option>
                                        <option value="CONTAINERS">
                                            {t("categories.CONTAINERS")}
                                        </option>
                                        <option value="OTHER">
                                            {t("categories.OTHER")}
                                        </option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Unit
                                    </label>
                                    <select
                                        value={unit}
                                        onChange={e => setUnit(e.target.value)}
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    >
                                        {unitOptions.map(opt => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="mt-1 text-[10px] leading-snug text-slate-gray">
                                        How you count this material in stock —
                                        not the Units manager.
                                    </p>
                                </div>
                            </div>

                            {!isEdit ? (
                                <div className="mt-3">
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Opening available stock (on hand)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={initialStock}
                                        onChange={e =>
                                            setInitialStock(e.target.value)
                                        }
                                        className="h-9 w-32 rounded-md border border-hairline bg-background px-2.5 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    />
                                </div>
                            ) : null}

                            <div className="mt-3">
                                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                    Description / specification
                                </label>
                                <textarea
                                    rows={2}
                                    value={description}
                                    onChange={e =>
                                        setDescription(e.target.value)
                                    }
                                    placeholder={t("notesPlaceholder")}
                                    className="w-full rounded-md border border-hairline bg-background p-2 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                />
                            </div>

                            <div className="mt-3 flex items-start gap-2">
                                <input
                                    type="checkbox"
                                    id={reusableId}
                                    checked={isReusable}
                                    onChange={e =>
                                        setIsReusable(e.target.checked)
                                    }
                                    className="mt-0.5 size-3.5 rounded border-border"
                                />
                                <label
                                    htmlFor={reusableId}
                                    className="cursor-pointer text-[12px] leading-snug text-foreground"
                                >
                                    Returnable asset (mandatory return checklist
                                    on outside orders)
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-hairline px-5 py-4">
                        <p className="mb-3 text-[12px] font-medium text-slate-gray">
                            3. Save
                        </p>
                        <div className="flex items-center justify-end gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={onClose}
                                className="h-9 border-hairline px-3 text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={creating || updating || !name.trim()}
                                className="h-9 gap-1.5 bg-brand px-4 text-xs font-medium text-white hover:opacity-90"
                            >
                                {(creating || updating) && (
                                    <RestorchSpinner className="size-3" />
                                )}
                                <span>
                                    {isEdit
                                        ? "Update material"
                                        : "Save material"}
                                </span>
                            </Button>
                        </div>
                    </div>
                </form>
            </aside>
        </div>
    );
}
