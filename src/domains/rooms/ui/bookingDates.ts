export function todayYmd(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

export function bumpYmd(ymd: string, days: number) {
    const d = new Date(`${ymd}T00:00:00`);
    if (Number.isNaN(d.getTime())) return todayYmd(days > 0 ? days : 1);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
}

export function calcNights(fromYmd: string, toYmd: string) {
    if (!fromYmd || !toYmd) return 1;
    const a = new Date(`${fromYmd}T00:00:00`).getTime();
    const b = new Date(`${toYmd}T00:00:00`).getTime();
    if (isNaN(a) || isNaN(b) || b <= a) return 1;
    return Math.max(1, Math.round((b - a) / (24 * 60 * 60 * 1000)));
}

export function currentHm() {
    const d = new Date();
    const h = String(d.getHours()).padStart(2, "0");
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
}

export function addHoursHmClamped(hm: string, addHours: number) {
    const [hh, mm] = hm.split(":").map(Number);
    const totalMins =
        (Number.isFinite(hh) ? hh : 12) * 60 +
        (Number.isFinite(mm) ? mm : 0) +
        addHours * 60;
    const clamped = Math.min(23 * 60 + 59, Math.max(0, totalMins));
    const outH = String(Math.floor(clamped / 60)).padStart(2, "0");
    const outM = String(clamped % 60).padStart(2, "0");
    return `${outH}:${outM}`;
}

export function calcHoursFromHm(startHm: string, endHm: string) {
    if (!startHm || !endHm) return 1;
    const a = new Date(`2000-01-01T${startHm}:00`).getTime();
    const b = new Date(`2000-01-01T${endHm}:00`).getTime();
    if (isNaN(a) || isNaN(b) || b <= a) return 1;
    return Math.max(1, Math.ceil((b - a) / (60 * 60 * 1000)));
}
