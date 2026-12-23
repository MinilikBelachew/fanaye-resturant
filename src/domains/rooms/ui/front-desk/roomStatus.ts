import { type HotelRoom } from "@/context/services/roomsApi";

export type RoomBoardFilter =
    | "all"
    | "available"
    | "occupied"
    | "cleaning"
    | "reserved"
    | "ooo";

export function roomBoardStatus(room: HotelRoom): {
    key: RoomBoardFilter;
    label: string;
    tone: string;
} {
    if (room.status === "OOO") {
        return {
            key: "ooo",
            label: "Out of order",
            tone: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        };
    }
    if (room.status === "CLEANING") {
        return {
            key: "cleaning",
            label: "Cleaning",
            tone: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
        };
    }
    if (room.status === "OCCUPIED" || room.stayId) {
        return {
            key: "occupied",
            label: "In house",
            tone: "bg-brand-soft text-brand",
        };
    }
    if (room.nextReservation) {
        return {
            key: "reserved",
            label: "Reserved",
            tone: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
        };
    }
    return {
        key: "available",
        label: "Available",
        tone: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
    };
}
