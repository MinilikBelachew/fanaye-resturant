"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import {
    formatCalendarDateTime,
    useCalendarMode,
} from "@/hooks/useCalendarMode";
import { formatToYmd, parseYmdToLocalDate } from "@/lib/ethiopian-calendar";
import { cn } from "@/lib/utils";

const PANEL_MAX_WIDTH = 576;

type AmPm = "AM" | "PM";

export interface DualCalendarDateTimePickerProps {
    /** ISO datetime string, or empty/undefined when unset. */
    value?: string | null;
    onChange: (iso: string | null) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    id?: string;
    /** Popover alignment. Default: left */
    align?: "left" | "right";
}

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function toHour12(hours24: number): { hour12: number; ampm: AmPm } {
    const ampm: AmPm = hours24 >= 12 ? "PM" : "AM";
    const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return { hour12, ampm };
}

function toHours24(hour12: number, ampm: AmPm): number {
    const base = hour12 % 12;
    return ampm === "PM" ? base + 12 : base;
}

function partsFromValue(value?: string | null) {
    const d =
        value && !Number.isNaN(new Date(value).getTime())
            ? new Date(value)
            : new Date();
    const { hour12, ampm } = toHour12(d.getHours());
    return {
        ymd: formatToYmd(d),
        hour12,
        minute: d.getMinutes(),
        ampm,
    };
}

function combineToIso(
    ymd: string,
    hour12: number,
    minute: number,
    ampm: AmPm,
): string {
    const base = parseYmdToLocalDate(ymd);
    base.setHours(toHours24(hour12, ampm), minute, 0, 0);
    return base.toISOString();
}

function ScrollColumn<T extends string | number>({
    items,
    value,
    onChange,
    format = String,
    ariaLabel,
}: {
    items: readonly T[];
    value: T;
    onChange: (next: T) => void;
    format?: (item: T) => string;
    ariaLabel: string;
}) {
    const listRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = listRef.current;
        if (!root) return;
        const active = root.querySelector<HTMLElement>("[data-active='true']");
        active?.scrollIntoView({ block: "center" });
    }, [value]);

    return (
        <div
            ref={listRef}
            role="listbox"
            aria-label={ariaLabel}
            className="h-[11.5rem] w-11 overflow-y-auto overscroll-contain rounded-md bg-secondary/20 py-1 [scrollbar-width:thin]"
        >
            {items.map(item => {
                const selected = item === value;
                return (
                    <button
                        key={String(item)}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        data-active={selected ? "true" : undefined}
                        onClick={() => onChange(item)}
                        className={cn(
                            "mx-auto flex h-7 w-9 items-center justify-center rounded-md text-[11px] font-medium tabular-nums transition-colors",
                            selected
                                ? "bg-secondary text-foreground shadow-xs"
                                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                        )}
                    >
                        {format(item)}
                    </button>
                );
            })}
        </div>
    );
}

