import type { useTranslations } from "next-intl";

export type DailyCloseTranslator = ReturnType<
    typeof useTranslations<"managerDailyClose">
>;

type ForceActionErrorData = {
    code?: string;
    errors?: {
        session?: string;
        openTicketCount?: number;
    };
};

export type ForceErrorInfo = {
    code: "BLOCKED" | "UNPAID" | "GENERIC";
    openTicketCount?: number;
};

export type BulkConfirmState = {
    kind: "tables" | "kitchen";
    count: number;
};

export type ForceErrorModalState = {
    title: string;
    body: string;
    hint: string;
};

export function parseForceActionError(err: unknown): ForceErrorInfo {
    if (!err || typeof err !== "object" || !("data" in err)) {
        return { code: "GENERIC" };
    }
    const data = (err as { data?: ForceActionErrorData }).data;
    if (!data) return { code: "GENERIC" };
    if (data.code === "TABLE_FORCE_CLOSE_BLOCKED") {
        return {
            code: "BLOCKED",
            openTicketCount:
                typeof data.errors?.openTicketCount === "number"
                    ? data.errors.openTicketCount
                    : undefined,
        };
    }
    if (
        data.code === "TABLE_FORCE_CLOSE_UNPAID" ||
        data.code === "ROOM_FORCE_CLOSE_UNPAID"
    ) {
        return { code: "UNPAID" };
    }
    return { code: "GENERIC" };
}

export function localYmd(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function shiftYmd(ymd: string, days: number) {
    const date = new Date(`${ymd}T12:00:00`);
    date.setDate(date.getDate() + days);
    return localYmd(date);
}

export function closeStatusLabel(status: string, t: DailyCloseTranslator) {
    if (status === "NONE") return t("statusNotDrafted");
    if (status === "LOCKED") return t("statusLocked");
    if (status === "APPROVED") return t("statusApproved");
    if (status === "READY_FOR_REVIEW") return t("statusReadyForReview");
    if (status === "DRAFT") return t("statusDraft");
    return status;
}

export function blockerTitle(code: string, t: DailyCloseTranslator) {
    const key = `blocker.${code}` as const;
    return t.has(key) ? t(key) : code.replaceAll("_", " ").toLowerCase();
}

/** Pull a short seat / item label from blocker message for denser lists. */
export function blockerPrimary(message: string): {
    title: string;
    detail: string;
} {
    const tableOpen = /^(Table\s+\d+|Room\s+\S+)\s+is still\s+(.+)$/i.exec(
        message,
    );
    if (tableOpen) {
        return { title: tableOpen[1], detail: tableOpen[2] };
    }
    const ticket =
        /^(\d+x\s+.+?)\s+on\s+(Table\s+\d+|Room\s+\S+|Unknown seat)\s+is still\s+(.+)$/i.exec(
            message,
        );
    if (ticket) {
        return {
            title: ticket[2],
            detail: `${ticket[1]} · ${ticket[3]}`,
        };
    }
    return { title: message, detail: "" };
}
