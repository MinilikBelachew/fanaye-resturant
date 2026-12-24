"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import type { InventoryMaterial } from "@/context/services/inventoryApi";

export function ArchiveMaterialDialog({
    material,
    isArchiving,
    onCancel,
    onConfirm,
}: {
    material: InventoryMaterial;
    isArchiving: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    return (
        <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="archive-material-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
            onClick={() => !isArchiving && onCancel()}
        >
            <div
                className="w-full max-w-sm rounded-xl border border-hairline bg-background p-5 shadow-lg"
                onClick={e => e.stopPropagation()}
            >
                <h3
                    id="archive-material-title"
                    className="text-sm font-semibold text-foreground"
                >
                    Archive material?
                </h3>
                <p className="mt-2 text-[12px] leading-relaxed text-slate-gray">
                    Remove{" "}
                    <span className="font-medium text-foreground">
                        {material.name}
                    </span>{" "}
                    from the active catalog. You can register it again later if
                    needed.
                </p>
                <div className="mt-4 flex justify-end gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isArchiving}
                        onClick={onCancel}
                        className="h-8 border-hairline px-3 text-xs"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={isArchiving}
                        onClick={onConfirm}
                        className="h-8 gap-1.5 bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-600/90"
                    >
                        {isArchiving ? (
                            <RestorchSpinner className="size-3" />
                        ) : null}
                        Archive
                    </Button>
                </div>
            </div>
        </div>
    );
}
