export const HELP_VIDEO_CATEGORIES = [
    "OVERVIEW_REPORTS",
    "WAITER_FLOOR",
    "CASHIER_CUSTODY",
    "KITCHEN_BAR",
    "MENU_PRICING",
    "HR_SHIFTS",
    "INVENTORY_FLEET",
    "SETTINGS_WEB",
] as const;

export type HelpVideoCategory = (typeof HELP_VIDEO_CATEGORIES)[number];

export interface HelpRoleOption {
    code: string;
    labelEn: string;
    labelAm: string;
}

export const HELP_ROLE_OPTIONS: HelpRoleOption[] = [
    { code: "ALL", labelEn: "All Staff", labelAm: "ሁሉም ሠራተኞች" },
    { code: "OWNER_ADMIN", labelEn: "Owner", labelAm: "ባለቤት" },
    { code: "MANAGER", labelEn: "Manager", labelAm: "ማኔጀር" },
    { code: "FNB_MANAGER", labelEn: "F&B Manager", labelAm: "የምግብና መጠጥ ኃላፊ" },
    { code: "SUPERVISOR", labelEn: "Supervisor", labelAm: "ተቆጣጣሪ" },
    { code: "WAITER", labelEn: "Waiter", labelAm: "አስተናጋጅ" },
    { code: "CASHIER", labelEn: "Cashier", labelAm: "ካሸር" },
    { code: "CHEF", labelEn: "Chef", labelAm: "ሼፍ" },
    { code: "BUTCHER", labelEn: "Butcher", labelAm: "ሥጋ ቤት" },
    {
        code: "STATION_OPERATOR",
        labelEn: "Kitchen / Bar KDS",
        labelAm: "ወጥ ቤት / ባር",
    },
    { code: "STORE_MANAGER", labelEn: "Store Manager", labelAm: "የክምችት ኃላፊ" },
    { code: "PURCHASER", labelEn: "Purchaser", labelAm: "ገዢ" },
    { code: "RECEPTIONIST", labelEn: "Receptionist", labelAm: "ሪሴፕሽኒስት" },
    { code: "DISPATCHER", labelEn: "Dispatcher", labelAm: "ዲስፓቸር" },
    { code: "DRIVER", labelEn: "Driver", labelAm: "ሹፌር" },
];

export const HELP_ROLE_PRESETS: Array<{
    id: string;
    labelEn: string;
    labelAm: string;
    roles: string[];
}> = [
    {
        id: "owner_manager",
        labelEn: "Owner & Manager",
        labelAm: "ባለቤት እና ማኔጀር",
        roles: ["OWNER_ADMIN", "MANAGER"],
    },
    {
        id: "all_staff",
        labelEn: "All Staff",
        labelAm: "ሁሉም ሠራተኞች",
        roles: ["ALL"],
    },
    {
        id: "waiter_floor",
        labelEn: "Waiter & Floor",
        labelAm: "አስተናጋጅ እና አዳራሽ",
        roles: ["OWNER_ADMIN", "MANAGER", "SUPERVISOR", "WAITER"],
    },
    {
        id: "cashier",
        labelEn: "Cashier",
        labelAm: "ካሸር",
        roles: ["OWNER_ADMIN", "MANAGER", "CASHIER"],
    },
    {
        id: "kitchen_bar",
        labelEn: "Kitchen & Bar",
        labelAm: "ወጥ ቤት እና ባር",
        roles: [
            "OWNER_ADMIN",
            "MANAGER",
            "FNB_MANAGER",
            "STATION_OPERATOR",
            "CHEF",
        ],
    },
];

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function extractClientYoutubeVideoId(input: string): string | null {
    const raw = String(input || "").trim();
    if (!raw) return null;
    if (YOUTUBE_ID_RE.test(raw)) return raw;

    try {
        const parsed = new URL(
            raw.startsWith("http://") || raw.startsWith("https://")
                ? raw
                : `https://${raw}`,
        );
        const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
        if (host === "youtu.be") {
            const c = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
            if (YOUTUBE_ID_RE.test(c)) return c;
        }
        if (
            host === "youtube.com" ||
            host === "m.youtube.com" ||
            host === "youtube-nocookie.com"
        ) {
            const v = parsed.searchParams.get("v")?.trim() ?? "";
            if (YOUTUBE_ID_RE.test(v)) return v;
            const segs = parsed.pathname.split("/").filter(Boolean);
            const idx = segs.findIndex(s =>
                ["embed", "shorts", "live", "v"].includes(s),
            );
            if (
                idx !== -1 &&
                segs[idx + 1] &&
                YOUTUBE_ID_RE.test(segs[idx + 1])
            ) {
                return segs[idx + 1];
            }
        }
    } catch {
        // Ignore parse failures
    }

    const fallback = raw.match(
        /(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/,
    );
    return fallback && YOUTUBE_ID_RE.test(fallback[1]) ? fallback[1] : null;
}

export function youtubeEmbedUrl(videoId: string): string {
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}

export function youtubeThumbnailUrl(videoId: string): string {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function roleLabelForCode(code: string, isAmharic: boolean): string {
    const found = HELP_ROLE_OPTIONS.find(r => r.code === code);
    if (!found) return code;
    return isAmharic ? found.labelAm : found.labelEn;
}
