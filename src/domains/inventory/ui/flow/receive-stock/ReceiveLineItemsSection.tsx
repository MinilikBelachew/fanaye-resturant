"use client";

import type { ReactNode } from "react";
import { Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { InventoryIngredient } from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { cn } from "@/lib/utils";
import type { ReceiveLine } from "./receiveStockTypes";

export function ReceiveLineItemsSection({
    controls,
    lines,
    validLinesCount,
    resolvedIngredients,
    showMoney,
    triedSubmit,
    invoiceTotal,
    onIngredientChange,
    onUpdateLine,
    onAddLine,
    onRemoveLine,
}: {
    controls: ReactNode;
    lines: ReceiveLine[];
    validLinesCount: number;
    resolvedIngredients: InventoryIngredient[];
    showMoney: boolean;
    triedSubmit: boolean;
    invoiceTotal: number;
    onIngredientChange: (lineId: string, ingId: string) => void;
    onUpdateLine: (id: string, patch: Partial<ReceiveLine>) => void;
    onAddLine: () => void;
    onRemoveLine: (id: string) => void;
}) {
    const t = useTranslations("inventory");

    return (
        <>
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-foreground">
                        {t("fieldIngredient")}{" "}
                        <span className="text-rose-500">*</span>
                    </span>
                    <span className="text-[11px] text-slate-gray">
                        {validLinesCount} / {lines.length}{" "}
                        {t("receiveItemsLabel") || "items"}
                    </span>
                </div>

                {controls}
                {lines.map((line, idx) => {
                    const selectedIng =
                        resolvedIngredients.find(
                            i => i.id === line.ingredientId,
                        ) ?? null;
                    const numQty = parseFloat(line.quantity) || 0;
                    const numCost = parseFloat(line.unitCost) || 0;
                    const lineTotal =
                        numQty > 0 && numCost > 0 ? numQty * numCost : 0;

                    return (
                        <div
                            key={line.id}
                            className="rounded-xl border border-hairline bg-card/40 p-3 space-y-2.5"
                        >
                            {/* Row header: index + remove */}
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-slate-gray">
                                    #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onRemoveLine(line.id)}
                                    disabled={lines.length === 1}
                                    className="rounded-lg p-1 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-30"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>

                            {/* Ingredient picker */}
                            <InventoryNiceSelect
                                value={line.ingredientId}
                                placeholder={t("chooseIngredient")}
                                options={resolvedIngredients.map(i => ({
                                    value: i.id,
                                    label: `${i.name} (${i.unit})`,
                                    hint:
                                        showMoney && i.unitCost
                                            ? `${Number(i.unitCost).toFixed(2)} ETB`
                                            : undefined,
                                }))}
                                onChange={id => onIngredientChange(line.id, id)}
                                error={
                                    triedSubmit && !line.ingredientId
                                        ? t("errPickIngredient")
                                        : undefined
                                }
                            />

                            {/* Selected ingredient preview */}
                            {selectedIng ? (
                                <div className="flex items-center gap-2 rounded-lg border border-hairline bg-secondary/20 px-2.5 py-1.5 text-[11px]">
                                    {selectedIng.imageUrl ? (
                                        <img
                                            src={selectedIng.imageUrl}
                                            alt={selectedIng.name}
                                            className="size-7 rounded object-cover border border-hairline"
                                        />
                                    ) : (
                                        <div className="flex size-7 items-center justify-center rounded bg-secondary text-slate-gray">
                                            <ImageIcon className="size-3.5" />
                                        </div>
                                    )}
                                    <span className="font-medium text-foreground truncate">
                                        {selectedIng.name}
                                    </span>
                                    <span className="ml-auto text-slate-gray font-mono">
                                        {selectedIng.unit}
                                    </span>
                                    {selectedIng.itemKind ? (
                                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase font-mono">
                                            {selectedIng.itemKind}
                                        </span>
                                    ) : null}
                                </div>
                            ) : null}

                            {/* Qty + Unit Cost */}
                            <div
                                className={cn(
                                    "grid gap-2.5",
                                    showMoney ? "grid-cols-2" : "grid-cols-1",
                                )}
                            >
                                <div className="space-y-1">
                                    <span className="text-[11px] font-semibold text-foreground">
                                        {t("fieldQuantity")}{" "}
                                        <span className="text-rose-500">*</span>
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            step="any"
                                            min="0.0001"
                                            placeholder="0.00"
                                            value={line.quantity}
                                            onChange={e =>
                                                onUpdateLine(line.id, {
                                                    quantity: e.target.value,
                                                })
                                            }
                                            className={cn(
                                                "h-10 min-w-0 flex-1 rounded-xl border border-hairline bg-background px-3 text-[13px] font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand",
                                                triedSubmit &&
                                                    line.ingredientId &&
                                                    numQty <= 0 &&
                                                    "border-rose-500",
                                            )}
                                        />
                                        <div className="w-24 shrink-0">
                                            <UnitPicker
                                                compact
                                                className="h-10 w-full rounded-xl"
                                                baseUnit={
                                                    selectedIng?.unit ?? ""
                                                }
                                                value={
                                                    line.unit ||
                                                    selectedIng?.unit ||
                                                    ""
                                                }
                                                onChange={u =>
                                                    onUpdateLine(line.id, {
                                                        unit: u,
                                                    })
                                                }
                                                disabled={!selectedIng}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {showMoney ? (
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-semibold text-foreground">
                                            {t("fieldUnitCostOptional")}
                                        </span>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                step="any"
                                                min="0"
                                                placeholder="0.00"
                                                value={line.unitCost}
                                                onChange={e =>
                                                    onUpdateLine(line.id, {
                                                        unitCost:
                                                            e.target.value,
                                                    })
                                                }
                                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 pr-12 text-[13px] font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                                            />
                                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-slate-gray">
                                                ETB
                                            </span>
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            {/* Line subtotal */}
                            {showMoney && lineTotal > 0 ? (
                                <div className="flex items-center justify-between rounded-lg border border-brand/20 bg-brand/5 px-3 py-1.5 text-[11px]">
                                    <span className="text-slate-gray">
                                        {numQty}{" "}
                                        {line.unit || selectedIng?.unit} ×{" "}
                                        {numCost.toFixed(2)} ETB
                                    </span>
                                    <span className="font-mono font-semibold text-foreground">
                                        {lineTotal.toLocaleString("en-US", {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        })}{" "}
                                        ETB
                                    </span>
                                </div>
                            ) : null}
                        </div>
                    );
                })}

                {/* Add another item */}
                <button
                    type="button"
                    onClick={onAddLine}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-hairline py-3 text-[12px] font-medium text-brand hover:border-brand/40 hover:bg-brand/5 transition-all"
                >
                    <Plus className="size-4" />
                    {t("receiveAddItem") || "+ Add another item"}
                </button>
            </div>

            {/* Summary banner */}
            {showMoney && invoiceTotal > 0 ? (
                <div className="flex items-center justify-between rounded-xl border border-brand/20 bg-brand/5 px-4 py-3 text-[12px]">
                    <div>
                        <span className="font-semibold text-foreground">
                            {validLinesCount}{" "}
                            {t("receiveItemsLabel") || "items"}
                        </span>
                        <span className="ml-1 text-slate-gray">
                            {t("receiveLineTotal") || "total"}
                        </span>
                    </div>
                    <span className="font-mono text-[15px] font-bold text-foreground">
                        {invoiceTotal.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}{" "}
                        ETB
                    </span>
                </div>
            ) : null}
        </>
    );
}
