"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    CheckCheck,
    Globe,
    Inbox,
    MailOpen,
    MessageSquareQuote,
    RefreshCw,
    Star,
    ThumbsDown,
} from "lucide-react";
import KpiCard from "@/components/custom/organisms/KpiCard";
import { Button } from "@/components/ui/button";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { cn } from "@/lib/utils";
import {
    FeedbackListQuery,
    FeedbackSource,
    FeedbackStatus,
    useGetAdminFeedbackQuery,
    useSetFeedbackWebsiteApprovalMutation,
    useUpdateFeedbackStatusMutation,
} from "@/context/services/feedbackApi";

const STATUS_STYLES: Record<FeedbackStatus, string> = {
    NEW: "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
    READ: "bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300",
    RESOLVED:
        "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
};

function StarRow({
    rating,
    size = "size-3.5",
}: {
    rating: number;
    size?: string;
}) {
    return (
        <span className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
                <Star
                    key={star}
                    className={cn(
                        size,
                        star <= rating
                            ? "fill-amber-500 text-amber-500"
                            : "text-slate-300 dark:text-slate-600",
                    )}
                />
            ))}
        </span>
    );
}

function formatDateTime(iso: string): string {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function FeedbackBoard() {
    const t = useTranslations("feedback");
    const [statusFilter, setStatusFilter] = useState<FeedbackStatus | "ALL">(
        "ALL",
    );
    const [sourceFilter, setSourceFilter] = useState<FeedbackSource | "ALL">(
        "ALL",
    );
    const [ratingFilter, setRatingFilter] = useState<number | "ALL">("ALL");
    const [page, setPage] = useState(1);

    const query: FeedbackListQuery = useMemo(
        () => ({
            status: statusFilter,
            source: sourceFilter,
            rating: ratingFilter === "ALL" ? undefined : ratingFilter,
            page,
            limit: 20,
        }),
        [statusFilter, sourceFilter, ratingFilter, page],
    );

    const { data, isLoading, isFetching, refetch } =
        useGetAdminFeedbackQuery(query);
    const [updateStatus, { isLoading: isUpdating }] =
        useUpdateFeedbackStatusMutation();
    const [setWebsiteApproval, { isLoading: isApprovingSite }] =
        useSetFeedbackWebsiteApprovalMutation();

    const summary = data?.summary;
    const items = data?.data ?? [];
    const meta = data?.meta;
    const maxBucket = summary
        ? Math.max(1, ...Object.values(summary.distribution))
        : 1;

    async function changeStatus(id: string, status: FeedbackStatus) {
        try {
            await updateStatus({ id, status }).unwrap();
        } catch {
            // surfaced by RTK cache; no-op here
        }
    }

    async function toggleWebsiteApproval(id: string, approved: boolean) {
        try {
            await setWebsiteApproval({ id, approved }).unwrap();
        } catch {
            // non-owner or network error
        }
    }

    return (
        <div className="space-y-3 sm:space-y-5">
            {/* KPI row */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                <KpiCard
                    compact
                    label={t("avgRating")}
                    value={
                        summary
                            ? `${summary.averageRating.toFixed(1)} / 5`
                            : "—"
                    }
                    hint={
                        summary
                            ? t(
                                  summary.total === 1
                                      ? "totalReviewsOne"
                                      : "totalReviewsOther",
                                  { count: summary.total },
                              )
                            : undefined
                    }
                    tone="amber"
                    accent
                />
                <KpiCard
                    compact
                    label={t("newUnread")}
                    value={String(summary?.newCount ?? 0)}
                    hint={t("waitingFollowup")}
                    icon={<Inbox className="size-3.5" />}
                />
                <KpiCard
                    compact
                    label={t("lowRatings")}
                    value={String(summary?.lowRatingCount ?? 0)}
                    hint={t("needsAttention")}
                    icon={<ThumbsDown className="size-3.5" />}
                />
                <KpiCard
                    compact
                    label={t("last30Days")}
                    value={String(summary?.last30DaysCount ?? 0)}
                    hint={t("resolvedCount", {
                        count: summary?.resolvedCount ?? 0,
                    })}
                    icon={<MessageSquareQuote className="size-3.5" />}
                />
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
                {/* Reviews list */}
                <div className="space-y-3">
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background p-2 sm:gap-2 sm:rounded-2xl sm:p-3">
                        <select
                            value={statusFilter}
                            onChange={e => {
                                setStatusFilter(
                                    e.target.value as FeedbackStatus | "ALL",
                                );
                                setPage(1);
                            }}
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-normal sm:px-2.5 sm:py-1.5 sm:text-xs"
                        >
                            <option value="ALL">{t("allStatuses")}</option>
                            <option value="NEW">{t("statuses.NEW")}</option>
                            <option value="READ">{t("statuses.READ")}</option>
                            <option value="RESOLVED">
                                {t("statuses.RESOLVED")}
                            </option>
                        </select>

                        <select
                            value={sourceFilter}
                            onChange={e => {
                                setSourceFilter(
                                    e.target.value as FeedbackSource | "ALL",
                                );
                                setPage(1);
                            }}
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-normal sm:px-2.5 sm:py-1.5 sm:text-xs"
                        >
                            <option value="ALL">{t("allSources")}</option>
                            <option value="QR_MENU">
                                {t("sources.QR_MENU")}
                            </option>
                            <option value="WEBSITE">
                                {t("sources.WEBSITE")}
                            </option>
                        </select>

                        <select
                            value={ratingFilter}
                            onChange={e => {
                                const value = e.target.value;
                                setRatingFilter(
                                    value === "ALL" ? "ALL" : Number(value),
                                );
                                setPage(1);
                            }}
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-normal sm:px-2.5 sm:py-1.5 sm:text-xs"
                        >
                            <option value="ALL">{t("allRatings")}</option>
                            {[5, 4, 3, 2, 1].map(star => (
                                <option key={star} value={star}>
                                    {t(star === 1 ? "starOne" : "starOther", {
                                        star,
                                    })}
                                </option>
                            ))}
                        </select>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void refetch()}
                            className="ml-auto h-7 gap-1 px-2 text-[11px] font-normal sm:h-8 sm:gap-1.5 sm:text-xs sm:font-medium"
                        >
                            <RefreshCw
                                className={cn(
                                    "size-3",
                                    isFetching && "animate-spin",
                                )}
                            />
                            {t("refresh")}
                        </Button>
                    </div>

                    {isLoading ? (
                        <div className="flex items-center justify-center rounded-2xl border border-border bg-background py-14">
                            <RestorchLoader size="md" label={t("loading")} />
                        </div>
                    ) : items.length === 0 ? (
                        <div className="rounded-xl border border-border bg-background py-10 text-center sm:rounded-2xl sm:py-16">
                            <MessageSquareQuote className="mx-auto size-6 text-muted-foreground/50 sm:size-8" />
                            <p className="mt-2 text-[13px] font-normal sm:text-sm sm:font-medium">
                                {t("emptyTitle")}
                            </p>
                            <p className="mt-1 text-[11px] font-normal text-muted-foreground sm:text-xs">
                                {t("emptyDesc")}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {items.map(item => (
                                <div
                                    key={item.id}
                                    className="rounded-2xl border border-border bg-background p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <StarRow rating={item.rating} />
                                            <span className="text-xs font-semibold">
                                                {item.rating.toFixed(1)}
                                            </span>
                                            <span
                                                className={cn(
                                                    "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                                                    STATUS_STYLES[item.status],
                                                )}
                                            >
                                                {t(`statuses.${item.status}`)}
                                            </span>
                                            <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                {t(`sources.${item.source}`)}
                                            </span>
                                        </div>
                                        <span className="text-[11px] text-muted-foreground">
                                            {formatDateTime(item.createdAt)}
                                        </span>
                                    </div>

                                    {item.comment ? (
                                        <p className="mt-2.5 text-sm leading-relaxed text-foreground">
                                            {item.comment}
                                        </p>
                                    ) : (
                                        <p className="mt-2.5 text-xs italic text-muted-foreground">
                                            {t("noComment")}
                                        </p>
                                    )}

                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                                            <span>
                                                {item.customerName ||
                                                    t("anonymousGuest")}
                                            </span>
                                            {item.tableName ? (
                                                <span>· {item.tableName}</span>
                                            ) : null}
                                            {item.branchName ? (
                                                <span>· {item.branchName}</span>
                                            ) : null}
                                            {item.customerPhone ? (
                                                <span>
                                                    · {item.customerPhone}
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button
                                                variant={
                                                    item.isApprovedForSite
                                                        ? "default"
                                                        : "outline"
                                                }
                                                size="sm"
                                                disabled={isApprovingSite}
                                                onClick={() =>
                                                    void toggleWebsiteApproval(
                                                        item.id,
                                                        !item.isApprovedForSite,
                                                    )
                                                }
                                                className={cn(
                                                    "gap-1.5 text-xs",
                                                    item.isApprovedForSite &&
                                                        "bg-emerald-600 hover:bg-emerald-700 text-white",
                                                )}
                                            >
                                                <Globe className="size-3.5" />
                                                {item.isApprovedForSite
                                                    ? t("onWebsite")
                                                    : t("approveForSite")}
                                            </Button>
                                            {item.status === "NEW" ? (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={isUpdating}
                                                    onClick={() =>
                                                        void changeStatus(
                                                            item.id,
                                                            "READ",
                                                        )
                                                    }
                                                    className="gap-1.5 text-xs"
                                                >
                                                    <MailOpen className="size-3.5" />
                                                    {t("markRead")}
                                                </Button>
                                            ) : null}
                                            {item.status !== "RESOLVED" ? (
                                                <Button
                                                    size="sm"
                                                    disabled={isUpdating}
                                                    onClick={() =>
                                                        void changeStatus(
                                                            item.id,
                                                            "RESOLVED",
                                                        )
                                                    }
                                                    className="gap-1.5 text-xs"
                                                >
                                                    <CheckCheck className="size-3.5" />
                                                    {t("resolve")}
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={isUpdating}
                                                    onClick={() =>
                                                        void changeStatus(
                                                            item.id,
                                                            "NEW",
                                                        )
                                                    }
                                                    className="text-xs"
                                                >
                                                    {t("reopen")}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {meta && meta.totalPages > 1 ? (
                        <div className="flex items-center justify-between rounded-2xl border border-border bg-background px-4 py-2.5 text-xs">
                            <span className="text-muted-foreground">
                                {t("pageSummary", {
                                    page: meta.page,
                                    totalPages: meta.totalPages,
                                    total: meta.total,
                                })}
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={meta.page <= 1}
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                    className="text-xs"
                                >
                                    {t("previous")}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={meta.page >= meta.totalPages}
                                    onClick={() => setPage(p => p + 1)}
                                    className="text-xs"
                                >
                                    {t("next")}
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* Side stats */}
                <div className="space-y-3 pb-2 sm:space-y-5">
                    <div className="rounded-xl border border-border bg-background p-3 sm:rounded-2xl sm:p-4">
                        <h3 className="text-[10px] font-normal tracking-wide text-muted-foreground uppercase sm:text-xs sm:font-medium">
                            {t("ratingDistribution")}
                        </h3>
                        <div className="mt-3 space-y-2">
                            {[5, 4, 3, 2, 1].map(star => {
                                const count =
                                    summary?.distribution[String(star)] ?? 0;

                                return (
                                    <div
                                        key={star}
                                        className="flex items-center gap-2"
                                    >
                                        <span className="w-10 shrink-0 text-[11px] font-medium text-muted-foreground">
                                            {star} ★
                                        </span>
                                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                            <span
                                                className="block h-full rounded-full bg-amber-500"
                                                style={{
                                                    width: `${(count / maxBucket) * 100}%`,
                                                }}
                                            />
                                        </span>
                                        <span className="w-6 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                                            {count}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {summary && summary.byBranch.length > 1 ? (
                        <div className="rounded-2xl border border-border bg-background p-4">
                            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                {t("byBranch")}
                            </h3>
                            <div className="mt-3 space-y-2.5">
                                {summary.byBranch.map(branch => (
                                    <div
                                        key={branch.branchId}
                                        className="flex items-center justify-between gap-2 text-xs"
                                    >
                                        <span className="min-w-0 truncate">
                                            {branch.branchName}
                                        </span>
                                        <span className="flex shrink-0 items-center gap-1.5">
                                            <Star
                                                className="size-3 fill-amber-500 text-amber-500"
                                                aria-hidden
                                            />
                                            <span className="font-semibold tabular-nums">
                                                {branch.averageRating.toFixed(
                                                    1,
                                                )}
                                            </span>
                                            <span className="text-muted-foreground">
                                                ({branch.total})
                                            </span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
