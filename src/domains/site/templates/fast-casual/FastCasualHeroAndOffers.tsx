"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll, useTransform } from "framer-motion";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { DishImageOrPlaceholder } from "../shared";
import {
    FAST_CASUAL_COLORS,
    FAST_CASUAL_LEAF_BTN,
    type FastCasualPopularDishCard,
} from "./fastCasualData";

export function FastCasualWaveDivider({ fill }: { fill: string }) {
    return (
        <div className="pointer-events-none absolute inset-x-0 -bottom-1 leading-none">
            <svg
                viewBox="0 0 1440 72"
                className="w-full h-10 sm:h-16"
                preserveAspectRatio="none"
            >
                <path
                    d="M0,36 C240,72 480,0 720,36 C960,72 1200,0 1440,36 L1440,72 L0,72 Z"
                    fill={fill}
                />
            </svg>
        </div>
    );
}

export function FastCasualHeader({
    tenantName,
    config,
}: Pick<SiteTemplateRenderProps, "tenantName" | "config">) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    return (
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
                        {tc("home")}
                    </a>
                    {config.sections.menu ? (
                        <a
                            href="#menu"
                            className="hover:text-[#920711] transition-colors"
                        >
                            {tc("menu")}
                        </a>
                    ) : null}
                    {config.sections.spotlight ? (
                        <a
                            href="#offers"
                            className="hover:text-[#920711] transition-colors"
                        >
                            {t("offersNav")}
                        </a>
                    ) : null}
                    {config.sections.story ? (
                        <a
                            href="#about"
                            className="hover:text-[#920711] transition-colors"
                        >
                            {tc("about")}
                        </a>
                    ) : null}
                    {config.sections.gallery ? (
                        <a
                            href="#gallery"
                            className="hover:text-[#920711] transition-colors"
                        >
                            {tc("gallery")}
                        </a>
                    ) : null}
                </nav>

                <a
                    href="#menu"
                    className={`${FAST_CASUAL_LEAF_BTN} px-6 py-2.5 text-xs font-semibold text-white`}
                    style={{ backgroundColor: FAST_CASUAL_COLORS.maroon }}
                >
                    <span>{config.ctaLabel || t("ctaLabel")}</span>
                    <span>↗</span>
                </a>
            </header>
        </div>
    );
}

export function FastCasualHeroSection({
    tenantName,
    config,
    profile,
}: Pick<SiteTemplateRenderProps, "tenantName" | "config" | "profile">) {
    const t = useTranslations("siteTemplates.fastCasual");
    const heroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: heroScroll } = useScroll({
        target: heroRef,
        offset: ["start start", "end start"],
    });
    const centerCardY = useTransform(heroScroll, [0, 1], [0, -28]);
    const sideCardY = useTransform(heroScroll, [0, 1], [0, 24]);

    return (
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
                    <span>{config.badgeText || t("badgeText")}</span>
                </motion.p>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="freshbox-display text-5xl sm:text-7xl lg:text-[84px] uppercase leading-[1.04] tracking-[-0.02em] text-white max-w-4xl mx-auto"
                >
                    {config.heroHeadline || t("heroHeadline")}
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.1 }}
                    className="text-sm sm:text-base text-white/85 max-w-xl mx-auto"
                >
                    {profile?.tagline ||
                        config.heroSubheadline ||
                        t("heroSubheadline")}
                </motion.p>

                <div className="pt-1 flex justify-center">
                    <a
                        href="#menu"
                        className={`${FAST_CASUAL_LEAF_BTN} px-8 py-3.5 text-sm font-semibold text-white shadow-lg`}
                        style={{ backgroundColor: FAST_CASUAL_COLORS.maroon }}
                    >
                        <span>{config.ctaLabel || t("ctaLabel")}</span>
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

            <FastCasualWaveDivider fill={FAST_CASUAL_COLORS.cream} />
        </section>
    );
}

