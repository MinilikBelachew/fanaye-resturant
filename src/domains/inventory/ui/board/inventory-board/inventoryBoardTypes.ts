import type { LucideIcon } from "lucide-react";
import type { InventoryItemKind } from "@/context/services/inventoryApi";

export const LEDGER_FILTER_OPTIONS = [
    { value: "PRODUCTION", group: true },
    { value: "TRANSFERS", group: true },
    { value: "PURCHASES", group: true },
    { value: "RECEIVE" },
    { value: "OPENING" },
    { value: "WASTE" },
    { value: "YIELD_TRIM" },
    { value: "SALE_DEPLETE" },
    { value: "FOOD_LOG" },
    { value: "COUNT_ADJUST" },
    { value: "PRODUCE_CONSUME" },
    { value: "PRODUCE_OUTPUT" },
    { value: "TRANSFER_OUT" },
    { value: "TRANSFER_IN" },
    { value: "TRANSFER_RETURN" },
    { value: "TRANSFER_SHORTAGE" },
    { value: "REVERSAL" },
] as const;

export type ConfirmDialogState = {
    title: string;
    body: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
};

export type Tab =
    | "stock"
    | "ingredients"
    | "materials"
    | "ledger"
    | "categories"
    | "units"
    | "vendors"
    | "drivers"
    | "receive"
    | "handovers"
    | "station-issue"
    | "waste"
    | "yield"
    | "counts"
    | "send"
    | "incoming"
    | "outgoing"
    | "produce"
    | "request"
    | "pending-supply"
    | "my-requests";

export type InventoryCategory =
    | "stock_items"
    | "materials"
    | "branch_supply"
    | "receiving_audit"
    | "central_prep";

export interface CategoryMeta {
    id: InventoryCategory;
    label: string;
    hint: string;
    icon: LucideIcon;
    tabs: Tab[];
}

export type ItemScope = "ALL" | "WITH_STOCK" | "STATION_RECIPES";
export type CountScope = "ALL" | "WITH_STOCK" | "STATION_RECIPES" | "SELECTED";

export type NewIngredientFormState = {
    name: string;
    unit: string;
    itemKind: InventoryItemKind;
    unitCost: string;
    parLevel: string;
    initialQty: string;
    imageUrl: string;
    categoryId: string;
};

export type EditIngredientFormState = {
    name: string;
    unit: string;
    itemKind: InventoryItemKind;
    unitCost: string;
    parLevel: string;
    openingQty: string;
    imageUrl: string;
    categoryId: string;
};

export type WasteFormState = {
    ingredientId: string;
    quantity: string;
    unit: string;
    note: string;
};

export type YieldFormState = {
    ingredientId: string;
    purchasedQuantity: string;
    usableQuantity: string;
    unit: string;
    writeOffTrim: boolean;
    note: string;
};
