"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll } from "framer-motion";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import {
    SumacRevealWord,
    buildCoffeeMarqueePairs,
    galleryPoolOrFallback,
} from "./coffeeHouseData";

export function CoffeeHouseHeroAndStory({
    tenantName,
    config,
    profile,
    sand,
    menuCount,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    profile: SiteTemplateRenderProps["profile"];
    sand: string;
    menuCount: number;
}) {
    const t = useTranslations("siteTemplates.coffeeHouse");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};
    const hearthRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: hearthProgress } = useScroll({
        target: hearthRef,
        offset: ["start 0.85", "end 0.55"],
    });

    const marqueePairs = buildCoffeeMarqueePairs(config, t);
    const storyText = profile?.story || t("storyFallback", { tenantName });
    const storyWords = storyText.split(/\s+/);
    const highlightStartIdx = Math.max(0, storyWords.length - 7);

    const badgeText = config.badgeText || t("badgeText");
    const ctaText = config.ctaLabel || t("seeTheMenu");

    const roasteryStats =
        cc.stats && cc.stats.length > 0
            ? cc.stats.slice(0, 3)
            : [
                  {
                      num: "100%",
                      label: t("stat1Label"),
                  },
                  {
                      num: "4:30",
                      label: t("stat2Label"),
                  },
                  {
                      num: `${Math.max(menuCount, 12)}`,
                      label: t("stat3Label"),
                  },
              ];

    return (
        <>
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
                            {t("roastedAndBaked")}
                        </span>
                    </a>

                    <nav className="hidden lg:flex items-center gap-7 text-[14px] text-[#F4EDE2]/85">
                        {config.sections.menu ? (
                            <a
                                href="#menu"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                {tc("menu")}
                            </a>
                        ) : null}
                        <a
                            href="#craft"
                            className="hover:text-[#D2AA7D] transition-colors"
                        >
                            {t("craftNav")}
                        </a>
                        {config.sections.story ? (
                            <a
                                href="#story"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                {tc("about")}
                            </a>
                        ) : null}
                        {config.sections.gallery ? (
                            <a
                                href="#gallery"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                {t("theRoomNav")}
                            </a>
                        ) : null}
                        {config.sections.reviews !== false ? (
                            <a
                                href="#reviews"
                                className="hover:text-[#D2AA7D] transition-colors"
                            >
                                {tc("reviews")}
                            </a>
                        ) : null}
                    </nav>

                    <div className="flex items-center gap-4">
                        <span className="hidden md:inline-flex items-center gap-2 sumac-mono text-[11px] uppercase tracking-[0.08em] text-[#F4EDE2]/80">
                            <span className="size-1.5 rounded-full bg-[#52C466]" />
                            {t("openFreshBrew")}
                        </span>
                        <a
                            href="#menu"
                            className="rounded-full px-5 py-2.5 text-[13px] font-medium text-[#110E0C] transition-transform hover:scale-[1.03]"
                            style={{ backgroundColor: sand }}
                        >
                            {ctaText}
                        </a>
                    </div>
                </div>
            </header>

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
                        <div className="flex flex-wrap items-start justify-between gap-4 sumac-mono text-[11px] uppercase tracking-[0.1em] text-[#F4EDE2]/75">
                            <div>
                                <p>{t("roasteryTypeLabel")}</p>
                                <p className="mt-0.5 text-[#F4EDE2]/95">
                                    {profile?.address ||
                                        t("smallBatchRoastery")}
                                </p>
                            </div>
                            <div className="text-right">
                                <p>{t("roastingDaily")}</p>
                                <p className="mt-0.5 text-[#F4EDE2]/95">
                                    {profile?.hours || badgeText}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                            <motion.p
                                initial={{ opacity: 0, y: 18 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.65 }}
                                className="md:col-span-6 text-[16px] sm:text-[18px] leading-[1.5] text-[#F4EDE2]/90 max-w-md"
                            >
                                {profile?.tagline ||
                                    config.heroSubheadline ||
                                    t("heroSubheadline")}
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
                                    {ctaText}
                                </a>
                                <a
                                    href="#story"
                                    className="rounded-full border border-[#F4EDE2]/35 px-6 py-3 text-[14px] font-medium text-[#F4EDE2] hover:border-[#F4EDE2] transition-colors"
                                >
                                    {t("ourStoryBtn")}
                                </a>
                            </motion.div>
                        </div>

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
                                    {t("roastedBakedDaily")}
                                </p>
                            </motion.div>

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
                                            {t("ratingScore")}
                                        </span>
                                        <span className="ml-2 text-[#9A9188]">
                                            {t("craftedFromSunrise")}
                                        </span>
                                    </div>
                                </div>

                                <div className="inline-flex items-center gap-3 rounded-full border border-[#F4EDE2]/20 bg-[#110E0C]/70 backdrop-blur-md pl-4 pr-1.5 py-1.5">
                                    <span className="size-1.5 rounded-full bg-[#52C466]" />
                                    <span className="sumac-mono text-[11px] uppercase tracking-[0.06em] text-[#F4EDE2]/90">
                                        {badgeText}
                                    </span>
                                    <a
                                        href="#menu"
                                        className="rounded-full px-3.5 py-1 text-xs font-medium text-[#110E0C]"
                                        style={{ backgroundColor: sand }}
                                    >
                                        {tc("menu")}
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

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

            {config.sections.story ? (
                <section
                    id="story"
                    ref={hearthRef}
                    className="bg-[#F3ECE1] text-[#14110F] py-20 sm:py-32"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-16">
                        <div className="pb-4 border-b border-[#14110F]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#6E655D]">
                            <span>{cc.aboutEyebrow || t("aboutEyebrow")}</span>
                            <span>{t("artisanRoastBake")}</span>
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
        </>
    );
}
