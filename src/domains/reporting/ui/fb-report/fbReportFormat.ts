export type FbSubTab =
    | "overview"
    | "sold-items"
    | "daily-volume"
    | "hourly"
    | "variance"
    | "order-audit";

export const FB_REPORT_PAGE_SIZE = 10;

export function downloadCsv(
    filename: string,
    headers: string[],
    rows: Array<Array<string | number>>,
) {
    const escape = (val: string | number) => {
        const s = String(val ?? "");
        return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    const csv = [
        headers.map(escape).join(","),
        ...rows.map(r => r.map(escape).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

/** Format ISO string to readable date & time */
export function formatFbDateTime(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}
