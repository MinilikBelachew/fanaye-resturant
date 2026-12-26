"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import {
    buildFastCasualFaqs,
    buildFastCasualGallerySix,
    buildFastCasualPopularDishes,
    buildFastCasualStats,
    buildFastCasualTestimonials,
    buildFastCasualWhyCards,
} from "./fast-casual/fastCasualData";
import {
    FastCasualHeader,
    FastCasualHeroSection,
    FastCasualPopularMarquee,
    FastCasualSpecialOffersSection,
} from "./fast-casual/FastCasualHeroAndOffers";
import {
    FastCasualAboutSection,
    FastCasualMenuSection,
} from "./fast-casual/FastCasualMenuAndAbout";
import {
    FastCasualCtaAndFooterSection,
    FastCasualFaqAndGallerySection,
    FastCasualReviewsSection,
    FastCasualWhyChooseSection,
} from "./fast-casual/FastCasualSocialAndFooter";

export default function FastCasualSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};

    const popularDishCards = useMemo(
        () => buildFastCasualPopularDishes(menuItems, t),
        [menuItems, t],
    );

    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );

    const testimonials = buildFastCasualTestimonials(
        approvedFeedback?.reviews ?? [],
        config,
        t,
        tc,
    );
    const faqs = buildFastCasualFaqs(t, profile?.hours);
    const statsList = buildFastCasualStats(cc, menuItems.length, t);
    const whyCards = buildFastCasualWhyCards(cc, t);
    const gallerySix = buildFastCasualGallerySix(config);

    return (
        <div
            className="min-h-screen bg-[#FEF7E8] text-[#482820] overflow-x-clip"
            style={{ fontFamily: "'Inter Display', 'Inter', sans-serif" }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap');
                .freshbox-display { font-family: 'Tanker', 'Anton', Impact, sans-serif; }
            `}</style>

            <FastCasualHeader tenantName={tenantName} config={config} />

            {config.sections.hero ? (
                <FastCasualHeroSection
                    tenantName={tenantName}
                    config={config}
                    profile={profile}
                />
            ) : null}

            {config.sections.marquee !== false ? (
                <FastCasualPopularMarquee popularDishCards={popularDishCards} />
            ) : null}

            {config.sections.spotlight ? (
                <FastCasualSpecialOffersSection config={config} />
            ) : null}

            {config.sections.menu ? (
                <FastCasualMenuSection config={config} menuItems={menuItems} />
            ) : null}

            {config.sections.story ? (
                <FastCasualAboutSection
                    tenantName={tenantName}
                    config={config}
                    profile={profile}
                    statsList={statsList}
                />
            ) : null}

            {config.sections.whyChoose !== false ? (
                <FastCasualWhyChooseSection cc={cc} whyCards={whyCards} />
            ) : null}

            {config.sections.reviews !== false ? (
                <FastCasualReviewsSection
                    slug={slug}
                    tenantName={tenantName}
                    cc={cc}
                    testimonials={testimonials}
                />
            ) : null}

            <FastCasualFaqAndGallerySection
                tenantName={tenantName}
                config={config}
                cc={cc}
                faqs={faqs}
                gallerySix={gallerySix}
            />

            <FastCasualCtaAndFooterSection
                tenantName={tenantName}
                config={config}
                profile={profile}
            />
        </div>
    );
}
