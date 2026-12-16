import { nationalEthiopianDigits } from "@/lib/validators/provisionTenant";
import { formatEthiopianShiftRange } from "@/domains/identity/domain/shift";

export function validateStrongPassword(pass: string): string | null {
    if (pass.length < 8) return "Password must be at least 8 characters long.";
    if (!/[A-Z]/.test(pass))
        return "Must include at least one uppercase letter (A-Z).";
    if (!/[a-z]/.test(pass))
        return "Must include at least one lowercase letter (a-z).";
    if (!/[0-9]/.test(pass)) return "Must include at least one number (0-9).";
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

export const WEEKDAYS = [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun",
] as const;

/** Desktop/browser local weekday — also what offline uses (device clock). */
export function localWeekdayCode(now = new Date()): (typeof WEEKDAYS)[number] {
    const map = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
    return map[now.getDay()];
}

export const DAY_LABEL_KEYS: Record<
    (typeof WEEKDAYS)[number],
    "dayMon" | "dayTue" | "dayWed" | "dayThu" | "dayFri" | "daySat" | "daySun"
> = {
    Mon: "dayMon",
    Tue: "dayTue",
    Wed: "dayWed",
    Thu: "dayThu",
    Fri: "dayFri",
    Sat: "daySat",
    Sun: "daySun",
};

export function format12HourTime(time24: string): string {
    const [hStr, mStr] = time24.split(":");
    const h = parseInt(hStr, 10) || 0;
    const m = parseInt(mStr, 10) || 0;
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const mm = m < 10 ? `0${m}` : `${m}`;
    return `${h12}:${mm} ${period}`;
}

export function formatShiftOptionLabel(
    shift: {
        name: string;
        startLocalTime: string;
        endLocalTime: string;
    },
    isAmharic = false,
): string {
    const start12 = format12HourTime(shift.startLocalTime);
    const end12 = format12HourTime(shift.endLocalTime);
    const ethRange = formatEthiopianShiftRange(
        shift.startLocalTime,
        shift.endLocalTime,
        isAmharic,
    );
    return (
        shift.name +
        " · " +
        start12 +
        "–" +
        end12 +
        " (" +
        (isAmharic ? ethRange : "Eth: " + ethRange) +
        ")"
    );
}
