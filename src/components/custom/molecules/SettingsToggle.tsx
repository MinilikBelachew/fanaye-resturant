"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export default function SettingsToggle({
    enabled,
    disabled,
    onToggle,
    onLabel,
    offLabel,
    className,
}: {
    enabled: boolean;
    disabled?: boolean;
    onToggle: () => void;
    onLabel?: string;
    offLabel?: string;
    className?: string;
}) {
    const tCommon = useTranslations("common");
    return (
        <button
            type="button"
            role="switch"
            aria-checked={enabled}
            disabled={disabled}
            onClick={onToggle}
            className={cn(
                "inline-flex shrink-0 items-center gap-1.5 text-[11px] font-normal text-foreground disabled:opacity-50 sm:gap-2 sm:text-[12px] sm:font-medium",
                className,
            )}
        >
            <span
                className={cn(
                    "relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors sm:h-6 sm:w-11",
                    enabled ? "bg-primary" : "bg-muted-foreground/30",
                )}
            >
                <span
                    className={cn(
                        "inline-block size-3.5 rounded-full bg-white shadow transition-transform sm:size-4",
                        enabled
                            ? "translate-x-4 sm:translate-x-6"
                            : "translate-x-0.5 sm:translate-x-1",
                    )}
                />
            </span>
            <span className="min-w-[2rem] font-normal text-muted-foreground">
                {enabled
                    ? (onLabel ?? tCommon("on"))
                    : (offLabel ?? tCommon("off"))}
            </span>
        </button>
    );
}
