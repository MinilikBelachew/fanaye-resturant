export type BankProvider = string;

export function asBankProvider(
    value: string | null | undefined,
    allowed: string[],
): BankProvider | null {
    if (!value) return null;
    const key = value.trim().toLowerCase();
    return allowed.includes(key) ? key : null;
}

export function inferBankFromReference(ref: string): BankProvider | null {
    const trimmed = ref.trim();
    if (!trimmed) return null;
    if (
        /mbreciept\.cbe\.com\.et/i.test(trimmed) ||
        /\bv2-[A-Za-z0-9_-]{8,}/i.test(trimmed)
    ) {
        return "cbe";
    }
    const upper = trimmed.toUpperCase();
    if (/^FT[A-Z0-9]{6,16}$/.test(upper)) return "cbe";
    if (/^[A-Z0-9]{8,14}$/.test(upper) && !upper.startsWith("FT")) {
        return "telebirr";
    }
    return null;
}

export function clampMoney(value: string, max: number): string {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return "";
    if (n > max) return max.toFixed(2);
    return n.toFixed(2);
}
