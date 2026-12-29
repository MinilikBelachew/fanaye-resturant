"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import {
    formatDateRangeLabel,
    getSavedCalendarMode,
} from "@/lib/ethiopian-calendar";
import { cn } from "@/lib/utils";
import type {
    BranchAnalyticsRange,
    InventoryAnalyticsQuery,
} from "@/context/services/inventoryApi";

export type AnalyticsPreset = Exclude<BranchAnalyticsRange, "custom">;

export type AnalyticsRangeState = {
    preset: AnalyticsPreset | "custom";
    from?: string;
    to?: string;
};

export function toAnalyticsQuery(
    state: AnalyticsRangeState,
): InventoryAnalyticsQuery {
    if (state.preset === "custom" && state.from && state.to) {
        return { from: state.from, to: state.to };
    }
    const preset =
        state.preset === "custom" ? "week" : (state.preset as AnalyticsPreset);
    return { range: preset };
}

type Props = {
    value: AnalyticsRangeState;
    onChange: (next: AnalyticsRangeState) => void;
    presets?: AnalyticsPreset[];
    /** Visual accent for active preset chips */
    accent?: "ink" | "amber";
    /** Popover alignment for Custom dual calendar picker */
    align?: "left" | "right";
    /** Optional custom handler when Clear is clicked inside DualCalendarDatePicker */
    onClearRange?: () => void;
    className?: string;
};

export default function InventoryAnalyticsRangePicker({
    value,
    onChange,
    presets = ["today", "week", "month"],
    accent = "amber",
    align = "left",
    onClearRange,
    className,
}: Props) {
    const t = useTranslations("inventory");
    const locale = useLocale();
    const isAmharic = locale === "am";
    const [open, setOpen] = useState(false);

    const labelKey = (key: AnalyticsPreset) => {
        if (key === "today") return "analyticsRangeToday";
        if (key === "week") return "analyticsRangeWeek";
        return "analyticsRangeMonth";
    };

    const activeChip =
        accent === "ink"
            ? "bg-foreground text-background"
            : "bg-amber-600 text-white shadow-sm";
    const idleChip =
        accent === "ink"
            ? "text-slate-gray hover:text-foreground"
            : "border border-hairline bg-surface-card text-slate-gray hover:text-foreground";

    return (
        <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
            <div
                className={cn(
                    "inline-flex flex-wrap items-center gap-0.5",
                    accent === "ink" &&
                        "rounded-full border border-hairline bg-card p-0.5 shadow-2xs",
                )}
            >
                {presets.map(key => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => {
                            onChange({ preset: key });
                            setOpen(false);
                        }}
                        className={cn(
                            "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                            accent === "amber" &&
                                "rounded-xl text-xs font-medium",
                            value.preset === key ? activeChip : idleChip,
                        )}
                    >
                        {t(labelKey(key))}
                    </button>
                ))}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setOpen(o => !o)}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                            accent === "amber" &&
                                "rounded-xl text-xs font-medium",
                            value.preset === "custom" ? activeChip : idleChip,
                        )}
                    >
                        <CalendarDays className="size-3.5" />
                        <span>
                            {value.preset === "custom" && value.from && value.to
                                ? formatDateRangeLabel(
                                      value.from,
                                      value.to,
                                      getSavedCalendarMode(),
                                      isAmharic,
                                  )
                                : t("analyticsRangeCustom")}
                        </span>
                    </button>
                    {open ? (
                        <DualCalendarDatePicker
                            variant="popover"
                            align={align}
                            defaultSelectionMode="range"
                            selectionMode="range"
                            from={value.from}
                            to={value.to}
                            applyLabel={t("analyticsRangeApply")}
                            clearLabel={t("analyticsRangeClear")}
                            onApply={({ from, to }) => {
                                onChange({
                                    preset: "custom",
                                    from,
                                    to,
                                });
                                setOpen(false);
                            }}
                            onClear={() => {
                                if (onClearRange) {
                                    onClearRange();
                                } else {
                                    onChange({
                                        preset: presets.includes("week")
                                            ? "week"
                                            : (presets[0] ?? "today"),
                                    });
                                }
                                setOpen(false);
                            }}
                            onDismiss={() => setOpen(false)}
                        />
                    ) : null}
                </div>
            </div>
        </div>
    );
}
