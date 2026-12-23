"use client";

import type { PrintMenuTemplateId } from "./templates/printMenu";

export type {
    PrintMenuTemplateId,
    PrintMenuCategory,
    PrintMenuTemplateProps,
} from "./templates/printMenu";
export { AuroraMenuSheet } from "./templates/AuroraMenuSheet";
export { BreakfastMenuSheet } from "./templates/BreakfastMenuSheet";
export const PRINT_MENU_TEMPLATES: Array<{
    id: PrintMenuTemplateId;
    label: string;
    description: string;
    swatch: string;
}> = [
    {
        id: "classic",
        label: "Classic",
        description: "Two-column dining menu",
        swatch: "linear-gradient(135deg,#fff,#fef3c7)",
    },
];
