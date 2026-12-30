import { type MenuItem } from "@/domains/catalog/domain/menu";
import { type SelectedModifier } from "@/domains/catalog/domain/modifiers";
import { tRuntime } from "@/lib/i18nRuntime";
import { createId } from "@/lib/ids";
import { localizeApiError } from "@/lib/localizeApiError";
import {
    type ServingGroupType,
    formatInstructionWithTray,
} from "@/domains/fulfillment/application/servingGroup";

export type BasketLine = {
    id: string;
    menuItemId: string;
    quantity: number;
    instruction: string;
    servingGroup?: ServingGroupType;
    itemInstructions?: string[];
    itemServingGroups?: ServingGroupType[];
    modifiers: SelectedModifier[];
};

export function emptyLine(item: MenuItem): BasketLine {
    return {
        id: createId("line"),
        menuItemId: item.id,
        quantity: 1,
        instruction: "",
        servingGroup: "separate",
        itemInstructions: [""],
        itemServingGroups: ["separate"],
        modifiers: [],
    };
}

export function needsOptions(item: MenuItem) {
    return item.modifierGroups.some(
        group => group.min > 0 || group.kind === "choice",
    );
}
export function orderError(error: unknown) {
    if (error && typeof error === "object" && "data" in error) {
        const data = (
            error as {
                data?: {
                    code?: string;
                    message?: unknown;
                    errors?: { version?: string; session?: string };
                };
            }
        ).data;
        if (data?.errors?.version === "stale") {
            return (
                tRuntime("apiErrors", "staleOrderVersion") ??
                "This order changed. Close the menu and try again."
            );
        }
        if (data?.code === "INSUFFICIENT_INGREDIENT_STOCK") {
            return localizeApiError({
                code: data.code,
                message: data.message,
                fallback:
                    tRuntime(
                        "apiErrors",
                        "codes.INSUFFICIENT_INGREDIENT_STOCK",
                    ) ?? "Not enough ingredient stock for one of the dishes.",
            });
        }
        if (data?.code === "MENU_ITEM_SOLD_OUT") {
            return (
                tRuntime("apiErrors", "codes.MENU_ITEM_SOLD_OUT") ??
                "One dish is sold out."
            );
        }
        if (data?.code === "MENU_ITEM_LIMIT_EXCEEDED") {
            return (
                tRuntime("apiErrors", "codes.MENU_ITEM_LIMIT_EXCEEDED") ??
                "Not enough portions left for one of the dishes."
            );
        }
        if (data?.code === "REQUIRED_MODIFIER_MISSING") {
            return (
                tRuntime("apiErrors", "codes.REQUIRED_MODIFIER_MISSING") ??
                "Finish options on each dish before sending."
            );
        }
        if (data?.code === "MENU_ITEM_STATION_MISSING") {
            return (
                tRuntime("apiErrors", "noStationAssigned") ??
                "That dish has no station. Ask a manager."
            );
        }
        if (data?.code === "SESSION_NOT_ORDERABLE") {
            return (
                tRuntime("apiErrors", "codes.SESSION_NOT_ORDERABLE") ??
                "This visit is already on the bill."
            );
        }
        if (data?.code === "SHIFT_REQUIRED") {
            return (
                tRuntime("apiErrors", "codes.SHIFT_REQUIRED") ??
                "Clock in before sending an order."
            );
        }
    }
    return (
        tRuntime("apiErrors", "orderFallback") ?? "Could not send that order."
    );
}

export function buildOrderItems(lines: BasketLine[]) {
    const finalItems: Array<{
        menuItemId: string;
        quantity: number;
        modifierOptionIds: string[];
        specialInstruction?: string;
    }> = [];

    for (const line of lines) {
        const hasIndividualCustomization =
            line.quantity > 1 &&
            (Boolean(
                line.itemInstructions?.some(inst => inst && inst.trim() !== ""),
            ) ||
                Boolean(
                    line.itemServingGroups?.some(
                        sg => sg && sg !== (line.servingGroup || "separate"),
                    ),
                ));

        if (hasIndividualCustomization) {
            for (let i = 0; i < line.quantity; i++) {
                const pieceInstruction =
                    line.itemInstructions?.[i] ??
                    (i === 0 ? line.instruction : "");
                const pieceServing =
                    line.itemServingGroups?.[i] ??
                    line.servingGroup ??
                    "separate";
                finalItems.push({
                    menuItemId: line.menuItemId,
                    quantity: 1,
                    modifierOptionIds: line.modifiers.map(
                        entry => entry.optionId,
                    ),
                    specialInstruction:
                        formatInstructionWithTray(
                            pieceServing,
                            pieceInstruction,
                        ) || undefined,
                });
            }
        } else {
            finalItems.push({
                menuItemId: line.menuItemId,
                quantity: line.quantity,
                modifierOptionIds: line.modifiers.map(entry => entry.optionId),
                specialInstruction:
                    formatInstructionWithTray(
                        line.servingGroup || "separate",
                        line.instruction,
                    ) || undefined,
            });
        }
    }

    return finalItems;
}
