"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import {
    buildFamilyTestimonials,
    type MenuDishItem,
} from "./family-kitchen/familyKitchenData";
import { FamilyKitchenFooterAndModal } from "./family-kitchen/FamilyKitchenFooterAndModal";
import { FamilyKitchenHeaderAndHero } from "./family-kitchen/FamilyKitchenHeaderAndHero";
import { FamilyKitchenMenuAndTimeline } from "./family-kitchen/FamilyKitchenMenuAndTimeline";
import { FamilyKitchenReviewsAndShowcase } from "./family-kitchen/FamilyKitchenReviewsAndShowcase";

export default function FamilyKitchenSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const t = useTranslations("siteTemplates.familyKitchen");
    const tc = useTranslations("siteTemplates.common");
    const [selectedDish, setSelectedDish] = useState<MenuDishItem | null>(null);

    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const liveReviews = approvedFeedback?.reviews ?? [];
    const testimonials = buildFamilyTestimonials(liveReviews, config, t, tc);

    return (
        <div
            className="min-h-screen bg-[#FFF6EE] text-[#3B3B3B] overflow-x-clip"
            style={{ fontFamily: "'Poppins', system-ui, sans-serif" }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Koulen&family=Poppins:wght@400;500;600;700;900&display=swap');
                .lunarossa-display { font-family: 'Koulen', Impact, sans-serif; }
            `}</style>

            <FamilyKitchenHeaderAndHero
                tenantName={tenantName}
                config={config}
                profile={profile}
            />

            <FamilyKitchenMenuAndTimeline
                tenantName={tenantName}
                config={config}
                menuItems={menuItems}
                onSelectDish={setSelectedDish}
            />

            <FamilyKitchenReviewsAndShowcase
                slug={slug}
                tenantName={tenantName}
                config={config}
                menuItems={menuItems}
                testimonials={testimonials}
                onSelectDish={setSelectedDish}
            />

            <FamilyKitchenFooterAndModal
                tenantName={tenantName}
                config={config}
                profile={profile}
                menuItems={menuItems}
                selectedDish={selectedDish}
                onCloseDish={() => setSelectedDish(null)}
            />
        </div>
    );
}
