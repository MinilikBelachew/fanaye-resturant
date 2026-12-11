"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import SiteMenuExplorer from "./SiteMenuExplorer";
import {
    resolveMediaUrl,
    SocialLinks,
    ensureBrightAccent,
    InlineWebsiteReviewForm,
} from "./shared";

function SumacRevealWord({
    word,
    index,
    total,
    progress,
    accentWord,
}: {
    word: string;
    index: number;
    total: number;
    progress: ReturnType<typeof useScroll>["scrollYProgress"];
    accentWord?: boolean;
}) {
    const start = (index / total) * 0.72;
    const end = Math.min(1, start + 0.14);
    const opacity = useTransform(progress, [start, end], [0.16, 1]);
    return (
        <motion.span
            style={{ opacity, color: accentWord ? "#A67346" : "#14110F" }}
            className="inline-block mr-[0.26em]"
        >
            {word}
        </motion.span>
    );
}

function galleryPoolOrFallback(
    galleryImages: string[] | undefined,
    heroImageUrl: string,
): string[] {
    const list = (galleryImages ?? []).filter(Boolean);
    return list.length > 0 ? list : [heroImageUrl];
}

export default function CoffeeHouseSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const sand = ensureBrightAccent(config.accentColor, "#D2AA7D");
    const terracotta = "#822822";

    const hearthRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: hearthProgress } = useScroll({
        target: hearthRef,
        offset: ["start 0.85", "end 0.55"],
    });

    const counterRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: counterProgress } = useScroll({
        target: counterRef,
        offset: ["start end", "center center"],
    });
    const counterMargin = useTransform(counterProgress, [0, 1], [48, 0]);
    const counterRadius = useTransform(counterProgress, [0, 1], [16, 0]);

    const roomRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: roomProgress } = useScroll({
        target: roomRef,
        offset: ["start end", "center center"],
    });
    const roomScale = useTransform(roomProgress, [0, 1], [1.14, 1]);

    const timelineRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: timelineProgress } = useScroll({
        target: timelineRef,
        offset: ["start start", "end end"],
    });
    const timelineX = useTransform(timelineProgress, [0, 1], ["0%", "-26%"]);

    const reviewsRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: reviewsProgress } = useScroll({
        target: reviewsRef,
        offset: ["start end", "end start"],
    });
    const reviewParallaxEven = useTransform(reviewsProgress, [0, 1], [36, -36]);
    const reviewParallaxOdd = useTransform(reviewsProgress, [0, 1], [-24, 24]);

    const cc = config.customCopy ?? {};

    const [hoveredDishIdx, setHoveredDishIdx] = useState<number | null>(null);
    const [showFullMenu, setShowFullMenu] = useState(false);

    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const approvedReviews = approvedFeedback?.reviews ?? [];

    const signatureItems = menuItems.slice(0, 6);
    const marqueePairs =
        cc.marqueeItems && cc.marqueeItems.length > 0
            ? cc.marqueeItems.map((text, idx) => ({
                  bold: text,
                  italic: ["warm", "fresh", "slow", "handcrafted"][idx % 4],
              }))
            : [
                  { bold: "Single-origin pour-overs", italic: "warm" },
                  { bold: "Artisan croissants & sourdough", italic: "fresh" },
                  { bold: "Small-batch espresso", italic: "slow" },
                  { bold: "Morning bakes from 4:30 AM", italic: "handcrafted" },
              ];

    const storyText =
        profile?.story ||
        `${tenantName} is a coffee house and bakery built around one idea: everything tastes better fresh from the roaster and the oven.`;
    const storyWords = storyText.split(/\s+/);
    const highlightStartIdx = Math.max(0, storyWords.length - 7);

    const defaultTimelineStages = [
        {
            time: "6:30 AM",
            title: "First Crack & Oven",
            desc: "Laminated butter croissants and country sourdough pulled golden from the deck oven.",
        },
        {
            time: "9:00 AM",
            title: "Single-Origin Pour",
            desc: "Washed Ethiopian highland beans ground to order and brewed slow over glass.",
        },
        {
            time: "2:00 PM",
            title: "Afternoon Pastry",
            desc: "Cardamom buns, tartlets, and velvety flat whites for unhurried conversation.",
        },
        {
            time: "6:00 PM",
            title: "Evening Espresso",
            desc: "Rich dark-roast pulls, warm cakes, and a quiet corner as the lights dim.",
        },
    ];
    const timelineStages = (
        cc.timelineStages && cc.timelineStages.length > 0
            ? cc.timelineStages
            : defaultTimelineStages
    ).map((st, idx) => ({
        ...st,
        img:
            config.galleryImages[
                idx % Math.max(1, config.galleryImages.length)
            ] || config.heroImageUrl,
    }));

    const defaultCraftDeck = [
        {
            tag: "Small-batch roast",
            title: "Single-origin highland beans",
            desc: "Roasted in small batches for bright floral aromatics, cocoa sweetness, and zero bitterness.",
        },
        {
            tag: "Deck oven",
            title: "72-hour laminated pastry",
            desc: "Cultured butter folded into crisp, honeycombed layers and baked fresh before sunrise.",
        },
        {
            tag: "Pour-over bar",
            title: "Hand-poured filter coffee",
            desc: "Water temperature, grind size, and bloom timed to the second for clean clarity in every cup.",
        },
        {
            tag: "Sweet table",
            title: "Warm tarts & seasonal cakes",
            desc: "Roasted nuts, caramelized honey, and seasonal fruit folded into light, balanced bakes.",
        },
    ];
    const craftDeck = (
        cc.highlights && cc.highlights.length > 0
            ? cc.highlights
            : defaultCraftDeck
    ).map((c, idx) => ({
        tag: c.tag || "House Craft",
        eyebrow: [
            "ROASTERY · DAILY",
            "BAKERY · 4:30 AM",
            "BREW · PRECISION",
            "PASTRY · HOUSE-MADE",
        ][idx % 4],
        title: c.title,
        desc: c.desc,
        img:
            config.galleryImages[
                idx % Math.max(1, config.galleryImages.length)
            ] || config.heroImageUrl,
    }));

    const roasteryStats =
        cc.stats && cc.stats.length > 0
            ? cc.stats.slice(0, 3)
            : [
                  {
                      num: "100%",
                      label: "Single-origin highland beans roasted in-house",
                  },
                  {
                      num: "4:30",
                      label: "The deck ovens warm every morning before dawn",
                  },
                  {
                      num: `${Math.max(menuItems.length, 12)}`,
                      label: "Signature brews, pastries & seasonal plates",
                  },
              ];

    const reviewCards =
        approvedReviews.length > 0
            ? approvedReviews.slice(0, 5).map(r => ({
                  id: r.id,
                  quote:
                      r.comment ||
                      "Best morning coffee and flaky pastries in the neighborhood.",
                  source: (r.customerName || "VERIFIED GUEST").toUpperCase(),
              }))
            : [
                  {
                      id: "sumac-c-1",
                      quote: "The espresso has remarkable clarity and the croissants arrive still warm from the deck oven.",
                      source: "MORNING COFFEE JOURNAL",
                  },
                  {
                      id: "sumac-c-2",
                      quote: "A calm, architectural room filled with the aroma of roasted beans and browned butter.",
                      source: "CITY PLATE",
                  },
                  {
                      id: "sumac-c-3",
                      quote: "Every detail—from the pour-over timing to the sourdough crust—feels deeply intentional.",
                      source: "THE TABLE REVIEW",
                  },
                  {
                      id: "sumac-c-4",
                      quote: "Our favorite morning ritual in town. Unhurried hospitality and extraordinary pastries.",
                      source: "LOCAL ROAST GUIDE",
                  },
                  {
                      id: "sumac-c-5",
                      quote: "Rich single-origin brews paired with honest, handcrafted baking. Worth planning your morning around.",
                      source: "EAT LOCAL WEEKLY",
                  },
              ];

    const roomPhotos = [
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
    ].slice(0, 9);

    return (
        <div
            className="min-h-screen bg-[#110E0C] text-[#F4EDE2] overflow-x-clip"
            style={{ fontFamily: "'Schibsted Grotesk', system-ui, sans-serif" }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..600&family=IBM+Plex+Mono:wght@400;500&family=Schibsted+Grotesk:wght@400;500;600&display=swap');
                .sumac-serif { font-family: 'Fraunces', Georgia, serif; }
                .sumac-mono { font-family: 'IBM Plex Mono', monospace; }
            `}</style>

            {/* 1. Sticky Obsidian Header */}
            <header className="sticky top-0 z-30 bg-[#110E0C]/92 backdrop-blur-md border-b border-[#F4EDE2]/10">
                <div className="mx-auto max-w-[1400px] px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
                    <a href="#top" className="flex items-baseline gap-2.5">
                        <span className="sumac-serif text-xl font-bold uppercase tracking-[-0.02em] text-[#F4EDE2]">
                            {tenantName}
                        </span>
                        <span
                            className="hidden sm:inline sumac-serif italic text-sm"
                            style={{ color: sand }}
                        >
                            roasted &amp; baked
                        </span>
                    </a>

                    <nav className="hidden lg:flex items-center gap-7 text-[14px] text-[#F4EDE2]/85">
                        {config.sections.menu ? (
                            <a
                                href="#menu"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                Menu
                            </a>
                        ) : null}
                        <a
                            href="#craft"
                            className="hover:text-[#D2AA7D] transition-colors"
                        >
                            Craft
                        </a>
                        {config.sections.story ? (
                            <a
                                href="#story"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                About
                            </a>
                        ) : null}
                        {config.sections.gallery ? (
                            <a
                                href="#gallery"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                The Room
                            </a>
                        ) : null}
                        {config.sections.reviews !== false ? (
                            <a
                                href="#reviews"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                Reviews
                            </a>
                        ) : null}
                    </nav>

                    <div className="flex items-center gap-4">
                        <span className="hidden md:inline-flex items-center gap-2 sumac-mono text-[11px] uppercase tracking-[0.08em] text-[#F4EDE2]/80">
                            <span className="size-1.5 rounded-full bg-[#52C466]" />
                            Open · Fresh Brew
                        </span>
                        <a
                            href="#menu"
                            className="rounded-full px-5 py-2.5 text-[13px] font-medium text-[#110E0C] transition-transform hover:scale-[1.03]"
                            style={{ backgroundColor: sand }}
                        >
                            {config.ctaLabel || "See the menu"}
                        </a>
                    </div>
                </div>
            </header>

            {/* 2. Full-Bleed Dark Hero */}
            {config.sections.hero ? (
                <section
                    id="top"
                    className="relative min-h-[82vh] flex flex-col justify-between bg-[#110E0C] overflow-hidden"
                >
                    <img
                        src={config.heroImageUrl}
                        alt={tenantName}
                        className="absolute inset-0 h-full w-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#110E0C]/75 via-[#110E0C]/45 to-[#110E0C]" />

                    <div className="relative z-10 mx-auto w-full max-w-[1400px] px-5 sm:px-8 pt-8 pb-8 flex-1 flex flex-col justify-between gap-12">
                        {/* Top Metadata Row */}
                        <div className="flex flex-wrap items-start justify-between gap-4 sumac-mono text-[11px] uppercase tracking-[0.1em] text-[#F4EDE2]/75">
                            <div>
                                <p>(COFFEE HOUSE &amp; BAKERY)</p>
                                <p className="mt-0.5 text-[#F4EDE2]/95">
                                    {profile?.address ||
                                        "SMALL-BATCH ROASTERY & OVEN"}
                                </p>
                            </div>
                            <div className="text-right">
                                <p>ROASTING DAILY</p>
                                <p className="mt-0.5 text-[#F4EDE2]/95">
                                    {profile?.hours || config.badgeText}
                                </p>
                            </div>
                        </div>

                        {/* Middle 2-Col Split */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                            <motion.p
                                initial={{ opacity: 0, y: 18 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.65 }}
                                className="md:col-span-6 text-[16px] sm:text-[18px] leading-[1.5] text-[#F4EDE2]/90 max-w-md"
                            >
                                {profile?.tagline || config.heroSubheadline}
                            </motion.p>
                            <motion.div
                                initial={{ opacity: 0, y: 18 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.65, delay: 0.1 }}
                                className="md:col-span-6 flex md:justify-end flex-wrap gap-3"
                            >
                                <a
                                    href="#menu"
                                    className="rounded-full px-6 py-3 text-[14px] font-medium text-[#110E0C] transition-transform hover:scale-[1.03]"
                                    style={{ backgroundColor: sand }}
                                >
                                    {config.ctaLabel || "See the menu"}
                                </a>
                                <a
                                    href="#story"
                                    className="rounded-full border border-[#F4EDE2]/35 px-6 py-3 text-[14px] font-medium text-[#F4EDE2] hover:border-[#F4EDE2] transition-colors"
                                >
                                    Our story
                                </a>
                            </motion.div>
                        </div>

                        {/* Giant Wordmark + Overlapping Italic */}
                        <div className="space-y-6">
                            <motion.div
                                initial={{ opacity: 0, y: 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.75 }}
                                className="relative"
                            >
                                <h1 className="sumac-serif text-[14vw] sm:text-[12vw] lg:text-[148px] font-bold uppercase leading-[0.88] tracking-[-0.03em] text-[#F4EDE2]">
                                    {tenantName}
                                </h1>
                                <p
                                    className="sumac-serif italic text-3xl sm:text-5xl lg:text-[68px] leading-none -mt-3 sm:-mt-6 ml-2 sm:ml-8"
                                    style={{ color: sand }}
                                >
                                    roasted &amp; baked daily.
                                </p>
                            </motion.div>

                            {/* Bottom Bar */}
                            <div className="pt-5 border-t border-[#F4EDE2]/15 flex flex-wrap items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex -space-x-2">
                                        {galleryPoolOrFallback(
                                            config.galleryImages,
                                            config.heroImageUrl,
                                        )
                                            .slice(0, 4)
                                            .map((src, i) => (
                                                <img
                                                    key={`${src}-${i}`}
                                                    src={src}
                                                    alt=""
                                                    className="size-9 rounded-full object-cover border-2 border-[#110E0C]"
                                                />
                                            ))}
                                    </div>
                                    <div className="text-xs">
                                        <span className="font-semibold text-[#F4EDE2]">
                                            4.9 ★
                                        </span>
                                        <span className="ml-2 text-[#9A9188]">
                                            Crafted fresh from sunrise
                                        </span>
                                    </div>
                                </div>

                                <div className="inline-flex items-center gap-3 rounded-full border border-[#F4EDE2]/20 bg-[#110E0C]/70 backdrop-blur-md pl-4 pr-1.5 py-1.5">
                                    <span className="size-1.5 rounded-full bg-[#52C466]" />
                                    <span className="sumac-mono text-[11px] uppercase tracking-[0.06em] text-[#F4EDE2]/90">
                                        {config.badgeText}
                                    </span>
                                    <a
                                        href="#menu"
                                        className="rounded-full px-3.5 py-1 text-xs font-medium text-[#110E0C]"
                                        style={{ backgroundColor: sand }}
                                    >
                                        Menu
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 3. Marquee Strip */}
            {config.sections.marquee !== false ? (
                <div className="bg-[#110E0C] border-y border-[#F4EDE2]/10 py-6 overflow-hidden select-none">
                    <motion.div
                        animate={{ x: ["0%", "-50%"] }}
                        transition={{
                            repeat: Infinity,
                            ease: "linear",
                            duration: 28,
                        }}
                        className="flex w-max items-center gap-10 whitespace-nowrap"
                    >
                        {[...marqueePairs, ...marqueePairs].map((pair, i) => (
                            <div
                                key={`${pair.bold}-${i}`}
                                className="flex items-baseline gap-4"
                            >
                                <span className="sumac-serif text-xl sm:text-2xl font-semibold text-[#F4EDE2]">
                                    {pair.bold}
                                </span>
                                <span
                                    className="sumac-serif italic text-xl sm:text-2xl"
                                    style={{ color: sand }}
                                >
                                    {pair.italic}
                                </span>
                                <span className="text-[#F4EDE2]/25 px-2">
                                    ·
                                </span>
                            </div>
                        ))}
                    </motion.div>
                </div>
            ) : null}

            {/* 4. Section (01) THE HEARTH / ROASTERY (#F3ECE1 Warm Cream + Word Reveal + 3 Stats) */}
            {config.sections.story ? (
                <section
                    id="story"
                    ref={hearthRef}
                    className="bg-[#F3ECE1] text-[#14110F] py-20 sm:py-32"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-16">
                        <div className="pb-4 border-b border-[#14110F]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#6E655D]">
                            <span>
                                {cc.aboutEyebrow || "(01) THE ROASTERY"}
                            </span>
                            <span>ARTISAN ROAST &amp; BAKE</span>
                        </div>

                        <p className="sumac-serif text-3xl sm:text-5xl lg:text-[52px] font-medium leading-[1.18] tracking-[-0.015em] max-w-5xl">
                            {storyWords.map((word, idx) => (
                                <SumacRevealWord
                                    key={`${word}-${idx}`}
                                    word={word}
                                    index={idx}
                                    total={storyWords.length}
                                    progress={hearthProgress}
                                    accentWord={idx >= highlightStartIdx}
                                />
                            ))}
                        </p>

                        {config.sections.stats !== false ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#14110F]/12 pt-8 gap-8 md:gap-0">
                                {roasteryStats.map((stat, idx) => (
                                    <div
                                        key={stat.label}
                                        className={
                                            idx > 0
                                                ? "md:border-l md:border-[#14110F]/12 md:pl-8"
                                                : "md:pr-8"
                                        }
                                    >
                                        <p className="sumac-serif text-5xl sm:text-[56px] font-semibold leading-none text-[#14110F]">
                                            {stat.num}
                                        </p>
                                        <p className="mt-3 text-[15px] text-[#6E655D] max-w-xs">
                                            {stat.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 5. Section (02) THE MENU (#110E0C + Hover-to-Taste Floating Dish Photo) */}
            {config.sections.menu ? (
                <section
                    id="menu"
                    className="bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28 relative"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-12">
                        <div className="pb-4 border-b border-[#F4EDE2]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                            <span>{cc.menuEyebrow || "(02) THE MENU"}</span>
                            <span>SIGNATURES · HOVER TO TASTE</span>
                        </div>

                        <h2 className="sumac-serif text-4xl sm:text-6xl lg:text-[68px] font-semibold leading-[1.05] tracking-[-0.02em]">
                            {cc.menuTitle || (
                                <>
                                    Six favorites we&apos;re{" "}
                                    <span style={{ color: sand }}>
                                        known for.
                                    </span>
                                </>
                            )}
                        </h2>

                        <div
                            className="relative divide-y divide-[#F4EDE2]/12 border-y border-[#F4EDE2]/12"
                            onMouseLeave={() => setHoveredDishIdx(null)}
                        >
                            {signatureItems.map((item, idx) => {
                                const isActive = hoveredDishIdx === idx;
                                const isDimmed =
                                    hoveredDishIdx !== null && !isActive;
                                const dishImg = item.imageUrl
                                    ? resolveMediaUrl(item.imageUrl)
                                    : config.galleryImages[
                                          idx %
                                              Math.max(
                                                  1,
                                                  config.galleryImages.length,
                                              )
                                      ] || config.heroImageUrl;
                                return (
                                    <div
                                        key={item.id}
                                        onMouseEnter={() =>
                                            setHoveredDishIdx(idx)
                                        }
                                        onClick={() =>
                                            setHoveredDishIdx(
                                                isActive ? null : idx,
                                            )
                                        }
                                        className="relative py-6 sm:py-7 grid grid-cols-12 gap-4 items-center cursor-pointer transition-opacity duration-300"
                                        style={{
                                            opacity: isDimmed ? 0.3 : 1,
                                        }}
                                    >
                                        <span className="col-span-2 sm:col-span-1 sumac-mono text-xs text-[#9A9188]">
                                            {String(idx + 1).padStart(2, "0")}
                                        </span>
                                        <h3 className="col-span-10 sm:col-span-5 sumac-serif text-2xl sm:text-[38px] font-semibold tracking-[-0.02em] text-[#F4EDE2]">
                                            {item.name}
                                        </h3>
                                        <p className="col-span-8 sm:col-span-4 text-sm sm:text-[15px] text-[#9A9188] line-clamp-2">
                                            {item.description ||
                                                item.categoryName ||
                                                "Prepared fresh to order."}
                                        </p>
                                        <span
                                            className="col-span-4 sm:col-span-2 text-right sumac-mono text-xs sm:text-sm"
                                            style={{ color: sand }}
                                        >
                                            {formatEtb(Number(item.price))}
                                        </span>

                                        {isActive ? (
                                            <motion.div
                                                initial={{
                                                    opacity: 0,
                                                    scale: 0.9,
                                                    rotate: -8,
                                                }}
                                                animate={{
                                                    opacity: 1,
                                                    scale: 1,
                                                    rotate: -5,
                                                }}
                                                className="hidden lg:block pointer-events-none absolute right-[18%] -top-10 z-20 w-48 h-36 overflow-hidden rounded-md shadow-2xl border border-[#F4EDE2]/20"
                                            >
                                                <img
                                                    src={dishImg}
                                                    alt={item.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </motion.div>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                            <p className="text-sm text-[#9A9188] max-w-md">
                                Every espresso can be poured with oat or almond
                                milk, and pastries are baked in small batches
                                throughout the morning.
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowFullMenu(prev => !prev)}
                                className="rounded-full border border-[#F4EDE2]/30 px-6 py-2.5 text-[14px] font-medium text-[#F4EDE2] hover:border-[#D2AA7D] hover:text-[#D2AA7D] transition-colors cursor-pointer"
                            >
                                {showFullMenu
                                    ? "Hide full menu"
                                    : "The full menu"}
                            </button>
                        </div>

                        {showFullMenu ? (
                            <div className="rounded-2xl bg-[#F3ECE1] text-[#14110F] p-4 sm:p-6">
                                <SiteMenuExplorer
                                    items={menuItems}
                                    accentColor={sand}
                                    variant="editorial"
                                    layout={config.menuLayout ?? "editorial"}
                                    title="Full Cafe & Bakery Menu"
                                    subtitle="Live kitchen & barista offerings."
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 6. Section (03) A DAY AT TENANT (Scroll-Pinned Horizontal Timeline + Progress Bar) */}
            {config.sections.timeline !== false ? (
                <>
                    <section
                        ref={timelineRef}
                        className="bg-[#110E0C] text-[#F4EDE2] border-t border-[#F4EDE2]/10 lg:h-[185vh]"
                    >
                        <div className="lg:sticky lg:top-20 py-16 sm:py-24 overflow-hidden">
                            <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-10">
                                <div className="space-y-3">
                                    <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                                        {cc.timelineEyebrow ||
                                            `(03) A DAY AT ${tenantName.toUpperCase()}`}
                                    </p>
                                    <h2 className="sumac-serif text-4xl sm:text-6xl font-semibold tracking-[-0.02em]">
                                        {cc.timelineTitle ||
                                            "From the oven to the last espresso."}
                                    </h2>
                                </div>

                                {/* Desktop scroll-driven horizontal track */}
                                <motion.div
                                    style={{ x: timelineX }}
                                    className="hidden lg:flex gap-6 will-change-transform"
                                >
                                    {timelineStages.map(stage => (
                                        <div
                                            key={stage.title}
                                            className="w-[410px] shrink-0 space-y-3"
                                        >
                                            <div className="aspect-[16/10] w-full overflow-hidden bg-[#1b1613]">
                                                <img
                                                    src={stage.img}
                                                    alt={stage.title}
                                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                                />
                                            </div>
                                            <p
                                                className="sumac-mono text-[11px] uppercase tracking-[0.08em]"
                                                style={{ color: sand }}
                                            >
                                                {stage.time}
                                            </p>
                                            <h3 className="sumac-serif text-2xl font-semibold text-[#F4EDE2]">
                                                {stage.title}
                                            </h3>
                                            <p className="text-sm text-[#9A9188] leading-relaxed">
                                                {stage.desc}
                                            </p>
                                        </div>
                                    ))}
                                </motion.div>

                                {/* Mobile/tablet responsive grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-5">
                                    {timelineStages.map((stage, idx) => (
                                        <motion.div
                                            key={stage.title}
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{
                                                once: true,
                                                amount: 0.2,
                                            }}
                                            transition={{
                                                duration: 0.5,
                                                delay: idx * 0.08,
                                            }}
                                            className="space-y-3"
                                        >
                                            <div className="aspect-[16/10] w-full overflow-hidden bg-[#1b1613]">
                                                <img
                                                    src={stage.img}
                                                    alt={stage.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <p
                                                className="sumac-mono text-[11px] uppercase tracking-[0.08em]"
                                                style={{ color: sand }}
                                            >
                                                {stage.time}
                                            </p>
                                            <h3 className="sumac-serif text-2xl font-semibold text-[#F4EDE2]">
                                                {stage.title}
                                            </h3>
                                            <p className="text-sm text-[#9A9188] leading-relaxed">
                                                {stage.desc}
                                            </p>
                                        </motion.div>
                                    ))}
                                </div>

                                {/* Thin horizontal progress bar */}
                                <div className="hidden lg:block h-[2px] w-full bg-[#F4EDE2]/12 overflow-hidden">
                                    <motion.div
                                        style={{
                                            scaleX: timelineProgress,
                                            backgroundColor: sand,
                                        }}
                                        className="h-full w-full origin-left"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 7. Typographic Transition Banner (#F3ECE1) */}
                    <section className="bg-[#F3ECE1] text-[#14110F] py-20 sm:py-28">
                        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-2">
                            <motion.p
                                initial={{ opacity: 0, x: -24 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.65 }}
                                className="sumac-serif text-5xl sm:text-7xl lg:text-[96px] font-semibold leading-none tracking-[-0.02em] text-[#3A3530]"
                            >
                                {cc.transitionTop || "Roast first."}
                            </motion.p>
                            <motion.p
                                initial={{ opacity: 0, x: 24 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.65, delay: 0.1 }}
                                className="sumac-serif text-5xl sm:text-7xl lg:text-[96px] font-semibold leading-none tracking-[-0.02em] text-right text-[#A67346]"
                            >
                                {cc.transitionBottom || "Sweet later."}
                            </motion.p>
                        </div>
                    </section>
                </>
            ) : null}

            {/* 8. Section (04) FROM THE OVEN & BAR (4 Sticky Stacking Terracotta #822822 Cards) */}
            {config.sections.whyChoose !== false ? (
                <section
                    id="craft"
                    className="bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-14">
                        <div className="pb-4 border-b border-[#F4EDE2]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                            <span>
                                {cc.craftEyebrow || "(04) FROM THE OVEN & BAR"}
                            </span>
                            <span>SMALL-BATCH ROASTERY &amp; BAKERY</span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                            <h2 className="lg:col-span-6 sumac-serif text-4xl sm:text-6xl font-semibold leading-[1.05] tracking-[-0.02em]">
                                {cc.craftTitle || "Four ways we craft."}
                            </h2>
                            <p className="lg:col-span-6 text-[16px] text-[#9A9188] max-w-lg leading-relaxed">
                                {config.spotlightNote}
                            </p>
                        </div>

                        <div className="space-y-8">
                            {craftDeck.map((card, idx) => (
                                <div
                                    key={card.title}
                                    className="sticky grid grid-cols-1 lg:grid-cols-2 overflow-hidden shadow-2xl border border-[#F4EDE2]/10"
                                    style={{
                                        top: `${88 + idx * 18}px`,
                                        backgroundColor: terracotta,
                                    }}
                                >
                                    <div className="p-8 sm:p-12 flex flex-col justify-between gap-8 min-h-[340px]">
                                        <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#F4EDE2]/80">
                                            {card.eyebrow}
                                        </p>
                                        <div className="space-y-4">
                                            <h3 className="sumac-serif text-3xl sm:text-5xl font-semibold text-[#F4EDE2] leading-[1.08]">
                                                {card.title}
                                            </h3>
                                            <p className="text-[16px] text-[#F4EDE2]/85 leading-relaxed max-w-md">
                                                {card.desc}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="inline-block rounded-full border border-[#F4EDE2]/35 px-4 py-1.5 text-xs font-medium text-[#F4EDE2]">
                                                {card.tag}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="aspect-[4/3] lg:aspect-auto w-full overflow-hidden bg-[#110E0C]">
                                        <img
                                            src={card.img}
                                            alt={card.title}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 9. Scroll-to-Expand Feature ("The espresso bar.") */}
            {config.sections.spotlight ? (
                <section
                    ref={counterRef}
                    className="bg-[#110E0C] text-[#F4EDE2] py-16 sm:py-24"
                >
                    <motion.div
                        style={{
                            marginLeft: counterMargin,
                            marginRight: counterMargin,
                            borderRadius: counterRadius,
                        }}
                        className="relative h-[420px] sm:h-[540px] overflow-hidden"
                    >
                        <img
                            src={config.galleryImages[0] || config.heroImageUrl}
                            alt="The espresso bar"
                            className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#110E0C]/85 via-[#110E0C]/35 to-transparent flex flex-col items-center justify-center text-center px-6">
                            <h2 className="sumac-serif text-4xl sm:text-6xl lg:text-[72px] font-semibold text-[#F4EDE2]">
                                {cc.counterTitle || "The espresso bar."}
                            </h2>
                            <p className="mt-3 text-base sm:text-lg text-[#F4EDE2]/85 max-w-lg">
                                {cc.counterSubtitle ||
                                    "Ten counter seats facing the roaster and pour-over bar, brewed right in front of you."}
                            </p>
                        </div>
                    </motion.div>
                </section>
            ) : null}

            {/* 10. Section (05) THE ROOM (Scroll Zoom-Out Gallery Mosaic) */}
            {config.sections.gallery ? (
                <section
                    id="gallery"
                    ref={roomRef}
                    className="bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28 overflow-hidden"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-10">
                        <div className="pb-4 border-b border-[#F4EDE2]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                            <span>{cc.galleryEyebrow || "(05) THE ROOM"}</span>
                            <span>INSIDE {tenantName.toUpperCase()}</span>
                        </div>

                        <div className="relative">
                            <motion.div
                                style={{ scale: roomScale }}
                                className="grid grid-cols-2 sm:grid-cols-3 gap-4 will-change-transform"
                            >
                                {roomPhotos.map((src, idx) => (
                                    <div
                                        key={`${src}-${idx}`}
                                        className="aspect-[4/3] overflow-hidden rounded-[6px] bg-[#1b1613]"
                                    >
                                        <img
                                            src={src}
                                            alt={`${tenantName} room ${idx + 1}`}
                                            className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                        />
                                    </div>
                                ))}
                            </motion.div>
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <div className="bg-[#110E0C]/75 backdrop-blur-sm px-8 py-5 border border-[#F4EDE2]/15 text-center">
                                    <h3 className="sumac-serif text-3xl sm:text-5xl font-semibold text-[#F4EDE2]">
                                        {cc.galleryTitle ||
                                            "One oven. Warm mornings."}
                                    </h3>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 11. Terracotta Reviews Section (#822822 bg + Sticky Heading + Parallax Cream Cards) */}
            {config.sections.reviews !== false ? (
                <section
                    id="reviews"
                    ref={reviewsRef}
                    className="py-20 sm:py-32 text-[#F4EDE2]"
                    style={{ backgroundColor: terracotta }}
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-16">
                        <div className="lg:sticky lg:top-28 z-0 text-center max-w-2xl mx-auto space-y-3">
                            <p className="sumac-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EDE2]/80">
                                {cc.reviewsEyebrow || "GUEST NOTES"}
                            </p>
                            <h2 className="sumac-serif text-4xl sm:text-6xl font-semibold leading-[1.05]">
                                {cc.reviewsTitle ||
                                    "What the city says about us."}
                            </h2>
                        </div>

                        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5 pt-4">
                            {reviewCards.map((rc, idx) => {
                                const rot =
                                    idx % 3 === 0
                                        ? -2.5
                                        : idx % 3 === 1
                                          ? 2
                                          : -1;
                                const parallaxY =
                                    idx % 2 === 0
                                        ? reviewParallaxEven
                                        : reviewParallaxOdd;
                                return (
                                    <motion.div
                                        key={rc.id}
                                        style={{ y: parallaxY }}
                                        initial={{
                                            opacity: 0,
                                            rotate: rot,
                                        }}
                                        whileInView={{
                                            opacity: 1,
                                            rotate: rot,
                                        }}
                                        whileHover={{ y: -8, rotate: 0 }}
                                        viewport={{ once: true, amount: 0.2 }}
                                        transition={{
                                            duration: 0.5,
                                            delay: idx * 0.07,
                                        }}
                                        className="rounded-[4px] bg-[#F6F1EA] text-[#14110F] p-6 flex flex-col justify-between gap-6 shadow-[0_20px_40px_rgba(0,0,0,0.25)]"
                                    >
                                        <p className="sumac-serif italic text-[19px] leading-[1.35]">
                                            &ldquo;{rc.quote}&rdquo;
                                        </p>
                                        <p
                                            className="sumac-mono text-[11px] uppercase tracking-[0.08em]"
                                            style={{ color: terracotta }}
                                        >
                                            {rc.source}
                                        </p>
                                    </motion.div>
                                );
                            })}
                        </div>

                        {slug ? (
                            <div className="max-w-4xl mx-auto">
                                <InlineWebsiteReviewForm
                                    slug={slug}
                                    tenantName={tenantName}
                                    accent={sand}
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 12. Section (06) VISIT & HOURS + Footer */}
            {config.sections.contact && config.sections.hours !== false ? (
                <section className="relative bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28 overflow-hidden">
                    <img
                        src={config.galleryImages[2] || config.heroImageUrl}
                        alt={tenantName}
                        className="absolute inset-0 h-full w-full object-cover opacity-25"
                    />
                    <div className="relative z-10 mx-auto max-w-[1400px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        <div className="lg:col-span-6 space-y-5">
                            <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                                {cc.hoursEyebrow || "(06) TODAY"}
                            </p>
                            <h2 className="sumac-serif text-4xl sm:text-6xl font-semibold leading-[1.05]">
                                {cc.hoursTitle || "Pull up a chair by the bar."}
                            </h2>
                            <p className="text-[16px] text-[#F4EDE2]/80 max-w-md leading-relaxed">
                                {profile?.tagline ||
                                    "Fresh espresso, warm morning bakes, and unhurried hospitality."}
                            </p>
                            <a
                                href="#menu"
                                className="inline-block rounded-full px-6 py-3 text-[14px] font-medium text-[#110E0C]"
                                style={{ backgroundColor: sand }}
                            >
                                {config.ctaLabel || "See the menu"}
                            </a>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="rounded-[4px] bg-[#110E0C]/80 backdrop-blur-md border border-[#F4EDE2]/14 p-8 space-y-5">
                                <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                                    HOURS &amp; LOCATION
                                </p>
                                <div className="divide-y divide-[#F4EDE2]/12 text-sm">
                                    {profile?.hours ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                Opening Hours
                                            </span>
                                            <span className="font-medium text-[#F4EDE2]">
                                                {profile.hours}
                                            </span>
                                        </div>
                                    ) : null}
                                    {profile?.address ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                Address
                                            </span>
                                            <span className="font-medium text-[#F4EDE2] text-right">
                                                {profile.address}
                                            </span>
                                        </div>
                                    ) : null}
                                    {profile?.phone ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                Phone
                                            </span>
                                            <a
                                                href={`tel:${profile.phone}`}
                                                className="font-medium hover:underline"
                                                style={{ color: sand }}
                                            >
                                                {profile.phone}
                                            </a>
                                        </div>
                                    ) : null}
                                    {profile?.email ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                Email
                                            </span>
                                            <a
                                                href={`mailto:${profile.email}`}
                                                className="font-medium hover:underline"
                                                style={{ color: sand }}
                                            >
                                                {profile.email}
                                            </a>
                                        </div>
                                    ) : null}
                                </div>
                                <SocialLinks profile={profile} isDark />
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 13. Footer with Giant 4%-Opacity Watermark */}
            <footer className="bg-[#110E0C] text-[#F4EDE2] pt-14 pb-6 border-t border-[#F4EDE2]/10 overflow-hidden">
                <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-12">
                    <div className="flex flex-wrap items-center justify-between gap-4 sumac-mono text-[11px] uppercase tracking-[0.08em] text-[#9A9188]">
                        <span>
                            © {new Date().getFullYear()} {tenantName}
                        </span>
                        <span>
                            {profile?.hours || "FRESH ROAST & BAKE DAILY"}
                        </span>
                    </div>
                    <p
                        className="sumac-serif text-[16vw] font-bold uppercase leading-[0.8] tracking-[-0.03em] text-center select-none pointer-events-none"
                        style={{ color: "rgba(244, 237, 226, 0.04)" }}
                    >
                        {tenantName}
                    </p>
                </div>
            </footer>
        </div>
    );
}
