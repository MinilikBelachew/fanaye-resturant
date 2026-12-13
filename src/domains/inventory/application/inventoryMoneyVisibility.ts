"use client";

import { useAppAbility } from "@/domains/identity/domain/ability";

/**
 * Inventory money (unit cost / stock value / ETB) is gated by
 * `inventory.view_cost` → CASL `view_cost` on Inventory.
 * Use canExact so `inventory.manage` alone does not reveal costs.
 */
export function useCanSeeInventoryMoney(): boolean {
    const { canExact } = useAppAbility();
    return canExact("view_cost", "Inventory");
}

/**
 * Add ingredient / catalog item is gated by `inventory.item.create`.
 */
export function useCanCreateInventoryItem(): boolean {
    const { canExact } = useAppAbility();
    return canExact("create_item", "Inventory");
}
