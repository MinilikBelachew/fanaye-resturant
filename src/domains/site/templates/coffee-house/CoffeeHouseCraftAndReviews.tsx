"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll, useTransform } from "framer-motion";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { InlineWebsiteReviewForm } from "../shared";
import {
    COFFEE_TERRACOTTA,
    buildCoffeeCraftDeck,
    buildCoffeeReviewCards,
} from "./coffeeHouseData";

export function CoffeeHouseCraftAndReviews({
    slug,
    tenantName,
    config,
    sand,
    approvedReviews,
}: {
    slug?: string | null;
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    sand: string;
    approvedReviews: Array<{
        id: string;
        comment?: string | null;
        customerName?: string | null;
    }>;
}) {
    const t = useTranslations("siteTemplates.coffeeHouse");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};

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

    const reviewsRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: reviewsProgress } = useScroll({
        target: reviewsRef,
        offset: ["start end", "end start"],
    });
    const reviewParallaxEven = useTransform(reviewsProgress, [0, 1], [36, -36]);
    const reviewParallaxOdd = useTransform(reviewsProgress, [0, 1], [-24, 24]);

    const craftDeck = buildCoffeeCraftDeck(config, t);
    const reviewCards = buildCoffeeReviewCards(approvedReviews, t, tc);
    const roomPhotos = [
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
    ].slice(0, 9);

    return (
        <>
            {config.sections.whyChoose !== false ? (
                <section
                    id="craft"
                    className="bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-14">
                        <div className="pb-4 border-b border-[#F4EDE2]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                            <span>{cc.craftEyebrow || t("craftEyebrow")}</span>
                            <span>{t("smallBatchBakery")}</span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                            <h2 className="lg:col-span-6 sumac-serif text-4xl sm:text-6xl font-semibold leading-[1.05] tracking-[-0.02em]">
                                {cc.craftTitle || t("craftTitle")}
                            </h2>
                            <p className="lg:col-span-6 text-[16px] text-[#9A9188] max-w-lg leading-relaxed">
                                {config.spotlightNote || t("spotlightNote")}
                            </p>
                        </div>

                        <div className="space-y-8">
                            {craftDeck.map((card, idx) => (
                                <div
                                    key={card.title}
                                    className="sticky grid grid-cols-1 lg:grid-cols-2 overflow-hidden shadow-2xl border border-[#F4EDE2]/10"
                                    style={{
                                        top: `${88 + idx * 18}px`,
                                        backgroundColor: COFFEE_TERRACOTTA,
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
                            alt={t("espressoBarAlt")}
                            className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#110E0C]/85 via-[#110E0C]/35 to-transparent flex flex-col items-center justify-center text-center px-6">
                            <h2 className="sumac-serif text-4xl sm:text-6xl lg:text-[72px] font-semibold text-[#F4EDE2]">
                                {cc.counterTitle || t("counterTitle")}
                            </h2>
                            <p className="mt-3 text-base sm:text-lg text-[#F4EDE2]/85 max-w-lg">
                                {cc.counterSubtitle || t("counterSubtitle")}
                            </p>
                        </div>
                    </motion.div>
                </section>
            ) : null}

            {config.sections.gallery ? (
                <section
                    id="gallery"
                    ref={roomRef}
                    className="bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28 overflow-hidden"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-10">
                        <div className="pb-4 border-b border-[#F4EDE2]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                            <span>
                                {cc.galleryEyebrow || t("galleryEyebrow")}
                            </span>
                            <span>
                                {t("insideTenant", {
                                    tenantUpper: tenantName.toUpperCase(),
                                })}
                            </span>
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
                                            alt={t("roomAlt", {
                                                tenantName,
                                                index: idx + 1,
                                            })}
                                            className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                        />
                                    </div>
                                ))}
                            </motion.div>
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <div className="bg-[#110E0C]/75 backdrop-blur-sm px-8 py-5 border border-[#F4EDE2]/15 text-center">
                                    <h3 className="sumac-serif text-3xl sm:text-5xl font-semibold text-[#F4EDE2]">
                                        {cc.galleryTitle || t("galleryTitle")}
                                    </h3>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

            {config.sections.reviews !== false ? (
                <section
                    id="reviews"
                    ref={reviewsRef}
                    className="py-20 sm:py-32 text-[#F4EDE2]"
                    style={{ backgroundColor: COFFEE_TERRACOTTA }}
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-16">
                        <div className="lg:sticky lg:top-28 z-0 text-center max-w-2xl mx-auto space-y-3">
                            <p className="sumac-mono text-[11px] uppercase tracking-[0.14em] text-[#F4EDE2]/80">
                                {cc.reviewsEyebrow || t("reviewsEyebrow")}
                            </p>
                            <h2 className="sumac-serif text-4xl sm:text-6xl font-semibold leading-[1.05]">
                                {cc.reviewsTitle || t("reviewsTitle")}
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
                                        initial={{ opacity: 0, rotate: rot }}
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
                                            style={{ color: COFFEE_TERRACOTTA }}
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
        </>
    );
}
