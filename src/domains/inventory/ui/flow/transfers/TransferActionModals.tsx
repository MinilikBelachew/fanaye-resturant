"use client";

import type { FormEvent, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw, Truck, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryDriver,
    InventoryTransfer,
} from "@/context/services/inventoryApi";
import { formatQty } from "@/lib/money";

export function CancelTransferModal({
    transfer,
    cancelReason,
    onChangeReason,
    isCancelling,
    onClose,
    onSubmit,
}: {
    transfer: InventoryTransfer;
    cancelReason: string;
    onChangeReason: (value: string) => void;
    isCancelling: boolean;
    onClose: () => void;
    onSubmit: (e: FormEvent) => void;
}) {
    const t = useTranslations("inventory.transfers");
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-3xl border border-hairline bg-surface-card p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600">
                            <RotateCcw className="size-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-foreground">
                                {t("cancelModalTitle")}
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                {t("cancelModalSubtitle", {
                                    to: transfer.toLocation.name,
                                    from: transfer.fromLocation.name,
                                })}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-1.5 text-slate-gray hover:bg-surface-ivory"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4 pt-4">
                    <div className="rounded-xl border border-hairline bg-surface-ivory/40 px-3 py-2 text-xs text-slate-gray">
                        {transfer.lines
                            .map(
                                l =>
                                    `${l.ingredient.name} (${formatQty(l.quantitySent)} ${l.unitSent ?? l.ingredient.unit})`,
                            )
                            .join(", ")}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-gray">
                            {t("reasonLabel")}
                        </label>
                        <input
                            type="text"
                            value={cancelReason}
                            onChange={e => onChangeReason(e.target.value)}
                            placeholder={t("reasonPlaceholder")}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl border border-hairline px-4 text-xs font-medium text-slate-gray hover:text-foreground"
                        >
                            {t("keepTransferBtn")}
                        </button>
                        <button
                            type="submit"
                            disabled={isCancelling}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                            {isCancelling ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : (
                                <RotateCcw className="size-3.5" />
                            )}
                            {t("cancelModalTitle")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export function AssignDriverModal({
    transfer,
    driverControls,
    activeDrivers,
    driverId,
    onChangeDriverId,
    driverNote,
    onChangeDriverNote,
    isDispatching,
    onClose,
    onSubmit,
}: {
    transfer: InventoryTransfer;
    driverControls: ReactNode;
    activeDrivers: InventoryDriver[];
    driverId: string;
    onChangeDriverId: (value: string) => void;
    driverNote: string;
    onChangeDriverNote: (value: string) => void;
    isDispatching: boolean;
    onClose: () => void;
    onSubmit: (e: FormEvent) => void;
}) {
    const t = useTranslations("inventory.transfers");
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-3xl border border-hairline bg-surface-card p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                            <Truck className="size-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-foreground">
                                {t("assignModalTitle")}
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                {t("assignModalSubtitle", {
                                    to: transfer.toLocation.name,
                                })}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-1.5 text-slate-gray hover:bg-surface-ivory"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4 pt-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-gray mb-1">
                            {t("selectActiveDriverLabel")}
                        </label>
                        {driverControls}
                        <select
                            required
                            value={driverId}
                            onChange={e => onChangeDriverId(e.target.value)}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                        >
                            <option value="">
                                {t("chooseDriverPlaceholder")}
                            </option>
                            {activeDrivers.map(d => (
                                <option key={d.id} value={d.id}>
                                    {d.displayName}{" "}
                                    {d.licencePlate
                                        ? `(${d.licencePlate})`
                                        : ""}{" "}
                                    {d.phone ? `· ${d.phone}` : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-gray mb-1">
                            {t("dispatchNoteLabel")}
                        </label>
                        <input
                            type="text"
                            value={driverNote}
                            onChange={e => onChangeDriverNote(e.target.value)}
                            placeholder={t("dispatchNotePlaceholder")}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl border border-hairline px-3 text-xs font-medium"
                        >
                            {t("cancelBtn")}
                        </button>
                        <button
                            type="submit"
                            disabled={isDispatching || !driverId}
                            className="flex h-9 items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-medium text-white shadow-sm hover:bg-amber-700 disabled:opacity-50"
                        >
                            {isDispatching ? (
                                <RestorchSpinner className="size-3.5 " />
                            ) : (
                                <Truck className="size-3.5" />
                            )}
                            {t("assignDriverBtn")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
