"use client";

import {
    createContext,
    type ReactNode,
    useContext,
    useEffect,
    useState,
} from "react";
import { Users } from "lucide-react";
import { useLocale } from "next-intl";
import type { FloorKioskTable } from "@/context/services/floorKioskApi";
import {
    formatCalendarDateTime,
    useCalendarMode,
} from "@/hooks/useCalendarMode";
import { getSharedAudioContext } from "@/lib/kitchenSound";
import { cn } from "@/lib/utils";

export const KIOSK_TOKEN_KEY = "restorch_floor_kiosk_token";
export const KIOSK_TENANT_KEY = "restorch_floor_kiosk_tenant_id";
export const KIOSK_BRANCH_NAME_KEY = "restorch_floor_kiosk_branch_name";
export const KIOSK_PAIRED_KEY = "restorch_floor_kiosk_paired";

export type FloorKioskFilter = "ALL" | "READY" | "OVERDUE" | "AVAILABLE";

export type EnrichedKioskTable = FloorKioskTable & {
    hasReady: boolean;
    isOverdue: boolean;
    readySince: number | null;
};

export interface WaiterKioskGroup {
    key: string;
    name: string;
    isUnassigned: boolean;
    tables: EnrichedKioskTable[];
    occupiedCount: number;
    readyTablesCount: number;
    readyItemsCount: number;
    overdueCount: number;
    billRequestedCount: number;
    oldestReadyMs: number | null;
}

export function playReadyChime() {
    if (typeof window === "undefined") return;
    try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        [587.33, 880].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + i * 0.14);
            gain.gain.setValueAtTime(0.14, now + i * 0.14);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                now + i * 0.14 + 0.35,
            );
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.onended = () => {
                osc.disconnect();
                gain.disconnect();
            };
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.36);
        });
    } catch {
        // Ignore audio autoplay restrictions
    }
}

export function formatElapsed(ms: number) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

const WAITER_AVATAR_PATHS = [
    "/avatars/waiter-1.jpg",
    "/avatars/waiter-2.jpg",
    "/avatars/waiter-3.jpg",
    "/avatars/waiter-4.jpg",
];

function getWaiterAvatarSrc(name: string) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return WAITER_AVATAR_PATHS[Math.abs(hash) % WAITER_AVATAR_PATHS.length];
}

export function WaiterAvatar({
    name,
    avatarIndex,
    isUnassigned,
    alertCount,
    hasOverdue,
    hasReady,
    hasBill,
    size = "lg",
    className,
}: {
    name: string;
    avatarIndex?: number;
    isUnassigned?: boolean;
    alertCount?: number;
    hasOverdue?: boolean;
    hasReady?: boolean;
    hasBill?: boolean;
    size?: "sm" | "md" | "lg";
    className?: string;
}) {
    const avatarSrc =
        avatarIndex !== undefined
            ? WAITER_AVATAR_PATHS[avatarIndex % WAITER_AVATAR_PATHS.length]
            : getWaiterAvatarSrc(name);
    const dims =
        size === "lg" ? "size-24" : size === "md" ? "size-12" : "size-8";
    const ringClass = hasOverdue
        ? "p-[2px] bg-gradient-to-tr from-rose-600 via-red-500 to-amber-400 animate-pulse"
        : hasReady
          ? "p-[2px] bg-gradient-to-tr from-emerald-500 via-teal-400 to-sky-400"
          : hasBill
            ? "p-[2px] bg-gradient-to-tr from-amber-500 via-yellow-400 to-orange-400"
            : "p-[2px] bg-gradient-to-tr from-pink-400/70 via-sky-400/70 to-emerald-400/70";

    return (
        <div className={cn("relative inline-flex shrink-0", className)}>
            <div className={`${dims} ${ringClass} rounded-full shadow-md`}>
                <div className="flex size-full items-center justify-center overflow-hidden rounded-full border-2 border-card bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800">
                    {isUnassigned ? (
                        <Users
                            className={
                                size === "lg"
                                    ? "size-8 text-slate-600 dark:text-slate-200"
                                    : size === "md"
                                      ? "size-5 text-slate-600 dark:text-slate-200"
                                      : "size-3.5 text-slate-600 dark:text-slate-200"
                            }
                        />
                    ) : (
                        <img
                            src={avatarSrc}
                            alt={name}
                            className="size-full object-cover"
                        />
                    )}
                </div>
            </div>
            {alertCount && alertCount > 0 ? (
                <span
                    className={`absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full border-2 border-card px-1 font-mono font-extrabold text-white shadow-md ${
                        size === "lg"
                            ? "h-6 min-w-6 text-[11px]"
                            : size === "md"
                              ? "h-4 min-w-4 text-[9px]"
                              : "h-3.5 min-w-3.5 text-[8px]"
                    } ${
                        hasOverdue
                            ? "animate-bounce bg-rose-600"
                            : hasReady
                              ? "bg-emerald-600"
                              : "bg-amber-500"
                    }`}
                >
                    {alertCount}
                </span>
            ) : null}
        </div>
    );
}

const ClockContext = createContext(0);

// Only time labels subscribe. The board and its dialogs keep stable children.
export function KioskClock({ children }: { children: ReactNode }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        let timer: number | undefined;
        function sync() {
            window.clearInterval(timer);
            if (document.hidden) return;
            setNow(Date.now());
            timer = window.setInterval(() => setNow(Date.now()), 1000);
        }
        sync();
        document.addEventListener("visibilitychange", sync);
        return () => {
            document.removeEventListener("visibilitychange", sync);
            window.clearInterval(timer);
        };
    }, []);
    return (
        <ClockContext.Provider value={now}>{children}</ClockContext.Provider>
    );
}

export function CalendarClock() {
    const now = useContext(ClockContext);
    const locale = useLocale();
    const { calendarMode } = useCalendarMode();
    return formatCalendarDateTime(new Date(now), locale, calendarMode, true);
}

export function ReadyTimer({ since }: { since: number | null }) {
    const now = useContext(ClockContext);
    return formatElapsed(since === null ? 0 : now - since);
}
