"use client";

import Image from "next/image";
import {
    BellRing,
    ChefHat,
    Receipt,
    Sparkles,
    User,
    Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

export type FloorCardTone =
    | "free"
    | "mine"
    | "other"
    | "occupied"
    | "available";

export default function FloorTableCard({
    tableNumber,
    location,
    seats,
    badge,
    waiter,
    total,
    note,
    footerLeft,
    footerAction,
    extraStatus,
    isVip,
    imageSrc,
    showImage = true,
    onClick,
}: {
    tableNumber: string;
    location?: string;
    seats?: number;
    badge: { label: string; tone: FloorCardTone };
    waiter?: string | null;
    total?: string | null;
    note?: string | null;
    footerLeft: string;
    footerAction: string;
    extraStatus?: string | null;
    isVip?: boolean;
    imageSrc?: string;
    /** When false, skip dining photo for denser 2-column phone grids. */
    showImage?: boolean;
    onClick: () => void;
}) {
    const tCommon = useTranslations("common");
    const tWaiter = useTranslations("waiter");
    const isMine = badge.tone === "mine" || badge.tone === "occupied";
    const isFree = badge.tone === "free" || badge.tone === "available";

    // Determine status badge tone
    const isReady = footerLeft.toLowerCase().includes("ready");
    const isCooking = footerLeft.toLowerCase().includes("cooking");
    const isBillReq = footerLeft.toLowerCase().includes("bill");
    const hasMeta = Boolean(waiter || note || total || extraStatus);

    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "group relative flex w-full flex-col justify-between overflow-hidden rounded-[16px] border-2 p-3 text-left transition-all duration-200 hover:scale-[1.015] hover:shadow-md sm:rounded-[20px] sm:p-4.5",
                isMine
                    ? "border-brand-border bg-card ring-1 ring-brand/15 hover:border-brand shadow-xs"
                    : isFree
                      ? "border-hairline bg-card hover:border-emerald-500/40 hover:shadow-subtle"
                      : "border-hairline bg-card/70 opacity-80 hover:opacity-100 hover:border-border",
            )}
        >
            {/* TOP ROW: TABLE NUMBER & BADGE */}
            <div>
                <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <div className="min-w-0">
                        <span className="text-[10px] font-medium tracking-wider text-slate-gray uppercase sm:text-[11px]">
                            {tCommon("table")}
                        </span>
                        <h3 className="truncate text-[17px] font-semibold leading-none text-foreground transition-colors group-hover:text-brand sm:text-[20px]">
                            {tableNumber}
                        </h3>
                        {location ? (
                            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-gray sm:mt-1 sm:text-[12px]">
                                {location}
                            </p>
                        ) : null}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1 sm:gap-1.5">
                        <span
                            className={cn(
                                "inline-flex max-w-[7.5rem] items-center gap-1 truncate rounded-full border px-1.5 py-0.5 text-[10px] font-medium tracking-tight sm:max-w-none sm:gap-1.5 sm:px-2.5 sm:text-[11px]",
                                isMine
                                    ? "border-brand-border bg-brand-soft text-brand"
                                    : isFree
                                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                      : "border-hairline bg-secondary text-slate-gray",
                            )}
                        >
                            <span
                                className={cn(
                                    "size-1.5 shrink-0 rounded-full",
                                    isMine
                                        ? "bg-brand animate-pulse"
                                        : isFree
                                          ? "bg-emerald-500"
                                          : "bg-slate-gray",
                                )}
                            />
                            <span className="truncate">{badge.label}</span>
                        </span>

                        {isVip ? (
                            <span className="inline-flex items-center rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-700 dark:text-amber-400">
                                VIP
                            </span>
                        ) : null}

                        {seats != null ? (
                            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-gray sm:text-[11.5px]">
                                <Users className="size-3" />
                                <span>
                                    {seats} {tWaiter("guests")}
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* DINING TABLE IMAGE — optional via settings */}
                {showImage ? (
                    <div className="relative mt-2 h-20 w-full overflow-hidden rounded-lg border border-hairline/80 bg-neutral-900/40 sm:mt-3 sm:h-28 sm:rounded-xl">
                        <Image
                            src={imageSrc || "/images/dining_table_round.jpg"}
                            alt={`Table ${tableNumber}`}
                            fill
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                        <div className="absolute top-1/2 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-2 py-0.5 shadow-md backdrop-blur-md sm:px-2.5">
                            <span className="text-[10px] font-bold tracking-wide text-white sm:text-[11px]">
                                #{tableNumber}
                            </span>
                        </div>
                    </div>
                ) : null}

                {/* MIDDLE ROW: STATUS & KITCHEN PROGRESS */}
                {hasMeta ? (
                    <div
                        className={cn(
                            "space-y-1.5 border-t border-hairline/60 sm:space-y-2",
                            showImage
                                ? "mt-2.5 pt-2.5 sm:mt-3.5 sm:pt-3"
                                : "mt-2 pt-2 sm:mt-3 sm:pt-3",
                        )}
                    >
                        {waiter ? (
                            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-foreground sm:text-[12.5px]">
                                <div className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-5">
                                    <User className="size-2.5 sm:size-3" />
                                </div>
                                <span className="truncate">
                                    {tWaiter("server")}:{" "}
                                    <strong className="font-semibold">
                                        {waiter}
                                    </strong>
                                </span>
                            </div>
                        ) : null}

                        {note ? (
                            <p className="text-[11px] text-slate-gray sm:text-[12px]">
                                {note}
                            </p>
                        ) : null}

                        {total ? (
                            <div className="flex items-center justify-between rounded-lg bg-secondary/40 px-2 py-1 text-[12px] sm:px-2.5 sm:text-[13px]">
                                <span className="text-[10.5px] font-medium text-slate-gray sm:text-[11.5px]">
                                    {tWaiter("runningTab")}
                                </span>
                                <span className="font-semibold text-foreground">
                                    {total}
                                </span>
                            </div>
                        ) : null}

                        {extraStatus ? (
                            <p className="text-[11px] font-semibold text-brand sm:text-[12px]">
                                {extraStatus}
                            </p>
                        ) : null}
                    </div>
                ) : null}
            </div>

            {/* BOTTOM ROW: KITCHEN STATUS & ACTION CTA */}
            <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-hairline pt-2 text-[11px] sm:mt-4 sm:pt-3 sm:text-[12px]">
                <div className="flex min-w-0 items-center gap-1 font-medium sm:gap-1.5">
                    {isReady ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 sm:px-2 sm:text-[11px]">
                            <BellRing className="size-2.5 shrink-0 animate-bounce sm:size-3" />
                            <span className="truncate">{footerLeft}</span>
                        </span>
                    ) : isCooking ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 sm:px-2 sm:text-[11px]">
                            <ChefHat className="size-2.5 shrink-0 sm:size-3" />
                            <span className="truncate">{footerLeft}</span>
                        </span>
                    ) : isBillReq ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-bold text-purple-600 dark:text-purple-400 sm:px-2 sm:text-[11px]">
                            <Receipt className="size-2.5 shrink-0 sm:size-3" />
                            <span className="truncate">{footerLeft}</span>
                        </span>
                    ) : isFree ? (
                        <span className="inline-flex items-center gap-1 text-slate-gray">
                            <Sparkles className="size-2.5 text-emerald-500/70 sm:size-3" />
                            <span className="truncate">
                                {tWaiter("available")}
                            </span>
                        </span>
                    ) : (
                        <span className="truncate text-slate-gray">
                            {footerLeft}
                        </span>
                    )}
                </div>

                <span
                    className={cn(
                        "inline-flex shrink-0 items-center gap-1 font-medium transition-all group-hover:translate-x-0.5",
                        isMine
                            ? "text-brand"
                            : isFree
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-foreground",
                    )}
                >
                    <span>{footerAction}</span>
                </span>
            </div>
        </button>
    );
}
