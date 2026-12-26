import { API_ERROR_CATALOG_CORE } from "@/lib/apiErrorCatalogCore";
import { API_ERROR_CATALOG_OPS } from "@/lib/apiErrorCatalogOps";
import { matchDynamicErrorPattern } from "@/lib/apiErrorPatterns";
import { tRuntime } from "@/lib/i18nRuntime";

const DEFAULT_FALLBACK_EN = "Something went wrong. Try again.";

function normalizeErrorText(s: string): string {
    return s
        .trim()
        .replace(/[.!]+$/, "")
        .replace(/\s+/g, " ")
        .toLowerCase();
}

export function extractErrorMessageText(raw: unknown): string | undefined {
    if (typeof raw === "string") {
        const t = raw.trim();
        return t || undefined;
    }
    if (Array.isArray(raw)) {
        for (const item of raw) {
            if (typeof item === "string" && item.trim()) return item.trim();
        }
    }
    return undefined;
}

export function localizeApiErrorCode(
    code: string | null | undefined,
): string | null {
    if (!code) return null;
    return tRuntime("apiErrors", `codes.${code.trim()}`);
}

export function localizeExactErrorMessage(
    message: string | null | undefined,
): string | null {
    if (!message) return null;
    const trimmed = message.trim();
    if (!trimmed) return null;

    const patternHit = matchDynamicErrorPattern(trimmed);
    if (patternHit) return patternHit;

    const norm = normalizeErrorText(trimmed);
    const exactKey =
        API_ERROR_CATALOG_CORE[norm] ?? API_ERROR_CATALOG_OPS[norm];
    if (exactKey) {
        return tRuntime("apiErrors", `exact.${exactKey}`);
    }
    return null;
}

export function localizeDefaultErrorFallback(
    enFallback = DEFAULT_FALLBACK_EN,
): string {
    if (enFallback === DEFAULT_FALLBACK_EN) {
        return tRuntime("apiErrors", "genericFallback") ?? enFallback;
    }
    return enFallback;
}

export function localizeApiError(input: {
    code?: string | null;
    message?: unknown;
    fallback?: string;
}): string {
    const rawMsg = extractErrorMessageText(input.message);
    if (rawMsg) {
        const localized = localizeExactErrorMessage(rawMsg);
        if (localized) return localized;
    }

    if (input.code) {
        const fromCode = localizeApiErrorCode(input.code);
        if (fromCode) return fromCode;
    }

    if (rawMsg) return rawMsg;

    return localizeDefaultErrorFallback(input.fallback);
}
