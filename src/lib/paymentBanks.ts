/** Shared label helpers for payment bank keys (catalog-driven, with fallbacks). */

export type PaymentBankTranslator = ((key: string) => string) & {
    has?: (key: string) => boolean;
};

const FALLBACK_LABELS: Record<string, string> = {
    cash: "Cash",
    cbe: "CBE",
    telebirr: "Telebirr",
    dashen: "Dashen",
    awash: "Awash",
    boa: "Bank of Abyssinia",
    cbebirr: "CBE Birr",
    other: "Other",
    mpesa: "M-Pesa",
    siinqee: "Siinqee",
    kaafiebirr: "Kaafi eBirr",
    bank: "Bank / transfer",
};

/** Last-resort keys when the catalog/enabled endpoint is unavailable. */
export const FALLBACK_PAYMENT_BANK_KEYS = [
    "cbe",
    "telebirr",
    "dashen",
    "awash",
    "boa",
    "cbebirr",
    "other",
] as const;

export function normalizePaymentBankKey(
    raw: string | null | undefined,
): string | null {
    if (!raw) return null;
    const key = raw.trim().toLowerCase();
    return key || null;
}

export function paymentBankLabel(
    key: string | null | undefined,
    labelByKey?: Map<string, string> | Record<string, string>,
    translateBank?: PaymentBankTranslator,
): string {
    const normalized = normalizePaymentBankKey(key);
    if (!normalized) return "—";
    if (labelByKey instanceof Map) {
        const mapped = labelByKey.get(normalized);
        if (mapped) return mapped;
    } else if (labelByKey && typeof labelByKey === "object") {
        const mapped = labelByKey[normalized];
        if (mapped) return mapped;
    }
    if (
        translateBank &&
        (typeof translateBank.has !== "function" ||
            translateBank.has(normalized))
    ) {
        const translated = translateBank(normalized);
        if (translated) return translated;
    }
    return FALLBACK_LABELS[normalized] ?? normalized;
}

const CHANNEL_PALETTE = [
    "#e85d04",
    "#046645",
    "#0ea5e9",
    "#7c3aed",
    "#db2777",
    "#ca8a04",
    "#64748b",
    "#c2410c",
];

export function paymentBankColor(key: string, index = 0): string {
    const normalized = normalizePaymentBankKey(key) ?? "other";
    const fixed: Record<string, string> = {
        cash: "#e85d04",
        telebirr: "#046645",
        cbe: "#0ea5e9",
        boa: "#7c3aed",
        dashen: "#db2777",
        awash: "#ca8a04",
        cbebirr: "#0891b2",
        other: "#64748b",
    };
    return fixed[normalized] ?? CHANNEL_PALETTE[index % CHANNEL_PALETTE.length];
}
