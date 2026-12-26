"use client";

import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll, useTransform } from "framer-motion";
import {
    ChevronLeft,
    ChevronRight,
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
    resolveMediaUrl,
    ensureBrightAccent,
    InlineWebsiteReviewForm,
} from "./shared";

export default function ModernBistroSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const t = useTranslations("siteTemplates.modernBistro");
    const tc = useTranslations("siteTemplates.common");
    const orange = ensureBrightAccent(config.accentColor, "#f37d2f");
    const gold = "#bc914c";
    const heroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: heroScroll } = useScroll({
        target: heroRef,
        offset: ["start start", "end start"],
    });
    const heroPlateY = useTransform(heroScroll, [0, 1], [0, 44]);
    const heroPlateRotate = useTransform(heroScroll, [0, 1], [0, 8]);
    const specialsLabel = t("chefsSpecialsCategory");

    // Build category tabs from live menuItems
    const categories = useMemo(() => {
        const map = new Map<string, typeof menuItems>();
        for (const item of menuItems) {
            const cat = item.categoryName || specialsLabel;
            const list = map.get(cat) ?? [];
            list.push(item);
            map.set(cat, list);
        }
        return Array.from(map.entries());
    }, [menuItems, specialsLabel]);

    const [activeCatIdx, setActiveCatIdx] = useState(0);
    const [previewItemId, setPreviewItemId] = useState<string | null>(null);
    const [showFullMenu, setShowFullMenu] = useState(false);
    const safeCatIdx = Math.min(
        activeCatIdx,
        Math.max(0, categories.length - 1),
    );
    const activeCatItems = categories[safeCatIdx]?.[1] ?? menuItems.slice(0, 5);
    const previewItem =
        activeCatItems.find(i => i.id === previewItemId) ?? activeCatItems[0];
    const activeCatImage =
        (previewItem?.imageUrl
            ? resolveMediaUrl(previewItem.imageUrl)
            : null) ||
        (activeCatItems.find(i => i.imageUrl)?.imageUrl
            ? resolveMediaUrl(activeCatItems.find(i => i.imageUrl)?.imageUrl)
            : null) ||
        config.galleryImages[0] ||
        config.heroImageUrl;

    // Testimonials carousel
    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const liveReviews = useMemo(
        () => approvedFeedback?.reviews ?? [],
        [approvedFeedback?.reviews],
    );
    const displayReviews = useMemo(
        () =>
            liveReviews.length > 0
                ? liveReviews.map(r => ({
                      id: r.id,
                      comment: r.comment || tc("reviewQuoteFallback"),
                      name: r.customerName || tc("verifiedGuest"),
                      role: t("diningGuestRole"),
                      rating: r.rating || 5,
                  }))
                : [
                      {
                          id: "fallback-1",
                          comment: t("fb1Comment"),
                          name: t("fb1Name"),
                          role: t("fb1Role"),
                          rating: 5,
                      },
                      {
                          id: "fallback-2",
                          comment: t("fb2Comment"),
                          name: t("fb2Name"),
                          role: t("fb2Role"),
                          rating: 5,
                      },
                      {
                          id: "fallback-3",
                          comment: t("fb3Comment"),
                          name: t("fb3Name"),
                          role: t("fb3Role"),
                          rating: 5,
                      },
                  ],
        [liveReviews, t, tc],
    );

    const [reviewOffset, setReviewOffset] = useState(0);
    const visibleReviews = useMemo(() => {
        if (displayReviews.length <= 2) return displayReviews;
        return [
            displayReviews[reviewOffset % displayReviews.length],
            displayReviews[(reviewOffset + 1) % displayReviews.length],
        ];
    }, [displayReviews, reviewOffset]);

    // Split hero headline so the last 2 words get the signature Sofra orange highlight
    const effectiveHeadline = (config.heroHeadline || t("heroHeadline")).trim();
    const headlineWords = effectiveHeadline.split(/\s+/);
    const headlineLead =
        headlineWords.length > 2
            ? headlineWords.slice(0, -2).join(" ")
            : effectiveHeadline;
    const headlineHighlight =
        headlineWords.length > 2 ? headlineWords.slice(-2).join(" ") : "";

    const galleryPool = [
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
    ].slice(0, 5);

    const cc = config.customCopy ?? {};
    const whyChooseIcons = [Sparkles, Utensils, UserCheck];
    const whyChooseCards = (
        cc.highlights && cc.highlights.length > 0
            ? cc.highlights.slice(0, 3)
            : [{ title: t("why1") }, { title: t("why2") }, { title: t("why3") }]
    ).map((h, i) => ({
        title: h.title,
        icon: whyChooseIcons[i % whyChooseIcons.length],
    }));

    const featureHighlights = [
        {
            title: t("feat1Title"),
            desc: t("feat1Desc"),
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            title: t("feat2Title"),
            desc: t("feat2Desc"),
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            title: t("feat3Title"),
            desc: t("feat3Desc"),
            img: config.galleryImages[2] || config.heroImageUrl,
        },
    ];

    const orangeStats =
        cc.stats && cc.stats.length > 0
            ? cc.stats.slice(0, 4)
            : [
                  { num: "2K", label: t("stat1Label") },
                  { num: "15+", label: t("stat2Label") },
                  {
                      num: `${Math.max(menuItems.length, 20)}+`,
                      label: t("stat3Label"),
                  },
                  { num: "100%", label: t("stat4Label") },
              ];

    return (
        <div
            className="min-h-screen bg-[#131d1c] text-white overflow-x-clip"
            style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Gilda+Display&family=Jost:wght@400;500;600;700&display=swap');
                .sofra-serif { font-family: 'Gilda Display', Georgia, serif; }
            `}</style>

            {/* 1. Sticky Dark Header (No Book a Table / Contact) */}
            <header
                className="sticky top-0 z-30 bg-[#131d1c]/95 backdrop-blur-md"
                style={{ borderBottom: "1px solid rgba(254, 243, 231, 0.3)" }}
            >
                <div className="mx-auto max-w-7xl px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
                    <a href="#top" className="flex items-center gap-2.5">
                        <Utensils
                            className="size-5"
                            style={{ color: orange }}
                        />
                        <span className="sofra-serif text-2xl tracking-tight text-white">
                            {tenantName}
                        </span>
                    </a>

                    <nav className="hidden md:flex items-center gap-8 text-[13px] font-semibold uppercase tracking-[0.08em] text-white/90">
                        <a
                            href="#top"
                            className="hover:text-[#f37d2f] transition-colors"
                        >
                            {t("homeUpper")}
                        </a>
                        {config.sections.story ? (
                            <a
                                href="#about-section"
                                className="hover:text-[#f37d2f] transition-colors"
                            >
                                {t("aboutUsUpper")}
                            </a>
                        ) : null}
                        <a
                            href="#why-choose"
                            className="hover:text-[#f37d2f] transition-colors"
                        >
                            {t("whyChooseNav")}
                        </a>
                        {config.sections.reviews !== false ? (
                            <a
                                href="#reviews"
                                className="hover:text-[#f37d2f] transition-colors"
                            >
                                {t("testimonialsNav")}
                            </a>
                        ) : null}
                    </nav>

                    <a
                        href="#menu-section"
                        className="px-6 py-3.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
                        style={{ backgroundColor: gold }}
                    >
                        {t("ctaLabel")}
                    </a>
                </div>
            </header>

            {/* 2. Hero Section (#131d1c dark forest green) */}
            {config.sections.hero ? (
                <section
                    id="top"
                    ref={heroRef}
                    className="bg-[#131d1c] text-white py-14 sm:py-24"
                >
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 28 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.7,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="lg:col-span-6 space-y-6"
                        >
                            <p
                                className="text-sm font-medium uppercase tracking-[0.18em]"
                                style={{ color: orange }}
                            >
                                {config.badgeText || t("badgeText")}
                            </p>
                            <h1 className="sofra-serif text-5xl sm:text-6xl lg:text-[72px] font-normal leading-[1.08] tracking-[0.01em] text-white">
                                {headlineLead}{" "}
                                {headlineHighlight ? (
                                    <span style={{ color: orange }}>
                                        {headlineHighlight}
                                    </span>
                                ) : null}
                            </h1>
                            <p className="text-[18px] leading-[1.55] tracking-[0.02em] text-white/75 max-w-xl">
                                {profile?.tagline ||
                                    config.heroSubheadline ||
                                    t("heroSubheadline")}
                            </p>
                            <div className="pt-2 flex flex-wrap items-center gap-4">
                                <a
                                    href="#menu-section"
                                    className="px-7 py-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-all duration-200 hover:brightness-110"
                                    style={{ backgroundColor: gold }}
                                >
                                    {config.ctaLabel || t("ctaLabel")}
                                </a>
                                <a
                                    href="#why-choose"
                                    className="px-7 py-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-white border border-white/25 hover:border-[#f37d2f] hover:text-[#f37d2f] transition-colors"
                                >
                                    {t("whyChooseUsBtn")}
                                </a>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                                duration: 0.85,
                                delay: 0.15,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="lg:col-span-6 flex justify-center relative"
                        >
                            <motion.div
                                style={{
                                    y: heroPlateY,
                                    rotate: heroPlateRotate,
                                }}
                                className="relative size-[300px] sm:size-[420px] lg:size-[480px] rounded-full overflow-hidden border border-white/15 shadow-2xl will-change-transform"
                            >
                                <img
                                    src={config.heroImageUrl}
                                    alt={tenantName}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </motion.div>
                        </motion.div>
                    </div>
                </section>
            ) : null}

            {/* 3. About Section (#ffffff white bg + 2x2 stats) */}
            {config.sections.story ? (
                <section
                    id="about-section"
                    className="bg-white text-[#131d1c] py-16 sm:py-24"
                >
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.65 }}
                            className="lg:col-span-6 space-y-6"
                        >
                            <p
                                className="text-[18px] font-medium tracking-[0.03em]"
                                style={{ color: orange }}
                            >
                                {cc.aboutEyebrow || t("aboutEyebrow")}
                            </p>
                            <h2 className="sofra-serif text-4xl sm:text-5xl lg:text-[64px] font-normal leading-[1.15] text-[#131d1c]">
                                {cc.aboutTitle || t("aboutTitle")}
                            </h2>
                            <p className="text-[18px] leading-[1.55] text-[#131d1c]/75">
                                {profile?.story || t("storyFallback")}
                            </p>

                            {/* 2x2 Stats Grid */}
                            <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-4 border-t border-stone-200">
                                {[
                                    {
                                        num: "110+",
                                        label: t("aboutStat1Label"),
                                    },
                                    {
                                        num: "120+",
                                        label: t("aboutStat2Label"),
                                    },
                                    { num: "30+", label: t("aboutStat3Label") },
                                    {
                                        num: "100+",
                                        label: t("aboutStat4Label"),
                                    },
                                ].map((st, idx) => (
                                    <motion.div
                                        key={st.label}
                                        initial={{ opacity: 0, y: 16 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.3 }}
                                        transition={{
                                            duration: 0.5,
                                            delay: idx * 0.08,
                                        }}
                                    >
                                        <p className="sofra-serif text-4xl sm:text-[56px] leading-[1.1] text-[#131d1c]">
                                            {st.num}
                                        </p>
                                        <p className="text-[16px] text-[#131d1c]/70 mt-1">
                                            {st.label}
                                        </p>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 24 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.7 }}
                            className="lg:col-span-6"
                        >
                            <div className="aspect-[4/5] w-full overflow-hidden bg-stone-100">
                                <img
                                    src={
                                        config.galleryImages[0] ||
                                        config.heroImageUrl
                                    }
                                    alt={tenantName}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                        </motion.div>
                    </div>
                </section>
            ) : null}

            {/* 4. 3-Column Feature Cards (#ffffff white bg) */}
            {config.sections.spotlight ? (
                <section className="bg-white text-[#131d1c] pb-20 pt-4">
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-10">
                        {featureHighlights.map((feat, idx) => (
                            <motion.div
                                key={feat.title}
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                whileHover={{ y: -6 }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{
                                    duration: 0.55,
                                    delay: idx * 0.1,
                                }}
                                className="flex flex-col items-center text-center group"
                            >
                                <div className="size-44 rounded-full overflow-hidden border border-stone-200 shadow-md mb-6">
                                    <img
                                        src={feat.img}
                                        alt={feat.title}
                                        className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
                                    />
                                </div>
                                <h3 className="sofra-serif text-[30px] leading-[1.3] text-[#131d1c]">
                                    {feat.title}
                                </h3>
                                <p className="mt-2.5 text-[16px] leading-[1.5] text-[#131d1c]/70 max-w-xs">
                                    {feat.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </section>
            ) : null}

            {/* 5. #why-choose Section (#fef3e7 warm cream bg) */}
            {config.sections.whyChoose !== false ? (
                <section
                    id="why-choose"
                    className="bg-[#fef3e7] text-[#131d1c] py-16 sm:py-24"
                >
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <div className="lg:col-span-6 space-y-6">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.25 }}
                                transition={{ duration: 0.6 }}
                            >
                                <p
                                    className="text-[18px] font-medium tracking-[0.03em]"
                                    style={{ color: orange }}
                                >
                                    {cc.whyChooseEyebrow ||
                                        t("whyChooseEyebrow")}
                                </p>
                                <h2 className="sofra-serif text-4xl sm:text-5xl lg:text-[64px] font-normal leading-[1.15] text-[#131d1c] mt-2">
                                    {cc.whyChooseTitle ||
                                        t("whyChooseTitle", { tenantName })}
                                </h2>
                            </motion.div>

                            <div className="space-y-4 pt-2">
                                {whyChooseCards.map((card, idx) => {
                                    const Icon = card.icon;
                                    return (
                                        <motion.div
                                            key={card.title}
                                            initial={{ opacity: 0, x: -24 }}
                                            whileInView={{ opacity: 1, x: 0 }}
                                            whileHover={{ x: 6 }}
                                            viewport={{
                                                once: true,
                                                amount: 0.2,
                                            }}
                                            transition={{
                                                duration: 0.5,
                                                delay: idx * 0.1,
                                            }}
                                            className="flex items-center justify-between gap-4 bg-white px-7 py-6 shadow-xs transition-shadow hover:shadow-md"
                                        >
                                            <h4 className="sofra-serif text-xl sm:text-[24px] leading-[1.35] text-[#131d1c]">
                                                {card.title}
                                            </h4>
                                            <div
                                                className="flex size-[60px] shrink-0 items-center justify-center rounded-full"
                                                style={{
                                                    backgroundColor: `${orange}18`,
                                                    color: orange,
                                                }}
                                            >
                                                <Icon className="size-6" />
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.7 }}
                            className="lg:col-span-6 relative"
                        >
                            <div className="aspect-[4/4.3] w-full overflow-hidden bg-stone-200">
                                <img
                                    src={
                                        config.galleryImages[1] ||
                                        config.heroImageUrl
                                    }
                                    alt={t("whyChooseAlt")}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: 0.25 }}
                                className="absolute bottom-6 left-6 bg-[#131d1c] text-white px-6 py-4 shadow-xl border border-white/15"
                            >
                                <p
                                    className="text-xs uppercase tracking-[0.18em]"
                                    style={{ color: orange }}
                                >
                                    {t("kitchenCraftEyebrow")}
                                </p>
                                <p className="sofra-serif text-[30px] leading-tight mt-0.5">
                                    {tc("freshDaily")}
                                </p>
                            </motion.div>
                        </motion.div>
                    </div>
                </section>
            ) : null}

            {/* 6. Interactive Catering / Restaurant Menus (#131d1c dark bg) */}
            {config.sections.menu ? (
                <section
                    id="menu-section"
                    className="bg-[#131d1c] text-white py-16 sm:py-24"
                >
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-12">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{ duration: 0.6 }}
                            className="text-center space-y-3"
                        >
                            <p
                                className="text-[18px] font-medium"
                                style={{ color: orange }}
                            >
                                {cc.menuEyebrow || t("menuEyebrow")}
                            </p>
                            <h2 className="sofra-serif text-4xl sm:text-5xl lg:text-[64px] leading-[1.15]">
                                {cc.menuTitle || t("menuTitle")}
                            </h2>
                        </motion.div>

                        {/* Category Filter Tabs (sharp 1px borders) */}
                        {categories.length > 0 ? (
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                {categories.map(([catName], idx) => {
                                    const active = idx === safeCatIdx;
                                    return (
                                        <button
                                            key={catName}
                                            type="button"
                                            onClick={() => {
                                                setActiveCatIdx(idx);
                                                setPreviewItemId(null);
                                            }}
                                            className="px-6 py-2.5 text-[15px] font-medium transition-all cursor-pointer"
                                            style={{
                                                border: active
                                                    ? `1px solid ${orange}`
                                                    : "1px solid rgba(255,255,255,0.3)",
                                                color: active
                                                    ? orange
                                                    : "#ffffff",
                                            }}
                                        >
                                            {catName}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : null}

                        {/* 2-Column Menu Showcase */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                            <motion.div
                                key={activeCatImage}
                                initial={{ opacity: 0.65, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.35 }}
                                className="lg:col-span-5 relative aspect-[4/5] w-full overflow-hidden bg-[#0b1514] border border-white/10"
                            >
                                <img
                                    src={activeCatImage}
                                    alt={
                                        previewItem?.name ||
                                        t("menuHighlightAlt")
                                    }
                                    className="h-full w-full object-cover transition-transform duration-500"
                                />
                                {previewItem ? (
                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1514]/95 via-[#0b1514]/65 to-transparent p-5 flex items-end justify-between gap-3">
                                        <div>
                                            <p
                                                className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                                                style={{ color: orange }}
                                            >
                                                {previewItem.categoryName ||
                                                    tc("featuredDish")}
                                            </p>
                                            <p className="sofra-serif text-2xl text-white mt-0.5">
                                                {previewItem.name}
                                            </p>
                                        </div>
                                        <span
                                            className="sofra-serif text-2xl shrink-0"
                                            style={{ color: orange }}
                                        >
                                            {formatEtb(
                                                Number(previewItem.price),
                                            )}
                                        </span>
                                    </div>
                                ) : null}
                            </motion.div>

                            <div className="lg:col-span-7 space-y-5">
                                {activeCatItems.slice(0, 6).map((item, idx) => {
                                    const isSelected =
                                        previewItem?.id === item.id;
                                    return (
                                        <motion.div
                                            key={item.id}
                                            initial={{ opacity: 0, y: 12 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{
                                                duration: 0.4,
                                                delay: idx * 0.05,
                                            }}
                                            onMouseEnter={() =>
                                                setPreviewItemId(item.id)
                                            }
                                            onClick={() =>
                                                setPreviewItemId(item.id)
                                            }
                                            className="pb-5 space-y-2 group cursor-pointer transition-all"
                                            style={{
                                                borderBottom:
                                                    "1px solid rgba(255, 255, 255, 0.18)",
                                                borderLeft: isSelected
                                                    ? `2px solid ${orange}`
                                                    : "2px solid transparent",
                                                paddingLeft: isSelected
                                                    ? "14px"
                                                    : "0px",
                                            }}
                                        >
                                            <div className="flex items-baseline justify-between gap-4">
                                                <h4
                                                    className="sofra-serif text-xl sm:text-[24px] transition-colors"
                                                    style={{
                                                        color: isSelected
                                                            ? orange
                                                            : "#ffffff",
                                                    }}
                                                >
                                                    {item.name}
                                                </h4>
                                                <span
                                                    className="sofra-serif text-2xl sm:text-[30px] shrink-0"
                                                    style={{ color: orange }}
                                                >
                                                    {formatEtb(
                                                        Number(item.price),
                                                    )}
                                                </span>
                                            </div>
                                            {item.description ? (
                                                <p className="text-[16px] leading-[1.5] text-white/70">
                                                    {item.description}
                                                </p>
                                            ) : null}
                                        </motion.div>
                                    );
                                })}

                                <div className="pt-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowFullMenu(prev => !prev)
                                        }
                                        className="px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-all cursor-pointer hover:brightness-110"
                                        style={{ backgroundColor: gold }}
                                    >
                                        {showFullMenu
                                            ? t("hideFullMenu")
                                            : t("browseAllDishes", {
                                                  count: menuItems.length,
                                              })}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {showFullMenu ? (
                            <div className="bg-white text-stone-900 p-4 sm:p-6">
                                <SiteMenuExplorer
                                    items={menuItems}
                                    accentColor={orange}
                                    variant="cards"
                                    layout={config.menuLayout ?? "cards"}
                                    title={tc("fullRestaurantMenu")}
                                    subtitle={tc("searchFilterDishes")}
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 7. 4-Column Orange Stats Banner (#131d1c bg + #f37d2f cards with inner white frame) */}
            {config.sections.stats !== false ? (
                <section className="bg-[#131d1c] text-white pb-16 sm:pb-24">
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {orangeStats.map((stat, idx) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                whileHover={{ y: -5 }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{
                                    duration: 0.5,
                                    delay: idx * 0.08,
                                }}
                                className="p-3"
                                style={{ backgroundColor: orange }}
                            >
                                <div
                                    className="flex flex-col items-center justify-center text-center py-10 px-4"
                                    style={{
                                        border: "1px solid rgba(255, 255, 255, 0.5)",
                                    }}
                                >
                                    <h2 className="sofra-serif text-5xl sm:text-[64px] leading-none text-white">
                                        {stat.num}
                                    </h2>
                                    <h4 className="sofra-serif text-xl sm:text-[24px] text-white mt-3">
                                        {stat.label}
                                    </h4>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>
            ) : null}

            {/* 8. Opening Hours Section (#131d1c dark bg — No Event Booking / Contact) */}
            {config.sections.hours !== false && profile?.hours ? (
                <section className="bg-[#131d1c] text-white pb-20">
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.6 }}
                            className="lg:col-span-6 space-y-6"
                        >
                            <p
                                className="text-[18px] font-medium"
                                style={{ color: orange }}
                            >
                                {t("serviceHoursEyebrow")}
                            </p>
                            <h2 className="sofra-serif text-4xl sm:text-5xl lg:text-[64px] leading-[1.15]">
                                {t("serviceHoursTitle")}
                            </h2>
                            <div className="bg-[#0b1514] p-8 space-y-5 border border-white/10">
                                <h3 className="sofra-serif text-[30px] text-white">
                                    {tc("openingHoursHeading")}
                                </h3>
                                <div className="space-y-3 text-[17px]">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                                        <span style={{ color: orange }}>
                                            {tc("dailyServiceLabel")}
                                        </span>
                                        <span className="font-semibold text-white">
                                            {profile.hours}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span style={{ color: orange }}>
                                            {tc("kitchenStatusLabel")}
                                        </span>
                                        <span className="font-semibold text-white">
                                            {tc("dineInTakeout")}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.7 }}
                            className="lg:col-span-6"
                        >
                            <div className="aspect-[4/4.2] w-full overflow-hidden bg-[#0b1514]">
                                <img
                                    src={
                                        config.galleryImages[2] ||
                                        config.heroImageUrl
                                    }
                                    alt={t("diningHoursAlt")}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                        </motion.div>
                    </div>
                </section>
            ) : null}

            {/* 9. Testimonials Carousel (#ffffff bg + #0b1514 dark cards + #f37d2f arrows) */}
            {config.sections.reviews !== false ? (
                <section
                    id="reviews"
                    className="bg-white text-[#131d1c] py-16 sm:py-24"
                >
                    <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-12">
                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.25 }}
                            transition={{ duration: 0.6 }}
                            className="text-center space-y-2"
                        >
                            <p
                                className="text-[18px] font-medium"
                                style={{ color: orange }}
                            >
                                {cc.reviewsEyebrow || t("reviewsEyebrow")}
                            </p>
                            <h2 className="sofra-serif text-4xl sm:text-5xl lg:text-[64px] leading-[1.15] text-[#131d1c]">
                                {cc.reviewsTitle || t("reviewsTitle")}
                            </h2>
                        </motion.div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {visibleReviews.map(rev => (
                                <motion.div
                                    key={rev.id}
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.4 }}
                                    className="bg-[#0b1514] text-white p-8 sm:p-10 flex flex-col justify-between gap-8"
                                >
                                    <p className="text-[18px] leading-[1.6] text-white/90">
                                        &ldquo;{rev.comment}&rdquo;
                                    </p>
                                    <div className="flex items-end justify-between gap-4">
                                        <div>
                                            <p
                                                className="sofra-serif text-[24px]"
                                                style={{ color: orange }}
                                            >
                                                {rev.name}
                                            </p>
                                            <p className="text-sm text-white/60">
                                                {rev.role}
                                            </p>
                                        </div>
                                        <Quote
                                            className="size-10 opacity-35 shrink-0"
                                            style={{ color: orange }}
                                        />
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {displayReviews.length > 2 ? (
                            <div className="flex items-center justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setReviewOffset(
                                            prev =>
                                                (prev -
                                                    1 +
                                                    displayReviews.length) %
                                                displayReviews.length,
                                        )
                                    }
                                    aria-label={tc("prevTestimonialAria")}
                                    className="flex size-12 items-center justify-center text-white transition-transform hover:scale-105 cursor-pointer"
                                    style={{ backgroundColor: orange }}
                                >
                                    <ChevronLeft className="size-5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setReviewOffset(
                                            prev =>
                                                (prev + 1) %
                                                displayReviews.length,
                                        )
                                    }
                                    aria-label={tc("nextTestimonialAria")}
                                    className="flex size-12 items-center justify-center text-white transition-transform hover:scale-105 cursor-pointer"
                                    style={{ backgroundColor: orange }}
                                >
                                    <ChevronRight className="size-5" />
                                </button>
                            </div>
                        ) : null}

                        {slug ? (
                            <div className="pt-4">
                                <InlineWebsiteReviewForm
                                    slug={slug}
                                    tenantName={tenantName}
                                    accent={orange}
                                    theme="sofra"
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 10. Full-Bleed 5-Column Food Gallery Strip */}
            {config.sections.gallery && galleryPool.length > 0 ? (
                <section id="gallery" className="bg-[#131d1c]">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-0">
                        {galleryPool.map((src, idx) => (
                            <div
                                key={`${src}-${idx}`}
                                className="group aspect-[3/4] overflow-hidden bg-[#0b1514]"
                            >
                                <img
                                    src={src}
                                    alt={`${tenantName} gallery ${idx + 1}`}
                                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                        ))}
                    </div>
                </section>
            ) : null}

            {/* 11. Minimal Sofra Dark Footer (No Book a Table / Contact) */}
            <footer className="bg-[#131d1c] text-white pt-16 pb-10">
                <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
                    <div className="overflow-hidden text-center select-none">
                        <p
                            className="sofra-serif text-5xl sm:text-8xl lg:text-[130px] uppercase tracking-[0.06em] leading-none text-transparent"
                            style={{
                                WebkitTextStroke: `1.5px ${orange}`,
                            }}
                        >
                            {tenantName}
                        </p>
                    </div>
                    <div className="border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/65">
                        <span>
                            {new Date().getFullYear()} {tenantName}.{" "}
                            {tc("allRightsReserved")}
                        </span>
                        <span>{tc("craftedFor", { name: tenantName })}</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
