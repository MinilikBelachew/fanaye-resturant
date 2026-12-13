"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type UnderlineTabItem<T extends string = string> = {
    id: T;
    label: string;
    icon?: LucideIcon;
    /** Shown when active; inactive tabs stay muted gray */
    iconClassName?: string;
    count?: number | string;
};

type Props<T extends string> = {
    tabs: UnderlineTabItem<T>[];
    value: T;
    onChange: (id: T) => void;
    /** Accessible name for the tablist */
    ariaLabel?: string;
    className?: string;
    /** Extra classes on the bottom border wrapper */
    barClassName?: string;
    /** Right-side slot (filters, actions) — sits on the same bar as tabs */
    endSlot?: ReactNode;
};

/**
 * Horizontal underline tabs — active label/underline stay amber;
 * only icons can use a different accent color.
 */
export default function UnderlineTabs<T extends string>({
    tabs,
    value,
    onChange,
    ariaLabel,
    className,
    barClassName,
    endSlot,
}: Props<T>) {
    return (
        <div
            className={cn(
                "-mx-4 border-b border-hairline px-4 sm:-mx-5 sm:px-5",
                barClassName,
            )}
        >
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                <nav
                    className={cn(
                        "flex min-w-0 flex-1 gap-6 overflow-x-auto",
                        className,
                    )}
                    role="tablist"
                    aria-label={ariaLabel}
                >
                    {tabs.map(tab => {
                        const active = value === tab.id;
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => onChange(tab.id)}
                                className={cn(
                                    "relative inline-flex shrink-0 items-center gap-2 pb-3 pt-1 text-[14px] font-medium transition-colors",
                                    active
                                        ? "text-amber-700"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {Icon ? (
                                    <Icon
                                        className={cn(
                                            "size-4",
                                            active
                                                ? (tab.iconClassName ??
                                                      "text-amber-600")
                                                : "text-slate-gray",
                                        )}
                                    />
                                ) : null}
                                <span>{tab.label}</span>
                                {tab.count !== undefined ? (
                                    <span className="text-[12px] font-medium tabular-nums text-slate-gray">
                                        {tab.count}
                                    </span>
                                ) : null}
                                {active ? (
                                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-amber-600" />
                                ) : null}
                            </button>
                        );
                    })}
                </nav>
                {endSlot ? (
                    <div className="mb-2 flex shrink-0 flex-wrap items-end justify-end gap-2">
                        {endSlot}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
