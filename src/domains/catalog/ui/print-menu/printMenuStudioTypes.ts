import type { AdminMenuItem } from "@/domains/catalog/domain/menuApi";
import type { AdminTableQrItem } from "@/context/services/qrMenuApi";
import { buildPublicSiteUrl } from "@/lib/publicSiteUrl";
import type { PrintMenuTemplateId } from "./PrintMenuTemplateSheets";

export type FontTheme = "serif" | "sans" | "bistro";
export type ColorPalette = "amber" | "monochrome" | "charcoal";
export type QrMode = "universal" | "table_specific";
export type BackgroundMode = "solid" | "gradient" | "texture";
export type LogoSource = "tenant" | "golden_cloche" | "custom";

export interface PrintMenuCategoryGroup {
    name: string;
    items: AdminMenuItem[];
}

export interface PrintMenuSettings {
    templateId: PrintMenuTemplateId;
    title: string;
    subtitle: string;
    showLogo: boolean;
    logoSource: LogoSource;
    customLogoUrl: string;
    showQrCode: boolean;
    qrMode: QrMode;
    qrHeadline: string;
    qrSubtext: string;
    fontTheme: FontTheme;
    colorPalette: ColorPalette;
    backgroundType: BackgroundMode;
    backgroundColor: string;
    backgroundGradient: string;
    paperTextureUrl?: string;
    paperOverlayOpacity?: number;
    columns: 1 | 2;
    showImages: boolean;
    showDescriptions: boolean;
    showBadges: boolean;
    showDotLeaders: boolean;
    selectedCategories: string[];
}

export type PrintMenuTranslateFn = (
    key: string,
    values?: Record<string, string | number | Date>,
) => string;

export const SOLID_PAPER_SWATCHES = [
    { id: "#ffffff", labelKey: "crispWhite", subKey: "standardPaper" },
    { id: "#fffaf5", labelKey: "warmIvory", subKey: "linenCream" },
    { id: "#fdf8f4", labelKey: "vintageLinen", subKey: "warmNeutral" },
    { id: "#fbf5eb", labelKey: "parchment", subKey: "rusticBistro" },
    { id: "#0f172a", labelKey: "obsidianSlate", subKey: "modernDark" },
    { id: "#1a1512", labelKey: "espressoNoir", subKey: "darkLuxury" },
] as const;

export const GRADIENT_PAPER_PRESETS = [
    {
        id: "golden-amber",
        labelKey: "goldenAmber",
        val: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 45%, #fde68a 100%)",
    },
    {
        id: "sunset-ember",
        labelKey: "sunsetLinen",
        val: "linear-gradient(135deg, #fff7ed 0%, #fed7aa 50%, #fbcfe8 100%)",
    },
    {
        id: "obsidian-night",
        labelKey: "obsidianSlate",
        val: "linear-gradient(180deg, #0b1120 0%, #1e293b 100%)",
    },
    {
        id: "rose-quartz",
        labelKey: "roseVelvet",
        val: "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 50%, #fecdd3 100%)",
    },
] as const;

export const TEXTURE_PAPER_PRESETS = [
    {
        id: "parchment",
        labelKey: "vintageParchment",
        url: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?q=80&w=800&auto=format&fit=crop",
    },
    {
        id: "linen",
        labelKey: "texturedLinen",
        url: "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?q=80&w=800&auto=format&fit=crop",
    },
    {
        id: "slate",
        labelKey: "charcoalSlate",
        url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=800&auto=format&fit=crop",
    },
] as const;

export const BACKGROUND_MODES = [
    { id: "solid", labelKey: "bgSolid" },
    { id: "gradient", labelKey: "bgGradient" },
    { id: "texture", labelKey: "bgParchment" },
] as const;

export const FONT_THEME_OPTIONS = [
    { id: "serif", labelKey: "classicSerif" },
    { id: "sans", labelKey: "modernSans" },
    { id: "bistro", labelKey: "boldBistro" },
] as const;

