"use client";

import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import { ensureBrightAccent } from "./shared";
import { CoffeeHouseCraftAndReviews } from "./coffee-house/CoffeeHouseCraftAndReviews";
import { CoffeeHouseFooter } from "./coffee-house/CoffeeHouseFooter";
import { CoffeeHouseHeroAndStory } from "./coffee-house/CoffeeHouseHeroAndStory";
import { CoffeeHouseMenuAndTimeline } from "./coffee-house/CoffeeHouseMenuAndTimeline";

export default function CoffeeHouseSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const sand = ensureBrightAccent(config.accentColor, "#D2AA7D");

    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const approvedReviews = approvedFeedback?.reviews ?? [];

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

            <CoffeeHouseHeroAndStory
                tenantName={tenantName}
                config={config}
                profile={profile}
                sand={sand}
                menuCount={menuItems.length}
            />

            <CoffeeHouseMenuAndTimeline
                tenantName={tenantName}
                config={config}
                menuItems={menuItems}
                sand={sand}
            />

            <CoffeeHouseCraftAndReviews
                slug={slug}
                tenantName={tenantName}
                config={config}
                sand={sand}
                approvedReviews={approvedReviews}
            />

            <CoffeeHouseFooter
                tenantName={tenantName}
                config={config}
                profile={profile}
                sand={sand}
            />
        </div>
    );
}
