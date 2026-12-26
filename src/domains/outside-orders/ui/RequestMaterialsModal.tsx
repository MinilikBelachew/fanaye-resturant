"use client";

import { asApiError } from "@/lib/apiError";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import {
    Boxes,
    Check,
    ChevronLeft,
    ChevronRight,
    Filter,
    MessageSquarePlus,
    Search,
    X,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useListInventoryMaterialsQuery } from "@/context/services/inventoryApi";
import { useRequestMaterialsMutation } from "@/context/services/outsideOrdersApi";
import { useAppSelector } from "@/context/hooks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 20;

interface RequestMaterialsModalProps {
    outsideOrderId: string;
    destinationName: string;
    onClose: () => void;
    onSuccess: () => void;
}

export default function RequestMaterialsModal({
    outsideOrderId,
    destinationName,
    onClose,
    onSuccess,
}: RequestMaterialsModalProps) {
    const tExt = useTranslations("outsideExtra");
    const branchId = useAppSelector(state => state.identity.session?.branchId);
    const { data: materialsRes, isLoading: loadingMaterials } =
        useListInventoryMaterialsQuery(
            { isReusable: "true", branchId: branchId || undefined },
            { skip: !branchId },
        );
    const materials = useMemo(
        () => materialsRes?.data ?? [],
        [materialsRes?.data],
    );

    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Map<string, number>>(new Map());
    const [note, setNote] = useState("");
    const [sendRequest, { isLoading: isSubmitting }] =
        useRequestMaterialsMutation();

    const categories = useMemo(() => {
        const set = new Set<string>();
        for (const m of materials) {
            if (m.category) set.add(m.category);
        }
        return ["ALL", ...Array.from(set)];
    }, [materials]);

    const filteredMaterials = useMemo(() => {
        return materials.filter(m => {
            if (selectedCategory !== "ALL" && m.category !== selectedCategory) {
                return false;
            }
            if (!search.trim()) return true;
            const q = search.toLowerCase();
            return (
                m.name.toLowerCase().includes(q) ||
                (m.code && m.code.toLowerCase().includes(q)) ||
                (m.category && m.category.toLowerCase().includes(q))
            );
        });
    }, [materials, selectedCategory, search]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredMaterials.length / ITEMS_PER_PAGE),
    );
    const paginatedMaterials = useMemo(() => {
        const start = (page - 1) * ITEMS_PER_PAGE;
        return filteredMaterials.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredMaterials, page]);

    function toggleMaterial(materialId: string) {
        setSelected(prev => {
            const next = new Map(prev);
            if (next.has(materialId)) next.delete(materialId);
            else next.set(materialId, 1);
            return next;
        });
    }

    function updateQuantity(materialId: string, delta: number) {
        setSelected(prev => {
            const next = new Map(prev);
            const current = next.get(materialId) || 0;
            const newQty = current + delta;
            if (newQty <= 0) next.delete(materialId);
            else next.set(materialId, newQty);
            return next;
        });
    }

    async function handleSubmit() {
        if (selected.size === 0) {
            toast.error(tExt("selectAtLeastOne"));
            return;
        }
        try {
            const lines = Array.from(selected.entries()).map(
                ([materialId, quantity]) => ({ materialId, quantity }),
            );
            await sendRequest({
                outsideOrderId,
                lines,
                note: note.trim() || undefined,
            }).unwrap();
            toast.success(tExt("requestSent"));
            onSuccess();
            onClose();
        } catch (err: unknown) {
            toast.error(asApiError(err).data?.message || tExt("requestFailed"));
        }
    }

    const totalSelectedUnits = Array.from(selected.values()).reduce(
        (sum, qty) => sum + qty,
        0,
    );

    return (
        <div className="fixed inset-0 z-[60] flex justify-end">
            <button
                type="button"
                aria-label={tExt("closeAria")}
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
            />
            <div className="relative z-10 flex h-full w-full max-w-full flex-col border-l border-border bg-background shadow-2xl animate-in slide-in-from-right duration-200 sm:max-w-xl">
                <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 shrink-0 sm:px-5">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <MessageSquarePlus className="size-5 shrink-0 text-amber-600" />
                        <div className="min-w-0">
                            <h3 className="text-base font-semibold text-foreground">
                                {tExt("requestTitle")}
                            </h3>
                            <p className="text-xs text-muted-foreground truncate">
                                {tExt("forPrefix")} {destinationName}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5 shrink-0 sm:px-5">
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 sm:text-xs">
                        {tExt("requestSubtitleHint")}
                    </p>
                </div>

                <div className="border-b border-border/70 bg-muted/30 space-y-3 p-3 shrink-0 sm:p-4">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                        <Input
                            placeholder={tExt("requestSearchPlaceholder")}
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="pl-9 h-9 text-xs bg-background"
                        />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                        <span className="text-[11px] font-semibold text-foreground/80 mr-1 flex items-center gap-1 shrink-0">
                            <Filter className="size-3 text-muted-foreground" />
                            {tExt("categoryLabel")}
                        </span>
                        {categories.map(cat => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(cat);
                                    setPage(1);
                                }}
                                className={cn(
                                    "px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all",
                                    selectedCategory === cat
                                        ? "bg-amber-600 text-white shadow-xs"
                                        : "bg-background border border-border text-foreground/80 hover:bg-muted",
                                )}
                            >
                                {cat === "ALL"
                                    ? tExt("allLabel")
                                    : cat.replace(/_/g, " ")}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3 sm:p-4">
                    {loadingMaterials ? (
                        <div className="flex items-center justify-center py-16 sm:py-20">
                            <RestorchSpinner className="size-6 text-muted-foreground" />
                        </div>
                    ) : paginatedMaterials.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center sm:py-16">
                            <Boxes className="mb-2 size-9 text-muted-foreground/50 sm:size-10" />
                            <p className="text-sm font-semibold text-foreground">
                                {tExt("noMaterialsFound")}
                            </p>
                            <p className="mt-1 max-w-xs text-[11px] text-muted-foreground sm:text-xs">
                                {tExt("noMaterialsHint")}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                            {paginatedMaterials.map(mat => {
                                const qty = selected.get(mat.id) || 0;
                                const isSelected = qty > 0;
                                return (
                                    <div
                                        key={mat.id}
                                        onClick={() => toggleMaterial(mat.id)}
                                        className={cn(
                                            "relative cursor-pointer rounded-lg border-2 transition-all flex flex-col overflow-hidden",
                                            isSelected
                                                ? "border-amber-600 bg-amber-500/10 shadow-sm ring-1 ring-amber-500/40"
                                                : "border-border hover:border-amber-600/60 hover:bg-muted/40",
                                        )}
                                    >
                                        <div className="aspect-square relative overflow-hidden bg-muted/30">
                                            {mat.imageUrl ? (
                                                <Image
                                                    src={mat.imageUrl}
                                                    alt={mat.name}
                                                    fill
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center">
                                                    <Boxes className="size-8 text-muted-foreground/40" />
                                                </div>
                                            )}
                                            {isSelected ? (
                                                <div className="absolute top-1.5 right-1.5 rounded-full bg-amber-600 p-1 text-white shadow-md">
                                                    <Check className="size-3.5 stroke-[3]" />
                                                </div>
                                            ) : null}
                                        </div>
                                        <div className="p-2.5 bg-card flex-1 flex flex-col justify-between gap-2">
                                            <div>
                                                <p className="text-xs font-semibold text-foreground line-clamp-2 leading-tight">
                                                    {mat.name}
                                                </p>
                                                <p className="text-[11px] text-muted-foreground mt-1">
                                                    {tExt("stockLabel")}{" "}
                                                    <span className="font-semibold text-foreground">
                                                        {mat.onHandQty ?? 0}
                                                    </span>
                                                </p>
                                            </div>
                                            {isSelected ? (
                                                <div
                                                    className="flex items-center justify-between rounded-md border border-border bg-background p-0.5 shadow-xs"
                                                    onClick={e =>
                                                        e.stopPropagation()
                                                    }
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateQuantity(
                                                                mat.id,
                                                                -1,
                                                            )
                                                        }
                                                        className="size-6 rounded text-xs font-bold hover:bg-muted"
                                                    >
                                                        −
                                                    </button>
                                                    <span className="min-w-[20px] text-center text-xs font-bold">
                                                        {qty}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateQuantity(
                                                                mat.id,
                                                                1,
                                                            )
                                                        }
                                                        className="size-6 rounded text-xs font-bold hover:bg-muted"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {totalPages > 1 ? (
                    <div className="flex items-center justify-between border-t border-border/70 px-5 py-2.5 bg-muted/20 text-xs shrink-0">
                        <span className="text-foreground/80">
                            {tExt("rangeOf", {
                                start: (page - 1) * ITEMS_PER_PAGE + 1,
                                end: Math.min(
                                    page * ITEMS_PER_PAGE,
                                    filteredMaterials.length,
                                ),
                                total: filteredMaterials.length,
                            })}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="h-7 px-2.5 text-xs"
                            >
                                <ChevronLeft className="size-3.5" />
                            </Button>
                            <span className="px-1 font-semibold">
                                {page}/{totalPages}
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page >= totalPages}
                                onClick={() =>
                                    setPage(p => Math.min(totalPages, p + 1))
                                }
                                className="h-7 px-2.5 text-xs"
                            >
                                <ChevronRight className="size-3.5" />
                            </Button>
                        </div>
                    </div>
                ) : null}

                {selected.size > 0 ? (
                    <div className="border-t border-border/70 px-5 py-2.5 bg-muted/20 shrink-0">
                        <Input
                            placeholder={tExt("optionalChefNote")}
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            className="h-8 text-xs bg-background"
                        />
                    </div>
                ) : null}

                <div className="flex shrink-0 flex-col gap-2 border-t border-border/70 bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5">
                    <div className="min-w-0 text-[11px] text-foreground/80 sm:text-xs">
                        {selected.size > 0 ? (
                            <span>
                                <span className="font-bold text-foreground">
                                    {totalSelectedUnits}
                                </span>{" "}
                                {tExt("pcsSelectedSummary", {
                                    unique: selected.size,
                                })}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                {tExt("tapItemsSelect")}
                            </span>
                        )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            className="h-8 flex-1 text-xs sm:flex-none"
                        >
                            {tExt("cancelBtn")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={isSubmitting || selected.size === 0}
                            onClick={handleSubmit}
                            className="h-8 flex-[1.6] text-xs bg-amber-600 hover:bg-amber-700 text-white sm:flex-none"
                        >
                            {isSubmitting ? (
                                <>
                                    <RestorchSpinner className="mr-1.5 size-3.5" />
                                    {tExt("sendingBtn")}
                                </>
                            ) : (
                                tExt("sendRequestBtn")
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