export const COLOR_PALETTE_OPTIONS = [
    { id: "amber", labelKey: "warmAmber" },
    { id: "monochrome", labelKey: "pureBw" },
    { id: "charcoal", labelKey: "deepCharcoal" },
] as const;

export function createDefaultPrintMenuSettings(
    tenantName: string,
    defaults?: {
        subtitle?: string;
        qrHeadline?: string;
        qrSubtext?: string;
    },
): PrintMenuSettings {
    return {
        templateId: "classic",
        title: tenantName,
        subtitle: defaults?.subtitle ?? "",
        showLogo: true,
        logoSource: "tenant",
        customLogoUrl: "",
        showQrCode: true,
        qrMode: "table_specific",
        qrHeadline: defaults?.qrHeadline ?? "",
        qrSubtext: defaults?.qrSubtext ?? "",
        fontTheme: "serif",
        colorPalette: "amber",
        backgroundType: "solid",
        backgroundColor: "#ffffff",
        backgroundGradient:
            "linear-gradient(135deg, #fffbeb 0%, #fef3c7 45%, #fde68a 100%)",
        paperTextureUrl: "",
        paperOverlayOpacity: 0.88,
        columns: 2,
        showImages: true,
        showDescriptions: true,
        showBadges: true,
        showDotLeaders: true,
        selectedCategories: [],
    };
}

export function resolveIsDarkPaper(settings: PrintMenuSettings): boolean {
    if (settings.backgroundType === "solid") {
        return (
            settings.backgroundColor === "#0f172a" ||
            settings.backgroundColor === "#121214" ||
            settings.backgroundColor === "#1a1512" ||
            settings.backgroundColor === "#18181b"
        );
    }
    if (settings.backgroundType === "gradient") {
        return (
            settings.backgroundGradient.includes("#0b1120") ||
            settings.backgroundGradient.includes("#1c1917") ||
            settings.backgroundGradient.includes("#0f172a")
        );
    }
    return false;
}

export function resolveComputedPaperBackground(
    settings: PrintMenuSettings,
    isDarkPaper: boolean,
): string {
    if (settings.backgroundType === "gradient" && settings.backgroundGradient) {
        return settings.backgroundGradient;
    }
    if (settings.backgroundType === "texture" && settings.paperTextureUrl) {
        const opacity = settings.paperOverlayOpacity ?? 0.88;
        const overlay = isDarkPaper
            ? `rgba(18, 18, 20, ${opacity})`
            : `rgba(255, 255, 255, ${opacity})`;
        return `linear-gradient(${overlay}, ${overlay}), url("${settings.paperTextureUrl}") center/cover no-repeat`;
    }
    return settings.backgroundColor || "#ffffff";
}

export function resolveEffectiveLogoUrl(
    settings: PrintMenuSettings,
    tenantLogoUrl: string | null,
): string | null {
    if (!settings.showLogo) return null;
    if (settings.logoSource === "tenant" && tenantLogoUrl) {
        return tenantLogoUrl;
    }
    if (settings.logoSource === "custom" && settings.customLogoUrl) {
        return settings.customLogoUrl;
    }
    return null;
}

export function buildPrintMenuPdfFilename(
    slug: string,
    settings: PrintMenuSettings,
    selectedTableId: string,
    currentTable: AdminTableQrItem | undefined,
): string {
    return settings.qrMode === "table_specific" &&
        selectedTableId !== "ALL" &&
        currentTable
        ? `${slug}-${currentTable.displayName.toLowerCase().replace(/[^a-z0-9]/g, "-")}-menu.pdf`
        : `${slug}-physical-menu.pdf`;
}

export function buildPreviewQrUrl(
    slug: string,
    qrMode: QrMode,
    currentTable: AdminTableQrItem | undefined,
): string {
    return qrMode === "universal" || !currentTable
        ? buildPublicSiteUrl(slug)
        : buildPublicSiteUrl(slug, { path: `/t/${currentTable.id}` });
}
