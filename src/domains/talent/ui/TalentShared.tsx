"use client";

import type {
    TalentAvailability,
    TalentProfileStatus,
    TalentRequestStatus,
    TalentRoleCategory,
} from "@/context/services/talentApi";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

export const TALENT_ROLE_CATEGORIES: readonly TalentRoleCategory[] = [
    "CHEF",
    "WAITER",
    "BARISTA",
    "CASHIER",
    "BAKER",
    "STORE_MANAGER",
    "RECEPTIONIST",
    "DRIVER",
    "CLEANER",
    "OTHER",
];

export const TALENT_AVAILABILITIES: readonly TalentAvailability[] = [
    "IMMEDIATE",
    "FULL_TIME",
    "PART_TIME",
    "CONTRACT",
];

export const TALENT_PROFILE_STATUS_CLASSES: Record<
    TalentProfileStatus,
    string
> = {
    AVAILABLE:
        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    IN_PROCESS:
        "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    HIRED: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
    ARCHIVED: "bg-muted text-muted-foreground border-border",
};

export const TALENT_REQUEST_STATUS_CLASSES: Record<
    TalentRequestStatus,
    string
> = {
    CONTACTED:
        "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    INTERVIEWING:
        "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    HIRED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    CANCELLED:
        "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

export const ALLOWED_TALENT_REQUEST_TRANSITIONS: Record<
    TalentRequestStatus,
    TalentRequestStatus[]
> = {
    CONTACTED: ["INTERVIEWING", "HIRED", "CANCELLED"],
    INTERVIEWING: ["HIRED", "CANCELLED"],
    HIRED: [],
    CANCELLED: [],
};

export function TalentRequestStatusBadge({
    status,
}: {
    status: TalentRequestStatus;
}) {
    const t = useTranslations("talentExtra");
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TALENT_REQUEST_STATUS_CLASSES[status]}`}
        >
            {t(`requestStatus.${status}`)}
        </span>
    );
}

export function TalentProfileStatusBadge({
    status,
}: {
    status: TalentProfileStatus;
}) {
    const t = useTranslations("talentExtra");
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TALENT_PROFILE_STATUS_CLASSES[status]}`}
        >
            {t(`profileStatus.${status}`)}
        </span>
    );
}

export function TalentPagination({
    page,
    limit,
    total,
    totalPages,
    onPageChange,
}: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onPageChange: (nextPage: number) => void;
}) {
    const t = useTranslations("talentExtra");
    const start = total === 0 ? 0 : (page - 1) * limit + 1;
    const end = Math.min(total, page * limit);

    return (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
                {t("pagination.showing", { start, end, total })}
            </span>
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    {t("pagination.prev")}
                </button>
                <span className="px-2 text-xs text-muted-foreground">
                    {t("pagination.pageOf", { page, totalPages })}
                </span>
                <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {t("pagination.next")}
                    <ChevronRight className="h-3.5 w-3.5" />
                </button>
            </div>
        </div>
    );
}
