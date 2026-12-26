import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { type OrderMenuState } from "./useOrderMenu";

export default function CategoryBar({ order }: { order: OrderMenuState }) {
    const {
        t,
        tExtra,
        menuItems,
        lines,
        selectedCategory,
        setSelectedCategory,
        categoryNavRef,
        canScrollLeft,
        canScrollRight,
        scrollCategories,
        counts,
        categories,
    } = order;
    return (
        <div className="relative shrink-0 border-b border-hairline bg-card/75 backdrop-blur-sm">
            {/* Desktop Left Scroll Chevron */}
            {canScrollLeft ? (
                <div className="hidden lg:flex absolute left-0 top-0 bottom-0 z-10 items-center pl-2 bg-gradient-to-r from-card via-card/90 to-transparent pr-4 pointer-events-auto animate-in fade-in duration-150">
                    <button
                        type="button"
                        onClick={() => scrollCategories("left")}
                        className="size-7 rounded-full border border-hairline bg-card shadow-xs flex items-center justify-center text-slate-gray hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
                        aria-label={tExtra("scrollLeftAria")}
                    >
                        <ChevronLeft className="size-4" />
                    </button>
                </div>
            ) : null}

            {/* Desktop Right Scroll Chevron */}
            {canScrollRight ? (
                <div className="hidden lg:flex absolute right-0 top-0 bottom-0 z-10 items-center pr-2 bg-gradient-to-l from-card via-card/90 to-transparent pl-4 pointer-events-auto animate-in fade-in duration-150">
                    <button
                        type="button"
                        onClick={() => scrollCategories("right")}
                        className="size-7 rounded-full border border-hairline bg-card shadow-xs flex items-center justify-center text-slate-gray hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
                        aria-label={tExtra("scrollRightAria")}
                    >
                        <ChevronRight className="size-4" />
                    </button>
                </div>
            ) : null}

            <nav
                ref={categoryNavRef}
                onWheel={e => {
                    if (e.deltaY !== 0 && categoryNavRef.current) {
                        categoryNavRef.current.scrollLeft += e.deltaY;
                    }
                }}
                className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 scroll-smooth overscroll-x-contain touch-pan-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
                <button
                    type="button"
                    onClick={() => setSelectedCategory("ALL")}
                    className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all duration-150",
                        selectedCategory === "ALL"
                            ? "bg-primary text-white shadow-sm"
                            : "border border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <span>{t("allItems")}</span>
                    <span
                        className={cn(
                            "rounded-full px-1.5 py-0.2 text-[11px] font-bold",
                            selectedCategory === "ALL"
                                ? "bg-white/25 text-white"
                                : "bg-secondary text-slate-gray",
                        )}
                    >
                        {menuItems.length}
                    </span>
                </button>

                {lines.length > 0 ? (
                    <button
                        type="button"
                        onClick={() => setSelectedCategory("__IN_ORDER__")}
                        className={cn(
                            "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-150 active:scale-95",
                            selectedCategory === "__IN_ORDER__"
                                ? "bg-amber-500 text-white shadow-xs"
                                : "border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20",
                        )}
                    >
                        <ShoppingBag className="size-3.5" />
                        <span>{t("inOrder")}</span>
                        <span className="rounded-full bg-black/15 px-1.5 py-0.2 text-[11px] font-bold">
                            {counts.size}
                        </span>
                    </button>
                ) : null}

                {categories.map(cat => {
                    const count = menuItems.filter(
                        item =>
                            item.category.toLowerCase() ===
                            cat.name.toLowerCase(),
                    ).length;
                    const isActive =
                        selectedCategory.toLowerCase() ===
                        cat.name.toLowerCase();
                    return (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.name)}
                            className={cn(
                                "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all duration-150",
                                isActive
                                    ? "bg-primary text-white shadow-sm"
                                    : "border border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                            )}
                        >
                            <span>{cat.name}</span>
                            <span
                                className={cn(
                                    "rounded-full px-1.5 py-0.2 text-[11px] font-bold",
                                    isActive
                                        ? "bg-white/25 text-white"
                                        : "bg-secondary text-slate-gray",
                                )}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}
