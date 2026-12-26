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

export interface DualCalendarDateFieldProps {
    /** Gregorian YYYY-MM-DD */
    value?: string | null;
    onChange: (ymd: string | null) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    id?: string;
}

const PANEL_MAX_WIDTH = 420;

/** Full-field click → dual E.C. / G.C. calendar (date only). */
export default function DualCalendarDateField({
    value,
    onChange,
    placeholder,
    className,
    disabled,
    id,
}: DualCalendarDateFieldProps) {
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

    const draftYmd = value || formatToYmd(new Date());

    useEffect(() => {
        setMounted(true);
    }, []);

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
            let left = rect.left;
            left = Math.min(
                Math.max(8, left),
                window.innerWidth - clampedWidth - 8,
            );
            const approxHeight = 380;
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
    }, [open]);

    const display = useMemo(() => {
        if (!value) return "";
        const d = parseYmdToLocalDate(value);
        if (Number.isNaN(d.getTime())) return "";
        return formatCalendarDateTime(d, locale, calendarMode, false);
    }, [value, locale, calendarMode]);

    const emptyLabel = placeholder ?? tCal("pickDatePlaceholder");

    const picker =
        open && mounted && panelPos
            ? createPortal(
                  <>
                      <button
                          type="button"
                          aria-label={tCal("dismissDatePicker")}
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
                              onApply={({ from }) => {
                                  onChange(from);
                                  setOpen(false);
                              }}
                              onClear={() => {
                                  onChange(null);
                                  setOpen(false);
                              }}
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
                    "flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-left text-sm shadow-xs outline-none",
                    "transition-transform duration-150 ease-out hover:scale-[1.01] active:scale-[0.99] origin-center",
                    "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100",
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
