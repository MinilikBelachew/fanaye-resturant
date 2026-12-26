"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll, useTransform } from "framer-motion";
import { Utensils } from "lucide-react";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import {
    FAMILY_BERRY,
    FAMILY_CARAMEL,
    buildFamilyAboutStats,
} from "./familyKitchenData";

export function FamilyKitchenHeaderAndHero({
    tenantName,
    config,
    profile,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    profile: SiteTemplateRenderProps["profile"];
}) {
    const t = useTranslations("siteTemplates.familyKitchen");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};
    const lrHeroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: lrHeroScroll } = useScroll({
        target: lrHeroRef,
        offset: ["start start", "end start"],
    });
    const lrHeroImgY = useTransform(lrHeroScroll, [0, 1], [0, 38]);
    const aboutStats = buildFamilyAboutStats(config, t);
    const badgeText = config.badgeText || t("badgeText");
    const heroHeadline = config.heroHeadline || t("heroHeadline");
    const heroSubheadline = config.heroSubheadline || t("heroSubheadline");
    const ctaText = config.ctaLabel || t("ctaLabel");

    return (
        <>
            <div className="bg-[#FFF6EE] pt-3 px-4 sm:px-8 sticky top-0 z-30 pb-2">
                <div className="mx-auto max-w-[1360px] space-y-2.5">
                    <div className="flex justify-center">
                        <span className="rounded-full bg-white border border-[#F2E4D8] px-4 py-1 text-xs font-medium text-[#3B3B3B] shadow-2xs">
                            {badgeText}
                        </span>
                    </div>

                    <header
                        className="rounded-[12px] px-5 sm:px-7 h-16 flex items-center justify-between gap-4 text-white shadow-md"
                        style={{ backgroundColor: FAMILY_CARAMEL }}
                    >
                        <a href="#top" className="flex items-center gap-2.5">
                            <Utensils className="size-5 text-white" />
                            <span className="lunarossa-display text-2xl tracking-wide uppercase text-white">
                                {tenantName}
                            </span>
                        </a>

                        <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-white/95">
                            <a href="#top" className="hover:opacity-75">
                                {t("navHome")}
                            </a>
                            {config.sections.story ? (
                                <a href="#about" className="hover:opacity-75">
                                    {t("navAbout")}
                                </a>
                            ) : null}
                            {config.sections.menu ? (
                                <a href="#menu" className="hover:opacity-75">
                                    {t("navMenu")}
                                </a>
                            ) : null}
                            {config.sections.gallery ? (
                                <a href="#gallery" className="hover:opacity-75">
                                    {t("navGallery")}
                                </a>
                            ) : null}
                            {config.sections.reviews !== false ? (
                                <a href="#reviews" className="hover:opacity-75">
                                    {t("navReviews")}
                                </a>
                            ) : null}
                        </nav>

                        <a
                            href="#menu"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white hover:text-[#B27647] transition-colors"
                        >
                            <span>{tc("menu")}</span>
                            <span>→</span>
                        </a>
                    </header>
                </div>
            </div>

            {config.sections.hero ? (
                <section
                    id="top"
                    ref={lrHeroRef}
                    className="relative bg-[#FFF6EE] pt-6 pb-16 sm:pb-24 px-4 sm:px-8 overflow-hidden"
                >
                    <div
                        className="pointer-events-none absolute top-0 right-0 w-[52%] h-[92%] rounded-bl-[140px] opacity-65"
                        style={{
                            background:
                                "linear-gradient(135deg, #FFE6C8 0%, #FBC07A 100%)",
                        }}
                    />

                    <div className="relative z-10 mx-auto max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.65 }}
                            className="lg:col-span-6 space-y-5"
                        >
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-baseline gap-3">
                                    <span
                                        className="lunarossa-display text-2xl sm:text-[28px] uppercase tracking-tight"
                                        style={{ color: FAMILY_CARAMEL }}
                                    >
                                        {t("endlessLabel")}
                                    </span>
                                    <span className="text-xs font-bold uppercase tracking-widest text-[#8F213E]">
                                        • {badgeText}
                                    </span>
                                </div>
                                <h1
                                    className="lunarossa-display text-6xl sm:text-8xl lg:text-[108px] uppercase leading-[0.84] tracking-[-2px]"
                                    style={{ color: FAMILY_CARAMEL }}
                                >
                                    {heroHeadline}
                                </h1>
                                <p
                                    className="lunarossa-display text-2xl sm:text-[28px] uppercase tracking-tight pt-1"
                                    style={{ color: FAMILY_CARAMEL }}
                                >
                                    {t("tasteTheJoy")}
                                </p>
                            </div>

                            <p className="text-base text-[#3B3B3B] max-w-lg leading-[1.7]">
                                {profile?.tagline || heroSubheadline}
                            </p>

                            <div className="pt-2 flex flex-wrap items-center gap-3">
                                <a
                                    href="#menu"
                                    className="inline-flex items-center gap-2 rounded-[10px] px-8 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-transform hover:scale-[1.03]"
                                    style={{ backgroundColor: FAMILY_BERRY }}
                                >
                                    <span>{ctaText}</span>
                                    <span>→</span>
                                </a>
                            </div>
                        </motion.div>

                        <motion.div
                            style={{ y: lrHeroImgY }}
                            initial={{ opacity: 0, scale: 0.94, y: 18 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.75, delay: 0.1 }}
                            className="lg:col-span-6 relative will-change-transform"
                        >
                            <div className="overflow-hidden rounded-[20px] border-4 border-white shadow-2xl aspect-[4/3]">
                                <img
                                    src={config.heroImageUrl}
                                    alt={tenantName}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                            <motion.div
                                animate={{ y: [0, -6, 0] }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 3.5,
                                    ease: "easeInOut",
                                }}
                                className="hidden sm:flex absolute -bottom-4 -left-4 rounded-2xl bg-white border border-[#F2E4D8] px-4 py-3 shadow-lg items-center gap-2.5"
                            >
                                <span
                                    className="size-2.5 rounded-full"
                                    style={{ backgroundColor: FAMILY_BERRY }}
                                />
                                <span className="text-xs font-bold uppercase tracking-wider text-[#B27647]">
                                    {t("freshDailyBadge")}
                                </span>
                            </motion.div>
                        </motion.div>
                    </div>
                </section>
            ) : null}

            {config.sections.story ? (
                <section
                    id="about"
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8"
                >
                    <div className="mx-auto max-w-[1360px] space-y-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.6 }}
                                className="lg:col-span-6 space-y-4"
                            >
                                <h2
                                    className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                    style={{ color: FAMILY_CARAMEL }}
                                >
                                    {cc.aboutTitle || t("aboutTitle")}
                                </h2>
                                <p className="text-base text-[#3B3B3B] leading-[1.7]">
                                    {profile?.story || t("storyFallback")}
                                </p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.65 }}
                                className="lg:col-span-6 grid grid-cols-2 gap-4"
                            >
                                <div className="aspect-[4/5] overflow-hidden rounded-[12px] border border-[#F2E4D8]">
                                    <img
                                        src={
                                            config.galleryImages[0] ||
                                            config.heroImageUrl
                                        }
                                        alt={`${tenantName} story 1`}
                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                    />
                                </div>
                                <div className="aspect-[4/5] overflow-hidden rounded-[12px] border border-[#F2E4D8] mt-6">
                                    <img
                                        src={
                                            config.galleryImages[1] ||
                                            config.heroImageUrl
                                        }
                                        alt={`${tenantName} story 2`}
                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                    />
                                </div>
                            </motion.div>
                        </div>

                        {config.sections.stats !== false ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#EBD8C8] bg-[#FFFBF7]">
                                {aboutStats.map((st, idx) => (
                                    <motion.div
                                        key={st.label}
                                        initial={{ opacity: 0, y: 16 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 0.5,
                                            delay: idx * 0.1,
                                        }}
                                        className={`p-8 text-center space-y-1.5 ${
                                            idx > 0
                                                ? "border-t md:border-t-0 md:border-l border-[#EBD8C8]"
                                                : ""
                                        }`}
                                    >
                                        <p
                                            className="lunarossa-display text-5xl sm:text-[60px] leading-none"
                                            style={{ color: FAMILY_CARAMEL }}
                                        >
                                            {st.num}
                                        </p>
                                        <p className="text-sm font-bold uppercase tracking-wide text-[#3B3B3B]">
                                            {st.label}
                                        </p>
                                        {"sub" in st && st.sub ? (
                                            <p className="text-xs text-[#7A7A7A]">
                                                {String(st.sub)}
                                            </p>
                                        ) : null}
                                    </motion.div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}
        </>
    );
}
