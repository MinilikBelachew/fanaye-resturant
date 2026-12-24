export interface ReceiveStockSheetProps {
    open: boolean;
    onClose: () => void;
    locationId?: string;
    stockTargetName?: string;
    /** When false, hide unit cost / ETB (storekeeper qty-only). */
    showMoney?: boolean;
    onSuccess?: () => void;
}

export type ReceiveLine = {
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
    unitCost: string;
};

export function mkReceiveLine(): ReceiveLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: "",
        quantity: "",
        unit: "",
        unitCost: "",
    };
}

/**
 * Utility to parse structured receive metadata from supplierNote and note.
 */
export function parseReceiveDetails(
    supplierNote?: string | null,
    note?: string | null,
) {
    let source: "FARM" | "NEGADE" | "OTHER" = "OTHER";
    let cleanSupplier = supplierNote || "";

    if (supplierNote?.startsWith("[FARM]")) {
        source = "FARM";
        cleanSupplier = supplierNote.replace("[FARM]", "").trim();
    } else if (supplierNote?.startsWith("[NEGADE]")) {
        source = "NEGADE";
        cleanSupplier = supplierNote.replace("[NEGADE]", "").trim();
    }

    let receiptUrl: string | null = null;
    let cleanNote = note || "";
    const match = note?.match(/\[receipt:\s*([^\]\s]+)\]/i);
    if (match) {
        receiptUrl = match[1].replace(/\\/g, "/");
        cleanNote = note?.replace(match[0], "").trim() || "";
    }

    return { source, cleanSupplier, receiptUrl, cleanNote };
}
