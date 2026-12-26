"use client";

import { Plus, Send, Truck } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { toBaseQtyClient } from "@/domains/inventory/application/unitMath";
import {
    InventoryMultiSelect,
    InventoryNiceSelect,
    PrimaryActionButton,
    QtyLineCard,
} from "@/domains/inventory/ui/board/InventoryFormControls";
import { DriverManagementModal } from "@/domains/inventory/ui/materials/DriverManagementModal";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatQty } from "@/lib/money";
import { useSendTransfer } from "./useSendTransfer";

export function SendTransferPanel() {
    const state = useSendTransfer();
    const { t } = state;
    const tt = useTranslations("inventory.transfers");

    if (!state.main) {
        return (
            <p className="text-[13px] text-slate-gray">
                {t("needMainForTransfer")}
            </p>
        );
    }

    return (
        <div className="space-y-6">
            <DriverManagementModal
                open={state.driverModalOpen}
                onClose={() => state.setDriverModalOpen(false)}
                onSelectDriver={d => {
                    state.driverLookup.pin(d);
                    state.setSelectedDriverId(d.id);
                }}
            />

            {/* Fleet Driver Manager trigger */}
            <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-hairline bg-surface-ivory/50 p-2">
                <button
                    type="button"
                    onClick={() => state.setDriverModalOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-hairline bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-amber-500/40 hover:bg-surface-ivory transition-colors"
                >
                    <Truck className="size-3.5 text-amber-600" />
                    {tt("fleetDriversCount", {
                        count: state.driverLookup.total,
                    })}
                </button>
            </div>

            <form onSubmit={state.onSendDirect} className="space-y-6">
                <div className="space-y-4 rounded-2xl border border-hairline bg-surface-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                        <h3 className="text-sm font-semibold text-foreground">
                            {t("sendTransferTitle")}
                        </h3>
                        <span className="text-[11px] text-slate-gray">
                            {t("sendFromMain", { name: state.main.name })}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-medium text-slate-gray mb-1">
                                {t("fieldDestination")} *
                            </label>
                            <InventoryNiceSelect
                                placeholder={t("selectDestination")}
                                value={state.toLocationId}
                                options={state.branchStores.map(s => ({
                                    value: s.id,
                                    label: s.name,
                                }))}
                                onChange={state.setToLocationId}
                                error={
                                    state.triedDirectSubmit &&
                                    !state.toLocationId
                                        ? t("errPickDestination")
                                        : undefined
                                }
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-medium text-slate-gray mb-1">
                                {tt("colNoteOptional", { note: t("colNote") })}
                            </label>
                            <input
                                value={state.directNote}
                                onChange={e =>
                                    state.setDirectNote(e.target.value)
                                }
                                placeholder={tt("notePlaceholder")}
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                            />
                        </div>
                    </div>

                    {/* Transit Driver (required — trip starts when driver accepts) */}
                    <div className="pt-2">
                        <label className="block text-[11px] font-medium text-slate-gray mb-1">
                            {tt("transitDriverRequired")}
                        </label>
                        {state.driverLookup.controls}
                        {state.activeDrivers.length > 0 ? (
                            <div className="flex items-center gap-2">
                                <div className="flex-1">
                                    <InventoryNiceSelect
                                        placeholder={tt(
                                            "selectActiveDriverPlaceholder",
                                        )}
                                        value={state.selectedDriverId}
                                        options={state.activeDrivers.map(d => ({
                                            value: d.id,
                                            label: `${d.displayName}${d.licencePlate ? ` (${d.licencePlate})` : ""}`,
                                        }))}
                                        onChange={id => {
                                            state.driverLookup.choose(id);
                                            state.setSelectedDriverId(id);
                                        }}
                                        error={
                                            state.triedDirectSubmit &&
                                            !state.selectedDriverId
                                                ? tt("pickDriverErr")
                                                : undefined
                                        }
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        state.setDriverModalOpen(true)
                                    }
                                    className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-hairline text-slate-gray hover:border-amber-500/40 hover:text-amber-600"
                                    title={tt("registerNewDriverTooltip")}
                                >
                                    <Plus className="size-4" />
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2">
                                <p className="text-xs text-slate-gray">
                                    {tt("noActiveDriversYet")}
                                </p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        state.setDriverModalOpen(true)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                                >
                                    <Plus className="size-3.5" />
                                    {tt("registerDriverBtn")}
                                </button>
                            </div>
                        )}
                        <p className="mt-1.5 text-[11px] text-slate-gray">
                            {tt("staysReadyHint")}
                        </p>
                    </div>

                    {/* Items Multi-Select from Main Stock */}
                    <div className="pt-2">
                        <label className="block text-[11px] font-medium text-slate-gray mb-1">
                            {t("fieldItemsToSend")} *
                        </label>
                        <InventoryMultiSelect
                            lookupControls={state.controls}
                            placeholder={t("selectInputsPlaceholder")}
                            searchPlaceholder={t("searchInputsPlaceholder")}
                            emptyLabel={t("emptyInputOptions")}
                            selectedCountLabel={count =>
                                t("inputsSelectedCount", { count })
                            }
                            selectedIds={
                                new Set(
                                    state.directLines.map(l => l.ingredientId),
                                )
                            }
                            options={state.stockRows.map(r => ({
                                value: r.ingredientId,
                                label: r.name,
                                hint: t("onHandShort", {
                                    qty: formatQty(r.onHandQty),
                                    unit: r.unit,
                                }),
                            }))}
                            onToggle={state.toggleDirectLine}
                        />
                    </div>

                    {/* Line cards */}
                    <ul className="space-y-2 pt-2">
                        {state.directLines.map(line => (
                            <QtyLineCard
                                key={line.ingredientId}
                                title={line.name}
                                unit={line.unit}
                                unitNode={
                                    <UnitPicker
                                        compact
                                        baseUnit={line.unit}
                                        value={line.typedUnit}
                                        onChange={v =>
                                            state.setDirectLines(prev =>
                                                prev.map(l =>
                                                    l.ingredientId ===
                                                    line.ingredientId
                                                        ? { ...l, typedUnit: v }
                                                        : l,
                                                ),
                                            )
                                        }
                                    />
                                }
                                quantity={line.quantity}
                                max={
                                    line.typedUnit !== line.unit
                                        ? (toBaseQtyClient(
                                              line.onHandQty,
                                              line.unit,
                                              line.typedUnit,
                                              state.conversionRows,
                                          ) ?? undefined)
                                        : line.onHandQty
                                }
                                quantityPlaceholder={t("fieldQuantity")}
                                removeLabel={t("removeLine")}
                                error={
                                    state.triedDirectSubmit ||
                                    line.quantity !== ""
                                        ? state.directLineErrors.get(
                                              line.ingredientId,
                                          )
                                        : undefined
                                }
                                onQuantityChange={v =>
                                    state.setDirectLines(prev =>
                                        prev.map(l =>
                                            l.ingredientId === line.ingredientId
                                                ? { ...l, quantity: v }
                                                : l,
                                        ),
                                    )
                                }
                                onRemove={() =>
                                    state.toggleDirectLine(line.ingredientId)
                                }
                            />
                        ))}
                    </ul>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-hairline p-4 bg-surface-ivory/50">
                    <div className="text-xs text-slate-gray">
                        {state.selectedDriverId ? (
                            <span className="text-amber-600 font-medium flex items-center gap-1.5">
                                <Truck className="size-3.5" />
                                {tt("driverAssignedHint", {
                                    name:
                                        state.activeDrivers.find(
                                            d =>
                                                d.id === state.selectedDriverId,
                                        )?.displayName ?? tt("driverFallback"),
                                })}
                            </span>
                        ) : (
                            <span>{tt("pickDriverToAssignHint")}</span>
                        )}
                    </div>

                    <PrimaryActionButton
                        loading={state.isSubmitting}
                        disabled={
                            !state.canSendDirect && state.triedDirectSubmit
                        }
                        className="px-6"
                    >
                        {state.isSubmitting ? (
                            <RestorchSpinner className="size-3.5 " />
                        ) : (
                            <Send className="size-3.5" />
                        )}
                        {t("sendTransfer")}
                    </PrimaryActionButton>
                </div>
            </form>
        </div>
    );
}
