import { Clock, Moon, Sunrise, Sunset } from "lucide-react";
import { formatEthiopianLocalTime } from "@/lib/ethiopian-calendar";
import type {
    AdminStaffDayShift,
    AdminStaffMember,
} from "@/domains/identity/domain/staffApi";
import { format12HourTime } from "@/domains/identity/ui/staff-sheet/helpers/staffFormatting";

export const DAY_KEYS = [
    { key: "Mon", full: "Monday", short: "Mon" },
    { key: "Tue", full: "Tuesday", short: "Tue" },
    { key: "Wed", full: "Wednesday", short: "Wed" },
    { key: "Thu", full: "Thursday", short: "Thu" },
    { key: "Fri", full: "Friday", short: "Fri" },
    { key: "Sat", full: "Saturday", short: "Sat" },
    { key: "Sun", full: "Sunday", short: "Sun" },
] as const;

function isWorkingOnDay(
    workingDays: string[] | undefined,
    dayKey: string,
): boolean {
    if (!workingDays || workingDays.length === 0) return true;
    const target = dayKey.toLowerCase().slice(0, 3);
    return workingDays.some(d => d.toLowerCase().slice(0, 3) === target);
}

export function formatShiftLabelWithEth(
    s: {
        name: string;
        startLocalTime: string;
        endLocalTime: string;
    },
    isAmharic = true,
): string {
    const s12 = format12HourTime(s.startLocalTime);
    const e12 = format12HourTime(s.endLocalTime);
    const ethTimes = formatEthiopianLocalTime(s.startLocalTime);
    const ethTimee = formatEthiopianLocalTime(s.endLocalTime);
    const ethS = isAmharic ? ethTimes.formattedAm : ethTimes.formattedEn;
    const ethE = isAmharic ? ethTimee.formattedAm : ethTimee.formattedEn;
    return `${s.name} · ${s12}–${e12} (${ethS} – ${ethE})`;
}

export function dayShiftFor(
    member: AdminStaffMember,
    dayKey: string,
): AdminStaffDayShift | null {
    const target = dayKey.toLowerCase().slice(0, 3);
    const fromPlan = member.dayShifts?.find(
        row => row.dayCode.toLowerCase().slice(0, 3) === target,
    );
    if (fromPlan) return fromPlan;
    if (member.dayShifts && member.dayShifts.length > 0) return null;
    if (!isWorkingOnDay(member.workingDays, dayKey)) return null;
    const fallback = member.shiftCoverages[0];
    if (!fallback) return null;
    return {
        dayCode: dayKey.slice(0, 1).toUpperCase() + dayKey.slice(1, 3),
        shiftDefinitionId: fallback.shiftDefinitionId,
        shiftName: fallback.shiftName,
        startLocalTime: fallback.startLocalTime,
        endLocalTime: fallback.endLocalTime,
    };
}

export function getShiftTheme(shiftName: string) {
    const lower = shiftName.toLowerCase();
    if (lower.includes("morning")) {
        return {
            border: "border-sky-300/80 dark:border-sky-700/50",
            bg: "bg-sky-500/10 text-sky-900 dark:text-sky-200",
            badge: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
            icon: Sunrise,
            iconColor: "text-sky-600 dark:text-sky-400",
        };
    }
    if (lower.includes("afternoon")) {
        return {
            border: "border-indigo-300/80 dark:border-indigo-700/50",
            bg: "bg-indigo-500/10 text-indigo-900 dark:text-indigo-200",
            badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
            icon: Sunset,
            iconColor: "text-indigo-600 dark:text-indigo-400",
        };
    }
    if (lower.includes("night") || lower.includes("late")) {
        return {
            border: "border-indigo-300/80 dark:border-indigo-700/50",
            bg: "bg-indigo-500/10 text-indigo-900 dark:text-indigo-200",
            badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
            icon: Moon,
            iconColor: "text-indigo-600 dark:text-indigo-400",
        };
    }
    return {
        border: "border-blue-300/80 dark:border-blue-700/50",
        bg: "bg-blue-500/10 text-blue-900 dark:text-blue-200",
        badge: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
        icon: Clock,
        iconColor: "text-blue-600 dark:text-blue-400",
    };
}

const AVATAR_PALETTES = [
    "bg-emerald-600 text-white",
    "bg-blue-600 text-white",
    "bg-indigo-600 text-white",
    "bg-violet-600 text-white",
    "bg-teal-600 text-white",
    "bg-rose-600 text-white",
    "bg-cyan-700 text-white",
    "bg-amber-600 text-white",
    "bg-sky-600 text-white",
];

export function getAvatarColor(name: string): string {
    if (!name) return AVATAR_PALETTES[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % AVATAR_PALETTES.length;
    return AVATAR_PALETTES[index];
}

export function countWorkingDays(
    member: AdminStaffMember,
    weekDays: Array<{ key: string }>,
): number {
    return weekDays.filter(day => {
        if (member.dayShifts && member.dayShifts.length > 0) {
            return member.dayShifts.some(
                row =>
                    row.dayCode.toLowerCase().slice(0, 3) ===
                    day.key.toLowerCase().slice(0, 3),
            );
        }
        return isWorkingOnDay(member.workingDays, day.key);
    }).length;
}

export function shiftCoverageForDay(member: AdminStaffMember, dayKey: string) {
    const dayPlan = dayShiftFor(member, dayKey);
    if (!dayPlan) return null;
    return (
        member.shiftCoverages.find(
            c =>
                c.shiftDefinitionId === dayPlan.shiftDefinitionId &&
                (c.dayCode === dayKey || !c.dayCode),
        ) ?? {
            shiftDefinitionId: dayPlan.shiftDefinitionId,
            shiftName: dayPlan.shiftName,
            startLocalTime: dayPlan.startLocalTime,
            endLocalTime: dayPlan.endLocalTime,
            tables: [] as Array<{ tableId: string }>,
        }
    );
}
