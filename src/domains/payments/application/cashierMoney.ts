import type { CashierPaymentLogItem } from "@/domains/billing/domain/billingApi";
import type { CashDrop } from "@/domains/cash/domain/cashApi";
import type {
    HourlySalesPoint,
    PaymentChannelBreakdownItem,
    RevenueVsCollectionsPoint,
    WeeklyCashMovementPoint,
} from "@/context/services/managerDashboardApi";
import {
    normalizePaymentBankKey,
    paymentBankColor,
    paymentBankLabel,
    type PaymentBankTranslator,
} from "@/lib/paymentBanks";
import { formatEtb } from "@/lib/money";

/** Prefer stored bankProvider; else infer from transferChannel. */
export function paymentChannelKey(
    payment: Pick<
        CashierPaymentLogItem,
        "method" | "transferChannel" | "bankProvider"
    >,
): string {
    if (payment.method === "CASH") return "cash";
    const fromProvider = normalizePaymentBankKey(payment.bankProvider);
    if (fromProvider) return fromProvider;
    const ch = (payment.transferChannel || "").toUpperCase();
    if (ch.includes("TELEBIRR")) return "telebirr";
    if (ch === "CBE" || ch === "COMMERCIAL_BANK") return "cbe";
    if (ch.includes("BANK") || ch.includes("TRANSFER")) return "other";
    if (payment.method === "TRANSFER") return "other";
    return "other";
}

/** @deprecated use paymentChannelKey — kept for older call sites */
export type CashierMoneyChannel = string;

export function paymentChannel(
    payment: Pick<
        CashierPaymentLogItem,
        "method" | "transferChannel" | "bankProvider"
    >,
): CashierMoneyChannel {
    return paymentChannelKey(payment);
}

export type PaymentBucket = Pick<
    CashierPaymentLogItem,
    | "businessDate"
    | "method"
    | "amount"
    | "transferChannel"
    | "bankProvider"
    | "settledAt"
> & { count: number };
type Collection = PaymentBucket | CashierPaymentLogItem;
export function sumPayments(payments: Collection[]) {
    let total = 0;
    let cash = 0;
    const byChannel: Record<string, number> = {};
    for (const payment of payments) {
        const amount = Number(payment.amount || 0);
        total += amount;
        const key = paymentChannelKey(payment);
        byChannel[key] = (byChannel[key] ?? 0) + amount;
        if (key === "cash") cash += amount;
    }
    const telebirr = byChannel.telebirr ?? 0;
    const other = byChannel.other ?? 0;
    const digital = total - cash;
    const bank = Math.max(0, digital - telebirr - other);
    return {
        total,
        cash,
        telebirr,
        bank,
        other,
        digital,
        byChannel,
        count: payments.reduce(
            (sum, p) => sum + ("count" in p ? p.count : 1),
            0,
        ),
    };
}

export function buildPaymentChannels(
    payments: Collection[],
    labelByKey?: Map<string, string> | Record<string, string>,
    tBanks?: PaymentBankTranslator,
): PaymentChannelBreakdownItem[] {
    const sums = sumPayments(payments);
    const preferred = [
        "cash",
        "cbe",
        "telebirr",
        "dashen",
        "awash",
        "boa",
        "cbebirr",
        "other",
    ];
    const keys = Object.keys(sums.byChannel).sort((a, b) => {
        const ia = preferred.indexOf(a);
        const ib = preferred.indexOf(b);
        if (ia === -1 && ib === -1) return a.localeCompare(b);
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
    });

    const rows = keys
        .map((id, index) => ({
            id,
            name: paymentBankLabel(id, labelByKey, tBanks),
            amountValue: sums.byChannel[id] ?? 0,
            color: paymentBankColor(id, index),
        }))
        .filter(row => row.amountValue > 0);

    const total = rows.reduce((sum, row) => sum + row.amountValue, 0) || 1;
    return rows.map(row => ({
        ...row,
        sharePercentage: Number(((row.amountValue / total) * 100).toFixed(1)),
        amountFormatted: formatEtb(row.amountValue),
    }));
}

