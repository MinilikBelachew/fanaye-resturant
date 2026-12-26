import { nationalEthiopianDigits } from "@/lib/validators/provisionTenant";
import {
    fallbackValidationT,
    type ValidationT,
} from "@/lib/validators/validationT";

export function validateStrongPassword(
    pass: string,
    t: ValidationT = fallbackValidationT,
): string | null {
    if (pass.length < 8) return t("passwordMin8Long");
    if (!/[A-Z]/.test(pass)) return t("passwordUppercase");
    if (!/[a-z]/.test(pass)) return t("passwordLowercase");
    if (!/[0-9]/.test(pass)) return t("passwordNumber");
    return null;
}

export function extractFirstFormError(
    errors: Record<string, unknown>,
    prefix = "",
): { field: string; message: string | null } | null {
    for (const key of Object.keys(errors)) {
        const entry = errors[key];
        if (!entry || typeof entry !== "object") continue;
        const path = prefix ? `${prefix}.${key}` : key;
        const maybeMsg = (entry as { message?: unknown }).message;
        if (typeof maybeMsg === "string" && maybeMsg.trim()) {
            return { field: path, message: maybeMsg };
        }
        const nested = extractFirstFormError(
            entry as Record<string, unknown>,
            path,
        );
        if (nested) return nested;
        return { field: path, message: null };
    }
    return null;
}

export function cleanPhoneForApi(raw?: string | null): string | undefined {
    if (!raw) return undefined;
    const trimmed = raw.trim();
    if (trimmed === "" || trimmed === "+251" || trimmed === "+251 ")
        return undefined;
    const nat = nationalEthiopianDigits(trimmed);
    if (nat.length === 9) {
        return `+251${nat}`;
    }
    if (trimmed.startsWith("+") && nat.length >= 7) {
        return trimmed;
    }
    return undefined;
}

export function isUuid(id: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
    );
}
