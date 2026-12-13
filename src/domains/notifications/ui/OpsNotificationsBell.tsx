"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, CheckCheck, Inbox, Radio } from "lucide-react";
import { useTranslations } from "next-intl";
import EmptyState from "@/components/custom/molecules/EmptyState";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import {
    useMarkAllNotificationsReadMutation,
    useMarkNotificationReadMutation,
} from "@/context/services/notificationsApi";
import {
    markAllLocalRead,
    markLocalRead,
} from "@/context/slices/notificationsSlice";
import { notificationsPathForRole } from "@/domains/identity/application/homePath";
import {
    isNotificationVisibleForRole,
    type OpsNotification,
} from "@/domains/notifications/domain/opsNotification";
import OpsNotificationRow from "@/domains/notifications/ui/OpsNotificationRow";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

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

export default function OpsNotificationsBell({
    className,
}: {
    className?: string;
}) {
    const t = useTranslations("notifications");
    const timeAgo = useTimeAgo();
    const dispatch = useAppDispatch();
    const staff = useAppSelector(selectCurrentStaff);
    const items = useAppSelector(state => state.notifications.items);
    const connected = useAppSelector(state => state.notifications.connected);
    const [open, setOpen] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const [markRead] = useMarkNotificationReadMutation();
    const [markAllRead] = useMarkAllNotificationsReadMutation();

    const visible = useMemo(() => {
        if (!staff) return [];
        return items.filter(note =>
            isNotificationVisibleForRole(note.type, staff.role),
        );
    }, [items, staff]);
    const unread = visible.filter(note => !note.readAt).length;
    const preview = useMemo(() => visible.slice(0, 12), [visible]);
    const inboxHref = staff ? notificationsPathForRole(staff.role) : null;

    useEffect(() => {
        if (!open) return;
        function onPointer(event: MouseEvent) {
            if (!panelRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        }
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") setOpen(false);
        }
        document.addEventListener("mousedown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    async function onOpenNote(note: OpsNotification) {
        if (note.id && !note.readAt) {
            dispatch(markLocalRead(note.id));
            try {
                await markRead(note.id).unwrap();
            } catch {
                // Local mark is enough if network fails.
            }
        }
        setOpen(false);
    }

    async function onMarkAll() {
        dispatch(markAllLocalRead());
        try {
            await markAllRead().unwrap();
        } catch {
            // Keep local state.
        }
    }

    if (!staff) return null;

    return (
        <div ref={panelRef} className={cn("relative", className)}>
            <button
                type="button"
                aria-label={t("title")}
                aria-expanded={open}
                onClick={() => setOpen(value => !value)}
                className="relative flex size-8 items-center justify-center rounded-md text-foreground/80 hover:bg-secondary"
            >
                <Bell className="size-4" />
                {unread > 0 ? (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                        {unread > 9 ? "9+" : unread}
                    </span>
                ) : null}
            </button>

            {open ? (
                <div className="fixed inset-x-2 top-[56px] z-50 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl dark:border-hairline dark:bg-card sm:absolute sm:inset-x-auto sm:top-10 sm:right-0 sm:w-[380px]">
                    <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
                        <div>
                            <p className="text-[15px] font-semibold tracking-tight text-foreground">
                                {t("title")}
                            </p>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {unread > 0
                                    ? t("unreadCount", { count: unread })
                                    : t("caughtUp")}
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-gray/80">
                                <Radio
                                    className={cn(
                                        "size-2.5",
                                        connected
                                            ? "text-emerald-500"
                                            : "text-slate-400",
                                    )}
                                />
                                {connected ? t("live") : t("reconnecting")}
                            </p>
                        </div>
                        {unread > 0 ? (
                            <button
                                type="button"
                                title={t("markAllRead")}
                                onClick={() => void onMarkAll()}
                                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-gray transition-colors hover:bg-slate-50 hover:text-foreground dark:border-hairline dark:hover:bg-secondary"
                            >
                                <CheckCheck className="size-3.5" />
                            </button>
                        ) : null}
                    </div>

                    {/* Soft wavy divider */}
                    <div
                        aria-hidden
                        className="mx-5 h-px bg-[repeating-linear-gradient(90deg,transparent,transparent_4px,#e2e8f0_4px,#e2e8f0_8px)] dark:bg-[repeating-linear-gradient(90deg,transparent,transparent_4px,#334155_4px,#334155_8px)]"
                    />

                    {preview.length === 0 ? (
                        <EmptyState
                            compact
                            icon={Inbox}
                            title={t("emptyTitle")}
                            description={t("emptyBell")}
                        />
                    ) : (
                        <ul className="max-h-[min(70vh,420px)] overflow-y-auto py-1">
                            {preview.map((note, i) => (
                                <OpsNotificationRow
                                    key={
                                        note.id ??
                                        `${note.type}-${note.createdAt}`
                                    }
                                    note={note}
                                    role={staff.role}
                                    timeLabel={timeAgo(note.createdAt)}
                                    onOpen={n => void onOpenNote(n)}
                                    compact
                                    isLast={i === preview.length - 1}
                                />
                            ))}
                        </ul>
                    )}

                    {inboxHref ? (
                        <div className="border-t border-slate-100 px-4 py-2.5 dark:border-hairline">
                            <Link
                                href={inboxHref}
                                onClick={() => setOpen(false)}
                                className="flex h-9 items-center justify-center rounded-xl text-[13px] font-medium text-amber-700 hover:bg-orange-50 dark:hover:bg-secondary"
                            >
                                {t("viewAll")}
                            </Link>
                        </div>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}
