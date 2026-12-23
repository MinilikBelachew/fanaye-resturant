import { type StationDirectMenuItem } from "@/context/services/stationsApi";

export type CounterTab = "order" | "tabs" | "cash";
export type TabsViewMode = "cards" | "table";
export type TabsStatusFilter = "all" | "open" | "paid";

export const TABS_PAGE_SIZE = 8;
export const DEFAULT_CHAIR_COUNT = 8;
export const MAX_CHAIR_COUNT = 40;

export function chairStorageKey(stationId: string) {
    return `restorch.spot-chairs.${stationId}`;
}

export function chairLabel(n: number) {
    return `Chair ${n}`;
}

export function parseChairNumber(
    name: string | null | undefined,
): number | null {
    if (!name) return null;
    const match = /^Chair\s+(\d+)$/i.exec(name.trim());
    if (!match) return null;
    const n = Number(match[1]);
    return Number.isFinite(n) && n > 0 ? n : null;
}

export type CartLine = {
    key: string;
    menuItem: StationDirectMenuItem;
    quantity: number;
    modifierOptionIds: string[];
    modifierLabels: string[];
    modifierDelta: number;
    specialInstruction: string;
};

export function lineTotal(line: CartLine): number {
    return (Number(line.menuItem.price) + line.modifierDelta) * line.quantity;
}