export function FastCasualPopularMarquee({
    popularDishCards,
}: {
    popularDishCards: FastCasualPopularDishCard[];
}) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    return (
        <section className="bg-[#FEF7E8] py-14 sm:py-20 overflow-hidden">
            <div className="mx-auto max-w-6xl px-5 sm:px-8 text-center space-y-2 mb-10">
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#920711] uppercase tracking-wider">
                    <span className="size-1.5 rounded-full bg-[#920711]" />
                    {tc("menu")}
                </p>
                <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                    {t("popularHeading")}
                </h2>
                <p className="text-sm text-[#7F675C] max-w-lg mx-auto">
                    {t("popularSubheading")}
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
                {[...popularDishCards, ...popularDishCards].map((dish, idx) => (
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
                ))}
            </motion.div>
        </section>
    );
}

export function FastCasualSpecialOffersSection({
    config,
}: Pick<SiteTemplateRenderProps, "config">) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    return (
        <section
            id="offers"
            className="bg-[#FEF7E8] py-12 sm:py-16 px-5 sm:px-8"
        >
            <div className="mx-auto max-w-6xl space-y-10">
                <div className="text-center space-y-2">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#920711] uppercase tracking-wider">
                        <span className="size-1.5 rounded-full bg-[#920711]" />
                        {t("specialOffersEyebrow")}
                    </p>
                    <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                        {config.spotlightTitle || t("spotlightTitle")}
                    </h2>
                    <p className="text-sm text-[#7F675C] max-w-md mx-auto">
                        {config.spotlightNote || t("spotlightNote")}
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
                                    {t("chefSelection")}
                                </span>
                                <h3 className="freshbox-display text-2xl sm:text-3xl uppercase leading-[1.1]">
                                    {t("special1Heading")}
                                </h3>
                                <a
                                    href="#menu"
                                    className={`${FAST_CASUAL_LEAF_BTN} bg-white px-5 py-2 text-xs font-bold text-[#482820] shadow-xs`}
                                >
                                    <span>{tc("viewMenu")}</span>
                                    <span>🔥</span>
                                </a>
                            </div>
                            <div className="col-span-5 aspect-square overflow-hidden rounded-[16px]">
                                <img
                                    src={
                                        config.galleryImages[0] ||
                                        config.heroImageUrl
                                    }
                                    alt={t("special1Alt")}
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
                                    {t("grillSpecial")}
                                </span>
                                <h3 className="freshbox-display text-2xl sm:text-3xl uppercase leading-[1.1]">
                                    {t("special2Heading")}
                                </h3>
                                <a
                                    href="#menu"
                                    className={`${FAST_CASUAL_LEAF_BTN} bg-white px-5 py-2 text-xs font-bold text-[#482820] shadow-xs`}
                                >
                                    <span>{tc("viewMenu")}</span>
                                    <span>🔥</span>
                                </a>
                            </div>
                            <div className="col-span-5 aspect-square overflow-hidden rounded-[16px]">
                                <img
                                    src={
                                        config.galleryImages[1] ||
                                        config.heroImageUrl
                                    }
                                    alt={t("special2Alt")}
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
                                    {t("houseFavorite")}
                                </span>
                                <h3 className="freshbox-display text-3xl sm:text-4xl uppercase leading-[1.08]">
                                    {t("special3Line1")}
                                    <br />
                                    {t("special3Line2")}
                                </h3>
                            </div>
                        </div>

                        <div className="aspect-[16/10] w-full overflow-hidden rounded-[18px] border border-white/15">
                            <img
                                src={
                                    config.galleryImages[2] ||
                                    config.heroImageUrl
                                }
                                alt={t("signatureBurgersAlt")}
                                className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex gap-2">
                                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0E5A3E] -rotate-2">
                                    {t("madeFresh")}
                                </span>
                                <span className="rounded-full bg-[#FFAA00] px-3 py-1 text-[11px] font-bold text-[#482820] rotate-2">
                                    {t("hotOffGrill")}
                                </span>
                            </div>
                            <a
                                href="#menu"
                                className={`${FAST_CASUAL_LEAF_BTN} bg-white px-5 py-2.5 text-xs font-bold text-[#482820]`}
                            >
                                <span>{tc("viewMenu")}</span>
                                <span>🔥</span>
                            </a>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
