import { type RoomStay } from "@/context/services/roomsApi";
import { formatEtb } from "@/lib/money";
import { type TRooms } from "../RoomPaymentFields";

export function fmtDate(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function fmtDateTime(iso: string | null | undefined) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function toYmd(iso: string | null | undefined) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

export function toHm(iso: string | null | undefined) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const h = String(d.getHours()).padStart(2, "0");
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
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

export function addHoursToHm(hm: string, addHours: number) {
    const [hh, mm] = hm.split(":").map(Number);
    const total =
        (Number.isFinite(hh) ? hh : 12) * 60 +
        (Number.isFinite(mm) ? mm : 0) +
        addHours * 60;
    const clamped = Math.min(23 * 60 + 59, Math.max(0, total));
    return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
}

export function formatStayUnitLine(stay: RoomStay, t: TRooms) {
    if (stay.stayMode === "DAY_USE") {
        const hrs = Math.max(1, stay.hours || 1);
        return stay.hourlyBilling
            ? t("duration.dayUseHourlyLine", {
                  hours: hrs,
                  rate: formatEtb(stay.ratePerNight),
              })
            : t("duration.dayUseFlatLine", {
                  hours: hrs,
                  rate: formatEtb(stay.ratePerNight),
              });
    }
    return t("duration.overnightLine", {
        nights: stay.nights,
        rate: formatEtb(stay.ratePerNight),
    });
}

export function formatStayDurationShort(stay: RoomStay, t: TRooms) {
    if (stay.stayMode === "DAY_USE") {
        return t("duration.dayUseShort", {
            hours: Math.max(1, stay.hours || 1),
        });
    }
    return t("duration.nightsCount", { count: stay.nights });
}

export function escapeHtml(raw: string) {
    return String(raw)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
