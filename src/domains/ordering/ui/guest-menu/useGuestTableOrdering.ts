"use client";

import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import {
    useGetPublicTableMenuQuery,
    useGetPublicTableSessionQuery,
    useSubmitGuestOrderMutation,
    useSubmitServiceRequestMutation,
    type PublicMenuItem,
    type PublicModifierOption,
} from "@/context/services/qrMenuApi";
import { useSubmitTableFeedbackMutation } from "@/context/services/feedbackApi";
import { asApiError } from "@/lib/apiError";
import { toast } from "@/lib/toast";
import type {
    GuestCartItem,
    GuestGroupedSection,
    GuestServiceCallType,
} from "./guestMenuTypes";

export function useGuestTableOrdering(slug: string, tableId: string) {
    const isAm = useLocale() === "am";

    // Full menu once (cached ~30s server-side). Session status polls separately.
    const {
        data: menuData,
        isLoading,
        error,
        refetch,
    } = useGetPublicTableMenuQuery({ slug, tableId }, { pollingInterval: 0 });
    const { data: sessionData } = useGetPublicTableSessionQuery(
        { slug, tableId },
        { pollingInterval: 10_000 },
    );
    const data = menuData
        ? {
              ...menuData,
              activeSession:
                  sessionData?.activeSession ?? menuData.activeSession,
          }
        : undefined;

    const [submitOrder, { isLoading: isSubmittingOrder }] =
        useSubmitGuestOrderMutation();
    const [submitService, { isLoading: isSubmittingService }] =
        useSubmitServiceRequestMutation();
    const [submitFeedback, { isLoading: isSubmittingFeedback }] =
        useSubmitTableFeedbackMutation();

    // Search & Filters
    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState<string>("all");
    const [selectedDiet, setSelectedDiet] = useState<string>("ALL");

    // Modals & Drawers
    const [customizingItem, setCustomizingItem] =
        useState<PublicMenuItem | null>(null);
    const [customizingQuantity, setCustomizingQuantity] = useState(1);
    const [customizingComment, setCustomizingComment] = useState("");
    const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
    const [cartOpen, setCartOpen] = useState(false);
    const [serviceModalOpen, setServiceModalOpen] = useState(false);
    const [wifiModalOpen, setWifiModalOpen] = useState(false);
    const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
    const [feedbackRating, setFeedbackRating] = useState(0);
    const [feedbackComment, setFeedbackComment] = useState("");
    const [feedbackName, setFeedbackName] = useState("");
    const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
    const [customerCount, setCustomerCount] = useState(2);
    const [orderNotes, setOrderNotes] = useState("");

    // Local Cart State
    const [cart, setCart] = useState<GuestCartItem[]>([]);

    const tenant = data?.tenant;
    const table = data?.table;
    const config = data?.config;
    const categories = useMemo(
        () => data?.categories || [],
        [data?.categories],
    );
    const items = useMemo(() => data?.items || [], [data?.items]);
    const featured = data?.featuredItems || [];
    const activeSession = data?.activeSession;

    // Filtered menu items
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchesCategory =
                activeCategory === "all" || item.categoryId === activeCategory;
            const matchesSearch =
                !search.trim() ||
                item.name.toLowerCase().includes(search.toLowerCase()) ||
                (item.description &&
                    item.description
                        .toLowerCase()
                        .includes(search.toLowerCase()));

            const matchesDiet =
                selectedDiet === "ALL" || item.badge === selectedDiet;

            return matchesCategory && matchesSearch && matchesDiet;
        });
    }, [items, activeCategory, search, selectedDiet]);

    // Group filtered items by category for structured browsing
    const groupedSections = useMemo<GuestGroupedSection[] | null>(() => {
        if (activeCategory !== "all" || search.trim()) {
            return null;
        }

        const groups: GuestGroupedSection[] = [];

        for (const cat of categories) {
            const catItems = filteredItems.filter(i => i.categoryId === cat.id);
            if (catItems.length > 0) {
                groups.push({
                    category: { id: cat.id, name: cat.name },
                    items: catItems,
                });
            }
        }

        const uncategorized = filteredItems.filter(
            i =>
                !i.categoryId ||
                i.categoryId === "other" ||
                !categories.some(c => c.id === i.categoryId),
        );
        if (uncategorized.length > 0) {
            groups.push({
                category: { id: "other", name: "Other Specials" },
                items: uncategorized,
            });
        }

        return groups;
    }, [categories, filteredItems, activeCategory, search]);

    const dietaryTags = config?.enabledDietaryTags || [];

    function handleItemClick(item: PublicMenuItem) {
        if (!config?.allowGuestOrders) return;
        setCustomizingItem(item);
        setCustomizingQuantity(1);
        setCustomizingComment("");

        const initialSelected: string[] = [];
        for (const group of item.modifierGroups) {
            if (group.required && group.options.length > 0) {
                initialSelected.push(group.options[0].id);
            }
        }
        setSelectedOptionIds(initialSelected);
    }

    function toggleModifierOption(
        groupId: string,
        optionId: string,
        maxSelections: number,
    ) {
        setSelectedOptionIds(prev => {
            const isSelected = prev.includes(optionId);
            if (isSelected) {
                return prev.filter(id => id !== optionId);
            }
            if (maxSelections === 1) {
                const groupOptionIds =
                    customizingItem?.modifierGroups
                        .find(g => g.id === groupId)
                        ?.options.map(o => o.id) || [];
                const filtered = prev.filter(
                    id => !groupOptionIds.includes(id),
                );
                return [...filtered, optionId];
            }
            return [...prev, optionId];
        });
    }

    const currentCustomizingPrice = useMemo(() => {
        if (!customizingItem) return 0;
        let base = Number(customizingItem.price) || 0;
        for (const group of customizingItem.modifierGroups) {
            for (const opt of group.options) {
                if (selectedOptionIds.includes(opt.id)) {
                    base += Number(opt.priceDelta) || 0;
                }
            }
        }
        return base * customizingQuantity;
    }, [customizingItem, selectedOptionIds, customizingQuantity]);

    function addToCart() {
        if (!customizingItem) return;

        const options: PublicModifierOption[] = [];
        for (const group of customizingItem.modifierGroups) {
            for (const opt of group.options) {
                if (selectedOptionIds.includes(opt.id)) {
                    options.push(opt);
                }
            }
        }

        const newItem: GuestCartItem = {
            cartId: `${customizingItem.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            item: customizingItem,
            quantity: customizingQuantity,
            comment: customizingComment.trim() || undefined,
            selectedOptions: options,
            totalPrice: currentCustomizingPrice,
        };

        setCart(prev => [...prev, newItem]);
        setCustomizingItem(null);
        toast.success(
            isAm ? "ወደ ትዕዛዝ ተጨምሯል" : "Added to cart",
            `${customizingItem.name} (x${customizingQuantity})`,
        );
    }

    function removeFromCart(cartId: string) {
        setCart(prev => prev.filter(i => i.cartId !== cartId));
    }

    const cartTotal = useMemo(() => {
        return cart.reduce((sum, i) => sum + i.totalPrice, 0);
    }, [cart]);

    const cartItemCount = useMemo(() => {
        return cart.reduce((sum, i) => sum + i.quantity, 0);
    }, [cart]);

    async function handleSendOrder() {
        if (cart.length === 0) return;

        try {
            const payload = {
                items: cart.map(line => ({
                    menuItemId: line.item.id,
                    quantity: line.quantity,
                    comment: line.comment,
                    modifiers: line.selectedOptions.map(o => ({
                        modifierOptionId: o.id,
                    })),
                })),
                customerCount,
                notes: orderNotes.trim() || undefined,
            };

            const res = await submitOrder({
                slug,
                tableId,
                body: payload,
            }).unwrap();
            setCart([]);
            setCartOpen(false);
            toast.success(
                isAm ? "ትዕዛዝ ወደ ኩሽና ተልኳል!" : "Order sent to the kitchen!",
                isAm
                    ? `የሚወስደው ግምታዊ ጊዜ፡ ~${res.estimatedWaitMinutes} ደቂቃ`
                    : `Estimated preparation time: ~${res.estimatedWaitMinutes} minutes`,
            );
            void refetch();
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    (isAm
                        ? "ትዕዛዝ መላክ አልተቻለም። እባክዎ አስተናጋጅዎን ያነጋግሩ።"
                        : "Failed to submit order. Please alert your waiter."),
            );
        }
    }

    async function handleServiceCall(
        type: GuestServiceCallType,
        paymentMethod?: "CASH" | "TELEBIRR",
    ) {
        try {
            await submitService({
                slug,
                tableId,
                body: { type, paymentMethod },
            }).unwrap();
            setServiceModalOpen(false);
            toast.success(
                type === "REQUEST_BILL"
                    ? isAm
                        ? "ሒሳብ ተጠይቋል"
                        : "Bill requested"
                    : isAm
                      ? "የአገልግሎት ጥሪ ተልኳል"
                      : "Service alert sent",
                isAm
                    ? "አስተናጋጅዎ ተነግሮታል፣ አሁን ይመጣል።"
                    : "Your waiter has been notified and is coming right over.",
            );
        } catch {
            toast.error(
                isAm
                    ? "አገልግሎቱን ማግኘት አልተቻለም። እባክዎ አስተናጋጅዎን ይጠሩ።"
                    : "Could not reach service desk. Please wave to your waiter.",
            );
        }
    }

    async function handleSubmitFeedback() {
        if (feedbackRating < 1) {
            toast.error(
                isAm
                    ? "እባክዎ መጀመሪያ የኮከብ ደረጃ ይምረጡ።"
                    : "Please pick a star rating first.",
            );
            return;
        }
        try {
            await submitFeedback({
                slug,
                tableId,
                body: {
                    rating: feedbackRating,
                    comment: feedbackComment.trim() || undefined,
                    customerName: feedbackName.trim() || undefined,
                },
            }).unwrap();
            setFeedbackSubmitted(true);
            toast.success(
                isAm ? "ለአስተያየትዎ እናመሰግናለን!" : "Thank you for your feedback!",
                isAm
                    ? "አስተያየትዎ የተሻለ አገልግሎት እንድንሰጥ ይረዳናል።"
                    : "Your comments help us serve you better.",
            );
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    (isAm
                        ? "አስተያየትን መላክ አልተቻለም። እባክዎ እንደገና ይሞክሩ።"
                        : "Could not send your feedback right now. Please try again."),
            );
        }
    }

    function openFeedback() {
        setFeedbackModalOpen(true);
        setFeedbackSubmitted(false);
    }

    return {
        isAm,
        isLoading,
        error,
        data,
        refetch,
        tenant,
        table,
        config,
        categories,
        items,
        featured,
        activeSession,
        filteredItems,
        groupedSections,
        dietaryTags,
        search,
        setSearch,
        activeCategory,
        setActiveCategory,
        selectedDiet,
        setSelectedDiet,
        customizingItem,
        setCustomizingItem,
        customizingQuantity,
        setCustomizingQuantity,
        customizingComment,
        setCustomizingComment,
        selectedOptionIds,
        toggleModifierOption,
        currentCustomizingPrice,
        addToCart,
        cart,
        cartOpen,
        setCartOpen,
        cartTotal,
        cartItemCount,
        removeFromCart,
        customerCount,
        setCustomerCount,
        orderNotes,
        setOrderNotes,
        isSubmittingOrder,
        handleSendOrder,
        serviceModalOpen,
        setServiceModalOpen,
        isSubmittingService,
        handleServiceCall,
        wifiModalOpen,
        setWifiModalOpen,
        feedbackModalOpen,
        setFeedbackModalOpen,
        feedbackRating,
        setFeedbackRating,
        feedbackComment,
        setFeedbackComment,
        feedbackName,
        setFeedbackName,
        feedbackSubmitted,
        isSubmittingFeedback,
        handleSubmitFeedback,
        openFeedback,
        handleItemClick,
    };
}
