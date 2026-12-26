"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { Phone, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type { InventoryVendor } from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { cn } from "@/lib/utils";

type VendorFormState = {
    type: string;
    name: string;
    phone: string;
};

export function ReceiveVendorSection({
    vendorControls,
    vendorId,
    activeVendors,
    selectedVendor,
    onChooseVendor,
    vendorFormOpen,
    onOpenVendorForm,
    onCloseVendorForm,
    vendorForm,
    setVendorForm,
    isCreatingVendor,
    onCreateVendor,
}: {
    vendorControls: ReactNode;
    vendorId: string;
    activeVendors: InventoryVendor[];
    selectedVendor: InventoryVendor | null;
    onChooseVendor: (id: string) => void;
    vendorFormOpen: boolean;
    onOpenVendorForm: () => void;
    onCloseVendorForm: () => void;
    vendorForm: VendorFormState;
    setVendorForm: Dispatch<SetStateAction<VendorFormState>>;
    isCreatingVendor: boolean;
    onCreateVendor: () => void;
}) {
    const t = useTranslations("inventory");
    const tv = useTranslations("inventory.vendors");

    return (
        <div className="space-y-2">
            <label className="text-[12px] font-semibold text-foreground">
                {t("fieldVendorOptional")}
            </label>
            {vendorControls}
            <InventoryNiceSelect
                value={vendorId}
                placeholder={t("chooseVendor")}
                options={activeVendors.map(v => ({
                    value: v.id,
                    label: v.name,
                    hint: `${v.branch ? `📍 ${v.branch.name}` : tv("companyWideEmojiShort")} · ${
                        v.type === "FARM"
                            ? t("vendorsTypeFarm")
                            : v.type === "NEGADE"
                              ? t("vendorsTypeNegade")
                              : t("vendorsTypeOther")
                    }`,
                }))}
                onChange={onChooseVendor}
            />
            {selectedVendor ? (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-gray">
                    {selectedVendor.branch ? (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300">
                            📍 {selectedVendor.branch.name}
                        </span>
                    ) : (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-purple-500/10 text-purple-700 dark:text-purple-300">
                            {tv("companyWideEmojiShort")}
                        </span>
                    )}
                    <span
                        className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-medium",
                            selectedVendor.type === "FARM"
                                ? "bg-brand/10 text-brand"
                                : selectedVendor.type === "NEGADE"
                                  ? "bg-blue-500/10 text-blue-600"
                                  : "bg-slate-gray/10 text-slate-gray",
                        )}
                    >
                        {selectedVendor.type === "FARM"
                            ? t("vendorsTypeFarm")
                            : selectedVendor.type === "NEGADE"
                              ? t("vendorsTypeNegade")
                              : t("vendorsTypeOther")}
                    </span>
                    {selectedVendor.phone ? (
                        <span className="flex items-center gap-1">
                            <Phone className="size-3" />
                            {selectedVendor.phone}
                        </span>
                    ) : null}
                </div>
            ) : null}

            {vendorFormOpen ? (
                <div
                    onKeyDown={e => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            e.stopPropagation();
                            onCreateVendor();
                        }
                    }}
                    className="space-y-2.5 rounded-xl border border-hairline bg-card/50 p-3"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold">
                            {t("vendorQuickCreate")}
                        </span>
                        <button
                            type="button"
                            onClick={onCloseVendorForm}
                            className="text-[11px] text-slate-gray hover:text-foreground"
                        >
                            {t("cancelConfirm")}
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1 text-[11px]">
                            <span className="font-medium text-slate-gray">
                                {t("vendorsFieldType")}
                            </span>
                            <InventoryNiceSelect
                                value={vendorForm.type}
                                placeholder=""
                                options={[
                                    {
                                        value: "FARM",
                                        label: t("vendorsTypeFarm"),
                                    },
                                    {
                                        value: "NEGADE",
                                        label: t("vendorsTypeNegade"),
                                    },
                                    {
                                        value: "OTHER",
                                        label: t("vendorsTypeOther"),
                                    },
                                ]}
                                onChange={v =>
                                    setVendorForm(f => ({
                                        ...f,
                                        type: v,
                                    }))
                                }
                            />
                        </div>
                        <div className="space-y-1 text-[11px]">
                            <span className="font-medium text-slate-gray">
                                {t("vendorsFieldName")} *
                            </span>
                            <input
                                type="text"
                                value={vendorForm.name}
                                onChange={e =>
                                    setVendorForm(f => ({
                                        ...f,
                                        name: e.target.value,
                                    }))
                                }
                                placeholder={t("vendorsNamePlaceholder")}
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                            />
                        </div>
                        <div className="col-span-2 space-y-1 text-[11px]">
                            <span className="font-medium text-slate-gray">
                                {t("vendorsFieldPhone")}
                            </span>
                            <input
                                type="tel"
                                value={vendorForm.phone}
                                onChange={e =>
                                    setVendorForm(f => ({
                                        ...f,
                                        phone: e.target.value,
                                    }))
                                }
                                placeholder="+251 9..."
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={onCreateVendor}
                            disabled={
                                isCreatingVendor || !vendorForm.name.trim()
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-4 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                            {isCreatingVendor ? (
                                <RestorchSpinner className="size-3.5 " />
                            ) : (
                                <Plus className="size-3.5" />
                            )}
                            {t("vendorCreate")}
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={onOpenVendorForm}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-hairline px-3 py-2 text-[12px] font-medium text-brand hover:border-brand/40 hover:bg-brand/5 transition-all"
                >
                    <Plus className="size-3.5" />
                    {t("vendorAddNew")}
                </button>
            )}
        </div>
    );
}
