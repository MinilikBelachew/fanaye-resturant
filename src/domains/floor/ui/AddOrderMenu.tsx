"use client";

import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import {
    ArrowLeft,
    ChefHat,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Coffee,
    Image as ImageIcon,
    ImageOff,
    Minus,
    Plus,
    Receipt,
    Search,
    ShoppingBag,
    SlidersHorizontal,
    Trash2,
    UtensilsCrossed,
    X,
} from "lucide-react";
import {
    useConfirmOrderMutation,
    useWaiterMenuQuery,
} from "@/context/services/ordersApi";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import CustomizeItemSheet from "@/domains/floor/ui/CustomizeItemSheet";
import { unitPriceFor, type MenuItem } from "@/domains/catalog/domain/menu";
import {
    formatModifiers,
    modifiersComplete,
    type SelectedModifier,
} from "@/domains/catalog/domain/modifiers";
import { toCatalogMenuItem } from "@/domains/ordering/application/mapWaiterMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createId } from "@/lib/ids";
import { formatEtb } from "@/lib/money";
import {
    ServingGroupType,
    formatInstructionWithTray,
} from "@/domains/fulfillment/application/servingGroup";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

type BasketLine = {
    id: string;
    menuItemId: string;
    quantity: number;
    instruction: string;
    servingGroup?: ServingGroupType;
    itemInstructions?: string[];
    itemServingGroups?: ServingGroupType[];
    modifiers: SelectedModifier[];
};

function emptyLine(item: MenuItem): BasketLine {
    return {
        id: createId("line"),
        menuItemId: item.id,
        quantity: 1,
        instruction: "",
        servingGroup: "separate",
        itemInstructions: [""],
        itemServingGroups: ["separate"],
        modifiers: [],
    };
}

function needsOptions(item: MenuItem) {
    return item.modifierGroups.some(
        group => group.min > 0 || group.kind === "choice",
    );
}

