export type CustomerTabTone = {
    idle: string;
    selected: string;
    badge: string;
    page: string;
    tickets: string;
    wash: string;
    card: string;
    glow: string;
    dot: string;
};

/** Ten distinct customer colors. Customer 11 reuses Customer 1, and so on. */
export const CUSTOMER_TAB_TONES: CustomerTabTone[] = [
    {
        idle: "border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-200 dark:hover:bg-sky-500/20",
        selected:
            "border-sky-600 bg-sky-600 text-white shadow-2xs dark:border-sky-400 dark:bg-sky-500",
        badge: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-200",
        page: "border-sky-300 dark:border-sky-500/40",
        tickets:
            "border-sky-200 bg-gradient-to-b from-sky-50 via-sky-50/40 to-transparent dark:border-sky-500/30 dark:from-sky-500/15 dark:via-sky-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-sky-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-sky-500/10",
        card: "bg-gradient-to-b from-sky-50 via-sky-50/40 to-transparent dark:from-sky-500/15 dark:via-sky-500/5 dark:to-transparent",
        glow: "bg-sky-200/70 dark:bg-sky-500/20",
        dot: "bg-sky-500",
    },
    {
        idle: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20",
        selected:
            "border-emerald-600 bg-emerald-600 text-white shadow-2xs dark:border-emerald-400 dark:bg-emerald-500",
        badge: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200",
        page: "border-emerald-300 dark:border-emerald-500/40",
        tickets:
            "border-emerald-200 bg-gradient-to-b from-emerald-50 via-emerald-50/40 to-transparent dark:border-emerald-500/30 dark:from-emerald-500/15 dark:via-emerald-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-emerald-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-emerald-500/10",
        card: "bg-gradient-to-b from-emerald-50 via-emerald-50/40 to-transparent dark:from-emerald-500/15 dark:via-emerald-500/5 dark:to-transparent",
        glow: "bg-emerald-200/70 dark:bg-emerald-500/20",
        dot: "bg-emerald-500",
    },
    {
        idle: "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20",
        selected:
            "border-amber-500 bg-amber-500 text-white shadow-2xs dark:border-amber-400 dark:bg-amber-500",
        badge: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200",
        page: "border-amber-300 dark:border-amber-500/40",
        tickets:
            "border-amber-200 bg-gradient-to-b from-amber-50 via-amber-50/40 to-transparent dark:border-amber-500/30 dark:from-amber-500/15 dark:via-amber-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-amber-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-amber-500/10",
        card: "bg-gradient-to-b from-amber-50 via-amber-50/40 to-transparent dark:from-amber-500/15 dark:via-amber-500/5 dark:to-transparent",
        glow: "bg-amber-200/70 dark:bg-amber-500/20",
        dot: "bg-amber-500",
    },
    {
        idle: "border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/10 dark:text-violet-200 dark:hover:bg-violet-500/20",
        selected:
            "border-violet-600 bg-violet-600 text-white shadow-2xs dark:border-violet-400 dark:bg-violet-500",
        badge: "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-200",
        page: "border-violet-300 dark:border-violet-500/40",
        tickets:
            "border-violet-200 bg-gradient-to-b from-violet-50 via-violet-50/40 to-transparent dark:border-violet-500/30 dark:from-violet-500/15 dark:via-violet-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-violet-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-violet-500/10",
        card: "bg-gradient-to-b from-violet-50 via-violet-50/40 to-transparent dark:from-violet-500/15 dark:via-violet-500/5 dark:to-transparent",
        glow: "bg-violet-200/70 dark:bg-violet-500/20",
        dot: "bg-violet-500",
    },
    {
        idle: "border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20",
        selected:
            "border-rose-600 bg-rose-600 text-white shadow-2xs dark:border-rose-400 dark:bg-rose-500",
        badge: "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200",
        page: "border-rose-300 dark:border-rose-500/40",
        tickets:
            "border-rose-200 bg-gradient-to-b from-rose-50 via-rose-50/40 to-transparent dark:border-rose-500/30 dark:from-rose-500/15 dark:via-rose-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-rose-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-rose-500/10",
        card: "bg-gradient-to-b from-rose-50 via-rose-50/40 to-transparent dark:from-rose-500/15 dark:via-rose-500/5 dark:to-transparent",
        glow: "bg-rose-200/70 dark:bg-rose-500/20",
        dot: "bg-rose-500",
    },
    {
        idle: "border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-500/10 dark:text-cyan-200 dark:hover:bg-cyan-500/20",
        selected:
            "border-cyan-600 bg-cyan-600 text-white shadow-2xs dark:border-cyan-400 dark:bg-cyan-500",
        badge: "border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-200",
        page: "border-cyan-300 dark:border-cyan-500/40",
        tickets:
            "border-cyan-200 bg-gradient-to-b from-cyan-50 via-cyan-50/40 to-transparent dark:border-cyan-500/30 dark:from-cyan-500/15 dark:via-cyan-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-cyan-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-cyan-500/10",
        card: "bg-gradient-to-b from-cyan-50 via-cyan-50/40 to-transparent dark:from-cyan-500/15 dark:via-cyan-500/5 dark:to-transparent",
        glow: "bg-cyan-200/70 dark:bg-cyan-500/20",
        dot: "bg-cyan-500",
    },
    {
        idle: "border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-200 dark:hover:bg-orange-500/20",
        selected:
            "border-orange-600 bg-orange-600 text-white shadow-2xs dark:border-orange-400 dark:bg-orange-500",
        badge: "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-200",
        page: "border-orange-300 dark:border-orange-500/40",
        tickets:
            "border-orange-200 bg-gradient-to-b from-orange-50 via-orange-50/40 to-transparent dark:border-orange-500/30 dark:from-orange-500/15 dark:via-orange-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-orange-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-orange-500/10",
        card: "bg-gradient-to-b from-orange-50 via-orange-50/40 to-transparent dark:from-orange-500/15 dark:via-orange-500/5 dark:to-transparent",
        glow: "bg-orange-200/70 dark:bg-orange-500/20",
        dot: "bg-orange-500",
    },
    {
        idle: "border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/10 dark:text-indigo-200 dark:hover:bg-indigo-500/20",
        selected:
            "border-indigo-600 bg-indigo-600 text-white shadow-2xs dark:border-indigo-400 dark:bg-indigo-500",
        badge: "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200",
        page: "border-indigo-300 dark:border-indigo-500/40",
        tickets:
            "border-indigo-200 bg-gradient-to-b from-indigo-50 via-indigo-50/40 to-transparent dark:border-indigo-500/30 dark:from-indigo-500/15 dark:via-indigo-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-indigo-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-indigo-500/10",
        card: "bg-gradient-to-b from-indigo-50 via-indigo-50/40 to-transparent dark:from-indigo-500/15 dark:via-indigo-500/5 dark:to-transparent",
        glow: "bg-indigo-200/70 dark:bg-indigo-500/20",
        dot: "bg-indigo-500",
    },
    {
        idle: "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/10 dark:text-teal-200 dark:hover:bg-teal-500/20",
        selected:
            "border-teal-600 bg-teal-600 text-white shadow-2xs dark:border-teal-400 dark:bg-teal-500",
        badge: "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200",
        page: "border-teal-300 dark:border-teal-500/40",
        tickets:
            "border-teal-200 bg-gradient-to-b from-teal-50 via-teal-50/40 to-transparent dark:border-teal-500/30 dark:from-teal-500/15 dark:via-teal-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-teal-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-teal-500/10",
        card: "bg-gradient-to-b from-teal-50 via-teal-50/40 to-transparent dark:from-teal-500/15 dark:via-teal-500/5 dark:to-transparent",
        glow: "bg-teal-200/70 dark:bg-teal-500/20",
        dot: "bg-teal-500",
    },
    {
        idle: "border-fuchsia-300 bg-fuchsia-50 text-fuchsia-800 hover:bg-fuchsia-100 dark:border-fuchsia-500/40 dark:bg-fuchsia-500/10 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/20",
        selected:
            "border-fuchsia-600 bg-fuchsia-600 text-white shadow-2xs dark:border-fuchsia-400 dark:bg-fuchsia-500",
        badge: "border-fuchsia-300 bg-fuchsia-50 text-fuchsia-800 dark:border-fuchsia-500/40 dark:bg-fuchsia-500/15 dark:text-fuchsia-200",
        page: "border-fuchsia-300 dark:border-fuchsia-500/40",
        tickets:
            "border-fuchsia-200 bg-gradient-to-b from-fuchsia-50 via-fuchsia-50/40 to-transparent dark:border-fuchsia-500/30 dark:from-fuchsia-500/15 dark:via-fuchsia-500/5 dark:to-transparent",
        wash: "rounded-[20px] bg-fuchsia-50/90 p-2 sm:rounded-[28px] sm:p-3 dark:bg-fuchsia-500/10",
        card: "bg-gradient-to-b from-fuchsia-50 via-fuchsia-50/40 to-transparent dark:from-fuchsia-500/15 dark:via-fuchsia-500/5 dark:to-transparent",
        glow: "bg-fuchsia-200/70 dark:bg-fuchsia-500/20",
        dot: "bg-fuchsia-500",
    },
];

export function customerTabNumber(
    name: string | null | undefined,
    fallbackIndex: number,
): number {
    const match = /^customer\s+(\d+)$/i.exec((name ?? "").trim());
    const parsed = match ? Number.parseInt(match[1], 10) : fallbackIndex + 1;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallbackIndex + 1;
}

export function customerTabTone(
    name: string | null | undefined,
    fallbackIndex: number,
): CustomerTabTone {
    const number = customerTabNumber(name, fallbackIndex);
    return CUSTOMER_TAB_TONES[(number - 1) % CUSTOMER_TAB_TONES.length];
}
