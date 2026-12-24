"use client";

import type { FormEvent, ReactNode } from "react";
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
                                Cancel &amp; Return Stock
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                Recall shipment to {transfer.toLocation.name}{" "}
                                back into {transfer.fromLocation.name}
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
                            Reason / Note (Optional)
                        </label>
                        <input
                            type="text"
                            value={cancelReason}
                            onChange={e => onChangeReason(e.target.value)}
                            placeholder="e.g. Wrong quantity or cancelled dispatch"
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl border border-hairline px-4 text-xs font-medium text-slate-gray hover:text-foreground"
                        >
                            Keep Transfer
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
                            Cancel &amp; Return Stock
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
                                Assign Driver
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                Shipment to {transfer.toLocation.name}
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
                            Select Active Driver *
                        </label>
                        {driverControls}
                        <select
                            required
                            value={driverId}
                            onChange={e => onChangeDriverId(e.target.value)}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                        >
                            <option value="">Choose a driver...</option>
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
                            Dispatch Note (Optional)
                        </label>
                        <input
                            type="text"
                            value={driverNote}
                            onChange={e => onChangeDriverNote(e.target.value)}
                            placeholder="e.g. Departing warehouse 10:30 AM"
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-xs"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-xl border border-hairline px-3 text-xs font-medium"
                        >
                            Cancel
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
                            Assign Driver
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
