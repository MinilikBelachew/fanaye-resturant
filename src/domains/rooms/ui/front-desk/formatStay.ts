import { type RoomStay } from "@/context/services/roomsApi";
import { formatEtb } from "@/lib/money";

export function fmtShortDate(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
    });
}

export function fmtShortTime(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function formatRateSummary(stay: RoomStay) {
    if (stay.stayMode === "DAY_USE") {
        const hrs = Math.max(1, stay.hours || 1);
        return stay.hourlyBilling
            ? `Day-Use · ${hrs}h × ${formatEtb(stay.ratePerNight)}/hr`
            : `Day-Use (${hrs}h) · ${formatEtb(stay.ratePerNight)}`;
    }
    return `${stay.nights}n × ${formatEtb(stay.ratePerNight)}`;
}
