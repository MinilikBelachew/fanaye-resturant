"use client";
import { asApiError } from "@/lib/apiError";

import React, { use, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    BellRing,
    Check,
    CheckCircle2,
    Clock,
    Info,
    MessageSquarePlus,
    Minus,
    Plus,
    Search,
    Send,
    ShoppingBag,
    Sparkles,
    Star,
    Wifi,
    X,
} from "lucide-react";
import {
    useGetPublicTableMenuQuery,
    useGetPublicTableSessionQuery,
    useSubmitGuestOrderMutation,
    useSubmitServiceRequestMutation,
    PublicMenuItem,
    PublicModifierOption,
} from "@/context/services/qrMenuApi";
import { useSubmitTableFeedbackMutation } from "@/context/services/feedbackApi";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDietaryTagLabel } from "@/domains/catalog/application/dietaryTags";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";

interface CartItem {
    cartId: string;
    item: PublicMenuItem;
    quantity: number;
    comment?: string;
    selectedOptions: PublicModifierOption[];
    totalPrice: number;
}

export default function GuestTableOrderingPage({
    params,
}: {
    params: Promise<{ slug: string; tableId: string }>;
}) {
    const isAm = useLocale() === "am";
    const { slug, tableId } = use(params);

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
    const [cart, setCart] = useState<CartItem[]>([]);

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
    const groupedSections = useMemo(() => {
        if (activeCategory !== "all" || search.trim()) {
            return null;
        }

        const groups: Array<{
            category: { id: string; name: string };
            items: PublicMenuItem[];
        }> = [];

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

        const newItem: CartItem = {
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
        type:
            | "CALL_WAITER"
            | "REQUEST_WATER"
            | "REQUEST_BILL"
            | "EXTRA_NAPKINS",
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

    if (isLoading) {
        return (
            <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-white">
                <div className="relative flex size-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-500">
                    <RestorchSpinner className="size-8 " />
                </div>
                <h2 className="text-base font-bold">
                    {isAm
                        ? "ከመመገቢያው ወለል ጋር በመገናኘት ላይ…"
                        : "Connecting to Dining Floor…"}
                </h2>
                <p className="text-xs text-slate-400">
                    {isAm
                        ? "የዲጂታል ጠረጴዛ ሜኑ እና የኩሽና ሁኔታ በመጫን ላይ"
                        : "Loading digital table menu & kitchen status"}
                </p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center text-slate-800 dark:bg-slate-950 dark:text-slate-100">
                <div className="flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                    <Info className="size-6" />
                </div>
                <div>
                    <h1 className="text-xl font-bold">
                        {isAm ? "ጠረጴዛው አልተገኘም" : "Table Not Found"}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 max-w-sm dark:text-slate-400">
                        {isAm
                            ? "ይህ QR ኮድ ጊዜው አልፎበታል ወይም ለመስተንግዶ አልተዘጋጀም። እባክዎ ከአስተናጋጅ የታተመ ሜኑ ይጠይቁ።"
                            : "This QR code may have expired or is not configured for dining service. Please request a printed menu from your waiter."}
                    </p>
                </div>
                <Button
                    onClick={() => void refetch()}
                    variant="outline"
                    className="text-xs"
                >
                    {isAm ? "እንደገና ሞክር" : "Try Again"}
                </Button>
            </div>
        );
    }

    return (
        <div className="min-h-svh bg-slate-100/70 pb-32 text-slate-900 selection:bg-amber-500/30 dark:bg-slate-950 dark:text-slate-100">
            {/* Central Responsive Shell: Bound on Tablet & Desktop */}
            <div className="mx-auto w-full max-w-4xl lg:max-w-5xl sm:px-4 sm:pt-4 md:pt-6">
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
                                onClick={openFeedback}
                                className="flex size-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/30 transition-colors"
                                title={isAm ? "አስተያየት ይስጡ" : "Leave feedback"}
                            >
                                <Star className="size-4" />
                            </button>

                            {config?.wifiSsid ? (
                                <button
                                    onClick={() => setWifiModalOpen(true)}
                                    className="flex size-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/30 transition-colors"
                                    title={
                                        isAm
                                            ? "የእንግዳ ዋይፋይ እይ"
                                            : "View Guest Wi-Fi"
                                    }
                                >
                                    <Wifi className="size-4" />
                                </button>
                            ) : null}

                            <button
                                onClick={() => setServiceModalOpen(true)}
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
                            onChange={e => setSearch(e.target.value)}
                            placeholder={
                                isAm
                                    ? "ጥብስ፣ ቡና፣ ፓስታ፣ መጠጦች ይፈልጉ..."
                                    : "Search tibs, buna, pasta, cocktails…"
                            }
                            className="w-full rounded-2xl border border-slate-200/80 bg-white py-2.5 pr-4 pl-10 text-xs sm:text-sm shadow-xs placeholder:text-slate-400 focus-visible:ring-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                        />
                        {search ? (
                            <button
                                onClick={() => setSearch("")}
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
                                onClick={() => setSelectedDiet(filter.id)}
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
                                    onClick={() => handleItemClick(item)}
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

                {/* Sticky Category Tabs */}
                <div className="sticky top-2 z-20 mt-4 mx-4 sm:mx-0 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-2 backdrop-blur-md shadow-xs scrollbar-none dark:border-slate-700 dark:bg-slate-900/95">
                    <button
                        onClick={() => setActiveCategory("all")}
                        className={`flex-shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition-all ${
                            activeCategory === "all"
                                ? "bg-amber-600 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        }`}
                    >
                        {isAm ? "ሁሉም" : "All"} ({items.length})
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveCategory(cat.id)}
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
                                    <div className="mb-3.5 flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-slate-800">
                                        <div className="flex items-center gap-2">
                                            <span className="size-2 rounded-full bg-amber-500 shadow-xs" />
                                            <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-slate-100">
                                                {section.category.name}
                                            </h2>
                                        </div>
                                        <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                            {section.items.length}{" "}
                                            {section.items.length === 1
                                                ? isAm
                                                    ? "ምግብ"
                                                    : "item"
                                                : isAm
                                                  ? "ምግቦች"
                                                  : "items"}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                        {section.items.map(item => (
                                            <div
                                                key={item.id}
                                                onClick={() =>
                                                    handleItemClick(item)
                                                }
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
                                                            {formatEtb(
                                                                Number(
                                                                    item.price,
                                                                ),
                                                            )}
                                                        </span>
                                                        {config?.allowGuestOrders ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-500/20 group-hover:bg-amber-100 transition-colors dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:group-hover:bg-amber-500/25">
                                                                <Plus className="size-3.5" />
                                                                {isAm
                                                                    ? "ጨምር"
                                                                    : "Add"}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {activeCategory !== "all" ? (
                                <div className="mb-3.5 flex items-center justify-between border-b border-slate-200/70 pb-2 dark:border-slate-800">
                                    <div className="flex items-center gap-2">
                                        <span className="size-2 rounded-full bg-amber-500 shadow-xs" />
                                        <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-slate-100">
                                            {categories.find(
                                                c => c.id === activeCategory,
                                            )?.name ||
                                                (isAm ? "ምግቦች" : "Dishes")}
                                        </h2>
                                    </div>
                                    <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                        {filteredItems.length}{" "}
                                        {filteredItems.length === 1
                                            ? isAm
                                                ? "ምግብ"
                                                : "item"
                                            : isAm
                                              ? "ምግቦች"
                                              : "items"}
                                    </span>
                                </div>
                            ) : null}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                {filteredItems.map(item => (
                                    <div
                                        key={item.id}
                                        onClick={() => handleItemClick(item)}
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
                                                    {formatEtb(
                                                        Number(item.price),
                                                    )}
                                                </span>
                                                {config?.allowGuestOrders ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-500/20 group-hover:bg-amber-100 transition-colors dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:group-hover:bg-amber-500/25">
                                                        <Plus className="size-3.5" />
                                                        {isAm ? "ጨምር" : "Add"}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>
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
                            onClick={openFeedback}
                            className="rounded-full bg-amber-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
                        >
                            <Star className="size-3.5" />
                            <span>{isAm ? "አስተያየት ስጥ" : "Leave Feedback"}</span>
                        </Button>
                    </div>
                </section>
            </div>

            {/* Floating Bottom Cart Bar */}
            {cart.length > 0 ? (
                <div className="fixed bottom-5 left-4 right-4 z-40 max-w-md md:max-w-lg mx-auto">
                    <button
                        onClick={() => setCartOpen(true)}
                        className="flex w-full items-center justify-between rounded-full bg-slate-950 px-6 py-4 text-white shadow-2xl ring-1 ring-white/20 transition-all hover:scale-[1.02] active:scale-95"
                    >
                        <div className="flex items-center gap-3">
                            <span className="flex size-7 items-center justify-center rounded-full bg-amber-500 text-xs font-black text-slate-950">
                                {cartItemCount}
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

            {/* Item Customization & Modifier Modal */}
            {customizingItem ? (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-200">
                    <div className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[32px] sm:rounded-[32px] bg-white p-6 shadow-2xl overflow-y-auto dark:bg-slate-900 dark:text-slate-100">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div>
                                <h3 className="text-lg font-black text-slate-900 dark:text-slate-50">
                                    {customizingItem.name}
                                </h3>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    {customizingItem.description ||
                                        (isAm
                                            ? "ትዕዛዝዎን ያብጁ"
                                            : "Customize your order")}
                                </p>
                            </div>
                            <button
                                onClick={() => setCustomizingItem(null)}
                                className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {/* Modifier Groups */}
                        <div className="mt-4 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
                            {customizingItem.modifierGroups.map(group => (
                                <div key={group.id} className="pt-3 first:pt-0">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                            {group.name}
                                        </h4>
                                        <span className="text-[10px] font-semibold text-slate-400">
                                            {group.required
                                                ? isAm
                                                    ? "አስፈላጊ"
                                                    : "Required"
                                                : isAm
                                                  ? `አማራጭ (እስከ ${group.maxSelections})`
                                                  : `Optional (Max ${group.maxSelections})`}
                                        </span>
                                    </div>

                                    <div className="mt-2 space-y-1.5">
                                        {group.options.map(option => {
                                            const isSelected =
                                                selectedOptionIds.includes(
                                                    option.id,
                                                );
                                            return (
                                                <div
                                                    key={option.id}
                                                    onClick={() =>
                                                        toggleModifierOption(
                                                            group.id,
                                                            option.id,
                                                            group.maxSelections,
                                                        )
                                                    }
                                                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-2.5 text-xs transition-colors ${
                                                        isSelected
                                                            ? "border-amber-500 bg-amber-500/10 text-amber-950 font-semibold dark:text-amber-100 dark:bg-amber-500/20"
                                                            : "border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`flex size-4 items-center justify-center rounded-full border ${
                                                                isSelected
                                                                    ? "border-amber-600 bg-amber-600 text-white"
                                                                    : "border-slate-300 dark:border-slate-600"
                                                            }`}
                                                        >
                                                            {isSelected ? (
                                                                <Check className="size-2.5 stroke-[3]" />
                                                            ) : null}
                                                        </span>
                                                        <span>
                                                            {option.name}
                                                        </span>
                                                    </div>
                                                    {Number(option.priceDelta) >
                                                    0 ? (
                                                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                                            +
                                                            {formatEtb(
                                                                Number(
                                                                    option.priceDelta,
                                                                ),
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] text-slate-400">
                                                            {isAm
                                                                ? "ነፃ"
                                                                : "Free"}
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}

                            {/* Special Instructions */}
                            <div className="pt-3">
                                <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                    {isAm
                                        ? "ልዩ መመሪያዎች"
                                        : "Special Instructions"}
                                </label>
                                <Input
                                    value={customizingComment}
                                    onChange={e =>
                                        setCustomizingComment(e.target.value)
                                    }
                                    placeholder={
                                        isAm
                                            ? "ምሳሌ፡ ሚጥሚጣ በጎን፣ በረዶ ጨምሩበት..."
                                            : "e.g. Mitmita on the side, extra ice, no onions…"
                                    }
                                    className="mt-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                            </div>

                            {/* Quantity Selector */}
                            <div className="pt-4 flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {isAm ? "ብዛት" : "Quantity"}
                                </span>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() =>
                                            setCustomizingQuantity(q =>
                                                Math.max(1, q - 1),
                                            )
                                        }
                                        className="flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    >
                                        <Minus className="size-3.5" />
                                    </button>
                                    <span className="w-5 text-center text-sm font-black text-slate-900 dark:text-slate-100">
                                        {customizingQuantity}
                                    </span>
                                    <button
                                        onClick={() =>
                                            setCustomizingQuantity(q => q + 1)
                                        }
                                        className="flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    >
                                        <Plus className="size-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Add to Cart Button */}
                        <div className="mt-6">
                            <Button
                                onClick={addToCart}
                                className="w-full gap-2 rounded-2xl bg-amber-600 py-6 text-sm font-bold text-white hover:bg-amber-700 shadow-md"
                            >
                                <span>
                                    {isAm ? "ወደ ትዕዛዝ ጨምር" : "Add to Order"}
                                </span>
                                <span>·</span>
                                <span>
                                    {formatEtb(currentCustomizingPrice)}
                                </span>
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Cart Review Drawer / Modal */}
            {cartOpen ? (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-200">
                    <div className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[32px] sm:rounded-[32px] bg-white p-6 shadow-2xl overflow-y-auto dark:bg-slate-900 dark:text-slate-100">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div>
                                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 dark:text-slate-50">
                                    <ShoppingBag className="size-5 text-amber-600 dark:text-amber-400" />
                                    {isAm ? "የጠረጴዛዎ ትዕዛዝ" : "Your Table Order"}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {table?.displayName} ·{" "}
                                    {isAm
                                        ? "ወደ ኩሽና ለመላክ ዝግጁ"
                                        : "Ready to send to the kitchen"}
                                </p>
                            </div>
                            <button
                                onClick={() => setCartOpen(false)}
                                className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {cart.length === 0 ? (
                            <div className="py-8 text-center text-xs text-slate-400">
                                {isAm ? "ትዕዛዝዎ ባዶ ነው።" : "Your cart is empty."}
                            </div>
                        ) : (
                            <div className="mt-3 space-y-3 divide-y divide-slate-100 dark:divide-slate-800">
                                {cart.map(line => (
                                    <div
                                        key={line.cartId}
                                        className="pt-3 first:pt-0 flex items-start justify-between gap-3"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                                {line.quantity}x{" "}
                                                {line.item.name}
                                            </h4>
                                            {line.selectedOptions.length > 0 ? (
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {line.selectedOptions
                                                        .map(o => o.name)
                                                        .join(", ")}
                                                </p>
                                            ) : null}
                                            {line.comment ? (
                                                <p className="text-[10px] italic text-amber-700 dark:text-amber-300">
                                                    {isAm
                                                        ? "ማስታወሻ፡ "
                                                        : "Note: "}
                                                    &ldquo;{line.comment}
                                                    &rdquo;
                                                </p>
                                            ) : null}
                                        </div>

                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                                {formatEtb(line.totalPrice)}
                                            </span>
                                            <button
                                                onClick={() =>
                                                    removeFromCart(line.cartId)
                                                }
                                                className="text-slate-400 hover:text-rose-600"
                                            >
                                                <X className="size-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {/* Diners Count & General Note */}
                                <div className="pt-3 space-y-3">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                                            {isAm
                                                ? "በጠረጴዛው ያሉ እንግዶች፡"
                                                : "Guests at table:"}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            {[1, 2, 4, 6, 8].map(count => (
                                                <button
                                                    key={count}
                                                    onClick={() =>
                                                        setCustomerCount(count)
                                                    }
                                                    className={`size-6 rounded-full text-[11px] font-bold ${
                                                        customerCount === count
                                                            ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                                                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                                    }`}
                                                >
                                                    {count}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                            {isAm
                                                ? "የጠረጴዛ ማስታወሻ (አማራጭ)"
                                                : "Table Note (Optional)"}
                                        </label>
                                        <Input
                                            value={orderNotes}
                                            onChange={e =>
                                                setOrderNotes(e.target.value)
                                            }
                                            placeholder={
                                                isAm
                                                    ? "ምሳሌ፡ መጠጦችን መጀመሪያ አምጡ፣ ተጨማሪ ብርጭቆ..."
                                                    : "e.g. Please bring drinks first, extra glasses…"
                                            }
                                            className="mt-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                        />
                                    </div>
                                </div>

                                {/* Total & Submit Button */}
                                <div className="pt-4 space-y-3">
                                    <div className="flex items-center justify-between text-sm font-black text-slate-900 dark:text-slate-50">
                                        <span>
                                            {isAm ? "አጠቃላይ ድምር" : "Order Total"}
                                        </span>
                                        <span className="text-amber-600 text-base dark:text-amber-400">
                                            {formatEtb(cartTotal)}
                                        </span>
                                    </div>

                                    <Button
                                        onClick={handleSendOrder}
                                        disabled={isSubmittingOrder}
                                        className="w-full gap-2 rounded-2xl bg-slate-900 py-6 text-sm font-bold text-white hover:bg-slate-800 shadow-xl dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                                    >
                                        {isSubmittingOrder ? (
                                            <RestorchSpinner className="size-4 " />
                                        ) : (
                                            <Send className="size-4 text-amber-400" />
                                        )}
                                        <span>
                                            {isAm
                                                ? "ትዕዛዙን ወደ ኩሽና ላክ"
                                                : "Send Order to Kitchen"}
                                        </span>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}

            {/* Service Bell Modal */}
            {serviceModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
                    <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div>
                                <h3 className="text-base font-black text-slate-900 flex items-center gap-2 dark:text-slate-50">
                                    <BellRing className="size-4 text-amber-600 dark:text-amber-400" />
                                    {isAm
                                        ? "አስተናጋጅ እና አገልግሎት ጥራ"
                                        : "Call Waiter & Service"}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {isAm
                                        ? "እርዳታ ይፈልጋሉ? ወዲያውኑ ለአስተናጋጅዎ ጥሪ ይደርሳል።"
                                        : "Need assistance? We will alert your table's waiter instantly."}
                                </p>
                            </div>
                            <button
                                onClick={() => setServiceModalOpen(false)}
                                className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-2">
                            <button
                                disabled={isSubmittingService}
                                onClick={() => handleServiceCall("CALL_WAITER")}
                                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 active:scale-98 transition-transform dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                            >
                                <span className="flex items-center gap-2.5">
                                    <span className="text-base">🙋</span>
                                    <span>
                                        {isAm
                                            ? "አስተናጋጅ ወደ ጠረጴዛው ጥራ"
                                            : "Call Waiter to Table"}
                                    </span>
                                </span>
                                <Check className="size-4 text-slate-400" />
                            </button>

                            <button
                                disabled={isSubmittingService}
                                onClick={() =>
                                    handleServiceCall("REQUEST_WATER")
                                }
                                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 active:scale-98 transition-transform dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                            >
                                <span className="flex items-center gap-2.5">
                                    <span className="text-base">💧</span>
                                    <span>
                                        {isAm
                                            ? "ቀዝቃዛ ውኃ እና ሶፍት አምጡ"
                                            : "Bring Cold Water & Napkins"}
                                    </span>
                                </span>
                                <Check className="size-4 text-slate-400" />
                            </button>

                            <button
                                disabled={isSubmittingService}
                                onClick={() =>
                                    handleServiceCall(
                                        "REQUEST_BILL",
                                        "TELEBIRR",
                                    )
                                }
                                className="flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-500/10 p-3.5 text-left text-xs font-bold text-amber-950 hover:bg-amber-500/20 active:scale-98 transition-transform dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100"
                            >
                                <span className="flex items-center gap-2.5">
                                    <span className="text-base">📱</span>
                                    <span>
                                        {isAm
                                            ? "ሒሳብ ጠይቅ · በቴሌብር ክፈል"
                                            : "Request Bill · Pay Telebirr"}
                                    </span>
                                </span>
                                <Check className="size-4 text-amber-600 dark:text-amber-400" />
                            </button>

                            <button
                                disabled={isSubmittingService}
                                onClick={() =>
                                    handleServiceCall("REQUEST_BILL", "CASH")
                                }
                                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 active:scale-98 transition-transform dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                            >
                                <span className="flex items-center gap-2.5">
                                    <span className="text-base">💵</span>
                                    <span>
                                        {isAm
                                            ? "ሒሳብ ጠይቅ · በጥሬ ገንዘብ ክፈል"
                                            : "Request Bill · Pay Cash"}
                                    </span>
                                </span>
                                <Check className="size-4 text-slate-400" />
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Guest Wi-Fi Modal */}
            {wifiModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
                    <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl text-center dark:bg-slate-900 dark:text-slate-100">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                            <Wifi className="size-6" />
                        </div>
                        <h3 className="mt-3 text-base font-black text-slate-900 dark:text-slate-50">
                            {isAm ? "የእንግዳ ዋይፋይ" : "Guest Wi-Fi"}
                        </h3>
                        <div className="mt-4 rounded-2xl bg-slate-100 p-3.5 text-xs text-slate-800 space-y-1.5 dark:bg-slate-800 dark:text-slate-200">
                            <div>
                                <span className="text-slate-400 block text-[10px]">
                                    {isAm ? "የኔትወርክ ስም" : "Network Name"}
                                </span>
                                <span className="font-bold text-sm text-slate-900 dark:text-slate-50">
                                    {config?.wifiSsid}
                                </span>
                            </div>
                            {config?.wifiRequiresPassword ||
                            config?.wifiPassword ? (
                                <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
                                    <span className="text-slate-400 block text-[10px]">
                                        {isAm ? "የይለፍ ቃል" : "Password"}
                                    </span>
                                    <span className="text-[11px] text-amber-700 font-semibold dark:text-amber-300">
                                        {isAm
                                            ? "የዋይፋይ የይለፍ ቃል ሠራተኞችን ይጠይቁ"
                                            : "Ask staff for the Wi‑Fi password"}
                                    </span>
                                </div>
                            ) : (
                                <span className="text-[11px] text-emerald-600 font-semibold dark:text-emerald-400">
                                    {isAm
                                        ? "የይለፍ ቃል አያስፈልግም"
                                        : "No password required"}
                                </span>
                            )}
                        </div>
                        <Button
                            onClick={() => setWifiModalOpen(false)}
                            className="mt-4 w-full rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
                        >
                            {isAm ? "ተከናውኗል" : "Done"}
                        </Button>
                    </div>
                </div>
            ) : null}

            {/* Guest Feedback Modal */}
            {feedbackModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-200">
                    <div className="relative w-full max-w-sm rounded-t-[32px] sm:rounded-[32px] bg-white p-6 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                            <div>
                                <h3 className="text-base font-black text-slate-900 flex items-center gap-2 dark:text-slate-50">
                                    <MessageSquarePlus className="size-4 text-amber-600 dark:text-amber-400" />
                                    {isAm
                                        ? "አስተያየትዎን ያካፍሉ"
                                        : "Share Your Feedback"}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {table?.displayName}
                                    {table?.locationName
                                        ? ` · ${table.locationName}`
                                        : ""}
                                </p>
                            </div>
                            <button
                                onClick={() => setFeedbackModalOpen(false)}
                                className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {feedbackSubmitted ? (
                            <div className="py-8 text-center">
                                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                                    <CheckCircle2 className="size-7" />
                                </div>
                                <h4 className="mt-3 text-sm font-black text-slate-900 dark:text-slate-50">
                                    {isAm ? "እናመሰግናለን!" : "Thank you!"}
                                </h4>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    {isAm
                                        ? "አስተያየትዎ ለአስተዳደሩ ተላልፏል።"
                                        : "Your feedback has been shared with the management."}
                                </p>
                                <Button
                                    onClick={() => setFeedbackModalOpen(false)}
                                    className="mt-5 w-full rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
                                >
                                    {isAm ? "ተከናውኗል" : "Done"}
                                </Button>
                            </div>
                        ) : (
                            <div className="mt-4 space-y-4">
                                <div className="text-center">
                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {isAm
                                            ? "አገልግሎታችንን እንዴት ይገመግሙታል?"
                                            : "How would you rate us?"}
                                    </p>
                                    <div className="mt-2 flex items-center justify-center gap-1.5">
                                        {[1, 2, 3, 4, 5].map(star => (
                                            <button
                                                key={star}
                                                onClick={() =>
                                                    setFeedbackRating(star)
                                                }
                                                className="p-0.5 transition-transform active:scale-90"
                                                aria-label={`${star} star`}
                                            >
                                                <Star
                                                    className={`size-8 ${
                                                        star <= feedbackRating
                                                            ? "fill-amber-500 text-amber-500"
                                                            : "text-slate-300 dark:text-slate-600"
                                                    }`}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        {isAm
                                            ? "ስምዎ (አማራጭ)"
                                            : "Your name (optional)"}
                                    </label>
                                    <Input
                                        value={feedbackName}
                                        onChange={e =>
                                            setFeedbackName(e.target.value)
                                        }
                                        placeholder={
                                            isAm ? "ምሳሌ፡ ሰላም" : "e.g. Selam"
                                        }
                                        className="mt-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        {isAm
                                            ? "አስተያየትዎ (አማራጭ)"
                                            : "Your comment (optional)"}
                                    </label>
                                    <textarea
                                        value={feedbackComment}
                                        onChange={e =>
                                            setFeedbackComment(e.target.value)
                                        }
                                        rows={3}
                                        placeholder={
                                            isAm
                                                ? "የወደዱትን ወይም እንዲሻሻል የሚፈልጉትን ይንገሩን..."
                                                : "Tell us what you loved or what we can improve…"
                                        }
                                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                    />
                                </div>

                                <Button
                                    onClick={handleSubmitFeedback}
                                    disabled={
                                        isSubmittingFeedback ||
                                        feedbackRating < 1
                                    }
                                    className="w-full gap-2 rounded-2xl bg-amber-600 py-6 text-sm font-bold text-white hover:bg-amber-700 shadow-md disabled:opacity-60"
                                >
                                    {isSubmittingFeedback ? (
                                        <RestorchSpinner className="size-4 " />
                                    ) : (
                                        <Send className="size-4" />
                                    )}
                                    <span>
                                        {isAm
                                            ? "አስተያየትን ላክ"
                                            : "Submit Feedback"}
                                    </span>
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
