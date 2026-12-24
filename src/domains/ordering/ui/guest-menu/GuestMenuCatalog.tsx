"use client";

import { MessageSquarePlus, Plus, ShoppingBag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
    PublicMenuCategory,
    PublicMenuItem,
} from "@/context/services/qrMenuApi";
import { formatEtb } from "@/lib/money";
import type { GuestGroupedSection } from "./guestMenuTypes";

function GuestMenuItemCard({
    item,
    isAm,
    allowGuestOrders,
    onItemClick,
}: {
    item: PublicMenuItem;
    isAm: boolean;
    allowGuestOrders?: boolean;
    onItemClick: (item: PublicMenuItem) => void;
}) {
    return (
        <div
            onClick={() => onItemClick(item)}
            className="flex cursor-pointer items-center gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-3.5 shadow-xs transition-all hover:shadow-md hover:border-amber-400/60 active:scale-[0.99] group dark:border-slate-700 dark:bg-slate-900 dark:hover:border-amber-500/50"
        >
            <div className="relative size-20 sm:size-24 flex-shrink-0 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                {item.imageUrl ? (
                    <img
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-2xl text-slate-300 dark:text-slate-600">
                        🍲
                    </div>
                )}
                {item.badge ? (
                    <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-900/85 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase backdrop-blur-xs">
                        {item.badge}
                    </span>
                ) : null}
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900 truncate group-hover:text-amber-600 transition-colors dark:text-slate-100 dark:group-hover:text-amber-400">
                        {item.name}
                    </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 line-clamp-2 leading-relaxed dark:text-slate-400">
                    {item.description ||
                        (isAm
                            ? "በጥራት እና ትኩስ ግብአቶች የተዘጋጀ"
                            : "Crafted fresh with premium ingredients")}
                </p>
                <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                        {formatEtb(Number(item.price))}
                    </span>
                    {allowGuestOrders ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-500/20 group-hover:bg-amber-100 transition-colors dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:group-hover:bg-amber-500/25">
                            <Plus className="size-3.5" />
                            {isAm ? "ጨምር" : "Add"}
                        </span>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

function SectionHeading({
    title,
    count,
    isAm,
}: {
    title: string;
    count: number;
    isAm: boolean;
}) {
    return (
        <div className="mb-3.5 flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-slate-800">
            <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-amber-500 shadow-xs" />
                <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-slate-100">
                    {title}
                </h2>
            </div>
            <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {count}{" "}
                {count === 1
                    ? isAm
                        ? "ምግብ"
                        : "item"
                    : isAm
                      ? "ምግቦች"
                      : "items"}
            </span>
        </div>
    );
}

export function GuestMenuCatalog({
    isAm,
    itemsCount,
    categories,
    activeCategory,
    onSelectCategory,
    filteredItems,
    groupedSections,
    allowGuestOrders,
    onItemClick,
    onOpenFeedback,
    cartCount,
    cartTotal,
    onOpenCart,
}: {
    isAm: boolean;
    itemsCount: number;
    categories: PublicMenuCategory[];
    activeCategory: string;
    onSelectCategory: (id: string) => void;
    filteredItems: PublicMenuItem[];
    groupedSections: GuestGroupedSection[] | null;
    allowGuestOrders?: boolean;
    onItemClick: (item: PublicMenuItem) => void;
    onOpenFeedback: () => void;
    cartCount: number;
    cartTotal: number;
    onOpenCart: () => void;
}) {
    return (
        <>
            {/* Sticky Category Tabs */}
            <div className="sticky top-2 z-20 mt-4 mx-4 sm:mx-0 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-2 backdrop-blur-md shadow-xs scrollbar-none dark:border-slate-700 dark:bg-slate-900/95">
                <button
                    onClick={() => onSelectCategory("all")}
                    className={`flex-shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                        activeCategory === "all"
                            ? "bg-amber-600 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                >
                    {isAm ? "ሁሉም" : "All"} ({itemsCount})
                </button>
                {categories.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => onSelectCategory(cat.id)}
                        className={`flex-shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                            activeCategory === cat.id
                                ? "bg-amber-600 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        }`}
                    >
                        {cat.name} ({cat.itemsCount})
                    </button>
                ))}
            </div>

            {/* Menu Item Cards: Categorized & Responsive 2-Column Grid */}
            <main className="mt-5 px-4 sm:px-0">
                {filteredItems.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white py-12 px-6 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900">
                        <div className="text-3xl">🍲</div>
                        <h3 className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                            {isAm ? "ምንም ምግብ አልተገኘም" : "No dishes found"}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {isAm
                                ? "የፍለጋ ቃልዎን ወይም ማጣሪያዎችን ይቀይሩ።"
                                : "Try adjusting your search terms or dietary filters."}
                        </p>
                    </div>
                ) : groupedSections && groupedSections.length > 0 ? (
                    <div className="space-y-8">
                        {groupedSections.map(section => (
                            <section
                                key={section.category.id}
                                id={`cat-section-${section.category.id}`}
                                className="scroll-mt-24"
                            >
                                <SectionHeading
                                    title={section.category.name}
                                    count={section.items.length}
                                    isAm={isAm}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                    {section.items.map(item => (
                                        <GuestMenuItemCard
                                            key={item.id}
                                            item={item}
                                            isAm={isAm}
                                            allowGuestOrders={allowGuestOrders}
                                            onItemClick={onItemClick}
                                        />
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {activeCategory !== "all" ? (
                            <SectionHeading
                                title={
                                    categories.find(
                                        c => c.id === activeCategory,
                                    )?.name || (isAm ? "ምግቦች" : "Dishes")
                                }
                                count={filteredItems.length}
                                isAm={isAm}
                            />
                        ) : null}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                            {filteredItems.map(item => (
                                <GuestMenuItemCard
                                    key={item.id}
                                    item={item}
                                    isAm={isAm}
                                    allowGuestOrders={allowGuestOrders}
                                    onItemClick={onItemClick}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </main>

            {/* Share Your Feedback — available with or without ordering */}
            <section className="mt-5 px-4 sm:px-0">
                <div className="flex flex-col items-center gap-3 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-50 to-white p-6 text-center shadow-xs dark:border-amber-500/25 dark:from-amber-500/10 dark:to-slate-900">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                        <MessageSquarePlus className="size-6" />
                    </div>
                    <div>
                        <h2 className="text-sm font-black text-slate-900 dark:text-slate-50">
                            {isAm
                                ? "መስተንግዶአችን እንዴት ነበር?"
                                : "How was your experience?"}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {isAm
                                ? "ደረጃ እና አስተያየት ይስጡ — በቀጥታ ለአስተዳደሩ ይደርሳል። ትዕዛዝ አያስፈልግም።"
                                : "Share a rating and a comment — it goes straight to management. No order needed."}
                        </p>
                    </div>
                    <Button
                        onClick={onOpenFeedback}
                        className="rounded-full bg-amber-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
                    >
                        <Star className="size-3.5" />
                        <span>{isAm ? "አስተያየት ስጥ" : "Leave Feedback"}</span>
                    </Button>
                </div>
            </section>

            {/* Floating Bottom Cart Bar */}
            {cartCount > 0 ? (
                <div className="fixed bottom-5 left-4 right-4 z-40 max-w-md md:max-w-lg mx-auto">
                    <button
                        onClick={onOpenCart}
                        className="flex w-full items-center justify-between rounded-full bg-slate-950 px-6 py-4 text-white shadow-2xl ring-1 ring-white/20 transition-all hover:scale-[1.02] active:scale-95"
                    >
                        <div className="flex items-center gap-3">
                            <span className="flex size-7 items-center justify-center rounded-full bg-amber-500 text-xs font-black text-slate-950">
                                {cartCount}
                            </span>
                            <span className="text-sm font-bold">
                                {isAm ? "ትዕዛዙን ይመርምሩ" : "Review Order"}
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <span className="text-base font-extrabold text-amber-400">
                                {formatEtb(cartTotal)}
                            </span>
                            <ShoppingBag className="size-5 text-white/80" />
                        </div>
                    </button>
                </div>
            ) : null}
        </>
    );
}
