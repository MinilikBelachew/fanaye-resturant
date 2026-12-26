import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import {
    useConfirmOrderMutation,
    useWaiterMenuQuery,
} from "@/context/services/ordersApi";
import { unitPriceFor, type MenuItem } from "@/domains/catalog/domain/menu";
import { modifiersComplete } from "@/domains/catalog/domain/modifiers";
import { toCatalogMenuItem } from "@/domains/ordering/application/mapWaiterMenu";
import { ServingGroupType } from "@/domains/fulfillment/application/servingGroup";
import { useTranslations } from "next-intl";
import {
    buildOrderItems,
    type BasketLine,
    emptyLine,
    needsOptions,
    orderError,
} from "./basket";

export type AddOrderMenuProps = {
    tableSessionId?: string;
    roomSessionId?: string;
    outsideOrderId?: string;
    expectedVersion: number;
    tableLabel?: string;
    /** Waiter table flow vs dispatcher call-pickup flow (copy + accents). */
    variant?: "waiter" | "dispatcher";
    onClose: () => void;
};

export function useOrderMenu({
    tableSessionId,
    roomSessionId,
    outsideOrderId,
    expectedVersion,
    tableLabel = "Table",
    variant = "waiter",
    onClose,
}: AddOrderMenuProps) {
    const t = useTranslations("waiter");
    const tExtra = useTranslations("waiterExtra");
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
            setError(tExtra("finishOptionsError"));
            return;
        }

        const finalItems = buildOrderItems(lines);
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

    return {
        tableLabel,
        variant,
        onClose,
        t,
        tExtra,
        tCommon,
        isDispatcher,
        data,
        isLoading,
        isError,
        sending,
        menuItems,
        lines,
        setLines,
        setEditingId,
        setDraft,
        error,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        mobileTicketOpen,
        setMobileTicketOpen,
        hideImages,
        toggleHideImages,
        categoryNavRef,
        canScrollLeft,
        canScrollRight,
        scrollCategories,
        editing,
        editingItem,
        counts,
        categories,
        filteredItems,
        pieceCount,
        basketTotal,
        selectItem,
        openCustomize,
        changeQty,
        changeLineQty,
        setPieceInstruction,
        setPieceServingGroup,
        setAllServingGroup,
        removeLine,
        saveDraft,
        commit,
    };
}
export type OrderMenuState = ReturnType<typeof useOrderMenu>;
