"use client";

import { useMemo, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
    ChevronLeft,
    ChevronRight,
    Flame,
    Quote,
    Sparkles,
    UserCheck,
    Utensils,
} from "lucide-react";
import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import SiteMenuExplorer from "./SiteMenuExplorer";
import {
    DishImageOrPlaceholder,
    SocialLinks,
    InlineWebsiteReviewForm,
} from "./shared";

export default function FastCasualSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const crimson = "#920711";
    const maroon = "#5F070D";
    const cream = "#FEF7E8";
    const gold = "#FFC226";
    const _brown = "#482820";
    const _mutedBrown = "#7F675C";
    const cc = config.customCopy ?? {};
    const heroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: heroScroll } = useScroll({
        target: heroRef,
        offset: ["start start", "end start"],
    });
    const centerCardY = useTransform(heroScroll, [0, 1], [0, -28]);
    const sideCardY = useTransform(heroScroll, [0, 1], [0, 24]);

    const leafBtn =
        "inline-flex items-center gap-2 rounded-tl-[40px] rounded-br-[40px] rounded-tr-none rounded-bl-none transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer";

    // Build popular dish cards for the infinite marquee directly from live menuItems
    const popularDishCards = useMemo(() => {
        const list = menuItems.slice(0, 10).map(item => ({
            id: item.id,
            name: item.name,
            imageUrl: item.imageUrl,
        }));
        if (list.length === 0) {
            return [
                { id: "d1", name: "Signature Burger", imageUrl: null },
                { id: "d2", name: "Grill Platter", imageUrl: null },
                { id: "d3", name: "Crispy Fries", imageUrl: null },
                { id: "d4", name: "Club Sandwich", imageUrl: null },
            ];
        }
        const padded = [...list];
        while (padded.length < 7) {
            padded.push(...list.slice(0, 7 - padded.length));
        }
        return padded;
    }, [menuItems]);

    const featuredDishes = menuItems.slice(0, 3);
    const [showFullMenu, setShowFullMenu] = useState(false);

    // Testimonials carousel
    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const liveReviews = approvedFeedback?.reviews ?? [];
    const testimonials =
        liveReviews.length > 0
            ? liveReviews.map((r, i) => ({
                  id: r.id,
                  quote:
                      r.comment ||
                      "Bold flavors, fast service, and always piping hot.",
                  name: r.customerName || "Verified Guest",
                  role: "Dining Guest",
                  img:
                      config.galleryImages[
                          i % Math.max(1, config.galleryImages.length)
                      ] || config.heroImageUrl,
              }))
            : [
                  {
                      id: "fb-1",
                      quote: "The smash burgers and grilled platters arrive sizzling hot every single time. Easily our go-to spot.",
                      name: "James Carter",
                      role: "Food Blogger",
                      img: config.galleryImages[0] || config.heroImageUrl,
                  },
                  {
                      id: "fb-2",
                      quote: "Crispy sides, bold house sauces, and friendly counter service that never keeps you waiting.",
                      name: "Miriam K.",
                      role: "Regular Guest",
                      img: config.galleryImages[1] || config.heroImageUrl,
                  },
                  {
                      id: "fb-3",
                      quote: "Great portions, fresh ingredients, and unbeatable energy for lunch or late-night cravings.",
                      name: "Daniel T.",
                      role: "Local Foodie",
                      img: config.galleryImages[2] || config.heroImageUrl,
                  },
              ];

    const [activeReviewIdx, setActiveReviewIdx] = useState(0);
    const currentReview = testimonials[activeReviewIdx % testimonials.length];
    const nextReview =
        testimonials[(activeReviewIdx + 1) % testimonials.length];

    // FAQ accordion
    const faqs = [
        {
            q: "Are your dishes prepared fresh to order?",
            a: "Yes—every burger, grill plate, and side is cooked fresh on the flat-top or open grill the moment your order hits the kitchen.",
        },
        {
            q: "Do you offer dine-in, takeout, and group platters?",
            a: "We welcome dine-in guests all day, pack takeout orders for quick pickup, and prepare catering platters for offices and events.",
        },
        {
            q: "What are your opening hours?",
            a:
                profile?.hours ||
                "Open daily from morning through late evening.",
        },
        {
            q: "Can we customize spice levels or sauces?",
            a: "Of course. Let our counter or table team know your preferred spice level and house sauce pairing.",
        },
    ];
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const statsList =
        cc.stats && cc.stats.length > 0
            ? cc.stats.slice(0, 4)
            : [
                  { num: "8K+", label: "Dishes Served Monthly" },
                  {
                      num: `${Math.max(menuItems.length, 24)}+`,
                      label: "Signature Recipes",
                  },
                  { num: "80K+", label: "Happy Guests" },
                  { num: "100%", label: "Fresh Daily Prep" },
              ];

    const whyCards =
        cc.highlights && cc.highlights.length > 0
            ? cc.highlights.slice(0, 4)
            : [
                  {
                      title: "DELICIOUS FOOD",
                      desc: "Bold house seasonings and flame-kissed grill classics.",
                  },
                  {
                      title: "RELAXING AMBIENCE",
                      desc: "Warm, upbeat dining room built for friends and family.",
                  },
                  {
                      title: "FRIENDLY SERVICE",
                      desc: "Fast, attentive counter and table hospitality.",
                  },
                  {
                      title: "FRESH INGREDIENTS",
                      desc: "Crisp produce, fresh-ground beef, and daily buns.",
                  },
              ];

    const gallerySix = [
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
    ].slice(0, 6);

    return (
        <div
            className="min-h-screen bg-[#FEF7E8] text-[#482820] overflow-x-clip"
            style={{ fontFamily: "'Inter Display', 'Inter', sans-serif" }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap');
                .freshbox-display { font-family: 'Tanker', 'Anton', Impact, sans-serif; }
            `}</style>

            {/* 1. Floating Cream Header */}
            <div className="sticky top-0 z-30 bg-[#920711] px-3 sm:px-6">
                <header className="mx-auto max-w-7xl rounded-b-[28px] bg-[#FEF7E8] px-5 sm:px-8 h-18 flex items-center justify-between gap-4 shadow-md">
                    <a
                        href="#top"
                        className="freshbox-display text-2xl sm:text-3xl tracking-tight uppercase text-[#920711]"
                    >
                        {tenantName}
                    </a>

                    <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#482820]">
                        <a
                            href="#top"
                            className="underline underline-offset-4 decoration-2 decoration-[#920711]"
                        >
                            Home
                        </a>
                        {config.sections.menu ? (
                            <a
                                href="#menu"
                                className="hover:text-[#920711] transition-colors"
                            >
                                Menu
                            </a>
                        ) : null}
                        {config.sections.spotlight ? (
                            <a
                                href="#offers"
                                className="hover:text-[#920711] transition-colors"
                            >
                                Offers
                            </a>
                        ) : null}
                        {config.sections.story ? (
                            <a
                                href="#about"
                                className="hover:text-[#920711] transition-colors"
                            >
                                About
                            </a>
                        ) : null}
                        {config.sections.gallery ? (
                            <a
                                href="#gallery"
                                className="hover:text-[#920711] transition-colors"
                            >
                                Gallery
                            </a>
                        ) : null}
                    </nav>

                    <a
                        href="#menu"
                        className={`${leafBtn} px-6 py-2.5 text-xs font-semibold text-white`}
                        style={{ backgroundColor: maroon }}
                    >
                        <span>{config.ctaLabel || "Explore Menu"}</span>
                        <span>↗</span>
                    </a>
                </header>
            </div>

            {/* 2. Crimson Hero + Floating Garnishes + Parallax Cards + Bottom Cream Wave */}
            {config.sections.hero ? (
                <section
                    id="top"
                    ref={heroRef}
                    className="relative bg-[#920711] text-white pt-10 sm:pt-14 pb-20 sm:pb-28 overflow-hidden"
                >
                    {/* Floating Garnish Accents on Left & Right Flanks */}
                    <motion.div
                        animate={{ y: [0, -12, 0], rotate: [-8, 6, -8] }}
                        transition={{
                            repeat: Infinity,
                            duration: 4.5,
                            ease: "easeInOut",
                        }}
                        className="hidden lg:flex pointer-events-none absolute left-10 top-24 size-14 rounded-full bg-[#5F070D]/80 border border-white/15 items-center justify-center text-2xl shadow-lg"
                    >
                        🌶️
                    </motion.div>
                    <motion.div
                        animate={{ y: [0, 10, 0], rotate: [8, -6, 8] }}
                        transition={{
                            repeat: Infinity,
                            duration: 5.2,
                            ease: "easeInOut",
                        }}
                        className="hidden lg:flex pointer-events-none absolute right-12 top-28 size-14 rounded-full bg-[#5F070D]/80 border border-white/15 items-center justify-center text-2xl shadow-lg"
                    >
                        🍅
                    </motion.div>
                    <motion.div
                        animate={{ y: [0, -8, 0], rotate: [-4, 8, -4] }}
                        transition={{
                            repeat: Infinity,
                            duration: 4.0,
                            ease: "easeInOut",
                        }}
                        className="hidden lg:flex pointer-events-none absolute left-20 bottom-28 size-12 rounded-full bg-[#FFC226]/20 border border-[#FFC226]/30 items-center justify-center text-xl shadow-md"
                    >
                        🌿
                    </motion.div>

                    <div className="mx-auto max-w-6xl px-5 sm:px-8 text-center space-y-6">
                        <motion.p
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45 }}
                            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium tracking-wider text-white/90"
                        >
                            <span className="size-1.5 rounded-full bg-white" />
                            <span>{config.badgeText}</span>
                        </motion.p>

                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6 }}
                            className="freshbox-display text-5xl sm:text-7xl lg:text-[84px] uppercase leading-[1.04] tracking-[-0.02em] text-white max-w-4xl mx-auto"
                        >
                            {config.heroHeadline}
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.55, delay: 0.1 }}
                            className="text-sm sm:text-base text-white/85 max-w-xl mx-auto"
                        >
                            {profile?.tagline || config.heroSubheadline}
                        </motion.p>

                        <div className="pt-1 flex justify-center">
                            <a
                                href="#menu"
                                className={`${leafBtn} px-8 py-3.5 text-sm font-semibold text-white shadow-lg`}
                                style={{ backgroundColor: maroon }}
                            >
                                <span>{config.ctaLabel || "Explore Menu"}</span>
                                <span>↗</span>
                            </a>
                        </div>

                        {/* 3-Card Hero Food Showcase with Scroll Parallax */}
                        <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 items-end max-w-5xl mx-auto">
                            {[
                                config.galleryImages[0] || config.heroImageUrl,
                                config.heroImageUrl,
                                config.galleryImages[1] || config.heroImageUrl,
                            ].map((src, idx) => (
                                <motion.div
                                    key={`${src}-${idx}`}
                                    style={{
                                        y: idx === 1 ? centerCardY : sideCardY,
                                    }}
                                    initial={{ opacity: 0, y: 24 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    whileHover={{ y: -8, scale: 1.03 }}
                                    transition={{
                                        duration: 0.55,
                                        delay: 0.12 + idx * 0.08,
                                    }}
                                    className={`overflow-hidden rounded-[22px] border-2 border-white/15 shadow-2xl will-change-transform ${
                                        idx === 1
                                            ? "aspect-[4/3] sm:scale-105 z-10"
                                            : "aspect-[4/3]"
                                    }`}
                                >
                                    <img
                                        src={src}
                                        alt={tenantName}
                                        className="h-full w-full object-cover"
                                    />
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* Organic Wavy Bottom Divider */}
                    <div className="pointer-events-none absolute inset-x-0 -bottom-1 leading-none">
                        <svg
                            viewBox="0 0 1440 72"
                            className="w-full h-10 sm:h-16"
                            preserveAspectRatio="none"
                        >
                            <path
                                d="M0,36 C240,72 480,0 720,36 C960,72 1200,0 1440,36 L1440,72 L0,72 Z"
                                fill={cream}
                            />
                        </svg>
                    </div>
                </section>
            ) : null}

            {/* 3. Popular Dishes Infinite Marquee (#FEF7E8) */}
            {config.sections.marquee !== false ? (
                <section className="bg-[#FEF7E8] py-14 sm:py-20 overflow-hidden">
                    <div className="mx-auto max-w-6xl px-5 sm:px-8 text-center space-y-2 mb-10">
                        <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#920711] uppercase tracking-wider">
                            <span className="size-1.5 rounded-full bg-[#920711]" />
                            Menu
                        </p>
                        <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                            EXPLORE OUR POPULAR DISHES
                        </h2>
                        <p className="text-sm text-[#7F675C] max-w-lg mx-auto">
                            Discover a variety of freshly prepared meals,
                            crafted to satisfy every craving with rich flavors
                            and quality ingredients.
                        </p>
                    </div>

                    <motion.div
                        animate={{ x: ["0%", "-50%"] }}
                        transition={{
                            repeat: Infinity,
                            ease: "linear",
                            duration: 24,
                        }}
                        className="flex w-max gap-5 px-4"
                    >
                        {[...popularDishCards, ...popularDishCards].map(
                            (dish, idx) => (
                                <a
                                    key={`${dish.id}-${idx}`}
                                    href="#menu"
                                    className="w-44 sm:w-48 shrink-0 text-center space-y-2.5 group"
                                >
                                    <div className="aspect-square rounded-[20px] bg-[#FFE9B8] p-3 overflow-hidden shadow-2xs">
                                        <DishImageOrPlaceholder
                                            imageUrl={dish.imageUrl}
                                            alt={dish.name}
                                            className="h-full w-full rounded-[14px] object-cover group-hover:scale-105 transition-transform duration-300"
                                            placeholderClassName="rounded-[14px] bg-[#FFE9B8] text-[#920711]"
                                            iconClassName="size-10 opacity-50"
                                        />
                                    </div>
                                    <p className="text-sm font-medium text-[#482820] truncate px-1">
                                        {dish.name}
                                    </p>
                                </a>
                            ),
                        )}
                    </motion.div>
                </section>
            ) : null}

            {/* 4. Special Offers Asymmetric Bento (#FEF7E8) */}
            {config.sections.spotlight ? (
                <section
                    id="offers"
                    className="bg-[#FEF7E8] py-12 sm:py-16 px-5 sm:px-8"
                >
                    <div className="mx-auto max-w-6xl space-y-10">
                        <div className="text-center space-y-2">
                            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#920711] uppercase tracking-wider">
                                <span className="size-1.5 rounded-full bg-[#920711]" />
                                Special Offers
                            </p>
                            <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                                {config.spotlightTitle ||
                                    "DELICIOUS DEALS YOU CAN'T MISS"}
                            </h2>
                            <p className="text-sm text-[#7F675C] max-w-md mx-auto">
                                {config.spotlightNote}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            {/* Left 2 Stacked Cards */}
                            <div className="lg:col-span-6 space-y-5">
                                <motion.div
                                    whileHover={{ y: -4 }}
                                    className="rounded-[20px] bg-[#FFAA00] text-[#482820] p-6 sm:p-7 grid grid-cols-12 gap-4 items-center"
                                >
                                    <div className="col-span-7 space-y-3">
                                        <span className="inline-block rounded-full bg-white/75 px-3 py-1 text-[11px] font-bold uppercase text-[#482820]">
                                            Chef&apos;s Selection
                                        </span>
                                        <h3 className="freshbox-display text-2xl sm:text-3xl uppercase leading-[1.1]">
                                            FRESHLY PREPARED SERVED AT ITS BEST
                                        </h3>
                                        <a
                                            href="#menu"
                                            className={`${leafBtn} bg-white px-5 py-2 text-xs font-bold text-[#482820] shadow-xs`}
                                        >
                                            <span>View Menu</span>
                                            <span>🔥</span>
                                        </a>
                                    </div>
                                    <div className="col-span-5 aspect-square overflow-hidden rounded-[16px]">
                                        <img
                                            src={
                                                config.galleryImages[0] ||
                                                config.heroImageUrl
                                            }
                                            alt="Special 1"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </motion.div>

                                <motion.div
                                    whileHover={{ y: -4 }}
                                    className="rounded-[20px] bg-[#920711] text-white p-6 sm:p-7 grid grid-cols-12 gap-4 items-center"
                                >
                                    <div className="col-span-7 space-y-3">
                                        <span className="inline-block rounded-full bg-[#FFAA00] px-3 py-1 text-[11px] font-bold uppercase text-[#482820]">
                                            Grill Special
                                        </span>
                                        <h3 className="freshbox-display text-2xl sm:text-3xl uppercase leading-[1.1]">
                                            FLAME-GRILLED BOLD &amp; FLAVORFUL
                                        </h3>
                                        <a
                                            href="#menu"
                                            className={`${leafBtn} bg-white px-5 py-2 text-xs font-bold text-[#482820] shadow-xs`}
                                        >
                                            <span>View Menu</span>
                                            <span>🔥</span>
                                        </a>
                                    </div>
                                    <div className="col-span-5 aspect-square overflow-hidden rounded-[16px]">
                                        <img
                                            src={
                                                config.galleryImages[1] ||
                                                config.heroImageUrl
                                            }
                                            alt="Special 2"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </motion.div>
                            </div>

                            {/* Right Tall Emerald Green Card */}
                            <motion.div
                                whileHover={{ y: -4 }}
                                className="lg:col-span-6 rounded-[20px] bg-[#0E5A3E] text-white p-7 sm:p-8 flex flex-col justify-between gap-6"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="space-y-2">
                                        <span className="inline-block rounded-full bg-white text-[#0E5A3E] px-3 py-1 text-[11px] font-bold uppercase">
                                            House Favorite
                                        </span>
                                        <h3 className="freshbox-display text-3xl sm:text-4xl uppercase leading-[1.08]">
                                            SIGNATURE GRILL &amp; BURGERS
                                            <br />
                                            RICH. JUICY. SATISFYING.
                                        </h3>
                                    </div>
                                </div>

                                <div className="aspect-[16/10] w-full overflow-hidden rounded-[18px] border border-white/15">
                                    <img
                                        src={
                                            config.galleryImages[2] ||
                                            config.heroImageUrl
                                        }
                                        alt="Signature Burgers"
                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex gap-2">
                                        <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0E5A3E] -rotate-2">
                                            Made Fresh
                                        </span>
                                        <span className="rounded-full bg-[#FFAA00] px-3 py-1 text-[11px] font-bold text-[#482820] rotate-2">
                                            Hot Off Grill
                                        </span>
                                    </div>
                                    <a
                                        href="#menu"
                                        className={`${leafBtn} bg-white px-5 py-2.5 text-xs font-bold text-[#482820]`}
                                    >
                                        <span>View Menu</span>
                                        <span>🔥</span>
                                    </a>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 5. Our Menu (#920711 Crimson + 3-Col Maroon Cards) */}
            {config.sections.menu ? (
                <section
                    id="menu"
                    className="bg-[#920711] text-white py-16 sm:py-24 px-5 sm:px-8"
                >
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <div className="space-y-2 max-w-xl">
                                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85">
                                    <span className="size-1.5 rounded-full bg-white" />
                                    {cc.menuEyebrow || "Our Menu"}
                                </p>
                                <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-white">
                                    {cc.menuTitle ||
                                        "DISCOVER FLAVORS YOU'LL LOVE"}
                                </h2>
                                <p className="text-sm text-white/80">
                                    {cc.menuSubtitle ||
                                        "Freshly grilled, crispy, and served straight from our live kitchen."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFullMenu(prev => !prev)}
                                className={`${leafBtn} px-7 py-3 text-xs font-semibold text-white`}
                                style={{ backgroundColor: maroon }}
                            >
                                <span>
                                    {showFullMenu
                                        ? "Hide Full Menu"
                                        : `See All ${menuItems.length} Dishes`}
                                </span>
                                <span>↗</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {featuredDishes.map(item => (
                                <motion.div
                                    key={item.id}
                                    whileHover={{ y: -6 }}
                                    className="overflow-hidden rounded-[20px] bg-[#5F070D] flex flex-col shadow-xl"
                                >
                                    <div className="aspect-[4/3] w-full overflow-hidden bg-black/20">
                                        <DishImageOrPlaceholder
                                            imageUrl={item.imageUrl}
                                            alt={item.name}
                                            className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                            placeholderClassName="bg-[#470509] text-[#FFC226]"
                                            iconClassName="size-10 opacity-55"
                                        />
                                    </div>
                                    <div className="p-6 space-y-2">
                                        <div className="flex items-baseline justify-between gap-3">
                                            <h4 className="freshbox-display text-2xl uppercase text-white">
                                                {item.name}
                                            </h4>
                                            <span className="freshbox-display text-2xl text-[#FFC226] shrink-0">
                                                {formatEtb(Number(item.price))}
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm text-white/75 line-clamp-2">
                                            {item.description ||
                                                item.categoryName ||
                                                "Prepared fresh to order."}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {showFullMenu ? (
                            <div className="rounded-[24px] bg-[#FEF7E8] text-[#482820] p-4 sm:p-6">
                                <SiteMenuExplorer
                                    items={menuItems}
                                    accentColor={crimson}
                                    variant="grid-bold"
                                    layout={config.menuLayout ?? "cards"}
                                    title="Full Grill Menu"
                                    subtitle="Freshly prepared to order."
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 6. About Us + Arch Portrait + 4 Stats + Kitchen Banner (#FEF7E8) */}
            {config.sections.story ? (
                <section
                    id="about"
                    className="bg-[#FEF7E8] py-16 sm:py-24 px-5 sm:px-8"
                >
                    <div className="mx-auto max-w-6xl space-y-16">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                            <div className="lg:col-span-5 flex justify-center">
                                <div className="relative w-full max-w-sm aspect-[4/5] rounded-t-full rounded-b-[20px] overflow-hidden border-4 border-[#920711] bg-[#920711] shadow-xl">
                                    <img
                                        src={
                                            config.galleryImages[0] ||
                                            config.heroImageUrl
                                        }
                                        alt={tenantName}
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            </div>

                            <div className="lg:col-span-7 space-y-5">
                                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#920711]">
                                    <span className="size-1.5 rounded-full bg-[#920711]" />
                                    {cc.aboutEyebrow || "About Us"}
                                </p>
                                <h2 className="freshbox-display text-4xl sm:text-5xl uppercase leading-[1.08] text-[#482820]">
                                    {cc.aboutTitle ||
                                        "EXCEPTIONAL EXPERIENCE WITH PREMIUM QUALITY, RICH FLAVORS"}
                                </h2>
                                <p className="text-sm sm:text-base text-[#7F675C] leading-relaxed">
                                    {profile?.story ||
                                        "Fast service, bold flavors, and quality ingredients every single day."}
                                </p>
                                {profile?.hours ? (
                                    <div className="rounded-[16px] bg-[#FFE9B8]/60 px-5 py-3.5 text-sm text-[#482820]">
                                        <span className="font-bold uppercase text-xs tracking-wider text-[#920711] block">
                                            Opening Hours
                                        </span>
                                        <span className="font-semibold">
                                            {profile.hours}
                                        </span>
                                    </div>
                                ) : null}
                                <div className="pt-1">
                                    <a
                                        href="#menu"
                                        className={`${leafBtn} px-7 py-3 text-xs font-semibold text-white`}
                                        style={{ backgroundColor: maroon }}
                                    >
                                        <span>Explore Menu</span>
                                        <span>↗</span>
                                    </a>
                                </div>
                            </div>
                        </div>

                        {config.sections.stats !== false ? (
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#482820]/15 py-10 text-center">
                                {statsList.map((st, idx) => (
                                    <motion.div
                                        key={st.label}
                                        initial={{ opacity: 0, y: 16 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 0.45,
                                            delay: idx * 0.08,
                                        }}
                                    >
                                        <p className="freshbox-display text-4xl sm:text-5xl text-[#482820]">
                                            {st.num}
                                        </p>
                                        <p className="mt-1 text-xs sm:text-sm font-medium text-[#7F675C]">
                                            {st.label}
                                        </p>
                                    </motion.div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 7. Why Choose Us (#920711 Crimson + 4 #5F070D Maroon Cards) */}
            {config.sections.whyChoose !== false ? (
                <section className="bg-[#920711] text-white py-16 sm:py-24 px-5 sm:px-8">
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className="text-center space-y-2">
                            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85">
                                <span className="size-1.5 rounded-full bg-white" />
                                {cc.whyChooseEyebrow || "Why Choose Us"}
                            </p>
                            <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-white">
                                {cc.whyChooseTitle || "LOVED BY FOOD LOVERS"}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {whyCards.map((card, idx) => {
                                const Icons = [
                                    Flame,
                                    Sparkles,
                                    UserCheck,
                                    Utensils,
                                ];
                                const Icon = Icons[idx % Icons.length];
                                return (
                                    <motion.div
                                        key={card.title}
                                        whileHover={{ y: -6 }}
                                        className="rounded-[20px] bg-[#5F070D] p-7 text-center space-y-4 shadow-lg"
                                    >
                                        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-white/20 text-[#FFC226]">
                                            <Icon className="size-6" />
                                        </div>
                                        <h4 className="freshbox-display text-2xl uppercase text-white">
                                            {card.title}
                                        </h4>
                                        <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                                            {card.desc}
                                        </p>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 8. Testimonials Carousel (#920711 + #F7941D Portrait Backdrop) */}
            {config.sections.reviews !== false ? (
                <section
                    id="reviews"
                    className="bg-[#920711] text-white py-16 sm:py-24 px-5 sm:px-8 border-t border-white/10"
                >
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                            <div className="lg:col-span-4">
                                <div className="aspect-[4/5] rounded-[20px] bg-[#F7941D] p-3 overflow-hidden shadow-xl">
                                    <img
                                        src={currentReview.img}
                                        alt={currentReview.name}
                                        className="h-full w-full rounded-[14px] object-cover"
                                    />
                                </div>
                            </div>

                            <div className="lg:col-span-5 space-y-4">
                                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85">
                                    <span className="size-1.5 rounded-full bg-white" />
                                    {cc.reviewsEyebrow || "Testimonials"}
                                </p>
                                <h2 className="freshbox-display text-4xl sm:text-5xl uppercase">
                                    {cc.reviewsTitle ||
                                        "WHAT OUR CUSTOMERS SAY"}
                                </h2>
                                <Quote className="size-8 text-[#FFC226]" />
                                <p className="text-base sm:text-lg text-white/90 leading-relaxed">
                                    &ldquo;{currentReview.quote}&rdquo;
                                </p>
                                <p className="text-sm font-bold text-[#FFC226]">
                                    {currentReview.name} ·{" "}
                                    <span className="font-normal text-white/70">
                                        {currentReview.role}
                                    </span>
                                </p>
                            </div>

                            <div className="lg:col-span-3 flex flex-col items-start lg:items-end gap-4">
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setActiveReviewIdx(
                                                prev =>
                                                    (prev -
                                                        1 +
                                                        testimonials.length) %
                                                    testimonials.length,
                                            )
                                        }
                                        className="flex size-11 items-center justify-center rounded-xl bg-white text-[#920711] hover:bg-[#FFC226] transition-colors cursor-pointer"
                                        aria-label="Previous review"
                                    >
                                        <ChevronLeft className="size-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setActiveReviewIdx(
                                                prev =>
                                                    (prev + 1) %
                                                    testimonials.length,
                                            )
                                        }
                                        className="flex size-11 items-center justify-center rounded-xl bg-white text-[#920711] hover:bg-[#FFC226] transition-colors cursor-pointer"
                                        aria-label="Next review"
                                    >
                                        <ChevronRight className="size-5" />
                                    </button>
                                </div>
                                <div className="hidden lg:block w-36 aspect-square rounded-[18px] bg-[#F7941D] p-2 overflow-hidden opacity-85">
                                    <img
                                        src={nextReview.img}
                                        alt={nextReview.name}
                                        className="h-full w-full rounded-[12px] object-cover"
                                    />
                                </div>
                            </div>
                        </div>

                        {slug ? (
                            <InlineWebsiteReviewForm
                                slug={slug}
                                tenantName={tenantName}
                                accent={gold}
                            />
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 9. FAQ Accordion + Asymmetric Bento Gallery (#FEF7E8) */}
            <section className="bg-[#FEF7E8] py-16 sm:py-24 px-5 sm:px-8 space-y-20">
                {/* FAQ */}
                <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-5 space-y-2">
                        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#920711]">
                            <span className="size-1.5 rounded-full bg-[#920711]" />
                            FAQ
                        </p>
                        <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                            FREQUENTLY ASKED QUESTIONS
                        </h2>
                    </div>

                    <div className="lg:col-span-7 divide-y divide-[#482820]/25 border-b border-[#482820]/25">
                        {faqs.map((item, idx) => {
                            const isOpen = openFaq === idx;
                            return (
                                <div key={item.q} className="py-5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setOpenFaq(isOpen ? null : idx)
                                        }
                                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                                    >
                                        <h4 className="freshbox-display text-xl sm:text-2xl uppercase text-[#482820]">
                                            {item.q}
                                        </h4>
                                        <span className="text-lg font-bold text-[#920711]">
                                            {isOpen ? "−" : "+"}
                                        </span>
                                    </button>
                                    {isOpen ? (
                                        <p className="mt-2.5 text-sm text-[#7F675C] leading-relaxed">
                                            {item.a}
                                        </p>
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Bento Gallery */}
                {config.sections.gallery ? (
                    <div id="gallery" className="mx-auto max-w-6xl space-y-10">
                        <div className="text-center space-y-2">
                            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#920711]">
                                <span className="size-1.5 rounded-full bg-[#920711]" />
                                {cc.galleryEyebrow || "Gallery"}
                            </p>
                            <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                                {cc.galleryTitle || "A FEAST FOR YOUR EYES"}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {gallerySix.map((src, idx) => (
                                <motion.div
                                    key={`${src}-${idx}`}
                                    whileHover={{ scale: 1.02 }}
                                    className={`overflow-hidden rounded-[20px] ${
                                        idx % 2 === 0
                                            ? "aspect-[4/5]"
                                            : "aspect-[4/3]"
                                    }`}
                                >
                                    <img
                                        src={src}
                                        alt={`${tenantName} gallery ${idx + 1}`}
                                        className="h-full w-full object-cover"
                                    />
                                </motion.div>
                            ))}
                        </div>
                    </div>
                ) : null}
            </section>

            {/* 10. Bottom Golden CTA Banner (#FFC226) + Wavy Crimson Footer (#920711) */}
            <section className="relative bg-[#FFC226] text-[#482820] pt-16 pb-24 px-5 sm:px-8 text-center overflow-hidden">
                <div className="mx-auto max-w-3xl space-y-5 relative z-10">
                    <h2 className="freshbox-display text-5xl sm:text-6xl uppercase text-[#920711] leading-[1.02]">
                        HUNGRY? WE&apos;RE READY
                        <br />
                        COME AND ENJOY
                    </h2>
                    <p className="text-sm sm:text-base font-medium text-[#482820]/85">
                        Freshly grilled burgers, platters, and bold house
                        flavors waiting for you at {tenantName}.
                    </p>
                    <a
                        href="#menu"
                        className={`${leafBtn} px-8 py-3.5 text-sm font-semibold text-white`}
                        style={{ backgroundColor: maroon }}
                    >
                        <span>View Menu</span>
                        <span>↗</span>
                    </a>
                </div>

                <div className="pointer-events-none absolute inset-x-0 -bottom-1 leading-none">
                    <svg
                        viewBox="0 0 1440 72"
                        className="w-full h-10 sm:h-16"
                        preserveAspectRatio="none"
                    >
                        <path
                            d="M0,36 C240,72 480,0 720,36 C960,72 1200,0 1440,36 L1440,72 L0,72 Z"
                            fill={crimson}
                        />
                    </svg>
                </div>
            </section>

            {config.sections.contact ? (
                <footer className="bg-[#920711] text-white py-14 px-5 sm:px-8">
                    <div className="mx-auto max-w-6xl space-y-10">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                            <div className="md:col-span-6 space-y-3">
                                <span className="freshbox-display text-4xl uppercase text-[#FFC226]">
                                    {tenantName}
                                </span>
                                {profile?.address ? (
                                    <p className="text-sm text-white/80">
                                        {profile.address}
                                    </p>
                                ) : null}
                                {profile?.phone ? (
                                    <p className="text-sm font-semibold text-white">
                                        {profile.phone}
                                    </p>
                                ) : null}
                            </div>
                            <div className="md:col-span-6 flex flex-col md:items-end gap-3">
                                <SocialLinks profile={profile} isDark />
                                {profile?.hours ? (
                                    <p className="text-xs text-white/75">
                                        {profile.hours}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        <div className="border-t border-white/20 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-white/75">
                            <span>
                                © {new Date().getFullYear()} {tenantName}. All
                                rights reserved.
                            </span>
                            <span>Crafted for {tenantName}</span>
                        </div>
                    </div>
                </footer>
            ) : null}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* 5. TRADITIONAL & FAMILY KITCHEN                                            */
/* -------------------------------------------------------------------------- */
/* 5. TRADITIONAL & FAMILY KITCHEN (LUNA ROSSA EDITORIAL DESIGN)              */