export default function AddOrderMenu({
    tableSessionId,
    roomSessionId,
    outsideOrderId,
    expectedVersion,
    tableLabel = "Table",
    variant = "waiter",
    onClose,
}: {
    tableSessionId?: string;
    roomSessionId?: string;
    outsideOrderId?: string;
    expectedVersion: number;
    tableLabel?: string;
    /** Waiter table flow vs dispatcher call-pickup flow (copy + accents). */
    variant?: "waiter" | "dispatcher";
    onClose: () => void;
}) {
    const t = useTranslations("waiter");
    const tCommon = useTranslations("common");
    const isDispatcher = variant === "dispatcher";
    const { data, isLoading, isError } = useWaiterMenuQuery(
        tableSessionId ? { tableSessionId } : {},
    );
    const [confirmOrder, { isLoading: sending }] = useConfirmOrderMutation();
    const menuItems = useMemo(
        () => (data?.items ?? []).map(toCatalogMenuItem),
        [data],
    );

    const [lines, setLines] = useState<BasketLine[]>([]);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [draft, setDraft] = useState<BasketLine | null>(null);
    const [error, setError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
    const [mobileTicketOpen, setMobileTicketOpen] = useState(false);
    const [hideImages, setHideImages] = useState(() => {
        if (typeof window === "undefined") return false;
        try {
            return (
                window.localStorage.getItem("waiter-menu-hide-images") === "1"
            );
        } catch {
            return false;
        }
    });

    function toggleHideImages() {
        setHideImages(prev => {
            const next = !prev;
            try {
                window.localStorage.setItem(
                    "waiter-menu-hide-images",
                    next ? "1" : "0",
                );
            } catch {
                /* ignore */
            }
            return next;
        });
    }

    const categoryNavRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollButtons = useCallback(() => {
        const el = categoryNavRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 6);
        setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 6);
    }, []);

    useEffect(() => {
        const el = categoryNavRef.current;
        if (!el) return;
        updateScrollButtons();
        el.addEventListener("scroll", updateScrollButtons, { passive: true });
        window.addEventListener("resize", updateScrollButtons);
        return () => {
            el.removeEventListener("scroll", updateScrollButtons);
            window.removeEventListener("resize", updateScrollButtons);
        };
    }, [updateScrollButtons]);

    function scrollCategories(direction: "left" | "right") {
        const el = categoryNavRef.current;
        if (!el) return;
        const distance = 260;
        el.scrollBy({
            left: direction === "left" ? -distance : distance,
            behavior: "smooth",
        });
    }

    const editing = draft;
    const editingItem = editing
        ? menuItems.find(item => item.id === editing.menuItemId)
        : undefined;

    // Map counts of items in basket
    const counts = useMemo(() => {
        const map = new Map<string, number>();
        for (const line of lines) {
            map.set(
                line.menuItemId,
                (map.get(line.menuItemId) ?? 0) + line.quantity,
            );
        }
        return map;
    }, [lines]);

    // Categories list
    const categories = useMemo(() => {
        const cats = data?.categories ?? [];
        return cats.slice().sort((a, b) => a.sortOrder - b.sortOrder);
    }, [data]);

    // Filtered items based on active category and search
    const filteredItems = useMemo(() => {
        let result = menuItems;

        if (selectedCategory === "__IN_ORDER__") {
            const inOrderIds = new Set(lines.map(l => l.menuItemId));
            result = result.filter(item => inOrderIds.has(item.id));
        } else if (selectedCategory !== "ALL") {
            result = result.filter(
                item =>
                    item.category.toLowerCase() ===
                    selectedCategory.toLowerCase(),
            );
        }

        const query = searchQuery.trim().toLowerCase();
        if (query) {
            result = result.filter(
                item =>
                    item.name.toLowerCase().includes(query) ||
                    item.description.toLowerCase().includes(query) ||
                    item.category.toLowerCase().includes(query),
            );
        }

        return result;
    }, [menuItems, selectedCategory, searchQuery, lines]);

    const pieceCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const basketTotal = lines.reduce((sum, line) => {
        const item = menuItems.find(entry => entry.id === line.menuItemId);
        if (!item) return sum;
        return sum + unitPriceFor(item, line.modifiers) * line.quantity;
    }, 0);

    function lastLine(menuItemId: string) {
        return [...lines]
            .reverse()
            .find(line => line.menuItemId === menuItemId);
    }

    function addLine(item: MenuItem, customize = false) {
        const line = emptyLine(item);
        setLines(current => [...current, line]);
        if (customize || needsOptions(item)) {
            setDraft(line);
            setEditingId(line.id);
        }
    }

    function selectItem(item: MenuItem) {
        if (!item.available) return;
        const existing = lastLine(item.id);
        if (!existing) {
            addLine(item, needsOptions(item));
            return;
        }
        if (item.modifierGroups.length > 0) {
            setDraft({ ...existing });
            setEditingId(existing.id);
            return;
        }
        changeLineQty(existing.id, 1);
    }

    function openCustomize(item: MenuItem) {
        if (!item.available) return;
        const existing = lastLine(item.id);
        if (!existing) {
            addLine(item, true);
            return;
        }
        setDraft({ ...existing });
        setEditingId(existing.id);
    }

    function changeQty(menuItemId: string, delta: number) {
        const existing = lastLine(menuItemId);
        if (!existing && delta > 0) {
            const item = menuItems.find(entry => entry.id === menuItemId);
            if (item) addLine(item);
            return;
        }
        if (!existing) return;
        changeLineQty(existing.id, delta);
    }

    function changeLineQty(lineId: string, delta: number) {
        setLines(current => {
            const line = current.find(l => l.id === lineId);
            if (!line) return current;
            const nextQty = line.quantity + delta;
            if (nextQty <= 0) {
                return current.filter(l => l.id !== lineId);
            }
            return current.map(l => {
                if (l.id !== lineId) return l;
                let nextInstructions = l.itemInstructions
                    ? [...l.itemInstructions]
                    : [l.instruction];
                let nextServingGroups = l.itemServingGroups
                    ? [...l.itemServingGroups]
                    : [l.servingGroup ?? "separate"];
                while (nextInstructions.length < nextQty) {
                    nextInstructions.push("");
                }
                while (nextServingGroups.length < nextQty) {
                    nextServingGroups.push(l.servingGroup ?? "separate");
                }
                if (nextInstructions.length > nextQty) {
                    nextInstructions = nextInstructions.slice(0, nextQty);
                }
                if (nextServingGroups.length > nextQty) {
                    nextServingGroups = nextServingGroups.slice(0, nextQty);
                }
                return {
                    ...l,
                    quantity: nextQty,
                    itemInstructions: nextInstructions,
                    itemServingGroups: nextServingGroups,
                };
            });
        });
    }

    function setPieceInstruction(
        lineId: string,
        index: number,
        instruction: string,
    ) {
        setLines(current =>
            current.map(line => {
                if (line.id !== lineId) return line;
                const nextInstructions = line.itemInstructions
                    ? [...line.itemInstructions]
                    : Array.from({ length: line.quantity }, (_, i) =>
                          i === 0 ? line.instruction : "",
                      );
                while (nextInstructions.length < line.quantity) {
                    nextInstructions.push("");
                }
                nextInstructions[index] = instruction;
                return {
                    ...line,
                    instruction: index === 0 ? instruction : line.instruction,
                    itemInstructions: nextInstructions,
                };
            }),
        );
    }

    function setPieceServingGroup(
        lineId: string,
        index: number,
        group: ServingGroupType,
    ) {
        setLines(current =>
            current.map(line => {
                if (line.id !== lineId) return line;
                const nextServingGroups = line.itemServingGroups
                    ? [...line.itemServingGroups]
                    : Array.from(
                          { length: line.quantity },
                          () => line.servingGroup ?? "separate",
                      );
                while (nextServingGroups.length < line.quantity) {
                    nextServingGroups.push(line.servingGroup ?? "separate");
                }
                nextServingGroups[index] = group;
                return {
                    ...line,
                    itemServingGroups: nextServingGroups,
                };
            }),
        );
    }

    function setAllServingGroup(group: ServingGroupType) {
        setLines(current =>
            current.map(line => ({
                ...line,
                servingGroup: group,
                itemServingGroups: line.itemServingGroups
                    ? line.itemServingGroups.map(() => group)
                    : undefined,
            })),
        );
    }

    function removeLine(lineId: string) {
        setLines(current => current.filter(l => l.id !== lineId));
    }

    function saveDraft() {
        if (!draft || !editingId) return;
        setLines(current =>
            current.map(line => (line.id === editingId ? draft : line)),
        );
        setDraft(null);
        setEditingId(null);
    }

    async function commit() {
        setError("");
        const incomplete = lines.some(line => {
            const item = menuItems.find(entry => entry.id === line.menuItemId);
            return (
                !item || !modifiersComplete(item.modifierGroups, line.modifiers)
            );
        });
        if (incomplete) {
            setError("Finish options on each dish before sending.");
            return;
        }

        const finalItems: Array<{
            menuItemId: string;
            quantity: number;
            modifierOptionIds: string[];
            specialInstruction?: string;
        }> = [];

        for (const line of lines) {
            const hasIndividualCustomization =
                line.quantity > 1 &&
                (Boolean(
                    line.itemInstructions?.some(
                        inst => inst && inst.trim() !== "",
                    ),
                ) ||
                    Boolean(
                        line.itemServingGroups?.some(
                            sg =>
                                sg && sg !== (line.servingGroup || "separate"),
                        ),
                    ));

            if (hasIndividualCustomization) {
                for (let i = 0; i < line.quantity; i++) {
                    const pieceInstruction =
                        line.itemInstructions?.[i] ??
                        (i === 0 ? line.instruction : "");
                    const pieceServing =
                        line.itemServingGroups?.[i] ??
                        line.servingGroup ??
                        "separate";
                    finalItems.push({
                        menuItemId: line.menuItemId,
                        quantity: 1,
                        modifierOptionIds: line.modifiers.map(
                            entry => entry.optionId,
                        ),
                        specialInstruction:
                            formatInstructionWithTray(
                                pieceServing,
                                pieceInstruction,
                            ) || undefined,
                    });
                }
            } else {
                finalItems.push({
                    menuItemId: line.menuItemId,
                    quantity: line.quantity,
                    modifierOptionIds: line.modifiers.map(
                        entry => entry.optionId,
                    ),
                    specialInstruction:
                        formatInstructionWithTray(
                            line.servingGroup || "separate",
                            line.instruction,
                        ) || undefined,
                });
            }
        }

        try {
            await confirmOrder({
                ...(outsideOrderId
                    ? {
                          outsideOrderId,
                          expectedOutsideOrderVersion: expectedVersion,
                      }
                    : roomSessionId
                      ? {
                            roomSessionId,
                            expectedRoomSessionVersion: expectedVersion,
                        }
                      : {
                            tableSessionId: tableSessionId!,
                            expectedTableSessionVersion: expectedVersion,
                        }),
                items: finalItems,
            }).unwrap();
            onClose();
        } catch (err) {
            setError(orderError(err));
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-background text-foreground animate-in fade-in duration-150">
            {/* 1. TOP NAVIGATION & HEADER (Responsive across Mobile, Tablet, Web) */}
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
                            {isDispatcher ? "Back to call" : "Back to Table"}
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
                            {isDispatcher ? "Call pickup" : "Take Order"}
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
                            hideImages ? "Show dish images" : "Hide dish images"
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
                            {hideImages ? "Images off" : "Images"}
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
                        aria-label="Close"
                        className="flex size-8 sm:size-9 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-accent hover:text-foreground shrink-0"
                        onClick={onClose}
                    >
                        <X className="size-4 sm:size-5" />
                    </button>
                </div>
            </header>

            {/* 2. CATEGORY FILTER TABS (Smoothly Scrollable on Mobile, Tablet & Desktop) */}
            <div className="relative shrink-0 border-b border-hairline bg-card/75 backdrop-blur-sm">
                {/* Desktop Left Scroll Chevron */}
                {canScrollLeft ? (
                    <div className="hidden lg:flex absolute left-0 top-0 bottom-0 z-10 items-center pl-2 bg-gradient-to-r from-card via-card/90 to-transparent pr-4 pointer-events-auto animate-in fade-in duration-150">
                        <button
                            type="button"
                            onClick={() => scrollCategories("left")}
                            className="size-7 rounded-full border border-hairline bg-card shadow-xs flex items-center justify-center text-slate-gray hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
                            aria-label="Scroll left"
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
                            aria-label="Scroll right"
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

            {/* 3. SPLIT WORKSPACE: CATALOG (LEFT) & LIVE ORDER TICKET (RIGHT) */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
                {/* LEFT: PRODUCT CATALOG GRID */}
                <main className="sidebar-scroll min-w-0 flex-1 overflow-y-auto p-2.5 pb-28 sm:p-4 md:p-5 md:pb-5">
                    {isLoading ? (
                        <div className="flex h-72 flex-col items-center justify-center gap-3">
                            <RestorchLoader
                                size="lg"
                                label="Loading restaurant catalog…"
                            />
                        </div>
                    ) : isError ? (
                        <div className="flex h-64 flex-col items-center justify-center gap-3 text-destructive">
                            <p className="font-semibold">
                                {isDispatcher
                                    ? "Could not load the menu for this call."
                                    : "Could not load the menu for this table."}
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.location.reload()}
                            >
                                Retry
                            </Button>
                        </div>
                    ) : filteredItems.length === 0 ? (
                        <div className="flex h-64 flex-col items-center justify-center gap-2 text-center text-slate-gray">
                            <UtensilsCrossed className="size-8 opacity-40" />
                            <p className="text-[15px] font-medium text-foreground">
                                No dishes found
                            </p>
                            <p className="text-[13px]">
                                Try clearing your search or switching
                                categories.
                            </p>
                        </div>
                    ) : (
                        <div
                            className={cn(
                                hideImages
                                    ? "flex flex-col gap-1.5"
                                    : "grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-4",
                            )}
                        >
                            {filteredItems.map(item => {
                                const count = counts.get(item.id) ?? 0;
                                const hasCustom =
                                    item.modifierGroups.length > 0;
                                const inTicket = count > 0;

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
                                                onClick={() =>
                                                    openCustomize(item)
                                                }
                                                className="flex size-7 items-center justify-center rounded-full border border-hairline bg-secondary/50 text-slate-gray transition-colors hover:bg-accent hover:text-foreground"
                                                title="Dish Options & Customizations"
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
                                                    aria-label="Decrease"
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
                                                    aria-label="Increase"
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

                                if (hideImages) {
                                    return (
                                        <article
                                            key={item.id}
                                            className={cn(
                                                "flex items-center gap-2.5 rounded-xl border bg-card px-2.5 py-2 transition-all",
                                                !item.available
                                                    ? "border-hairline opacity-60 grayscale select-none"
                                                    : inTicket
                                                      ? "border-brand/60 bg-card shadow-xs ring-1 ring-brand/20"
                                                      : "border-hairline hover:border-brand-border",
                                            )}
                                        >
                                            <button
                                                type="button"
                                                className="min-w-0 flex-1 text-left"
                                                onClick={() => selectItem(item)}
                                                disabled={!item.available}
                                            >
                                                <div className="flex items-center gap-1.5">
                                                    <h3 className="truncate text-[13px] font-semibold text-foreground">
                                                        {item.name}
                                                    </h3>
                                                    <span className="hidden shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-slate-gray sm:inline">
                                                        {item.category}
                                                    </span>
                                                    {!item.available ? (
                                                        <span className="shrink-0 text-[10px] font-bold uppercase text-destructive">
                                                            Sold out
                                                        </span>
                                                    ) : null}
                                                </div>
                                                {item.available &&
                                                item.remainingQty != null ? (
                                                    <p className="mt-0.5 text-[10px] font-semibold text-amber-700">
                                                        {item.remainingQty} left
                                                    </p>
                                                ) : null}
                                            </button>
                                            {priceBlock}
                                            {actionBlock}
                                        </article>
                                    );
                                }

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
                                        {/* Compact image on phone/tablet */}
                                        <div
                                            className="relative h-[88px] w-full cursor-pointer overflow-hidden bg-muted/40 sm:h-[100px] md:h-[112px] lg:aspect-[16/10] lg:h-auto"
                                            onClick={() => selectItem(item)}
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
                                                        ).style.display =
                                                            "none";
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
                                                        {count} in order
                                                    </span>
                                                </div>
                                            ) : null}

                                            {!item.available ? (
                                                <div className="absolute inset-0 flex items-center justify-center bg-black/60 font-bold text-destructive backdrop-blur-[2px]">
                                                    <span className="rounded-full bg-destructive/20 px-2.5 py-0.5 text-[10px] tracking-wider uppercase text-white">
                                                        Sold Out
                                                    </span>
                                                </div>
                                            ) : null}
                                        </div>

                                        <div className="flex flex-1 flex-col justify-between p-2 sm:p-2.5">
                                            <div
                                                className="cursor-pointer"
                                                onClick={() => selectItem(item)}
                                            >
                                                <h3 className="truncate text-[12.5px] font-semibold text-foreground transition-colors group-hover:text-primary sm:text-[13px]">
                                                    {item.name}
                                                </h3>
                                                <p className="mt-0.5 line-clamp-1 text-[10.5px] leading-snug text-slate-gray sm:text-[11px]">
                                                    {item.description || (
                                                        <span className="italic opacity-50">
                                                            Freshly prepared
                                                        </span>
                                                    )}
                                                </p>
                                                {item.available &&
                                                item.remainingQty != null ? (
                                                    <p className="mt-0.5 text-[10px] font-semibold text-amber-700">
                                                        {item.remainingQty} left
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

                {/* RIGHT: DESKTOP LIVE ORDER TICKET (Toast / Square POS Style) */}
                <aside className="hidden h-full w-[340px] shrink-0 flex-col border-l border-hairline bg-card shadow-subtle lg:flex xl:w-[360px] 2xl:w-[380px]">
                    <OrderTicketContent
                        tableLabel={tableLabel}
                        variant={variant}
                        isVip={Boolean(data?.isVip)}
                        lines={lines}
                        menuItems={menuItems}
                        pieceCount={pieceCount}
                        basketTotal={basketTotal}
                        sending={sending}
                        error={error}
                        onChangeQty={changeLineQty}
                        onRemoveLine={removeLine}
                        onClearAll={() => setLines([])}
                        onEditLine={line => {
                            setDraft({ ...line });
                            setEditingId(line.id);
                        }}
                        onInstructionChange={(lineId, instruction) =>
                            setLines(current =>
                                current.map(line =>
                                    line.id === lineId
                                        ? { ...line, instruction }
                                        : line,
                                ),
                            )
                        }
                        onServingGroupChange={(lineId, servingGroup) =>
                            setLines(current =>
                                current.map(line =>
                                    line.id === lineId
                                        ? { ...line, servingGroup }
                                        : line,
                                ),
                            )
                        }
                        onPieceInstructionChange={setPieceInstruction}
                        onPieceServingGroupChange={setPieceServingGroup}
                        onSetAllServingGroup={setAllServingGroup}
                        onSubmit={commit}
                    />
                </aside>
            </div>

            {/* 4. MOBILE SLIDE-UP TICKET DRAWER & FLOATING BAR */}
            {lines.length > 0 && !mobileTicketOpen ? (
                <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-hairline bg-card/95 p-3 backdrop-blur-md lg:hidden">
                    <Button
                        className="h-12 w-full justify-between rounded-[16px] bg-primary px-4 text-[14px] font-bold text-white shadow-md hover:bg-primary-deep"
                        onClick={() => setMobileTicketOpen(true)}
                    >
                        <span className="flex items-center gap-2">
                            <Receipt className="size-4" />
                            <span>
                                {pieceCount}{" "}
                                {pieceCount === 1 ? "dish" : "dishes"}
                            </span>
                        </span>
                        <span>Review Order · {formatEtb(basketTotal)} →</span>
                    </Button>
                </div>
            ) : null}

            {mobileTicketOpen ? (
                <div
                    className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
                    onClick={() => setMobileTicketOpen(false)}
                >
                    <div
                        className="flex max-h-[90svh] md:max-h-full md:h-full md:w-[420px] md:self-end w-full flex-col overflow-hidden md:rounded-l-[24px] md:rounded-t-none rounded-t-[24px] bg-card shadow-2xl animate-in slide-in-from-bottom-6 md:slide-in-from-right duration-200"
                        onClick={e => e.stopPropagation()}
                    >
                        <OrderTicketContent
                            tableLabel={tableLabel}
                            variant={variant}
                            isVip={Boolean(data?.isVip)}
                            lines={lines}
                            menuItems={menuItems}
                            pieceCount={pieceCount}
                            basketTotal={basketTotal}
                            sending={sending}
                            error={error}
                            onChangeQty={changeLineQty}
                            onRemoveLine={removeLine}
                            onClearAll={() => {
                                setLines([]);
                                setMobileTicketOpen(false);
                            }}
                            onEditLine={line => {
                                setDraft({ ...line });
                                setEditingId(line.id);
                                setMobileTicketOpen(false);
                            }}
                            onInstructionChange={(lineId, instruction) =>
                                setLines(current =>
                                    current.map(line =>
                                        line.id === lineId
                                            ? { ...line, instruction }
                                            : line,
                                    ),
                                )
                            }
                            onServingGroupChange={(lineId, servingGroup) =>
                                setLines(current =>
                                    current.map(line =>
                                        line.id === lineId
                                            ? { ...line, servingGroup }
                                            : line,
                                    ),
                                )
                            }
                            onPieceInstructionChange={setPieceInstruction}
                            onPieceServingGroupChange={setPieceServingGroup}
                            onSetAllServingGroup={setAllServingGroup}
                            onCloseMobile={() => setMobileTicketOpen(false)}
                            onSubmit={commit}
                        />
                    </div>
                </div>
            ) : null}

            {/* 5. CUSTOMIZE MODIFIER SHEET (MODAL / OVERLAY) */}
            {editing && editingItem ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 animate-in fade-in duration-150">
                    <div className="relative mx-auto flex h-[min(90svh,700px)] w-full max-w-xl flex-col overflow-hidden rounded-[24px] bg-card shadow-2xl">
                        <CustomizeItemSheet
                            item={editingItem}
                            quantity={editing.quantity}
                            instruction={editing.instruction}
                            modifiers={editing.modifiers}
                            onQuantityChange={quantity =>
                                setDraft(current =>
                                    current
                                        ? { ...current, quantity }
                                        : current,
                                )
                            }
                            onInstructionChange={instruction =>
                                setDraft(current =>
                                    current
                                        ? { ...current, instruction }
                                        : current,
                                )
                            }
                            onModifiersChange={modifiers =>
                                setDraft(current =>
                                    current
                                        ? { ...current, modifiers }
                                        : current,
                                )
                            }
                            onDone={saveDraft}
                            onCancel={() => {
                                setDraft(null);
                                setEditingId(null);
                            }}
                        />
                    </div>
                </div>
            ) : null}
        </div>
    );
}

/**
 * Reusable Ticket Content Component (shared by Desktop Sidebar and Mobile Drawer)
 */
function OrderTicketContent({
    tableLabel,
    variant = "waiter",
    isVip = false,
    lines,
    menuItems,
    pieceCount,
    basketTotal,
    sending,
    error,
    onChangeQty,
    onRemoveLine,
    onClearAll,
    onEditLine,
    onInstructionChange,
    onServingGroupChange,
    onPieceInstructionChange,
    onPieceServingGroupChange,
    onSetAllServingGroup,
    onCloseMobile,
    onSubmit,
}: {
    tableLabel: string;
    variant?: "waiter" | "dispatcher";
    isVip?: boolean;
    lines: BasketLine[];
    menuItems: MenuItem[];
    pieceCount: number;
    basketTotal: number;
    sending: boolean;
    error: string;
    onChangeQty: (lineId: string, delta: number) => void;
    onRemoveLine: (lineId: string) => void;
    onClearAll: () => void;
    onEditLine: (line: BasketLine) => void;
    onInstructionChange: (lineId: string, instruction: string) => void;
    onServingGroupChange: (lineId: string, group: ServingGroupType) => void;
    onPieceInstructionChange: (
        lineId: string,
        index: number,
        instruction: string,
    ) => void;
    onPieceServingGroupChange: (
        lineId: string,
        index: number,
        group: ServingGroupType,
    ) => void;
    onSetAllServingGroup: (group: ServingGroupType) => void;
    onCloseMobile?: () => void;
    onSubmit: () => void;
}) {
    const t = useTranslations("waiter");
    const tCommon = useTranslations("common");
    const isDispatcher = variant === "dispatcher";
    const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>(
        {},
    );
    return (
        <div className="flex h-full min-h-0 flex-1 flex-col">
            {/* Header */}
            <div className="shrink-0 border-b border-hairline bg-secondary/30">
                <div className="flex items-center justify-between gap-2 px-5 py-3.5">
                    <div className="flex items-center gap-2 min-w-0">
                        <Receipt className="size-4 shrink-0 text-primary" />
                        <h3 className="truncate text-[14px] font-semibold text-foreground">
                            {isDispatcher
                                ? `${tableLabel} order`
                                : `${tableLabel} Ticket`}
                        </h3>
                        {isVip ? (
                            <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-700 dark:text-amber-400 shrink-0">
                                VIP
                            </span>
                        ) : null}
                        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                            {pieceCount} {pieceCount === 1 ? "item" : "items"}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {lines.length > 0 ? (
                            <button
                                type="button"
                                onClick={onClearAll}
                                className="text-[12px] font-medium text-slate-gray hover:text-destructive transition-colors cursor-pointer"
                            >
                                Clear
                            </button>
                        ) : null}
                        {onCloseMobile ? (
                            <button
                                type="button"
                                onClick={onCloseMobile}
                                className="p-1 text-slate-gray hover:text-foreground lg:hidden"
                            >
                                <X className="size-5" />
                            </button>
                        ) : null}
                    </div>
                </div>

                {/* Sub-toolbar for whole table batch plating (only when 2+ items) */}
                {lines.length > 1 && !isDispatcher ? (
                    <div className="flex items-center justify-between border-t border-hairline/60 bg-secondary/40 px-5 py-2">
                        <span className="text-[11px] font-medium text-slate-gray">
                            Table Serving:
                        </span>
                        <div className="inline-flex rounded-lg border border-hairline bg-card p-0.5 shadow-2xs">
                            <button
                                type="button"
                                onClick={() => onSetAllServingGroup("separate")}
                                className={cn(
                                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                                    lines.every(
                                        l =>
                                            !l.servingGroup ||
                                            l.servingGroup === "separate",
                                    )
                                        ? "bg-secondary text-foreground font-semibold shadow-2xs border border-hairline"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                🍽️ All Separate
                            </button>
                            <button
                                type="button"
                                onClick={() => onSetAllServingGroup("tray1")}
                                className={cn(
                                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                                    lines.every(l => l.servingGroup === "tray1")
                                        ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 font-semibold shadow-2xs"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                🍱 Shared Platter
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Ticket line items list */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3 sidebar-scroll">
                {lines.length === 0 ? (
                    <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center text-slate-gray">
                        <div className="flex size-14 items-center justify-center rounded-full bg-secondary/60">
                            <Receipt className="size-6 text-slate-gray/60" />
                        </div>
                        <p className="text-[15px] font-semibold text-foreground">
                            {isDispatcher
                                ? "Order is empty"
                                : "Ticket is empty"}
                        </p>
                        <p className="text-[13px] leading-relaxed text-slate-gray">
                            {isDispatcher
                                ? "Tap dishes from the catalog to build this call pickup order."
                                : "Tap dishes from the catalog to build this table's order."}
                        </p>
                    </div>
                ) : (
                    lines.map(line => {
                        const item = menuItems.find(
                            entry => entry.id === line.menuItemId,
                        );
                        if (!item) return null;
                        const modifierText = formatModifiers(line.modifiers);
                        const linePrice =
                            unitPriceFor(item, line.modifiers) * line.quantity;

                        return (
                            <div
                                key={line.id}
                                className="relative flex flex-col justify-between gap-2.5 rounded-[16px] border border-hairline bg-card p-3.5 shadow-2xs transition-colors hover:border-brand-border"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                        <h4 className="text-[13.5px] font-medium text-foreground">
                                            {item.name}
                                        </h4>
                                        {modifierText ? (
                                            <p className="mt-0.5 text-[11.5px] text-slate-gray">
                                                {modifierText}
                                            </p>
                                        ) : null}
                                    </div>
                                    <span className="text-[13.5px] font-semibold text-foreground shrink-0">
                                        {formatEtb(linePrice)}
                                    </span>
                                </div>

                                {line.quantity === 1 ? (
                                    <>
                                        {/* Plating Selector (Subtle Segmented Pill) */}
                                        {!isDispatcher ? (
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-medium text-slate-gray">
                                                    Plating
                                                </span>
                                                <div className="inline-flex rounded-md border border-hairline bg-secondary/30 p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onServingGroupChange(
                                                                line.id,
                                                                "separate",
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer",
                                                            !line.servingGroup ||
                                                                line.servingGroup ===
                                                                    "separate"
                                                                ? "bg-card text-foreground shadow-2xs border border-hairline font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍽️ Separate
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray1",
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray1"
                                                                ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱 Tray 1
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray2",
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray2"
                                                                ? "bg-orange-500/20 text-orange-950 dark:text-orange-200 border border-orange-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱 Tray 2
                                                    </button>
                                                </div>
                                            </div>
                                        ) : null}

                                        <Input
                                            value={line.instruction}
                                            onChange={e =>
                                                onInstructionChange(
                                                    line.id,
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "stationNotePlaceholder",
                                            )}
                                            maxLength={240}
                                            className="h-8 rounded-lg border-hairline bg-secondary/30 px-2.5 text-[12px] placeholder:text-slate-gray/70"
                                        />
                                    </>
                                ) : (
                                    <div className="space-y-2 rounded-xl bg-secondary/20 p-2.5 border border-hairline/60">
                                        <div className="flex items-center justify-between gap-1.5 px-0.5">
                                            {/* Line-Wide Plating Pills */}
                                            {!isDispatcher ? (
                                                <div className="inline-flex rounded-md border border-hairline bg-card p-0.5 shadow-2xs">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onServingGroupChange(
                                                                line.id,
                                                                "separate",
                                                            );
                                                            for (
                                                                let i = 0;
                                                                i <
                                                                line.quantity;
                                                                i++
                                                            ) {
                                                                onPieceServingGroupChange(
                                                                    line.id,
                                                                    i,
                                                                    "separate",
                                                                );
                                                            }
                                                        }}
                                                        className={cn(
                                                            "rounded px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer",
                                                            !line.servingGroup ||
                                                                line.servingGroup ===
                                                                    "separate"
                                                                ? "bg-secondary text-foreground font-semibold shadow-2xs border border-hairline"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍽️ Separate
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray1",
                                                            );
                                                            for (
                                                                let i = 0;
                                                                i <
                                                                line.quantity;
                                                                i++
                                                            ) {
                                                                onPieceServingGroupChange(
                                                                    line.id,
                                                                    i,
                                                                    "tray1",
                                                                );
                                                            }
                                                        }}
                                                        className={cn(
                                                            "rounded px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray1"
                                                                ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱 Tray 1
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray2",
                                                            );
                                                            for (
                                                                let i = 0;
                                                                i <
                                                                line.quantity;
                                                                i++
                                                            ) {
                                                                onPieceServingGroupChange(
                                                                    line.id,
                                                                    i,
                                                                    "tray2",
                                                                );
                                                            }
                                                        }}
                                                        className={cn(
                                                            "rounded px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray2"
                                                                ? "bg-orange-500/20 text-orange-950 dark:text-orange-200 border border-orange-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱 Tray 2
                                                    </button>
                                                </div>
                                            ) : null}

                                            {/* Expand/Collapse Custom Notes Trigger */}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedNotes(prev => ({
                                                        ...prev,
                                                        [line.id]:
                                                            !prev[line.id],
                                                    }))
                                                }
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer ml-auto"
                                            >
                                                <span>
                                                    {expandedNotes[line.id] ||
                                                    line.itemInstructions?.some(
                                                        n =>
                                                            Boolean(
                                                                n && n.trim(),
                                                            ),
                                                    ) ||
                                                    line.itemServingGroups?.some(
                                                        sg =>
                                                            Boolean(
                                                                sg &&
                                                                    sg !==
                                                                        (line.servingGroup ||
                                                                            "separate"),
                                                            ),
                                                    )
                                                        ? "Hide details"
                                                        : `Notes (${line.quantity}×)`}
                                                </span>
                                                {expandedNotes[line.id] ||
                                                line.itemInstructions?.some(n =>
                                                    Boolean(n && n.trim()),
                                                ) ||
                                                line.itemServingGroups?.some(
                                                    sg =>
                                                        Boolean(
                                                            sg &&
                                                                sg !==
                                                                    (line.servingGroup ||
                                                                        "separate"),
                                                        ),
                                                ) ? (
                                                    <ChevronUp className="size-3" />
                                                ) : (
                                                    <ChevronDown className="size-3" />
                                                )}
                                            </button>
                                        </div>

                                        {expandedNotes[line.id] ||
                                        line.itemInstructions?.some(n =>
                                            Boolean(n && n.trim()),
                                        ) ||
                                        line.itemServingGroups?.some(sg =>
                                            Boolean(
                                                sg &&
                                                    sg !==
                                                        (line.servingGroup ||
                                                            "separate"),
                                            ),
                                        ) ? (
                                            <div className="space-y-1.5 pt-1 animate-in fade-in slide-in-from-top-1 duration-150">
                                                {Array.from({
                                                    length: line.quantity,
                                                }).map((_, idx) => {
                                                    const pieceNote =
                                                        line.itemInstructions?.[
                                                            idx
                                                        ] ??
                                                        (idx === 0
                                                            ? line.instruction
                                                            : "");
                                                    const pieceServing =
                                                        line
                                                            .itemServingGroups?.[
                                                            idx
                                                        ] ??
                                                        line.servingGroup ??
                                                        "separate";
                                                    return (
                                                        <div
                                                            key={idx}
                                                            className="flex flex-col gap-1.5 rounded-lg bg-card p-2 border border-hairline shadow-2xs"
                                                        >
                                                            <div className="flex items-center justify-between gap-1.5">
                                                                <span className="text-[11px] font-bold text-foreground">
                                                                    #{idx + 1}
                                                                </span>
                                                                {!isDispatcher ? (
                                                                    <div className="inline-flex rounded border border-hairline bg-secondary/40 p-0.5">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onPieceServingGroupChange(
                                                                                    line.id,
                                                                                    idx,
                                                                                    "separate",
                                                                                )
                                                                            }
                                                                            className={cn(
                                                                                "rounded px-2 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer",
                                                                                pieceServing ===
                                                                                    "separate"
                                                                                    ? "bg-card text-foreground shadow-2xs border border-hairline font-semibold"
                                                                                    : "text-slate-gray hover:text-foreground",
                                                                            )}
                                                                        >
                                                                            🍽️
                                                                            Plate
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onPieceServingGroupChange(
                                                                                    line.id,
                                                                                    idx,
                                                                                    "tray1",
                                                                                )
                                                                            }
                                                                            className={cn(
                                                                                "rounded px-2 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer",
                                                                                pieceServing ===
                                                                                    "tray1"
                                                                                    ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-2xs font-semibold"
                                                                                    : "text-slate-gray hover:text-foreground",
                                                                            )}
                                                                        >
                                                                            🍱
                                                                            Tray
                                                                            1
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onPieceServingGroupChange(
                                                                                    line.id,
                                                                                    idx,
                                                                                    "tray2",
                                                                                )
                                                                            }
                                                                            className={cn(
                                                                                "rounded px-2 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer",
                                                                                pieceServing ===
                                                                                    "tray2"
                                                                                    ? "bg-orange-500/20 text-orange-950 dark:text-orange-200 border border-orange-500/40 shadow-2xs font-semibold"
                                                                                    : "text-slate-gray hover:text-foreground",
                                                                            )}
                                                                        >
                                                                            🍱
                                                                            Tray
                                                                            2
                                                                        </button>
                                                                    </div>
                                                                ) : null}
                                                            </div>
                                                            <Input
                                                                value={
                                                                    pieceNote
                                                                }
                                                                onChange={e =>
                                                                    onPieceInstructionChange(
                                                                        line.id,
                                                                        idx,
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder={`Note for #${idx + 1} (e.g. no onion, extra cheese)`}
                                                                maxLength={240}
                                                                className="h-7 rounded-md border-hairline bg-secondary/20 px-2 text-[11.5px] placeholder:text-slate-gray/60"
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : null}
                                    </div>
                                )}

                                <div className="flex items-center justify-between pt-0.5">
                                    {/* Stepper */}
                                    <div className="flex items-center gap-1 rounded-full border border-hairline bg-secondary/40 px-1 py-0.5">
                                        <button
                                            type="button"
                                            className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors hover:bg-card"
                                            onClick={() =>
                                                onChangeQty(line.id, -1)
                                            }
                                            aria-label="Decrease quantity"
                                        >
                                            <Minus className="size-3" />
                                        </button>
                                        <span className="w-5 text-center text-[12px] font-medium text-foreground">
                                            {line.quantity}
                                        </span>
                                        <button
                                            type="button"
                                            className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors hover:bg-card"
                                            onClick={() =>
                                                onChangeQty(line.id, 1)
                                            }
                                            aria-label="Increase quantity"
                                        >
                                            <Plus className="size-3" />
                                        </button>
                                    </div>

                                    {/* Options & Remove */}
                                    <div className="flex items-center gap-2">
                                        {item.modifierGroups.length > 0 ? (
                                            <button
                                                type="button"
                                                className="flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
                                                onClick={() => onEditLine(line)}
                                            >
                                                <SlidersHorizontal className="size-3" />
                                                <span>Options</span>
                                            </button>
                                        ) : null}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onRemoveLine(line.id)
                                            }
                                            className="rounded-md p-1 text-slate-gray transition-colors hover:bg-destructive-soft-hover hover:text-destructive"
                                            aria-label="Remove item"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Summary & send to stations */}
            <div className="shrink-0 border-t border-hairline bg-secondary/20 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-[13px] text-slate-gray">
                    <span>{tCommon("subtotal")}</span>
                    <span className="font-semibold text-foreground">
                        {formatEtb(basketTotal)}
                    </span>
                </div>
                <div className="flex items-center justify-between text-[14.5px] font-semibold text-foreground">
                    <span>{t("totalTab")}</span>
                    <span>{formatEtb(basketTotal)}</span>
                </div>

                {error ? (
                    <p className="rounded-lg bg-destructive-soft px-3 py-1.5 text-[12.5px] font-medium text-destructive">
                        {error}
                    </p>
                ) : null}

                <Button
                    className="h-11 w-full rounded-[14px] bg-primary text-[13.5px] font-medium text-white shadow-xs hover:bg-primary-deep disabled:opacity-50"
                    disabled={lines.length === 0 || sending}
                    onClick={onSubmit}
                >
                    {sending
                        ? t("sendingToStations")
                        : pieceCount === 0
                          ? t("sendOrder")
                          : isDispatcher
                            ? `${t("sendOrder")} · ${pieceCount} · ${formatEtb(basketTotal)}`
                            : t("sendToStationsDetail", {
                                  count: pieceCount,
                                  amount: formatEtb(basketTotal),
                              })}
                </Button>
            </div>
        </div>
    );
}

function orderError(error: unknown) {
    if (error && typeof error === "object" && "data" in error) {
        const data = (
            error as {
                data?: {
                    code?: string;
                    errors?: { version?: string; session?: string };
                };
            }
        ).data;
        if (data?.errors?.version === "stale") {
            return "This order changed. Close the menu and try again.";
        }
        if (data?.code === "MENU_ITEM_SOLD_OUT") {
            return "One dish is sold out.";
        }
        if (data?.code === "MENU_ITEM_LIMIT_EXCEEDED") {
            return "Not enough portions left for one of the dishes.";
        }
        if (data?.code === "REQUIRED_MODIFIER_MISSING") {
            return "Finish options on each dish before sending.";
        }
        if (data?.code === "MENU_ITEM_STATION_MISSING") {
            return "That dish has no station. Ask a manager.";
        }
        if (data?.code === "SESSION_NOT_ORDERABLE") {
            return "This visit is already on the bill.";
        }
        if (data?.code === "SHIFT_REQUIRED") {
            return "Clock in before sending an order.";
        }
    }
    return "Could not send that order.";
}
