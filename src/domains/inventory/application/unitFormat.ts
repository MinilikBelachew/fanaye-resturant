import type { InventoryUnitConversion } from "@/context/services/inventoryApi";
import { formatQty } from "@/lib/money";

const BUILT_IN_FACTORS: Record<string, { family: string; toBase: number }> = {
    kg: { family: "mass", toBase: 1 },
    g: { family: "mass", toBase: 0.001 },
    L: { family: "volume", toBase: 1 },
    ml: { family: "volume", toBase: 0.001 },
    pcs: { family: "count", toBase: 1 },
    dozen: { family: "count", toBase: 12 },
    pack6: { family: "count", toBase: 6 },
    pack12: { family: "count", toBase: 12 },
    crate12: { family: "count", toBase: 12 },
    crate20: { family: "count", toBase: 20 },
    crate24: { family: "count", toBase: 24 },
};

function round4(n: number): number {
    return Math.round(n * 10000) / 10000;
}

/**
 * Converts `qty` expressed in `fromUnit` into `baseUnit` using built-in families
 * and active tenant conversion pairs. Returns null if no conversion path exists.
 */
export function convertToBasePreview(
    qty: number,
    fromUnit: string | undefined,
    baseUnit: string,
    conversions: InventoryUnitConversion[],
): number | null {
    if (!Number.isFinite(qty) || qty <= 0) return 0;
    const src = fromUnit?.trim() || baseUnit;
    if (src === baseUnit) return qty;

    const visited = new Set<string>([baseUnit]);
    const queue: Array<{ unit: string; factorToBase: number }> = [
        { unit: baseUnit, factorToBase: 1 },
    ];
    while (queue.length > 0) {
        const cur = queue.shift()!;
        if (cur.unit === src) return qty * cur.factorToBase;
        const bi = BUILT_IN_FACTORS[cur.unit];
        if (bi) {
            for (const [code, entry] of Object.entries(BUILT_IN_FACTORS)) {
                if (entry.family === bi.family && !visited.has(code)) {
                    visited.add(code);
                    queue.push({
                        unit: code,
                        factorToBase:
                            cur.factorToBase * (entry.toBase / bi.toBase),
                    });
                }
            }
        }
        for (const pair of conversions) {
            if (pair.status && pair.status !== "ACTIVE") continue;
            const f = Number(pair.factor);
            if (!(f > 0)) continue;
            if (pair.toUnit === cur.unit && !visited.has(pair.fromUnit)) {
                visited.add(pair.fromUnit);
                queue.push({
                    unit: pair.fromUnit,
                    factorToBase: cur.factorToBase * f,
                });
            }
            if (pair.fromUnit === cur.unit && !visited.has(pair.toUnit)) {
                visited.add(pair.toUnit);
                queue.push({
                    unit: pair.toUnit,
                    factorToBase: cur.factorToBase / f,
                });
            }
        }
    }
    return null;
}

/**
 * Finds the best smaller custom sub-unit linked to `baseUnit`
 * (e.g. `1 tlku bedele = 12 pcs` -> `{ unit: "pcs", factor: 12 }`).
 */
export function findSmallerCustomUnit(
    baseUnit: string,
    conversions: InventoryUnitConversion[],
): { unit: string; factor: number } | null {
    if (!baseUnit || conversions.length === 0) return null;
    for (const pair of conversions) {
        if (pair.status && pair.status !== "ACTIVE") continue;
        const f = Number(pair.factor);
        if (!(f > 0)) continue;
        if (pair.fromUnit === baseUnit && f > 1) {
            return { unit: pair.toUnit, factor: f };
        }
        if (pair.toUnit === baseUnit && f < 1 && f > 0) {
            return { unit: pair.fromUnit, factor: 1 / f };
        }
    }
    return null;
}

/**
 * Formats an inventory quantity stored in `baseUnit` without confusing
 * fractional pack decimals when a smaller custom unit conversion exists:
 * - `0.75` (`1 tlku bedele = 12 pcs`) -> `9 pcs`
 * - `1.25` -> `15 pcs (1 tlku bedele + 3 pcs)`
 * - `2` -> `2 tlku bedele (24 pcs)`
 * - No custom conversion -> `100 kg`
 */
export function formatStockWithConversion(
    qty: number,
    baseUnit: string,
    conversions: InventoryUnitConversion[],
): string {
    const smaller = findSmallerCustomUnit(baseUnit, conversions);
    if (!smaller) {
        return `${formatQty(qty)} ${baseUnit}`.trim();
    }

    const absQty = Math.abs(qty);
    if (absQty < 1e-6) {
        return `0 ${baseUnit}`;
    }

    const totalSmall = round4(qty * smaller.factor);
    // Always keep the stock (base) unit visible so a bad recipe/conversion
    // (e.g. 1 cup sold as 1 kg) is not mistaken for “−96 cups only”.
    if (absQty < 1 - 1e-6) {
        return `${formatQty(totalSmall)} ${smaller.unit} (${formatQty(qty)} ${baseUnit})`;
    }

    const nearestWhole = Math.round(qty);
    if (Math.abs(qty - nearestWhole) < 1e-4) {
        return `${formatQty(nearestWhole)} ${baseUnit} (${formatQty(totalSmall)} ${smaller.unit})`;
    }

    const whole = qty < 0 ? Math.ceil(qty) : Math.trunc(qty);
    const remSmall = round4((absQty - Math.abs(whole)) * smaller.factor);
    return `${formatQty(totalSmall)} ${smaller.unit} (${formatQty(whole)} ${baseUnit} + ${formatQty(qty < 0 ? -remSmall : remSmall)} ${smaller.unit})`;
}
