import { Coffee, CookingPot, CupSoda, UtensilsCrossed } from "lucide-react";
import type { MenuItem } from "@/domains/catalog/domain/menu";
import { STATION_IDS } from "@/domains/fulfillment/domain/station";

export interface AddMenuItemSheetProps {
    isOpen: boolean;
    onClose: () => void;
    initialItem?: MenuItem | null;
}

export type ConfirmDialogState = {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
    danger?: boolean;
};

export function isPersistedId(id: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
    );
}

export const DEFAULT_STATION_META: Record<
    string,
    {
        label: string;
        icon: typeof CookingPot;
        defaultPrepMin: number;
        color: string;
    }
> = {
    [STATION_IDS.kitchen]: {
        label: "Kitchen",
        icon: CookingPot,
        defaultPrepMin: 12,
        color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    },
    [STATION_IDS.barista]: {
        label: "Barista",
        icon: Coffee,
        defaultPrepMin: 5,
        color: "text-orange-600 bg-orange-500/10 border-orange-500/20",
    },
    [STATION_IDS.cakes]: {
        label: "Cakes",
        icon: UtensilsCrossed,
        defaultPrepMin: 4,
        color: "text-pink-600 bg-pink-500/10 border-pink-500/20",
    },
    [STATION_IDS.soft_drinks]: {
        label: "Soft Drinks",
        icon: CupSoda,
        defaultPrepMin: 2,
        color: "text-blue-600 bg-blue-500/10 border-blue-500/20",
    },
};

export function stationIconForName(name: string) {
    const value = name.toLowerCase();
    if (value.includes("barista") || value.includes("coffee")) return Coffee;
    if (
        value.includes("cake") ||
        value.includes("pastry") ||
        value.includes("bakery")
    )
        return UtensilsCrossed;
    if (
        value.includes("soft") ||
        value.includes("drink") ||
        value.includes("beverage")
    )
        return CupSoda;
    return CookingPot;
}
