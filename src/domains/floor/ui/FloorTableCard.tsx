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
    const tFloor = useTranslations("floorUi");
    const isMine = badge.tone === "mine" || badge.tone === "occupied";
    const isFree = badge.tone === "free" || badge.tone === "available";

    // Determine status badge tone
    const footerLower = footerLeft.toLowerCase();
    const readyWord = tWaiter("readyCount").toLowerCase();
    const cookingWord = tWaiter("cooking").toLowerCase();
    const cookingFmtWord = tWaiter("cookingCountFmt", { count: 0 })
        .replace(/0\s*/, "")
        .trim()
        .toLowerCase();
    const billWord = tWaiter("billRequested").split(/\s+/)[0].toLowerCase();
    const isReady =
        footerLower.includes("ready") ||
        (readyWord.length > 0 && footerLower.includes(readyWord));
    const isCooking =
        footerLower.includes("cooking") ||
        (cookingWord.length > 0 && footerLower.includes(cookingWord)) ||
        (cookingFmtWord.length > 0 && footerLower.includes(cookingFmtWord));
    const isBillReq =
        footerLower.includes("bill") ||
        footerLower.includes(tCommon("bill").toLowerCase()) ||
        (billWord.length > 0 && footerLower.includes(billWord));
    const hasMeta = Boolean(waiter || note || total || extraStatus);

    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "group relative flex w-full flex-col justify-between overflow-hidden rounded-xl border p-2 text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-md sm:rounded-2xl sm:border-2 sm:p-2.5 md:p-3",
                isMine
                    ? "border-brand-border bg-card ring-1 ring-brand/15 hover:border-brand shadow-xs"
                    : isFree
                      ? "border-hairline bg-card hover:border-emerald-500/40 hover:shadow-subtle"
                      : "border-hairline bg-card/70 opacity-80 hover:opacity-100 hover:border-border",
            )}
        >
            {/* TOP ROW: TABLE NUMBER & BADGE */}
            <div>
                <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                        <span className="text-[8px] font-medium tracking-wider text-slate-gray uppercase sm:text-[9px]">
                            {tCommon("table")}
                        </span>
                        <h3 className="truncate text-[13px] font-semibold leading-tight text-foreground transition-colors group-hover:text-brand sm:text-[15px] md:text-[16px]">
                            {tableNumber}
                        </h3>
                        {location ? (
                            <p className="mt-0.5 truncate text-[9px] font-medium text-slate-gray sm:text-[10px]">
                                {location}
                            </p>
                        ) : null}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-0.5 sm:gap-1">
                        <span
                            className={cn(
                                "inline-flex max-w-[4.5rem] items-center gap-0.5 truncate rounded-full border px-1 py-0.5 text-[8px] font-medium tracking-tight sm:max-w-[6rem] sm:gap-1 sm:px-1.5 sm:text-[9px] md:max-w-none md:px-2 md:text-[10px]",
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
                    <div className="relative mt-1.5 h-12 w-full overflow-hidden rounded-md border border-hairline/80 bg-neutral-900/40 sm:mt-2 sm:h-16 sm:rounded-lg md:h-20">
                        <Image
                            src={imageSrc || "/images/dining_table_round.jpg"}
                            alt={tFloor("tableNum", { number: tableNumber })}
                            fill
                            sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 20vw"
                            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                        <div className="absolute top-1/2 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border border-white/20 bg-black/70 px-1.5 py-0.5 shadow-md backdrop-blur-md sm:px-2">
                            <span className="text-[9px] font-bold tracking-wide text-white sm:text-[10px]">
                                #{tableNumber}
                            </span>
                        </div>
                    </div>
                ) : null}

                {/* MIDDLE ROW: STATUS & KITCHEN PROGRESS */}
                {hasMeta ? (
                    <div
                        className={cn(
                            "space-y-1 border-t border-hairline/60",
                            showImage
                                ? "mt-1.5 pt-1.5 sm:mt-2 sm:pt-2"
                                : "mt-1.5 pt-1.5 sm:mt-2 sm:pt-2",
                        )}
                    >
                        {waiter ? (
                            <div className="flex items-center gap-1 text-[10px] font-medium text-foreground sm:text-[11px]">
                                <div className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-4">
                                    <User className="size-2 sm:size-2.5" />
                                </div>
                                <span className="truncate">
                                    <strong className="font-semibold">
                                        {waiter}
                                    </strong>
                                </span>
                            </div>
                        ) : null}

                        {note ? (
                            <p className="truncate text-[9px] text-slate-gray sm:text-[10px]">
                                {note}
                            </p>
                        ) : null}

                        {total ? (
                            <div className="flex items-center justify-between rounded-md bg-secondary/40 px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px]">
                                <span className="text-[9px] font-medium text-slate-gray sm:text-[10px]">
                                    {tWaiter("runningTab")}
                                </span>
                                <span className="font-semibold text-foreground">
                                    {total}
                                </span>
                            </div>
                        ) : null}

                        {extraStatus ? (
                            <p className="truncate text-[9px] font-semibold text-brand sm:text-[10px]">
                                {extraStatus}
                            </p>
                        ) : null}
                    </div>
                ) : null}
            </div>

            {/* BOTTOM ROW: KITCHEN STATUS & ACTION CTA */}
            <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-hairline pt-1.5 text-[9px] sm:mt-2 sm:pt-2 sm:text-[10px]">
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
