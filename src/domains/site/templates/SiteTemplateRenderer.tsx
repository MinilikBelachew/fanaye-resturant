"use client";

import dynamic from "next/dynamic";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";

const ModernBistroSite = dynamic(() => import("./modern-bistro"), {
    ssr: true,
    loading: () => null,
});
const DarkSteakhouseSite = dynamic(() => import("./dark-steakhouse"), {
    ssr: true,
    loading: () => null,
});
const CoffeeHouseSite = dynamic(() => import("./coffee-house"), {
    ssr: true,
    loading: () => null,
});
const FastCasualSite = dynamic(() => import("./fast-casual"), {
    ssr: true,
    loading: () => null,
});
const FamilyKitchenSite = dynamic(() => import("./family-kitchen"), {
    ssr: true,
    loading: () => null,
});

export default function SiteTemplateRenderer(props: SiteTemplateRenderProps) {
    switch (props.templateId) {
        case "dark-steakhouse":
            return <DarkSteakhouseSite {...props} />;
        case "coffee-house":
            return <CoffeeHouseSite {...props} />;
        case "fast-casual":
            return <FastCasualSite {...props} />;
        case "family-kitchen":
            return <FamilyKitchenSite {...props} />;
        case "modern-bistro":
        default:
            return <ModernBistroSite {...props} />;
    }
}
