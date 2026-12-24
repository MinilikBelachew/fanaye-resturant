import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import { DISH_IMAGES } from "@/lib/media";

export function formatEtb(amount: number, currency = "ETB") {
    return `${currency} ${amount.toLocaleString("en-ET", {
        maximumFractionDigits: 0,
    })}`;
}

export function resolveImage(path?: string | null) {
    if (!path) return "";
    if (
        path.startsWith("http://") ||
        path.startsWith("https://") ||
        path.startsWith("/") ||
        path.startsWith("blob:") ||
        path.startsWith("data:")
    ) {
        return filePublicUrl(path) || path;
    }
    const keyed = (DISH_IMAGES as Record<string, string>)[path];
    return keyed || filePublicUrl(path) || path;
}

export const SIZE_OPTIONS = [
    { label: "Compact", value: "sm" },
    { label: "Comfortable", value: "md" },
    { label: "Spacious", value: "lg" },
    { label: "Extra large", value: "xl" },
];

export function sectionPadding(size: string) {
    switch (size) {
        case "sm":
            return "px-6 py-8";
        case "lg":
            return "px-6 py-20";
        case "xl":
            return "px-6 py-28";
        default:
            return "px-6 py-14";
    }
}

export function headerPadding(size: string) {
    switch (size) {
        case "sm":
            return "px-6 py-2.5";
        case "lg":
            return "px-6 py-5";
        case "xl":
            return "px-6 py-7";
        default:
            return "px-6 py-4";
    }
}

export function heroMinHeight(size: string) {
    switch (size) {
        case "sm":
            return "min-h-[42vh]";
        case "lg":
            return "min-h-[78vh]";
        case "xl":
            return "min-h-[90vh]";
        default:
            return "min-h-[62vh]";
    }
}

export function menuImageClass(size: string) {
    switch (size) {
        case "sm":
            return "size-14";
        case "lg":
            return "size-24";
        default:
            return "size-20";
    }
}

export function parseLines(raw: string) {
    return String(raw || "")
        .split("\n")
        .map(s => s.trim())
        .filter(Boolean);
}

export function parseLinks(raw: string) {
    return parseLines(raw).map(line => {
        const [label, href] = line.split("|").map(s => s.trim());
        return {
            label: label || href,
            href: href || `#${(label || "").toLowerCase()}`,
        };
    });
}

export function parseNavLabels(raw: string) {
    return String(raw || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean)
        .map(label => ({
            label,
            href: `#${label.toLowerCase().replace(/\s+/g, "")}`,
        }));
}

export function parsePipeRows(raw: string, parts = 2) {
    return parseLines(raw).map(line => {
        const cols = line.split("|").map(s => s.trim());
        while (cols.length < parts) cols.push("");
        return cols;
    });
}

export function cleanQuote(raw: string) {
    return String(raw || "")
        .replace(/^[\s"'“”‘’]+/, "")
        .replace(/[\s"'“”‘’]+$/, "")
        .trim();
}

export function hexLuminance(hex: string): number {
    const raw = hex.replace("#", "").trim();
    const full =
        raw.length === 3
            ? raw
                  .split("")
                  .map(c => c + c)
                  .join("")
            : raw;
    if (full.length !== 6) return 0.5;
    const r = Number.parseInt(full.slice(0, 2), 16) / 255;
    const g = Number.parseInt(full.slice(2, 4), 16) / 255;
    const b = Number.parseInt(full.slice(4, 6), 16) / 255;
    const lin = (c: number) =>
        c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function isLightColor(hex?: string | null) {
    if (!hex) return false;
    try {
        return hexLuminance(hex) > 0.62;
    } catch {
        return false;
    }
}

/** CTA surfaces that stay readable on both light and dark restaurant themes. */
export function pickCtaSurface(theme: {
    primaryColor?: string;
    accentColor?: string;
}) {
    const primary = theme.primaryColor || "#e85d04";
    const accent = theme.accentColor || "#0f172a";
    let bg = primary;
    if (isLightColor(primary)) {
        bg = isLightColor(accent) ? "#0f172a" : accent;
    }
    const text = isLightColor(bg) ? "#0f172a" : "#ffffff";
    const buttonBg = text === "#ffffff" ? "#ffffff" : "#0f172a";
    return { bg, text, buttonBg, buttonText: bg };
}

export function softPanelBorder(theme: {
    backgroundColor?: string;
    textColor?: string;
}) {
    const sample = theme.backgroundColor || theme.textColor || "#ffffff";
    return isLightColor(sample)
        ? "rgba(15, 23, 42, 0.10)"
        : "rgba(248, 250, 252, 0.16)";
}