function TimeAside({
    hour12,
    minute,
    ampm,
    onHourChange,
    onMinuteChange,
    onAmPmChange,
}: {
    hour12: number;
    minute: number;
    ampm: AmPm;
    onHourChange: (h: number) => void;
    onMinuteChange: (m: number) => void;
    onAmPmChange: (p: AmPm) => void;
}) {
    const tCal = useTranslations("calendarPicker");
    return (
        <div className="flex h-full items-stretch gap-1 py-0.5">
            <ScrollColumn
                ariaLabel={tCal("hourLabel")}
                items={HOURS_12}
                value={hour12}
                onChange={onHourChange}
                format={n => String(n).padStart(2, "0")}
            />
            <ScrollColumn
                ariaLabel={tCal("minuteLabel")}
                items={MINUTES}
                value={minute}
                onChange={onMinuteChange}
                format={n => String(n).padStart(2, "0")}
            />
            <div
                role="listbox"
                aria-label={tCal("amPmLabel")}
                className="flex h-[11.5rem] w-11 flex-col justify-center gap-1 py-1"
            >
                {(["AM", "PM"] as const).map(period => {
                    const selected = ampm === period;
                    return (
                        <button
                            key={period}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => onAmPmChange(period)}
                            className={cn(
                                "mx-auto flex h-7 w-9 items-center justify-center rounded-md text-[11px] font-semibold transition-colors",
                                selected
                                    ? "bg-secondary text-foreground shadow-xs"
                                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                            )}
                        >
                            {period}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/**
 * Full-field click target that opens the dual (E.C. / G.C.) calendar with
 * hour / minute / AM·PM columns — same calendar system as DualCalendarDatePicker.
 */
export default function DualCalendarDateTimePicker({
    value,
    onChange,
    placeholder,
    className,
    disabled,
    id,
    align = "left",
}: DualCalendarDateTimePickerProps) {
    const locale = useLocale();
    const tCal = useTranslations("calendarPicker");
    const { calendarMode } = useCalendarMode();
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [panelPos, setPanelPos] = useState<{
        top: number;
        left: number;
        width: number;
    } | null>(null);

    const initial = useMemo(() => partsFromValue(value), [value]);
    const [draftYmd, setDraftYmd] = useState(initial.ymd);
    const [hour12, setHour12] = useState(initial.hour12);
    const [minute, setMinute] = useState(initial.minute);
    const [ampm, setAmpm] = useState<AmPm>(initial.ampm);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!open) return;
        const next = partsFromValue(value);
        setDraftYmd(next.ymd);
        setHour12(next.hour12);
        setMinute(next.minute);
        setAmpm(next.ampm);
    }, [open, value]);

    useLayoutEffect(() => {
        if (!open) {
            setPanelPos(null);
            return;
        }

        const place = () => {
            const el = triggerRef.current;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            const clampedWidth = Math.min(
                PANEL_MAX_WIDTH,
                window.innerWidth - 16,
            );
            let left =
                align === "right" ? rect.right - clampedWidth : rect.left;
            left = Math.min(
                Math.max(8, left),
                window.innerWidth - clampedWidth - 8,
            );
            const approxHeight = 420;
            const below = rect.bottom + 8;
            const top =
                below + approxHeight > window.innerHeight - 8
                    ? Math.max(8, rect.top - approxHeight - 8)
                    : below;
            setPanelPos({ top, left, width: clampedWidth });
        };

        place();
        window.addEventListener("resize", place);
        window.addEventListener("scroll", place, true);
        return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
        };
    }, [open, align]);

    const display = useMemo(() => {
        if (!value) return "";
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return "";
        return formatCalendarDateTime(d, locale, calendarMode, true);
    }, [value, locale, calendarMode]);

    const emptyLabel = placeholder ?? tCal("pickDateTimePlaceholder");

    const picker =
        open && mounted && panelPos
            ? createPortal(
                  <>
                      <button
                          type="button"
                          aria-label={tCal("dismissDateTimePicker")}
                          className="fixed inset-0 z-[120] cursor-default bg-transparent"
                          onClick={() => setOpen(false)}
                      />
                      <div
                          className="fixed z-[130]"
                          style={{
                              top: panelPos.top,
                              left: panelPos.left,
                              width: panelPos.width,
                          }}
                      >
                          <DualCalendarDatePicker
                              variant="inline"
                              selectionMode="single"
                              from={draftYmd}
                              to={draftYmd}
                              className="w-full shadow-xl ring-1 ring-black/5 dark:ring-white/10"
                              applyLabel={tCal("applyLabel")}
                              clearLabel={tCal("clearLabel")}
                              onDraftChange={({ from }) => setDraftYmd(from)}
                              onApply={({ from }) => {
                                  onChange(
                                      combineToIso(from, hour12, minute, ampm),
                                  );
                                  setOpen(false);
                              }}
                              onClear={() => {
                                  onChange(null);
                                  setOpen(false);
                              }}
                              aside={
                                  <TimeAside
                                      hour12={hour12}
                                      minute={minute}
                                      ampm={ampm}
                                      onHourChange={setHour12}
                                      onMinuteChange={setMinute}
                                      onAmPmChange={setAmpm}
                                  />
                              }
                          />
                      </div>
                  </>,
                  document.body,
              )
            : null;

    return (
        <div className={cn("relative", className)}>
            <button
                ref={triggerRef}
                type="button"
                id={id}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => {
                    if (disabled) return;
                    setOpen(o => !o);
                }}
                className={cn(
                    "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none",
                    "hover:bg-secondary/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    !display && "text-muted-foreground",
                )}
            >
                <span className="min-w-0 truncate">
                    {display || emptyLabel}
                </span>
                <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
            </button>
            {picker}
        </div>
    );
}
