import type { InventoryIngredient } from "@/context/services/inventoryApi";

export type MainTab = "purchases" | "catalog";
export type StatusFilter =
    | "ALL"
    | "PENDING"
    | "ACCEPTED"
    | "REJECTED"
    | "CANCELLED";

export type PurchaseLine = {
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
    unitCost: string;
};

export function makePurchaseLine(item?: InventoryIngredient): PurchaseLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: item?.id ?? "",
        quantity: "",
        unit: item?.unit ?? "",
        unitCost:
            item?.unitCost && Number(item.unitCost) > 0
                ? String(item.unitCost)
                : "",
    };
}

export function formatPurchaseDate(iso?: string | null) {
    if (!iso) return "—";
    return new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
