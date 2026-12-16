"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Field,
    IngredientSelect,
} from "@/domains/inventory/ui/board/InventoryBoardShared";
import {
    PrimaryActionButton,
    parsePositiveQty,
} from "@/domains/inventory/ui/board/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatEtb, formatQty } from "@/lib/money";
import { useTranslations } from "next-intl";
import type { Dispatch, FormEvent, SetStateAction } from "react";

type WasteForm = {
    ingredientId: string;
    quantity: string;
    unit: string;
    note: string;
};

type Props = {
    wasteForm: WasteForm;
    setWasteForm: Dispatch<SetStateAction<WasteForm>>;
    ingredientOptions: Array<{ id: string; name: string; unit: string }>;
    wasteTried: boolean;
    selectedWaste:
        | { name: string; unit: string; unitCost: number }
        | null
        | undefined;
    wasteQty: number;
    wasteTotal: number;
    showMoney: boolean;
    wastingIsLoading: boolean;
    onWaste: (e: FormEvent) => void;
};

export default function InventoryWastePanel({
    wasteForm,
    setWasteForm,
    ingredientOptions,
    wasteTried,
    selectedWaste,
    wasteQty,
    wasteTotal,
    showMoney,
    wastingIsLoading,
    onWaste,
}: Props) {
    const t = useTranslations("inventory");

    return (
        <>
            <form
                onSubmit={onWaste}
                className="max-w-lg space-y-3 rounded-2xl border border-hairline p-4"
            >
                <h3 className="text-[14px] font-semibold">{t("wasteTitle")}</h3>
                <IngredientSelect
                    label={t("fieldIngredient")}
                    placeholder={t("selectIngredient")}
                    value={wasteForm.ingredientId}
                    options={ingredientOptions}
                    error={
                        wasteTried && !wasteForm.ingredientId
                            ? t("errPickIngredient")
                            : undefined
                    }
                    onChange={v =>
                        setWasteForm(s => ({
                            ...s,
                            ingredientId: v,
                            unit:
                                ingredientOptions.find(i => i.id === v)?.unit ??
                                "",
                        }))
                    }
                />
                <Field
                    label={t("fieldQuantity")}
                    value={wasteForm.quantity}
                    onChange={v => setWasteForm(s => ({ ...s, quantity: v }))}
                    type="number"
                    error={
                        wasteTried &&
                        parsePositiveQty(wasteForm.quantity) == null
                            ? t("errQtyRequired")
                            : undefined
                    }
                />
                <div className="space-y-1 text-[12px]">
                    <span className="font-medium text-slate-gray">
                        {t("colUnit")}
                    </span>
                    <UnitPicker
                        baseUnit={selectedWaste?.unit ?? ""}
                        value={wasteForm.unit || selectedWaste?.unit || ""}
                        onChange={v => setWasteForm(s => ({ ...s, unit: v }))}
                        disabled={!selectedWaste}
                    />
                </div>
                <Field
                    label={t("fieldReason")}
                    value={wasteForm.note}
                    onChange={v => setWasteForm(s => ({ ...s, note: v }))}
                />
                {showMoney && wasteQty > 0 && selectedWaste ? (
                    <div className="rounded-xl bg-destructive-soft px-3 py-2 text-[12px]">
                        <span className="text-slate-gray">
                            {t("wasteLineTotal")}
                        </span>
                        <span className="ml-2 font-medium tabular-nums text-destructive">
                            {formatEtb(wasteTotal)}
                        </span>
                        <span className="ml-2 text-[11px] text-slate-gray">
                            ({formatQty(wasteQty)} ×{" "}
                            {formatEtb(selectedWaste.unitCost)})
                        </span>
                    </div>
                ) : null}
                <PrimaryActionButton loading={wastingIsLoading}>
                    {wastingIsLoading ? (
                        <RestorchSpinner className="size-4 " />
                    ) : null}
                    {t("logWaste")}
                </PrimaryActionButton>
            </form>
        </>
    );
}
