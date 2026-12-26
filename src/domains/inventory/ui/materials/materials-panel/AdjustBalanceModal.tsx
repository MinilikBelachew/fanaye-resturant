"use client";

import { useEffect, useState, type FormEvent } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    useUpsertMaterialBalanceMutation,
    type InventoryMaterial,
} from "@/context/services/inventoryApi";
import { toast } from "@/lib/toast";

export function AdjustBalanceModal({
    material,
    onClose,
}: {
    material: InventoryMaterial;
    onClose: () => void;
}) {
    const t = useTranslations("inventory.materials");
    const [upsertBalance, { isLoading }] = useUpsertMaterialBalanceMutation();
    const [onHand, setOnHand] = useState(String(material.onHandQty ?? 0));
    const [issued, setIssued] = useState(String(material.issuedQty ?? 0));
    const [lost, setLost] = useState(String(material.lostQty ?? 0));

    useEffect(() => {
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
    }, [onClose]);

    async function handleSave(e: FormEvent) {
        e.preventDefault();
        try {
            await upsertBalance({
                materialId: material.id,
                onHandQty: Number(onHand) || 0,
                issuedQty: Number(issued) || 0,
                lostQty: Number(lost) || 0,
            }).unwrap();
            toast.success(t("balanceUpdatedToast"));
            onClose();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("balanceFailedToast");
            toast.error(message);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="adjust-stock-sheet-title"
                className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-background animate-in slide-in-from-right duration-300"
            >
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-8 items-center justify-center rounded-md border border-hairline text-amber-600">
                            <SlidersHorizontal className="size-4" />
                        </span>
                        <div>
                            <h3
                                id="adjust-stock-sheet-title"
                                className="text-[15px] font-semibold tracking-tight text-foreground"
                            >
                                {t("adjustTitle")}
                            </h3>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {material.name}
                                {material.code ? ` · ${material.code}` : ""}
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
                    onSubmit={handleSave}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5">
                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("availableOnHandUnit", {
                                    unit: material.unit,
                                })}
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={onHand}
                                onChange={e => setOnHand(e.target.value)}
                                className="h-10 w-full rounded-md border border-hairline bg-background px-3 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("issuedOutUnit", { unit: material.unit })}
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={issued}
                                onChange={e => setIssued(e.target.value)}
                                className="h-10 w-full rounded-md border border-hairline bg-background px-3 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("lostDamagedUnit", { unit: material.unit })}
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={lost}
                                onChange={e => setLost(e.target.value)}
                                className="h-10 w-full rounded-md border border-hairline bg-background px-3 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-4">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 border-hairline px-3.5 text-[13px] shadow-none"
                        >
                            {t("cancelBtn")}
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={isLoading}
                            className="h-9 gap-1.5 bg-brand px-4 text-[13px] font-medium text-white shadow-none hover:opacity-90"
                        >
                            {isLoading ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : null}
                            <span>{t("updateBalance")}</span>
                        </Button>
                    </div>
                </form>
            </aside>
        </div>
    );
}
