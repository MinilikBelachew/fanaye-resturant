import {
    ETHIOPIAN_MONTHS,
    ethiopianToGregorianDate,
    formatToYmd,
    getDaysInEthiopianMonth,
    getEthiopianDateDetails,
    parseYmdToLocalDate,
} from "@/lib/ethiopian-calendar";
import type { CalendarPreference } from "@/context/services/payrollApi";

export type PeriodBounds = {
    periodStart: string;
    periodEnd: string;
    label: string;
};

export function formatEtb(n: number) {
    return `${n.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })} ETB`;
}

export function statusClass(status: string) {
    switch (status) {
        case "PAID":
            return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
        case "APPROVED":
            return "bg-amber-500/10 text-amber-800 dark:text-amber-300";
        case "CANCELLED":
            return "bg-destructive/10 text-destructive";
        default:
            return "bg-secondary text-muted-foreground";
    }
}

export function gregMonthKeyNow(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function gregBoundsFromKey(monthKey: string): PeriodBounds {
    const [ys, ms] = monthKey.split("-");
    const y = Number(ys) || new Date().getFullYear();
    const m = (Number(ms) || 1) - 1;
    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 0));
    const iso = (x: Date) => x.toISOString().slice(0, 10);
    const label = start.toLocaleString(undefined, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
    return { periodStart: iso(start), periodEnd: iso(end), label };
}

export function ethPeriodNow(): { year: number; month: number } {
    const eth = getEthiopianDateDetails(new Date());
    return { year: eth.year, month: eth.month };
}

export function shiftEthPeriod(
    year: number,
    month: number,
    delta: number,
): { year: number; month: number } {
    let nextYear = year;
    let nextMonth = month + delta;
    while (nextMonth > 13) {
        nextMonth -= 13;
        nextYear += 1;
    }
    while (nextMonth < 1) {
        nextMonth += 13;
        nextYear -= 1;
    }
    return { year: nextYear, month: nextMonth };
}

export function ethBounds(
    year: number,
    month: number,
    isAmharic: boolean,
): PeriodBounds {
    const days = getDaysInEthiopianMonth(year, month);
    const startDate = ethiopianToGregorianDate(year, month, 1, 12, 0, 0);
    const endDate = ethiopianToGregorianDate(year, month, days, 12, 0, 0);
    const monthMeta =
        ETHIOPIAN_MONTHS.find(m => m.id === month) ?? ETHIOPIAN_MONTHS[0];
    const monthLabel = isAmharic ? monthMeta.nameAm : monthMeta.nameEn;
    return {
        periodStart: formatToYmd(startDate),
        periodEnd: formatToYmd(endDate),
        label: `${monthLabel} ${year}`,
    };
}

export function customBoundsLabel(
    startYmd: string,
    endYmd: string,
    calendarMode: CalendarPreference,
    isAmharic: boolean,
): string {
    if (!startYmd || !endYmd) return "";
    if (calendarMode === "ETHIOPIAN") {
        const s = getEthiopianDateDetails(parseYmdToLocalDate(startYmd));
        const e = getEthiopianDateDetails(parseYmdToLocalDate(endYmd));
        const sName = isAmharic ? s.monthNameAm : s.monthNameEn;
        const eName = isAmharic ? e.monthNameAm : e.monthNameEn;
        if (s.year === e.year && s.month === e.month) {
            return `${sName} ${s.date}–${e.date}, ${e.year}`;
        }
        return `${sName} ${s.date} – ${eName} ${e.date}, ${e.year}`;
    }
    return `${startYmd} – ${endYmd}`;
}

export function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

/** Ethiopian progressive employment income tax (Proclamation No. 1395/2025). */
export function computeEthiopianIncomeTaxClient(taxableIncome: number): number {
    const income = round2(Math.max(0, taxableIncome));
    if (income <= 2000) return 0;
    if (income <= 4000) return round2(Math.max(0, income * 0.15 - 300));
    if (income <= 7000) return round2(Math.max(0, income * 0.2 - 500));
    if (income <= 10000) return round2(Math.max(0, income * 0.25 - 850));
    if (income <= 14000) return round2(Math.max(0, income * 0.3 - 1350));
    return round2(Math.max(0, income * 0.35 - 2050));
}

export function previewLineTaxTotals(input: {
    payrollMode?: string | null;
    pensionExempt?: boolean;
    transportTaxExemptCap?: number;
    baseGross: number;
    transportAllowance: number;
    mealAllowance: number;
    housingAllowance: number;
    bonusAmount: number;
    otAmount: number;
    tipAmount: number;
    absenceDeduction: number;
    advanceDeduction: number;
    shortageDeduction: number;
    otherDeductions: number;
}) {
    const transport = round2(Math.max(0, input.transportAllowance));
    const meal = round2(Math.max(0, input.mealAllowance));
    const housing = round2(Math.max(0, input.housingAllowance));
    const bonus = round2(Math.max(0, input.bonusAmount));
    const totalAllowances = round2(transport + meal + housing + bonus);

    let taxableIncome = 0;
    let incomeTax = 0;
    let employeePension = 0;
    let employerPension = 0;

    if (input.payrollMode === "ETHIOPIAN_TAX") {
        const cap = Math.max(0, input.transportTaxExemptCap ?? 600);
        const taxableTransport = Math.max(0, transport - cap);
        const earnedBasic = Math.max(
            0,
            input.baseGross - Math.max(0, input.absenceDeduction),
        );
        taxableIncome = round2(
            earnedBasic +
                taxableTransport +
                meal +
                housing +
                bonus +
                Math.max(0, input.otAmount),
        );
        incomeTax = computeEthiopianIncomeTaxClient(taxableIncome);
        const pensionBasis = !input.pensionExempt ? earnedBasic : 0;
        employeePension = round2(pensionBasis * 0.07);
        employerPension = round2(pensionBasis * 0.11);
    }

    const deductions = round2(
        incomeTax +
            employeePension +
            Math.max(0, input.absenceDeduction) +
            Math.max(0, input.advanceDeduction) +
            Math.max(0, input.shortageDeduction) +
            Math.max(0, input.otherDeductions),
    );
    const gross = round2(
        Math.max(0, input.baseGross) +
            totalAllowances +
            Math.max(0, input.otAmount) +
            Math.max(0, input.tipAmount),
    );
    const net = round2(Math.max(0, gross - deductions));

    return {
        totalAllowances,
        taxableIncome,
        incomeTax,
        employeePension,
        employerPension,
        deductions,
        gross,
        net,
    };
}
