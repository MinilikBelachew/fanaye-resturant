import {
    Coffee,
    Minus,
    Plus,
    SlidersHorizontal,
    UtensilsCrossed,
} from "lucide-react";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { type OrderMenuState } from "./useOrderMenu";

export default function MenuGrid({ order }: { order: OrderMenuState }) {
    const {
        tCommon,
        tExtra,
        isDispatcher,
        data,
        isLoading,
        isError,
        hideImages,
        counts,
        filteredItems,
        selectItem,
        openCustomize,
        changeQty,
    } = order;
    return (
        <main className="sidebar-scroll min-w-0 flex-1 overflow-y-auto p-2.5 pb-28 sm:p-4 md:p-5 md:pb-5">
            {isLoading ? (
                <div className="flex h-72 flex-col items-center justify-center gap-3">
                    <RestorchLoader
                        size="lg"
                        label={tExtra("loadingCatalog")}
                    />
                </div>
            ) : isError ? (
                <div className="flex h-64 flex-col items-center justify-center gap-3 text-destructive">
                    <p className="font-semibold">
                        {isDispatcher
                            ? tExtra("loadMenuCallError")
                            : tExtra("loadMenuTableError")}
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.location.reload()}
                    >
                        {tExtra("retry")}
                    </Button>
                </div>
            ) : filteredItems.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center gap-2 text-center text-slate-gray">
                    <UtensilsCrossed className="size-8 opacity-40" />
                    <p className="text-[15px] font-medium text-foreground">
                        {tExtra("noDishesFound")}
                    </p>
                    <p className="text-[13px]">{tExtra("tryClearSearch")}</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-4">
                    {filteredItems.map(item => {
                        const count = counts.get(item.id) ?? 0;
                        const hasCustom = item.modifierGroups.length > 0;
                        const inTicket = count > 0;
                        const canSelectCard =
                            item.available && (!inTicket || hasCustom);

                        const priceBlock = (
                            <div className="min-w-0">
                                <span className="text-[12px] sm:text-[13px] font-semibold text-foreground whitespace-nowrap">
                                    {formatEtb(item.price)}
                                </span>
                                {data?.isVip ? (
                                    <span className="ml-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                        VIP
                                    </span>
                                ) : item.priceRuleName ? (
                                    <span className="ml-1 text-[10px] font-semibold text-sky-700 dark:text-sky-400">
                                        {item.priceRuleName}
                                    </span>
                                ) : null}
                                {!data?.isVip &&
                                item.basePrice != null &&
                                item.basePrice !== item.price ? (
                                    <span className="ml-1 text-[10px] text-slate-gray line-through">
                                        {formatEtb(item.basePrice)}
                                    </span>
                                ) : null}
                            </div>
                        );

                        const actionBlock = (
                            <div className="flex items-center gap-1 shrink-0">
                                {hasCustom && item.available ? (
                                    <button
                                        type="button"
                                        onClick={() => openCustomize(item)}
                                        className="flex size-7 items-center justify-center rounded-full border border-hairline bg-secondary/50 text-slate-gray transition-colors hover:bg-accent hover:text-foreground"
                                        title={tExtra("dishOptionsTitle")}
                                    >
                                        <SlidersHorizontal className="size-3.5" />
                                    </button>
                                ) : null}

                                {inTicket && item.available ? (
                                    <div className="flex items-center gap-0.5 rounded-full border border-brand-border bg-card p-0.5 shadow-xs">
                                        <button
                                            type="button"
                                            className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
                                            onClick={() =>
                                                changeQty(item.id, -1)
                                            }
                                            aria-label={tExtra("decreaseQty")}
                                        >
                                            <Minus className="size-3.5" />
                                        </button>
                                        <span className="w-4 text-center text-[12px] font-bold text-foreground">
                                            {count}
                                        </span>
                                        <button
                                            type="button"
                                            className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
                                            onClick={() =>
                                                changeQty(item.id, 1)
                                            }
                                            aria-label={tExtra("increaseQty")}
                                        >
                                            <Plus className="size-3.5" />
                                        </button>
                                    </div>
                                ) : item.available ? (
                                    <button
                                        type="button"
                                        onClick={() => selectItem(item)}
                                        className="flex h-7 items-center gap-0.5 rounded-full bg-primary/10 px-2.5 text-[12px] font-semibold text-primary transition-all hover:bg-primary hover:text-white"
                                    >
                                        <Plus className="size-3.5" />
                                        <span>{tCommon("add")}</span>
                                    </button>
                                ) : null}
                            </div>
                        );

                        return (
                            <article
                                key={item.id}
                                className={cn(
                                    "group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card transition-all duration-200",
                                    !item.available
                                        ? "border-hairline opacity-60 grayscale select-none"
                                        : inTicket
                                          ? "border-brand/60 shadow-md ring-2 ring-brand/20 bg-card"
                                          : "border-hairline hover:border-brand-border hover:shadow-subtle",
                                )}
                            >
                                {/* Compact image on phone/tablet — hidden when hideImages is on */}
                                {!hideImages ? (
                                    <div
                                        className={cn(
                                            "relative h-[88px] w-full overflow-hidden bg-muted/40 sm:h-[100px] md:h-[112px] lg:aspect-[16/10] lg:h-auto",
                                            canSelectCard && "cursor-pointer",
                                        )}
                                        onClick={() => {
                                            if (canSelectCard) selectItem(item);
                                        }}
                                    >
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                loading="lazy"
                                                decoding="async"
                                                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                onError={e => {
                                                    (
                                                        e.currentTarget as HTMLElement
                                                    ).style.display = "none";
                                                }}
                                            />
                                        ) : (
                                            <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-secondary/60 to-accent/40 text-slate-gray">
                                                {item.category
                                                    .toLowerCase()
                                                    .includes("barista") ||
                                                item.category
                                                    .toLowerCase()
                                                    .includes("drink") ? (
                                                    <Coffee className="size-6 opacity-60 sm:size-7" />
                                                ) : (
                                                    <UtensilsCrossed className="size-6 opacity-60 sm:size-7" />
                                                )}
                                                <span className="mt-0.5 text-[9px] font-medium tracking-wide uppercase opacity-70 sm:text-[10px]">
                                                    {item.category}
                                                </span>
                                            </div>
                                        )}

                                        <div className="absolute top-1.5 left-1.5 flex max-w-[55%] items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-white/95 backdrop-blur-md sm:text-[10px]">
                                            <span className="truncate">
                                                {item.category}
                                            </span>
                                        </div>

                                        {inTicket ? (
                                            <div className="absolute top-1.5 right-1.5 flex items-center gap-1 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground shadow-sm sm:text-[10px]">
                                                <span>
                                                    {tExtra("inOrderBadge", {
                                                        count,
                                                    })}
                                                </span>
                                            </div>
                                        ) : null}

                                        {!item.available ? (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/60 font-bold text-destructive backdrop-blur-[2px]">
                                                <span className="rounded-full bg-destructive/20 px-2.5 py-0.5 text-[10px] tracking-wider uppercase text-white">
                                                    {tExtra("soldOut")}
                                                </span>
                                            </div>
                                        ) : null}
                                    </div>
                                ) : null}

                                <div className="flex flex-1 flex-col justify-between p-2 sm:p-2.5">
                                    <div
                                        className={
                                            canSelectCard
                                                ? "cursor-pointer"
                                                : undefined
                                        }
                                        onClick={() => {
                                            if (canSelectCard) selectItem(item);
                                        }}
                                    >
                                        {hideImages ? (
                                            <div className="mb-1.5 flex items-center justify-between gap-1.5">
                                                <span className="truncate rounded-full bg-secondary px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-gray">
                                                    {item.category}
                                                </span>
                                                {!item.available ? (
                                                    <span className="shrink-0 rounded-full bg-destructive/15 px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider uppercase text-destructive">
                                                        {tExtra("soldOut")}
                                                    </span>
                                                ) : inTicket ? (
                                                    <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[9.5px] font-bold text-primary-foreground">
                                                        {tExtra(
                                                            "inOrderBadge",
                                                            { count },
                                                        )}
                                                    </span>
                                                ) : null}
                                            </div>
                                        ) : null}
                                        <h3 className="truncate text-[12.5px] font-semibold text-foreground transition-colors group-hover:text-primary sm:text-[13px]">
                                            {item.name}
                                        </h3>
                                        <p className="mt-0.5 line-clamp-1 text-[10.5px] leading-snug text-slate-gray sm:text-[11px]">
                                            {item.description || (
                                                <span className="italic opacity-50">
                                                    {tExtra("freshlyPrepared")}
                                                </span>
                                            )}
                                        </p>
                                        {item.available &&
                                        item.remainingQty != null ? (
                                            <p className="mt-0.5 text-[10px] font-semibold text-amber-700">
                                                {item.remainingQty}{" "}
                                                {tExtra("leftSuffix")}
                                            </p>
                                        ) : null}
                                    </div>

                                    <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-hairline/60 pt-1.5">
                                        {priceBlock}
                                        {actionBlock}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </main>
    );
}
