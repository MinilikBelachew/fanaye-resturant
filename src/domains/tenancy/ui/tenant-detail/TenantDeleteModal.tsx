"use client";

import { Trash2 } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import type { useTenantDetailController } from "./useTenantDetailController";

type TenantDetailState = ReturnType<typeof useTenantDetailController>;
type TenantItem = NonNullable<TenantDetailState["tenant"]>;

export function TenantDeleteModal({
    d,
    tenant,
}: {
    d: TenantDetailState;
    tenant: TenantItem;
}) {
    const { t } = d;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-tenant-title"
                className="w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-lg"
            >
                <h3
                    id="delete-tenant-title"
                    className="text-[16px] font-semibold text-foreground"
                >
                    {t("detail.deleteConfirmTitle")}
                </h3>
                <p className="mt-2 text-[13px] text-slate-gray">
                    {t("detail.deleteConfirmBody", { name: tenant.name })}
                </p>
                <p className="mt-4 text-[12px] font-medium text-foreground">
                    {t("detail.deleteConfirmHint")}
                </p>
                <Input
                    className="mt-2 h-10 rounded-xl"
                    value={d.deleteConfirmName}
                    onChange={e => d.setDeleteConfirmName(e.target.value)}
                    placeholder={t("detail.deleteConfirmPlaceholder")}
                    autoFocus
                />
                <div className="mt-5 flex justify-end gap-2">
                    <button
                        type="button"
                        disabled={d.isDeleting}
                        onClick={() => d.setDeleteOpen(false)}
                        className="h-8 rounded-full px-3 text-[12px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        {t("detail.deleteCancelling")}
                    </button>
                    <button
                        type="button"
                        disabled={
                            d.isDeleting ||
                            d.deleteConfirmName.trim().toLowerCase() !==
                                tenant.name.trim().toLowerCase()
                        }
                        onClick={() => void d.handleDeleteTenant()}
                        className="inline-flex h-8 min-w-[120px] items-center justify-center gap-1.5 rounded-full bg-destructive px-3.5 text-[12px] font-medium text-white hover:bg-destructive/90 disabled:opacity-50"
                    >
                        {d.isDeleting ? (
                            <RestorchSpinner className="size-3.5 " />
                        ) : (
                            <Trash2 className="size-3.5" />
                        )}
                        {t("detail.deleteConfirmAction")}
                    </button>
                </div>
            </div>
        </div>
    );
}
