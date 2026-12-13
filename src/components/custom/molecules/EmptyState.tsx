"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
    className?: string;
    compact?: boolean;
};

/** Shared empty-state block for tables, lists, and notification panels. */
export default function EmptyState({
    title,
    description,
    icon: Icon = Inbox,
    action,
    className,
    compact = false,
}: Props) {
    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center text-center",
                compact ? "gap-2 px-4 py-8" : "gap-3 px-4 py-12",
                className,
            )}
        >
            <span
                className={cn(
                    "flex items-center justify-center rounded-2xl bg-secondary text-slate-gray",
                    compact ? "size-10" : "size-12",
                )}
            >
                <Icon className={compact ? "size-4" : "size-5"} />
            </span>
            <div className="max-w-sm">
                <p
                    className={cn(
                        "font-semibold text-foreground",
                        compact ? "text-[13px]" : "text-sm",
                    )}
                >
                    {title}
                </p>
                {description ? (
                    <p className="mt-1 text-[12px] leading-relaxed text-slate-gray">
                        {description}
                    </p>
                ) : null}
            </div>
            {action ? <div className="mt-1">{action}</div> : null}
        </div>
    );
}