function paymentTime(payment: Collection): Date | null {
    const raw =
        payment.settledAt ||
        ("collectedAt" in payment
            ? payment.collectedAt || payment.verifiedAt
            : null);
    if (!raw) return null;
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function localDayKey(date: Date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function todayYmd() {
    return localDayKey(new Date());
}

export function shiftYmd(ymd: string, days: number) {
    const date = new Date(`${ymd}T12:00:00`);
    date.setDate(date.getDate() + days);
    return localDayKey(date);
}

export function paymentBusinessDay(payment: Collection): string | null {
    if (payment.businessDate) return payment.businessDate.slice(0, 10);
    const time = paymentTime(payment);
    return time ? localDayKey(time) : null;
}

export function paymentsOnDay(payments: CashierPaymentLogItem[], ymd: string) {
    return payments.filter(payment => paymentBusinessDay(payment) === ymd);
}

export function buildHourlyCollections(
    payments: Collection[],
): HourlySalesPoint[] {
    const buckets = Array.from({ length: 24 }, (_, hour) => ({
        hour: `${String(hour).padStart(2, "0")}:00`,
        billed: 0,
        collected: 0,
    }));
    for (const payment of payments) {
        const time = paymentTime(payment);
        if (!time) continue;
        buckets[time.getHours()].collected += Number(payment.amount || 0);
    }
    return buckets.filter(row => row.collected > 0);
}

export function buildDailyCollectionsTrend(
    payments: Collection[],
    days = 7,
    endYmd = todayYmd(),
): RevenueVsCollectionsPoint[] {
    const end = new Date(`${endYmd}T12:00:00`);
    end.setHours(0, 0, 0, 0);
    const map = new Map<string, { collections: number; gross: number }>();
    for (let i = days - 1; i >= 0; i -= 1) {
        const day = new Date(end);
        day.setDate(end.getDate() - i);
        map.set(localDayKey(day), { collections: 0, gross: 0 });
    }
    for (const payment of payments) {
        const key = paymentBusinessDay(payment);
        if (!key) continue;
        const row = map.get(key);
        if (!row) continue;
        const amount = Number(payment.amount || 0);
        row.collections += amount;
        row.gross += amount;
    }
    return Array.from(map.entries()).map(([key, row]) => {
        const date = new Date(`${key}T00:00:00`);
        return {
            period: date.toLocaleDateString(undefined, {
                weekday: "short",
                day: "numeric",
            }),
            grossSales: Math.round(row.gross),
            netRevenue: Math.round(row.collections),
            collections: Math.round(row.collections),
        };
    });
}

export function buildWeeklyCashMovement(
    payments: Collection[],
    cashDrops: CashDrop[],
    days = 7,
    endYmd = todayYmd(),
): WeeklyCashMovementPoint[] {
    const end = new Date(`${endYmd}T12:00:00`);
    end.setHours(0, 0, 0, 0);
    const map = new Map<string, { digitalInflow: number; cashDrop: number }>();
    for (let i = days - 1; i >= 0; i -= 1) {
        const day = new Date(end);
        day.setDate(end.getDate() - i);
        map.set(localDayKey(day), { digitalInflow: 0, cashDrop: 0 });
    }
    for (const payment of payments) {
        if (paymentChannelKey(payment) === "cash") continue;
        const key = paymentBusinessDay(payment);
        if (!key) continue;
        const row = map.get(key);
        if (!row) continue;
        row.digitalInflow += Number(payment.amount || 0);
    }
    for (const drop of cashDrops) {
        const raw = drop.receivedAt || drop.initiatedAt;
        const time = new Date(raw);
        if (Number.isNaN(time.getTime())) continue;
        const row = map.get(localDayKey(time));
        if (!row) continue;
        const amount = Number(
            drop.countedAmount ||
                drop.resolutionAmount ||
                drop.declaredAmount ||
                0,
        );
        row.cashDrop += amount;
    }
    return Array.from(map.entries()).map(([key, row]) => {
        const date = new Date(`${key}T00:00:00`);
        return {
            day: date.toLocaleDateString(undefined, { weekday: "short" }),
            digitalInflow: Math.round(row.digitalInflow),
            cashDrop: Math.round(row.cashDrop),
        };
    });
}

export function buildCashierRadar(input: {
    cash: number;
    telebirr: number;
    bank: number;
    pendingBills: number;
    pendingDrops: number;
}) {
    const maxMoney = Math.max(
        input.cash,
        input.telebirr,
        input.bank,
        input.pendingBills,
        input.pendingDrops,
        1,
    );
    const scale = (value: number) =>
        Math.min(100, Math.round((value / maxMoney) * 100));
    return [
        { metric: "Cash", value: scale(input.cash) },
        { metric: "Telebirr", value: scale(input.telebirr) },
        { metric: "Bank", value: scale(input.bank) },
        { metric: "Bill queue", value: scale(input.pendingBills) },
        { metric: "Cash drops", value: scale(input.pendingDrops) },
    ];
}

export function pendingDropTotal(drops: CashDrop[]) {
    return drops
        .filter(drop =>
            ["INITIATED", "PENDING", "IN_TRANSIT", "AWAITING"].includes(
                drop.status.toUpperCase(),
            ),
        )
        .reduce((sum, drop) => sum + Number(drop.declaredAmount || 0), 0);
}
