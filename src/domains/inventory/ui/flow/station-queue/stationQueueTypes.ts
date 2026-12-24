export type DirectLine = {
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
};

export type StationView = "requests" | "issues" | "rejected";

export function makeDirectLine(): DirectLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: "",
        quantity: "",
        unit: "",
    };
}

export function readStationView(): StationView {
    if (typeof window === "undefined") return "requests";
    const raw = new URLSearchParams(window.location.search).get("stationView");
    if (raw === "issues" || raw === "rejected" || raw === "requests") {
        return raw;
    }
    return "requests";
}

export function formatQueueDate(iso?: string | null) {
    if (!iso) return "—";
    return new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
