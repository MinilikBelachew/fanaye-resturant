"use client";

import { useEffect, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { cn } from "@/lib/utils";

export const BANNER_REAPPEAR_MS = 5 * 60 * 1000;
export const HANDOVER_BANNER_KEY = "fanaye.inv.handoverBannerDismissedAt";
export const STATION_BANNER_KEY = "fanaye.inv.stationBannerDismissedAt";

export function useDismissibleBanner(
    storageKey: string,
    reappearMs = BANNER_REAPPEAR_MS,
) {
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const dismissedAt = Number(raw);
        if (!Number.isFinite(dismissedAt)) {
            window.localStorage.removeItem(storageKey);
            return;
        }
        if (Date.now() - dismissedAt < reappearMs) {
            setHidden(true);
        } else {
            window.localStorage.removeItem(storageKey);
        }
    }, [storageKey, reappearMs]);

    useEffect(() => {
        if (!hidden || typeof window === "undefined") return;
        const raw = window.localStorage.getItem(storageKey);
        const dismissedAt = Number(raw) || Date.now();
        const remaining = reappearMs - (Date.now() - dismissedAt);
        if (remaining <= 0) {
            window.localStorage.removeItem(storageKey);
            setHidden(false);
            return;
        }
        const timer = window.setTimeout(() => {
            window.localStorage.removeItem(storageKey);
            setHidden(false);
        }, remaining);
        return () => window.clearTimeout(timer);
    }, [hidden, storageKey, reappearMs]);

    function dismiss() {
        if (typeof window !== "undefined") {
            window.localStorage.setItem(storageKey, String(Date.now()));
        }
        setHidden(true);
    }

    return { hidden, dismiss };
}

export function Field({
    label,
    hint,
    value,
    onChange,
    type = "text",
    required,
    error,
}: {
    label: string;
    hint?: string;
    value: string;
    onChange: (v: string) => void;
    type?: string;
    required?: boolean;
    error?: string;
}) {
    return (
        <label className="block space-y-1 text-[12px]">
            <span className="font-medium text-slate-gray">{label}</span>
            <input
                type={type}
                required={required}
                min={type === "number" ? "0" : undefined}
                step={type === "number" ? "any" : undefined}
                value={value}
                onChange={e => onChange(e.target.value)}
                className={cn(
                    "h-10 w-full rounded-xl border bg-background px-3 text-[13px]",
                    error ? "border-rose-400" : "border-hairline",
                )}
            />
            {error ? (
                <span className="block text-[11px] text-rose-600">{error}</span>
            ) : hint ? (
                <span className="block text-[11px] leading-snug text-slate-gray/80">
                    {hint}
                </span>
            ) : null}
        </label>
    );
}

export function IngredientSelect({
    label,
    placeholder,
    value,
    options,
    onChange,
    error,
}: {
    label: string;
    placeholder: string;
    value: string;
    options: Array<{ id: string; name: string; unit: string }>;
    onChange: (v: string) => void;
    error?: string;
}) {
    return (
        <div className="space-y-1 text-[12px]">
            <span className="font-medium text-slate-gray">{label}</span>
            <InventoryNiceSelect
                value={value}
                placeholder={placeholder}
                options={options.map(o => ({
                    value: o.id,
                    label: `${o.name} (${o.unit})`,
                }))}
                onChange={onChange}
                error={error}
            />
        </div>
    );
}

export function LoadingRow() {
    return (
        <div className="flex items-center justify-center p-10 text-slate-gray">
            <RestorchSpinner className="size-5 " />
        </div>
    );
}

export function EmptyRow({
    text,
    colSpan = 5,
}: {
    text: string;
    colSpan?: number;
}) {
    return (
        <tr>
            <td
                colSpan={colSpan}
                className="px-4 py-8 text-center text-slate-gray"
            >
                {text}
            </td>
        </tr>
    );
}
