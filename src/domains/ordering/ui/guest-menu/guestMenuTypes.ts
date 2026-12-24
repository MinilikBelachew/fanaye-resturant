import type {
    PublicMenuItem,
    PublicModifierOption,
} from "@/context/services/qrMenuApi";

export interface GuestCartItem {
    cartId: string;
    item: PublicMenuItem;
    quantity: number;
    comment?: string;
    selectedOptions: PublicModifierOption[];
    totalPrice: number;
}

export interface GuestGroupedSection {
    category: { id: string; name: string };
    items: PublicMenuItem[];
}

export type GuestServiceCallType =
    | "CALL_WAITER"
    | "REQUEST_WATER"
    | "REQUEST_BILL"
    | "EXTRA_NAPKINS";
