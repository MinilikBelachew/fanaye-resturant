"use client";

import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import { AlertTriangle, Plus, Send, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryIngredient,
    InventoryLocation,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";
import { makeDirectLine, type DirectLine } from "./stationQueueTypes";

type Props = {
    open: boolean;
    onClose: () => void;
    onSubmit: (e: FormEvent) => void;
    targetLocationId: string;
    onChangeTargetLocationId: (value: string) => void;
    stationStores: InventoryLocation[];
    controls: ReactNode;
    directLines: DirectLine[];
    setDirectLines: Dispatch<SetStateAction<DirectLine[]>>;
    ingredients: InventoryIngredient[];
    backStoreBalances: Record<string, number>;
    directRequestedByIng: Map<string, number>;
    conversions: InventoryUnitConversion[];
    onChangeDirectIng: (lineId: string, ingId: string) => void;
    directNote: string;
    onChangeDirectNote: (value: string) => void;
    isSendingDirect: boolean;
    hasDirectStockShortage: boolean;
};

export function SendDirectStationSheet({
    open,
    onClose,
    onSubmit,
    targetLocationId,
    onChangeTargetLocationId,
    stationStores,
    controls,
    directLines,
    setDirectLines,
    ingredients,
    backStoreBalances,
    directRequestedByIng,
    conversions,
    onChangeDirectIng,
    directNote,
    onChangeDirectNote,
    isSendingDirect,
    hasDirectStockShortage,
}: Props) {
    const t = useTranslations("stationInventory");

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
            <div className="flex-1" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-full flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md md:max-w-xl">
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h4 className="text-[16px] font-semibold text-foreground">
                            {t("sendDirectTitle")}
                        </h4>
                        <p className="text-[12px] text-slate-gray">
                            {t("storeQueueSubtitle")}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-full p-2 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:p-6">
                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-semibold text-foreground">
                                {t("selectStationStore")}
                            </label>
                            <InventoryNiceSelect
                                value={
                                    targetLocationId ||
                                    stationStores[0]?.id ||
                                    ""
                                }
                                placeholder={t("selectStationStore")}
                                options={stationStores.map(s => ({
                                    value: s.id,
                                    label: s.name,
                                }))}
                                onChange={onChangeTargetLocationId}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-semibold text-foreground">
                                {t("itemsToAsk")}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setDirectLines(prev => [
                                        ...prev,
                                        makeDirectLine(),
                                    ])
                                }
                                className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                            >
                                <Plus className="size-3.5" />
                                {t("addLine")}
                            </button>
                        </div>

                        <div className="space-y-2.5">
                            {controls}
                            {directLines.map(line => {
                                const selected = ingredients.find(
                                    i => i.id === line.ingredientId,
                                );
                                const haveQty = selected
                                    ? (backStoreBalances[selected.id] ??
                                      selected.onHandQty ??
                                      0)
                                    : 0;
                                const totalNeedForIng = selected
                                    ? (directRequestedByIng.get(selected.id) ??
                                      0)
                                    : 0;
                                const isLineShort =
                                    Boolean(selected) &&
                                    totalNeedForIng > haveQty + 1e-6;
                                return (
                                    <div
                                        key={line.id}
                                        className={cn(
                                            "space-y-2 rounded-xl border p-3",
                                            isLineShort
                                                ? "border-rose-500/40 bg-rose-500/5"
                                                : "border-hairline bg-secondary/20",
                                        )}
                                    >
                                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                                            <div className="sm:col-span-6">
                                                <InventoryNiceSelect
                                                    value={line.ingredientId}
                                                    placeholder={t(
                                                        "selectItem",
                                                    )}
                                                    options={ingredients.map(
                                                        i => ({
                                                            value: i.id,
                                                            label: `${i.name} (${formatStockWithConversion(backStoreBalances[i.id] ?? i.onHandQty ?? 0, i.unit, conversions)})`,
                                                        }),
                                                    )}
                                                    onChange={v =>
                                                        onChangeDirectIng(
                                                            line.id,
                                                            v,
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div className="sm:col-span-3">
                                                <input
                                                    type="number"
                                                    min="0.0001"
                                                    step="any"
                                                    value={line.quantity}
                                                    onChange={e =>
                                                        setDirectLines(prev =>
                                                            prev.map(l =>
                                                                l.id === line.id
                                                                    ? {
                                                                          ...l,
                                                                          quantity:
                                                                              e
                                                                                  .target
                                                                                  .value,
                                                                      }
                                                                    : l,
                                                            ),
                                                        )
                                                    }
                                                    placeholder={t("qty")}
                                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                                />
                                            </div>
                                            <div className="flex items-center gap-1.5 sm:col-span-3">
                                                <UnitPicker
                                                    baseUnit={
                                                        selected?.unit ||
                                                        line.unit ||
                                                        "kg"
                                                    }
                                                    value={
                                                        line.unit ||
                                                        selected?.unit ||
                                                        ""
                                                    }
                                                    onChange={u =>
                                                        setDirectLines(prev =>
                                                            prev.map(l =>
                                                                l.id === line.id
                                                                    ? {
                                                                          ...l,
                                                                          unit: u,
                                                                      }
                                                                    : l,
                                                            ),
                                                        )
                                                    }
                                                    disabled={!selected}
                                                />
                                                {directLines.length > 1 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDirectLines(
                                                                prev =>
                                                                    prev.filter(
                                                                        l =>
                                                                            l.id !==
                                                                            line.id,
                                                                    ),
                                                            )
                                                        }
                                                        className="rounded-lg p-1.5 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </button>
                                                ) : null}
                                            </div>
                                        </div>
                                        {selected ? (
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                <span
                                                    className={cn(
                                                        "font-medium",
                                                        haveQty > 0
                                                            ? "text-emerald-700 dark:text-emerald-400"
                                                            : "text-rose-600 dark:text-rose-400",
                                                    )}
                                                >
                                                    {t("inBackStore", {
                                                        qty: formatStockWithConversion(
                                                            haveQty,
                                                            selected.unit,
                                                            conversions,
                                                        ),
                                                        unit: "",
                                                    }).trim()}
                                                </span>
                                                {isLineShort ? (
                                                    <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                                                        <AlertTriangle className="size-3" />
                                                        {t(
                                                            "insufficientStockLine",
                                                            {
                                                                need: formatQty(
                                                                    totalNeedForIng,
                                                                ),
                                                                have: formatQty(
                                                                    haveQty,
                                                                ),
                                                                unit: selected.unit,
                                                            },
                                                        )}
                                                    </span>
                                                ) : null}
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-semibold text-foreground">
                                {t("noteOptional")}
                            </label>
                            <input
                                value={directNote}
                                onChange={e =>
                                    onChangeDirectNote(e.target.value)
                                }
                                placeholder={t("noteOptional")}
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col-reverse gap-2 border-t border-hairline bg-background px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-10 w-full rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary sm:w-auto"
                        >
                            {t("cancel")}
                        </button>
                        <button
                            type="submit"
                            disabled={isSendingDirect || hasDirectStockShortage}
                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:w-auto"
                        >
                            {isSendingDirect ? (
                                <RestorchSpinner className="size-4" />
                            ) : (
                                <Send className="size-4" />
                            )}
                            {t("sendBtn")}
                        </button>
                    </div>
                </form>
            </aside>
        </div>
    );
}
