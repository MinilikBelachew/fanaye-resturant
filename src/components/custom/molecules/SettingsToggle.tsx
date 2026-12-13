"use client";

import { cn } from "@/lib/utils";

export default function SettingsToggle({
    enabled,
    disabled,
    onToggle,
    onLabel = "On",
    offLabel = "Off",
    className,
}: {
    enabled: boolean;
    disabled?: boolean;
    onToggle: () => void;
    onLabel?: string;
    offLabel?: string;
    className?: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={enabled}
            disabled={disabled}
            onClick={onToggle}
            className={cn(
                "inline-flex shrink-0 items-center gap-2 text-[12px] font-medium text-foreground disabled:opacity-50",
                className,
            )}
        >
            <span
                className={cn(
                    "relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors",
                    enabled ? "bg-primary" : "bg-muted-foreground/30",
                )}
            >
                <span
                    className={cn(
                        "inline-block size-4 rounded-full bg-white shadow transition-transform",
                        enabled ? "translate-x-6" : "translate-x-1",
                    )}
                />
            </span>
            <span className="min-w-[2rem] text-muted-foreground">
                {enabled ? onLabel : offLabel}
            </span>
        </button>
    );
}
