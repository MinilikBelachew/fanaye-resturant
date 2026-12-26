"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
    ChevronLeft,
    ChevronRight,
    Flame,
    Quote,
    Sparkles,
    UserCheck,
    Utensils,
} from "lucide-react";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { InlineWebsiteReviewForm, SocialLinks } from "../shared";
import {
    FAST_CASUAL_COLORS,
    FAST_CASUAL_LEAF_BTN,
    type FastCasualFaqItem,
    type FastCasualTestimonial,
} from "./fastCasualData";
import { FastCasualWaveDivider } from "./FastCasualHeroAndOffers";

const WHY_CHOOSE_ICONS = [Flame, Sparkles, UserCheck, Utensils] as const;

export function FastCasualWhyChooseSection({
    cc,
    whyCards,
}: {
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>;
    whyCards: Array<{ title: string; desc: string }>;
}) {
    const t = useTranslations("siteTemplates.fastCasual");
    return (
        <section className="bg-[#920711] text-white py-16 sm:py-24 px-5 sm:px-8">
            <div className="mx-auto max-w-6xl space-y-12">
                <div className="text-center space-y-2">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85">
                        <span className="size-1.5 rounded-full bg-white" />
                        {cc.whyChooseEyebrow || t("whyChooseEyebrow")}
                    </p>
                    <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-white">
                        {cc.whyChooseTitle || t("whyChooseTitle")}
                    </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {whyCards.map((card, idx) => {
                        const Icon =
                            WHY_CHOOSE_ICONS[idx % WHY_CHOOSE_ICONS.length];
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
    );
}

export function FastCasualReviewsSection({
    slug,
    tenantName,
    cc,
    testimonials,
}: {
    slug?: string | null;
    tenantName: string;
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>;
    testimonials: FastCasualTestimonial[];
}) {
    const t = useTranslations("siteTemplates.fastCasual");
    const [activeReviewIdx, setActiveReviewIdx] = useState(0);
    const currentReview = testimonials[activeReviewIdx % testimonials.length];
    const nextReview =
        testimonials[(activeReviewIdx + 1) % testimonials.length];

    return (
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
                            {cc.reviewsEyebrow || t("reviewsEyebrow")}
                        </p>
                        <h2 className="freshbox-display text-4xl sm:text-5xl uppercase">
                            {cc.reviewsTitle || t("reviewsTitle")}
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
                                            (prev - 1 + testimonials.length) %
                                            testimonials.length,
                                    )
                                }
                                className="flex size-11 items-center justify-center rounded-xl bg-white text-[#920711] hover:bg-[#FFC226] transition-colors cursor-pointer"
                                aria-label={t("prevReviewAria")}
                            >
                                <ChevronLeft className="size-5" />
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setActiveReviewIdx(
                                        prev =>
                                            (prev + 1) % testimonials.length,
                                    )
                                }
                                className="flex size-11 items-center justify-center rounded-xl bg-white text-[#920711] hover:bg-[#FFC226] transition-colors cursor-pointer"
                                aria-label={t("nextReviewAria")}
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
                        accent={FAST_CASUAL_COLORS.gold}
                    />
                ) : null}
            </div>
        </section>
    );
}

export function FastCasualFaqAndGallerySection({
    tenantName: _tenantName,
    config,
    cc,
    faqs,
    gallerySix,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>;
    faqs: FastCasualFaqItem[];
    gallerySix: string[];
}) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    return (
        <section className="bg-[#FEF7E8] py-16 sm:py-24 px-5 sm:px-8 space-y-20">
            {/* FAQ */}
            <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-5 space-y-2">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#920711]">
                        <span className="size-1.5 rounded-full bg-[#920711]" />
                        {t("faqEyebrow")}
                    </p>
                    <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                        {t("faqTitle")}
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
                            {cc.galleryEyebrow || t("galleryEyebrow")}
                        </p>
                        <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-[#482820]">
                            {cc.galleryTitle || t("galleryTitle")}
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
                                    alt={tc("guestPhotoAlt", {
                                        index: idx + 1,
                                    })}
                                    className="h-full w-full object-cover"
                                />
                            </motion.div>
                        ))}
                    </div>
                </div>
            ) : null}
        </section>
    );
}

export function FastCasualCtaAndFooterSection({
    tenantName,
    config,
    profile,
}: Pick<SiteTemplateRenderProps, "tenantName" | "config" | "profile">) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    return (
        <>
            <section className="relative bg-[#FFC226] text-[#482820] pt-16 pb-24 px-5 sm:px-8 text-center overflow-hidden">
                <div className="mx-auto max-w-3xl space-y-5 relative z-10">
                    <h2 className="freshbox-display text-5xl sm:text-6xl uppercase text-[#920711] leading-[1.02]">
                        {t("ctaHeadingLine1")}
                        <br />
                        {t("ctaHeadingLine2")}
                    </h2>
                    <p className="text-sm sm:text-base font-medium text-[#482820]/85">
                        {t("ctaSubtitle", { tenantName })}
                    </p>
                    <a
                        href="#menu"
                        className={`${FAST_CASUAL_LEAF_BTN} px-8 py-3.5 text-sm font-semibold text-white`}
                        style={{ backgroundColor: FAST_CASUAL_COLORS.maroon }}
                    >
                        <span>{tc("viewMenu")}</span>
                        <span>↗</span>
                    </a>
                </div>

                <FastCasualWaveDivider fill={FAST_CASUAL_COLORS.crimson} />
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
                                © {new Date().getFullYear()} {tenantName}.{" "}
                                {tc("allRightsReserved")}
                            </span>
                            <span>
                                {tc("craftedFor", { name: tenantName })}
                            </span>
                        </div>
                    </div>
                </footer>
            ) : null}
        </>
    );
}
