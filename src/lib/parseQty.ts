/** Coerce API quantity payloads (number | string | Prisma Decimal-like) to number. */
export function parseQty(val: unknown): number {
    if (val === null || val === undefined) return 0;
    if (typeof val === "number") return Number.isNaN(val) ? 0 : val;
    if (typeof val === "string") return parseFloat(val) || 0;
    if (
        typeof val === "object" &&
        val !== null &&
        "s" in val &&
        "e" in val &&
        "d" in val
    ) {
        const dec = val as { s: number; e: number; d?: number[] };
        const sign = dec.s < 0 ? -1 : 1;
        const digits = (dec.d || []).join("");
        const exp = typeof dec.e === "number" ? dec.e : 0;
        if (!digits) return 0;
        if (exp >= digits.length - 1) {
            return (
                sign * parseFloat(digits + "0".repeat(exp - digits.length + 1))
            );
        }
        const intPart = digits.slice(0, exp + 1);
        const fracPart = digits.slice(exp + 1);
        return sign * parseFloat(`${intPart}.${fracPart}`);
    }
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
}
