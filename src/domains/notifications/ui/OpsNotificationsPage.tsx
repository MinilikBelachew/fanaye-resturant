"use client";

import { useMemo, useState } from "react";
import {
    Bell,
    CheckCheck,
    ChevronLeft,
    ChevronRight,
    Inbox,
} from "lucide-react";
import { useTranslations } from "next-intl";
import EmptyState from "@/components/custom/molecules/EmptyState";
import UnderlineTabs from "@/components/custom/molecules/UnderlineTabs";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import {
    useListNotificationsQuery,
    useMarkAllNotificationsReadMutation,
    useMarkNotificationReadMutation,
} from "@/context/services/notificationsApi";
import {
    markAllLocalRead,
    markLocalRead,
} from "@/context/slices/notificationsSlice";
import {
    isNotificationVisibleForRole,
    type OpsNotification,
} from "@/domains/notifications/domain/opsNotification";
import OpsNotificationRow from "@/domains/notifications/ui/OpsNotificationRow";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

function useTimeAgo() {
    const t = useTranslations("notifications");
    return (iso: string) => {
        const diff = Date.now() - Date.parse(iso);
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return t("justNow");
        if (mins < 60) return t("minutesAgo", { count: mins });
        const hours = Math.floor(mins / 60);
        if (hours < 24) return t("hoursAgo", { count: hours });
        return t("daysAgo", { count: Math.floor(hours / 24) });
    };
}

export default function OpsNotificationsPage() {
    const dispatch = useAppDispatch();
    const staff = useAppSelector(selectCurrentStaff);
    const t = useTranslations("notifications");
    const timeAgo = useTimeAgo();
    const [page, setPage] = useState(1);
    const [filter, setFilter] = useState<"all" | "unread">("all");
    const unreadOnly = filter === "unread";
    const [markRead] = useMarkNotificationReadMutation();
    const [markAllRead, { isLoading: markingAll }] =
        useMarkAllNotificationsReadMutation();

    const { data, isLoading, isError, isFetching } = useListNotificationsQuery(
        { page, limit: PAGE_SIZE, unreadOnly },
        { skip: !staff, refetchOnMountOrArgChange: true },
    );

    const visible = useMemo(() => {
        if (!staff || !data?.data) return [];
        return data.data.filter(note =>
            isNotificationVisibleForRole(note.type, staff.role),
        );
    }, [data?.data, staff]);

    const pagination = data?.pagination;
    const unreadCount = data?.unreadCount ?? 0;

    async function onOpenNote(note: OpsNotification) {
        if (note.id && !note.readAt) {
            dispatch(markLocalRead(note.id));
            try {
                await markRead(note.id).unwrap();
            } catch {
                // Local mark is enough if network fails.
            }
        }
    }

    async function onMarkAll() {
        dispatch(markAllLocalRead());
        try {
            await markAllRead().unwrap();
        } catch {
            // Keep local state.
        }
    }

    if (!staff) {
        return <p className="text-sm text-slate-gray">{t("signInRequired")}</p>;
    }

    return (
        <div className="mx-auto w-full max-w-2xl space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-[22px] font-semibold tracking-tight text-foreground sm:text-[24px]">
                        {t("title")}
                    </h1>
                    <p className="mt-1 text-[13px] text-slate-gray sm:text-[14px]">
                        {unreadCount > 0
                            ? t("unreadCount", { count: unreadCount })
                            : t("caughtUp")}
                    </p>
                </div>
                {unreadCount > 0 ? (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={markingAll}
                        className="h-8 gap-1.5 rounded-md shadow-none"
                        onClick={() => void onMarkAll()}
                    >
                        <CheckCheck className="size-3.5" />
                        {t("markAllRead")}
                    </Button>
                ) : null}
            </div>

            <div>
                <UnderlineTabs
                    ariaLabel={t("title")}
                    value={filter}
                    onChange={next => {
                        setFilter(next);
                        setPage(1);
                    }}
                    barClassName="!mx-0 border-slate-200/70 px-0 dark:border-hairline"
                    tabs={[
                        {
                            id: "all",
                            label: t("all"),
                            icon: Bell,
                            iconClassName: "text-orange-600",
                        },
                        {
                            id: "unread",
                            label: t("unread"),
                            count: unreadCount,
                            icon: Inbox,
                            iconClassName: "text-emerald-600",
                        },
                    ]}
                />

                {isLoading ? (
                    <EmptyState
                        compact
                        title={t("loading")}
                        description={t("loadingHint")}
                    />
                ) : null}

                {isError ? (
                    <EmptyState
                        compact
                        title={t("loadError")}
                        description={t("loadErrorHint")}
                        className="[&_p]:text-red-600"
                    />
                ) : null}

                {!isLoading && !isError && visible.length === 0 ? (
                    <EmptyState
                        icon={Inbox}
                        title={t("emptyTitle")}
                        description={
                            unreadOnly ? t("emptyUnread") : t("emptyAll")
                        }
                    />
                ) : null}

                {!isLoading && !isError && visible.length > 0 ? (
                    <ul className={cn("py-1", isFetching && "opacity-80")}>
                        {visible.map((note, i) => (
                            <OpsNotificationRow
                                key={
                                    note.id ?? `${note.type}-${note.createdAt}`
                                }
                                note={note}
                                role={staff.role}
                                timeLabel={timeAgo(note.createdAt)}
                                onOpen={n => void onOpenNote(n)}
                                showType
                                isLast={i === visible.length - 1}
                            />
                        ))}
                    </ul>
                ) : null}
            </div>

            {pagination ? (
                <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3 text-[13px] text-slate-gray dark:border-hairline">
                    <span>
                        {t("pageOf", {
                            page: pagination.page,
                            total: Math.max(1, pagination.totalPages),
                        })}
                        <span className="hidden sm:inline">
                            {" "}
                            {t("totalItems", { total: pagination.total })}
                        </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 rounded-md px-2.5 shadow-none"
                            disabled={page <= 1 || isFetching}
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                        >
                            <ChevronLeft className="size-3.5" />
                            {t("prev")}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 rounded-md px-2.5 shadow-none"
                            disabled={
                                page >= Math.max(1, pagination.totalPages) ||
                                isFetching
                            }
                            onClick={() =>
                                setPage(p =>
                                    Math.min(
                                        Math.max(1, pagination.totalPages),
                                        p + 1,
                                    ),
                                )
                            }
                        >
                            {t("next")}
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            ) : null}

            <p className="flex items-center gap-1.5 text-[12px] text-slate-gray">
                <Bell className="size-3.5" />
                {t("bellHint")}
            </p>
        </div>
    );
}
