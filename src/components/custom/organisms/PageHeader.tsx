"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

export default function PageHeader({
    eyebrow,
    title,
    description,
    action,
    compact = false,
}: {
    eyebrow?: string;
    title: string;
    description?: string;
    action?: ReactNode;
    compact?: boolean;
}) {
    const tHeaders = useTranslations("pageHeaders");
    const tNav = useTranslations("appNav");

    // Translate eyebrow if available
    let localizedEyebrow = eyebrow;
    if (eyebrow) {
        const ebKey = `eyebrow_${eyebrow.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
        if (tHeaders.has(ebKey)) {
            localizedEyebrow = tHeaders(ebKey);
        } else {
            const navKey = eyebrow.toLowerCase();
            if (tNav.has(navKey)) {
                localizedEyebrow = tNav(navKey);
            }
        }
    }

    // Translate title if available
    let localizedTitle = title;
    const titleKey = `title_${title.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
    if (tHeaders.has(titleKey)) {
        localizedTitle = tHeaders(titleKey);
    } else {
        const navKey = title.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (tNav.has(navKey)) {
            localizedTitle = tNav(navKey);
        }
    }

    // Translate description only when explicitly passed (never auto-inject).
    let localizedDesc = description?.trim() || undefined;
    if (localizedDesc) {
        const descKey = `desc_${title.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
        if (tHeaders.has(descKey)) {
            localizedDesc = tHeaders(descKey);
        }
    }

    return (
        <div
            className={
                compact
                    ? "mb-3 flex flex-wrap items-end justify-between gap-2 sm:mb-4 sm:gap-3"
                    : "mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6 sm:gap-4"
            }
        >
            <div className="min-w-0">
                {localizedEyebrow ? (
                    <p
                        className={
                            compact
                                ? "mb-0.5 text-[10px] font-normal tracking-[0.08em] text-steel-gray uppercase sm:text-[11px] sm:font-medium"
                                : "mb-1 text-[10px] font-normal tracking-[0.08em] text-steel-gray uppercase sm:text-[12px] sm:font-medium"
                        }
                    >
                        {localizedEyebrow}
                    </p>
                ) : null}
                <h1
                    className={
                        compact
                            ? "text-[15px] leading-tight font-normal tracking-tight sm:text-[18px] sm:font-medium"
                            : "text-[20px] leading-tight font-normal tracking-tight sm:text-[28px] sm:leading-[1.2] sm:font-medium"
                    }
                >
                    {localizedTitle}
                </h1>
                {localizedDesc ? (
                    <p
                        className={
                            compact
                                ? "mt-0.5 hidden max-w-2xl text-[11px] font-normal text-pretty text-slate-gray sm:block sm:text-[12px]"
                                : "mt-1 max-w-2xl text-[12px] font-normal text-pretty text-slate-gray sm:text-[14px]"
                        }
                    >
                        {localizedDesc}
                    </p>
                ) : null}
            </div>
            {action}
        </div>
    );
}
