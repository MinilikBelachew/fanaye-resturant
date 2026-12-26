"use client";

import type { Role } from "@/domains/identity/domain/role";
import { localizeOpsNotification } from "@/domains/notifications/application/localizeOpsNotification";
import {
    notificationHref,
    type OpsNotification,
} from "@/domains/notifications/domain/opsNotification";
import { notificationVisual } from "@/domains/notifications/ui/opsNotificationVisual";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Props = {
    note: OpsNotification;
    role: Role;
    timeLabel: string;
    onOpen: (note: OpsNotification) => void;
    compact?: boolean;
    showType?: boolean;
    /** Hide the vertical timeline connector (last item or single) */
    isLast?: boolean;
};

/** Shared notification row — timeline circle icons (bell + page). */
export default function OpsNotificationRow({
    note,
    role,
    timeLabel,
    onOpen,
    compact = false,
    showType = false,
    isLast = false,
}: Props) {
    const href = notificationHref(note, role);
    const unread = !note.readAt;
    const visual = notificationVisual(note);
    const Icon = visual.Icon;
    const localized = localizeOpsNotification(note);

    const content = (
        <div
            className={cn(
                "relative flex gap-3",
                compact ? "px-4 py-3" : "px-5 py-3.5",
            )}
        >
            {/* Timeline rail */}
            <div className="relative flex w-7 shrink-0 justify-center">
                {!isLast ? (
                    <span
                        aria-hidden
                        className="absolute top-7 bottom-[-0.85rem] w-px border-l border-dashed border-slate-200 dark:border-slate-700"
                    />
                ) : null}
                <span
                    className={cn(
                        "relative z-[1] flex size-7 items-center justify-center rounded-full border bg-white dark:bg-card",
                        visual.ring,
                    )}
                >
                    <Icon
                        className={cn("size-3", visual.icon)}
                        strokeWidth={2}
                    />
                </span>
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-start justify-between gap-3">
                    <p
                        className={cn(
                            "flex items-start gap-1.5 leading-snug text-foreground",
                            compact ? "text-[13px]" : "text-[14px]",
                            unread
                                ? "font-semibold"
                                : "font-medium text-foreground/80",
                        )}
                    >
                        {unread ? (
                            <span
                                aria-hidden
                                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500"
                            />
                        ) : null}
                        <span>{localized.title}</span>
                    </p>
                    <span
                        className={cn(
                            "shrink-0 pt-0.5 text-[11px]",
                            unread
                                ? "font-medium text-slate-gray"
                                : "text-slate-gray/80",
                        )}
                    >
                        {timeLabel}
                    </span>
                </div>
                {localized.body ? (
                    <p
                        className={cn(
                            "mt-0.5 line-clamp-2 leading-relaxed text-slate-gray",
                            compact ? "text-[12px]" : "text-[13px]",
                            unread ? "pl-3" : null,
                        )}
                    >
                        {localized.body}
                    </p>
                ) : null}
                {showType ? (
                    <p
                        className={cn(
                            "mt-1 text-[10px] uppercase tracking-wide text-slate-gray/70",
                            unread ? "pl-3" : null,
                        )}
                    >
                        {localized.typeLabel}
                    </p>
                ) : null}
            </div>
        </div>
    );

    const itemClass =
        "transition-colors hover:bg-slate-50/60 dark:hover:bg-secondary/30";

    if (href) {
        return (
            <li className={itemClass}>
                <Link
                    href={href}
                    onClick={() => onOpen(note)}
                    className="block"
                >
                    {content}
                </Link>
            </li>
        );
    }

    return (
        <li className={itemClass}>
            <button
                type="button"
                className="block w-full text-left"
                onClick={() => onOpen(note)}
            >
                {content}
            </button>
        </li>
    );
}
