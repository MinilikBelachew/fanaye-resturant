import { formatEthiopianShiftRange } from "@/domains/identity/domain/shift";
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
