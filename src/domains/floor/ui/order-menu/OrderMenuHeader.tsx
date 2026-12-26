import {
    ArrowLeft,
    Image as ImageIcon,
    ImageOff,
    Receipt,
    Search,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { type OrderMenuState } from "./useOrderMenu";

export default function OrderMenuHeader({ order }: { order: OrderMenuState }) {
    const {
        tableLabel,
        onClose,
        t,
        tExtra,
        isDispatcher,
        data,
        searchQuery,
        setSearchQuery,
        setMobileTicketOpen,
        hideImages,
        toggleHideImages,
        pieceCount,
        basketTotal,
    } = order;
    return (
        <header className="flex h-14 sm:h-16 shrink-0 items-center justify-between border-b border-hairline bg-card/95 px-3 sm:px-4 md:px-6 backdrop-blur-md gap-2">
            {/* Left: Back button + Table Title */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    className="size-8 sm:h-9 sm:w-auto sm:px-3 p-0 rounded-full text-slate-gray hover:bg-secondary hover:text-foreground shrink-0"
                >
                    <ArrowLeft className="size-4" />
                    <span className="hidden md:inline text-[13px] font-semibold ml-1.5">
                        {isDispatcher
                            ? tExtra("backToCall")
                            : tExtra("backToTable")}
                    </span>
                </Button>
                <div className="hidden sm:block h-5 w-px bg-hairline shrink-0" />
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className="text-[14px] sm:text-[15px] font-semibold tracking-tight text-foreground truncate max-w-[100px] sm:max-w-[160px] md:max-w-none">
                        {tableLabel}
                    </span>
                    <span
                        className={cn(
                            "hidden items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase sm:inline-flex shrink-0",
                            "bg-primary-soft text-primary",
                        )}
                    >
                        {isDispatcher
                            ? tExtra("callPickupBadge")
                            : tExtra("takeOrderBadge")}
                    </span>
                    {data?.activePeriod ? (
                        <span className="hidden rounded-full bg-secondary px-2.5 py-0.5 text-[10.5px] font-medium text-slate-gray lg:inline-flex shrink-0">
                            {data.activePeriod.name}
                        </span>
                    ) : null}
                </div>
            </div>

            {/* Center: Search Bar (Flexibly sized for mobile, tablet, and web) */}
            <div className="relative flex-1 max-w-[180px] sm:max-w-xs md:max-w-sm lg:max-w-md mx-1 sm:mx-2">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 sm:left-3 size-3.5 sm:size-4 -translate-y-1/2 text-slate-gray" />
                <Input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder={t("searchDishes")}
                    className="h-8 sm:h-9 w-full rounded-full border-transparent bg-secondary/70 pr-7 sm:pr-8 pl-8 sm:pl-9 text-[12px] sm:text-[13px] placeholder:text-slate-gray/70 focus:border-primary-border focus:bg-card"
                />
                {searchQuery ? (
                    <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute top-1/2 right-2 sm:right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-gray hover:text-foreground"
                    >
                        <X className="size-3 sm:size-3.5" />
                    </button>
                ) : null}
            </div>

            {/* Right: Hide images + ticket + Close */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                    type="button"
                    onClick={toggleHideImages}
                    aria-pressed={hideImages}
                    title={
                        hideImages
                            ? tExtra("showImagesTitle")
                            : tExtra("hideImagesTitle")
                    }
                    className={cn(
                        "flex size-8 sm:h-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full border text-slate-gray transition-colors shrink-0",
                        hideImages
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-hairline bg-card hover:bg-accent hover:text-foreground",
                    )}
                >
                    {hideImages ? (
                        <ImageOff className="size-3.5 sm:size-4" />
                    ) : (
                        <ImageIcon className="size-3.5 sm:size-4" />
                    )}
                    <span className="hidden sm:inline text-[11px] font-semibold">
                        {hideImages
                            ? tExtra("imagesOff")
                            : tExtra("imagesLabel")}
                    </span>
                </button>

                {pieceCount > 0 ? (
                    <button
                        type="button"
                        onClick={() => setMobileTicketOpen(true)}
                        className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-primary px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-primary-deep active:scale-95 lg:hidden"
                    >
                        <Receipt className="size-3.5" />
                        <span>{pieceCount}</span>
                        <span className="hidden sm:inline opacity-90">
                            · {formatEtb(basketTotal)}
                        </span>
                    </button>
                ) : null}

                <button
                    type="button"
                    aria-label={tExtra("closeAria")}
                    className="flex size-8 sm:size-9 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-accent hover:text-foreground shrink-0"
                    onClick={onClose}
                >
                    <X className="size-4 sm:size-5" />
                </button>
            </div>
        </header>
    );
}
