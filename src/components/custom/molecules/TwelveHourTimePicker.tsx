"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type AmPm = "AM" | "PM";

export interface TwelveHourTimePickerProps {
    /** 24h "HH:mm" (or "HH:mm:ss") for storage / API. */
    value?: string | null;
    onChange: (hm: string | null) => void;
    alternateLabel?: (hm: string) => string;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    id?: string;
}

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function pad2(n: number) {
    return String(n).padStart(2, "0");
}

function parseHm(value?: string | null): {
    hour12: number;
    minute: number;
    ampm: AmPm;
} {
    const now = new Date();
    const raw = (value ?? "").trim();
    const match = /^(\d{1,2}):(\d{2})/.exec(raw);
    const hours24 = match ? Number(match[1]) : now.getHours();
    const minute = match ? Number(match[2]) : now.getMinutes();
    const ampm: AmPm = hours24 >= 12 ? "PM" : "AM";
    const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return { hour12, minute, ampm };
}

function toHm(hour12: number, minute: number, ampm: AmPm): string {
    const base = hour12 % 12;
    const hours24 = ampm === "PM" ? base + 12 : base;
    return `${pad2(hours24)}:${pad2(minute)}`;
}

function formatDisplay(
    value: string | null | undefined,
    amLabel: string,
    pmLabel: string,
): string {
    if (!value) return "";
    const { hour12, minute, ampm } = parseHm(value);
    const label = ampm === "AM" ? amLabel : pmLabel;
    return `${hour12}:${pad2(minute)} ${label}`;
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

/** Full-field click → 12-hour hour / minute / AM·PM picker (not 24h military). */
export default function TwelveHourTimePicker({
    value,
    onChange,
    alternateLabel,
    placeholder,
    className,
    disabled,
    id,
}: TwelveHourTimePickerProps) {
    const tCal = useTranslations("calendarPicker");
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [panelPos, setPanelPos] = useState<{
        top: number;
        left: number;
    } | null>(null);

    const initial = useMemo(() => parseHm(value), [value]);
    const [hour12, setHour12] = useState(initial.hour12);
    const [minute, setMinute] = useState(initial.minute);
    const [ampm, setAmpm] = useState<AmPm>(initial.ampm);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!open) return;
        const next = parseHm(value);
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
            const panelW = 168;
            const panelH = alternateLabel ? 304 : 260;
            let left = rect.left;
            left = Math.min(Math.max(8, left), window.innerWidth - panelW - 8);
            const below = rect.bottom + 8;
            const top =
                below + panelH > window.innerHeight - 8
                    ? Math.max(8, rect.top - panelH - 8)
                    : below;
            setPanelPos({ top, left });
        };
        place();
        window.addEventListener("resize", place);
        window.addEventListener("scroll", place, true);
        return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
        };
    }, [open, alternateLabel]);

    const display = formatDisplay(value, tCal("amLabel"), tCal("pmLabel"));
    const emptyLabel = placeholder ?? "--:-- --";

    const picker =
        open && mounted && panelPos
            ? createPortal(
                  <>
                      <button
                          type="button"
                          aria-label={tCal("dismissTimePicker")}
                          className="fixed inset-0 z-[120] cursor-default bg-transparent"
                          onClick={() => setOpen(false)}
                      />
                      <div
                          className="fixed z-[130] rounded-xl border border-hairline bg-card p-2.5 shadow-xl ring-1 ring-black/5 dark:ring-white/10"
                          style={{ top: panelPos.top, left: panelPos.left }}
                          role="dialog"
                      >
                          {alternateLabel && (
                              <div
                                  aria-live="polite"
                                  className="mb-2 max-w-40 rounded-md bg-secondary px-2 py-1.5 text-center text-xs font-medium"
                              >
                                  {alternateLabel(toHm(hour12, minute, ampm))}
                              </div>
                          )}
                          <div className="flex items-stretch gap-1">
                              <ScrollColumn
                                  ariaLabel={tCal("hourLabel")}
                                  items={HOURS_12}
                                  value={hour12}
                                  onChange={setHour12}
                                  format={n => pad2(n)}
                              />
                              <ScrollColumn
                                  ariaLabel={tCal("minuteLabel")}
                                  items={MINUTES}
                                  value={minute}
                                  onChange={setMinute}
                                  format={n => pad2(n)}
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
                                              onClick={() => setAmpm(period)}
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
                          <div className="mt-2 flex items-center justify-end gap-1.5">
                              <button
                                  type="button"
                                  className="rounded-md border border-hairline px-2.5 py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
                                  onClick={() => {
                                      onChange(null);
                                      setOpen(false);
                                  }}
                              >
                                  {tCal("clearLabel")}
                              </button>
                              <button
                                  type="button"
                                  className="rounded-md bg-primary px-2.5 py-1.5 text-[10px] font-semibold text-primary-foreground hover:bg-primary/90"
                                  onClick={() => {
                                      onChange(toHm(hour12, minute, ampm));
                                      setOpen(false);
                                  }}
                              >
                                  {tCal("applyLabel")}
                              </button>
                          </div>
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
                <Clock className="size-4 shrink-0 text-muted-foreground" />
            </button>
            {alternateLabel && value && (
                <p className="mt-1.5 text-xs font-medium text-muted-foreground">
                    {alternateLabel(value)}
                </p>
            )}
            {picker}
        </div>
    );
}
