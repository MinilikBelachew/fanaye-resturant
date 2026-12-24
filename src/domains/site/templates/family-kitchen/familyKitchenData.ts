import type {
    PerTemplateConfig,
    SiteTemplateRenderProps,
} from "../restaurantTemplates";

export const FAMILY_CARAMEL = "#B27647";
export const FAMILY_BERRY = "#8F213E";

export function buildFamilyServicesList(config: PerTemplateConfig) {
    const cc = config.customCopy ?? {};
    if (cc.highlights && cc.highlights.length > 0) {
        return cc.highlights.slice(0, 6).map((h, i) => ({
            title: h.title,
            img:
                config.galleryImages[
                    i % Math.max(1, config.galleryImages.length)
                ] || config.heroImageUrl,
        }));
    }
    return [
        { title: "FAMILY PLATTERS", img: config.heroImageUrl },
        {
            title: "TRADITIONAL STEWS",
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            title: "FRESH BAKED BREAD",
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            title: "HOUSE SPICES",
            img: config.galleryImages[2] || config.heroImageUrl,
        },
        { title: "GROUP DINING", img: config.heroImageUrl },
        {
            title: "CHEF'S SPECIALS",
            img: config.galleryImages[0] || config.heroImageUrl,
        },
    ];
}

export function buildFamilyTestimonials(
    liveReviews: Array<{
        id: string;
        comment?: string | null;
        customerName?: string | null;
    }>,
    config: PerTemplateConfig,
) {
    if (liveReviews.length > 0) {
        return liveReviews.map((r, i) => ({
            id: r.id,
            quote:
                r.comment ||
                "Generous family platters, warm spices, and unforgettable hospitality.",
            name: r.customerName || "Verified Guest",
            role: "Family Guest",
            img:
                config.galleryImages[
                    i % Math.max(1, config.galleryImages.length)
                ] || config.heroImageUrl,
        }));
    }
    return [
        {
            id: "lr-1",
            quote: "Every platter feels like it was cooked at home with generations of care. The bread and slow-simmered dishes are unmatched.",
            name: "Abebe B.",
            role: "Regular Guest",
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            id: "lr-2",
            quote: "We brought the whole family for Sunday dinner and every single plate arrived steaming, aromatic, and generous.",
            name: "Rahel M.",
            role: "Family Diner",
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            id: "lr-3",
            quote: "Warm staff, rich traditional flavors, and a dining room that welcomes everyone like family.",
            name: "Yonas T.",
            role: "Weekend Guest",
            img: config.galleryImages[2] || config.heroImageUrl,
        },
    ];
}

export function buildFamilyAboutStats(config: PerTemplateConfig) {
    const cc = config.customCopy ?? {};
    if (cc.stats && cc.stats.length > 0) {
        return cc.stats.slice(0, 3);
    }
    return [
        {
            num: "10K+",
            label: "HAPPY CUSTOMERS",
            sub: "Cooked with care, loved by every family",
        },
        {
            num: "99%",
            label: "GUEST SATISFACTION",
            sub: "Authentic flavors guests return for",
        },
        {
            num: "500+",
            label: "FIVE-STAR REVIEWS",
            sub: "Rated five stars for warm hospitality",
        },
    ];
}

export function buildFamilyProcessSteps(config: PerTemplateConfig) {
    return [
        {
            num: "01",
            eyebrow: "FRESH DISHES",
            title: "Cooked Daily Fresh",
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            num: "02",
            eyebrow: "ARTISAN CRAFT",
            title: "Pure Spice & Grain",
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            num: "03",
            eyebrow: "PURE TRADITION",
            title: "Simmered With Love",
            img: config.galleryImages[2] || config.heroImageUrl,
        },
        {
            num: "04",
            eyebrow: "SHARED TABLE",
            title: "Warm Family Joy",
            img: config.heroImageUrl,
        },
    ];
}

export type MenuDishItem = SiteTemplateRenderProps["menuItems"][number];
