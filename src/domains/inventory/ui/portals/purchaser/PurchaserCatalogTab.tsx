"use client";

import { Boxes, Plus, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryCategoryItem,
    InventoryIngredient,
} from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import { formatEtb } from "@/lib/money";
import { InventoryPager } from "../../board/InventoryPager";

type Props = {
    catalogSearch: string;
    onChangeCatalogSearch: (value: string) => void;
    catalogCategoryId: string;
    onChangeCatalogCategoryId: (value: string) => void;
    categories: InventoryCategoryItem[];
    catalogPage: number;
    totalPages: number;
    setCatalogPage: (page: number) => void;
    ingredientsLoading: boolean;
    filteredCatalogItems: InventoryIngredient[];
    onBuyItem: (item: InventoryIngredient) => void;
};

export function PurchaserCatalogTab({
    catalogSearch,
    onChangeCatalogSearch,
    catalogCategoryId,
    onChangeCatalogCategoryId,
    categories,
    catalogPage,
    totalPages,
    setCatalogPage,
    ingredientsLoading,
    filteredCatalogItems,
    onBuyItem,
}: Props) {
    const t = useTranslations("purchaser");

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                        <input
                            value={catalogSearch}
                            onChange={e => {
                                setCatalogPage(1);
                                onChangeCatalogSearch(e.target.value);
                            }}
                            placeholder={t("catalogSearchPlaceholder")}
                            className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                        />
                    </div>
                    <div className="min-w-[12rem]">
                        <InventoryNiceSelect
                            value={catalogCategoryId || "__all__"}
                            placeholder={t("allCategories")}
                            options={[
                                {
                                    value: "__all__",
                                    label: t("allCategories"),
                                },
                                ...categories.map(c => ({
                                    value: c.id,
                                    label: c.amharicName
                                        ? `${c.name} (${c.amharicName})`
                                        : c.name,
                                })),
                            ]}
                            onChange={v => {
                                setCatalogPage(1);
                                onChangeCatalogCategoryId(
                                    v === "__all__" ? "" : v,
                                );
                            }}
                        />
                    </div>
                </div>
            </div>

            <InventoryPager
                page={catalogPage}
                pages={totalPages}
                setPage={setCatalogPage}
            />
            {ingredientsLoading ? (
                <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                    <RestorchSpinner className="size-6" />
                </div>
            ) : filteredCatalogItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card p-12 text-center">
                    <Boxes className="mx-auto size-9 text-slate-gray/60" />
                    <p className="mt-2.5 text-[15px] font-semibold text-foreground">
                        {t("emptyCatalogTitle")}
                    </p>
                    <p className="mt-1 text-[13px] text-slate-gray">
                        {t("emptyCatalogDesc")}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredCatalogItems.map(item => (
                        <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-3.5 shadow-2xs"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <ItemThumbnail
                                    src={item.imageUrl}
                                    name={item.name}
                                    className="size-11 rounded-xl"
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-semibold text-foreground">
                                        {item.name}
                                    </p>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-gray">
                                        <span>{item.unit}</span>
                                        {item.category?.name ? (
                                            <span className="rounded-full bg-secondary px-2 py-0.2 text-[10px]">
                                                {item.category.name}
                                            </span>
                                        ) : null}
                                        {Number(item.unitCost) > 0 ? (
                                            <span>
                                                · {formatEtb(item.unitCost)}
                                            </span>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => onBuyItem(item)}
                                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-primary/10 px-3 text-[12px] font-semibold text-primary hover:bg-primary/20"
                            >
                                <Plus className="size-3.5" />
                                {t("buyItemAction")}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
