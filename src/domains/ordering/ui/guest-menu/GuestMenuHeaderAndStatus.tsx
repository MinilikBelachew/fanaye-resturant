"use client";

import {
    BellRing,
    Clock,
    Plus,
    Search,
    Sparkles,
    Star,
    Wifi,
    X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import type {
    PublicActiveSession,
    PublicMenuItem,
    PublicTableMenuResponse,
    QrMenuConfig,
} from "@/context/services/qrMenuApi";
import { formatDietaryTagLabel } from "@/domains/catalog/application/dietaryTags";
import { formatEtb } from "@/lib/money";

export function GuestMenuHeaderAndStatus({
    isAm,
    tenant,
    table,
    config,
    activeSession,
    search,
    onChangeSearch,
    dietaryTags,
    selectedDiet,
    onSelectDiet,
    featured,
    onOpenFeedback,
    onOpenWifi,
    onOpenService,
    onItemClick,
}: {
    isAm: boolean;
    tenant?: PublicTableMenuResponse["tenant"];
    table?: PublicTableMenuResponse["table"];
    config?: QrMenuConfig;
    activeSession?: PublicActiveSession | null;
    search: string;
    onChangeSearch: (q: string) => void;
    dietaryTags: string[];
    selectedDiet: string;
    onSelectDiet: (diet: string) => void;
    featured: PublicMenuItem[];
    onOpenFeedback: () => void;
    onOpenWifi: () => void;
    onOpenService: () => void;
    onItemClick: (item: PublicMenuItem) => void;
}) {
    return (
        <>
            {/* Top Cover Banner */}
            <header className="relative h-56 sm:h-64 md:h-72 w-full overflow-hidden bg-slate-900 sm:rounded-3xl sm:shadow-lg sm:border sm:border-slate-200/50 dark:border-slate-700/60">
                {config?.coverImageUrl ? (
                    <img
                        src={config.coverImageUrl}
                        alt="Restaurant Cover"
                        className="h-full w-full object-cover brightness-[0.65]"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-r from-amber-700 via-rose-700 to-slate-900 text-white">
                        <Sparkles className="size-12 animate-pulse" />
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

                {/* Top Navbar */}
                <div className="absolute top-4 sm:top-5 left-4 sm:left-6 right-4 sm:right-6 flex items-center justify-between z-10">
                    {/* Table Badge */}
                    <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md border border-white/15">
                        <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{table?.displayName}</span>
                        {table?.locationName ? (
                            <span className="text-white/70">
                                · {table.locationName}
                            </span>
                        ) : null}
                    </div>

                    {/* Wi-Fi & Bell Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onOpenFeedback}
                            className="flex size-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/30 transition-colors"
                            title={isAm ? "አስተያየት ይስጡ" : "Leave feedback"}
                        >
                            <Star className="size-4" />
                        </button>

                        {config?.wifiSsid ? (
                            <button
                                onClick={onOpenWifi}
                                className="flex size-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/30 transition-colors"
                                title={
                                    isAm ? "የእንግዳ ዋይፋይ እይ" : "View Guest Wi-Fi"
                                }
                            >
                                <Wifi className="size-4" />
                            </button>
                        ) : null}

                        <button
                            onClick={onOpenService}
                            className="flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-md active:scale-95 transition-all"
                        >
                            <BellRing className="size-3.5" />
                            <span>{isAm ? "አገልግሎት" : "Service"}</span>
                        </button>
                    </div>
                </div>

                {/* Title & Subtitle */}
                <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 text-white">
                    <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-wider">
                        <Sparkles className="size-3.5" />
                        <span>{tenant?.name}</span>
                    </div>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-black leading-tight drop-shadow-sm">
                        {config?.welcomeMessage ||
                            (isAm ? "የመመገቢያ ሜኑ" : "Dine-In Menu")}
                    </h1>
                    <p className="mt-0.5 text-xs sm:text-sm text-white/80 line-clamp-1 max-w-xl">
                        {config?.subtitle ||
                            (isAm
                                ? "ማንኛውንም ምግብ በመንካት በቀጥታ ከጠረጴዛዎ ያዙ"
                                : "Tap any dish to customize & order directly from your table")}
                    </p>
                </div>
            </header>

            {/* Active Table Order Status (if existing orders) */}
            {activeSession && activeSession.items.length > 0 ? (
                <section className="mx-4 sm:mx-0 mt-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-950 shadow-xs dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-100">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold">
                            <Clock className="size-4 text-amber-600 animate-spin dark:text-amber-400" />
                            <span>
                                {isAm
                                    ? `ጠረጴዛ ${table?.displayNumber || ""} ንቁ ትዕዛዝ`
                                    : `Table ${table?.displayNumber || ""} Active Order`}
                            </span>
                        </div>
                        <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase dark:bg-amber-500 dark:text-slate-950">
                            {activeSession.status}
                        </span>
                    </div>
                    <div className="mt-2.5 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                        {activeSession.items.slice(0, 3).map(line => (
                            <div
                                key={line.id}
                                className="flex items-center justify-between"
                            >
                                <span>
                                    {line.quantity}x {line.name}
                                </span>
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {line.state.replace(/_/g, " ")}
                                </span>
                            </div>
                        ))}
                        {activeSession.items.length > 3 ? (
                            <p className="text-[10px] text-slate-500 pt-0.5 dark:text-slate-400">
                                {isAm
                                    ? `+ ${activeSession.items.length - 3} ተጨማሪ በኩሽና ውስጥ`
                                    : `+ ${activeSession.items.length - 3} more item(s) in kitchen`}
                            </p>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* Search Input */}
            <div className="px-4 sm:px-0 pt-3.5">
                <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-3.5 size-4 text-slate-400 dark:text-slate-500" />
                    <Input
                        type="search"
                        value={search}
                        onChange={e => onChangeSearch(e.target.value)}
                        placeholder={
                            isAm
                                ? "ጥብስ፣ ቡና፣ ፓስታ፣ መጠጦች ይፈልጉ..."
                                : "Search tibs, buna, pasta, cocktails…"
                        }
                        className="w-full rounded-2xl border border-slate-200/80 bg-white py-2.5 pr-4 pl-10 text-xs sm:text-sm shadow-xs placeholder:text-slate-400 focus-visible:ring-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                    {search ? (
                        <button
                            onClick={() => onChangeSearch("")}
                            className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                            <X className="size-4" />
                        </button>
                    ) : null}
                </div>
            </div>

            {/* Dietary Filter Pills — restaurant-defined tags */}
            {dietaryTags.length > 0 ? (
                <div className="flex gap-2 overflow-x-auto px-4 sm:px-0 pt-3 pb-1 scrollbar-none">
                    {[
                        {
                            id: "ALL",
                            label: isAm ? "ሁሉም ምግቦች" : "All Items",
                        },
                        ...dietaryTags.map(tag => ({
                            id: tag,
                            label: formatDietaryTagLabel(tag),
                        })),
                    ].map(filter => (
                        <button
                            key={filter.id}
                            onClick={() => onSelectDiet(filter.id)}
                            className={`flex-shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                selectedDiet === filter.id
                                    ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                                    : "bg-white text-slate-600 border border-slate-200/70 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800"
                            }`}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            ) : null}

            {/* Featured / Chef's Highlights */}
            {featured.length > 0 && !search && selectedDiet === "ALL" ? (
                <section className="mt-5 px-4 sm:px-0">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 dark:text-slate-400">
                            <Sparkles className="size-3.5 text-amber-500" />
                            {isAm ? "የሼፉ ምርጦች" : "Chef's Recommendations"}
                        </h2>
                        <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            {isAm ? "ይሞክሩት" : "Must Try"}
                        </span>
                    </div>

                    <div className="mt-2.5 flex gap-3.5 overflow-x-auto pb-2 scrollbar-none">
                        {featured.map(item => (
                            <div
                                key={item.id}
                                onClick={() => onItemClick(item)}
                                className="flex-shrink-0 w-44 sm:w-48 cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-xs transition-all hover:shadow-md hover:border-amber-400/60 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-amber-500/50"
                            >
                                <div className="relative h-28 w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                                    {item.imageUrl ? (
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                            loading="lazy"
                                            decoding="async"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-xl text-slate-300 dark:text-slate-600">
                                            🍽️
                                        </div>
                                    )}
                                    <span className="absolute top-1.5 left-1.5 rounded-md bg-amber-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                                        {isAm ? "ልዩ" : "Special"}
                                    </span>
                                </div>
                                <h3 className="mt-2 text-xs sm:text-sm font-bold text-slate-900 truncate dark:text-slate-100">
                                    {item.name}
                                </h3>
                                <div className="mt-1 flex items-center justify-between">
                                    <span className="text-xs sm:text-sm font-bold text-amber-600 dark:text-amber-400">
                                        {formatEtb(Number(item.price))}
                                    </span>
                                    {config?.allowGuestOrders ? (
                                        <span className="flex size-6 items-center justify-center rounded-full bg-slate-900 text-white shadow-xs hover:bg-amber-600 transition-colors dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">
                                            <Plus className="size-3.5" />
                                        </span>
                                    ) : null}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            ) : null}
        </>
    );
}
