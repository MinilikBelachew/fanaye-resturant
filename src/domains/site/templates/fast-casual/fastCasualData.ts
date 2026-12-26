import type { SiteTemplateRenderProps } from "../restaurantTemplates";

export const FAST_CASUAL_COLORS = {
    crimson: "#920711",
    maroon: "#5F070D",
    cream: "#FEF7E8",
    gold: "#FFC226",
} as const;

export const FAST_CASUAL_LEAF_BTN =
    "inline-flex items-center gap-2 rounded-tl-[40px] rounded-br-[40px] rounded-tr-none rounded-bl-none transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer";

export interface FastCasualPopularDishCard {
    id: string;
    name: string;
    imageUrl?: string | null;
}

export interface FastCasualTestimonial {
    id: string;
    quote: string;
    name: string;
    role: string;
    img: string;
}

export interface FastCasualFaqItem {
    q: string;
    a: string;
}

interface ApprovedFeedbackReview {
    id: string;
    comment?: string | null;
    customerName?: string | null;
}

export type FastCasualTranslator = (
    key: string,
    values?: Record<string, string | number>,
) => string;

export function buildFastCasualPopularDishes(
    menuItems: SiteTemplateRenderProps["menuItems"],
    t: FastCasualTranslator,
): FastCasualPopularDishCard[] {
    const list = menuItems.slice(0, 10).map(item => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
    }));
    if (list.length === 0) {
        return [
            { id: "d1", name: t("sig1Name"), imageUrl: null },
            { id: "d2", name: t("sig2Name"), imageUrl: null },
            { id: "d3", name: t("sig3Name"), imageUrl: null },
            { id: "d4", name: t("sig4Name"), imageUrl: null },
        ];
    }
    const padded = [...list];
    while (padded.length < 7) {
        padded.push(...list.slice(0, 7 - padded.length));
    }
    return padded;
}

export function buildFastCasualTestimonials(
    liveReviews: ApprovedFeedbackReview[],
    config: SiteTemplateRenderProps["config"],
    t: FastCasualTranslator,
    tc: FastCasualTranslator,
): FastCasualTestimonial[] {
    if (liveReviews.length > 0) {
        return liveReviews.map((r, i) => ({
            id: r.id,
            quote: r.comment || t("reviewFallback"),
            name: r.customerName || tc("verifiedGuest"),
            role: t("diningGuestRole"),
            img:
                config.galleryImages[
                    i % Math.max(1, config.galleryImages.length)
                ] || config.heroImageUrl,
        }));
    }
    return [
        {
            id: "fb-1",
            quote: t("rev1Quote"),
            name: t("rev1Name"),
            role: t("rev1Role"),
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            id: "fb-2",
            quote: t("rev2Quote"),
            name: t("rev2Name"),
            role: t("rev2Role"),
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            id: "fb-3",
            quote: t("rev3Quote"),
            name: t("rev3Name"),
            role: t("rev3Role"),
            img: config.galleryImages[2] || config.heroImageUrl,
        },
    ];
}

export function buildFastCasualFaqs(
    t: FastCasualTranslator,
    hours?: string | null,
): FastCasualFaqItem[] {
    return [
        {
            q: t("faq1Q"),
            a: t("faq1A"),
        },
        {
            q: t("faq2Q"),
            a: t("faq2A"),
        },
        {
            q: t("faq3Q"),
            a: hours || t("faq3AFallback"),
        },
        {
            q: t("faq4Q"),
            a: t("faq4A"),
        },
    ];
}

export function buildFastCasualStats(
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>,
    menuCount: number,
    t: FastCasualTranslator,
) {
    if (cc.stats && cc.stats.length > 0) {
        return cc.stats.slice(0, 4);
    }
    return [
        { num: "8K+", label: t("stat1Label") },
        {
            num: `${Math.max(menuCount, 24)}+`,
            label: t("stat2Label"),
        },
        { num: "80K+", label: t("stat3Label") },
        { num: "100%", label: t("stat4Label") },
    ];
}

export function buildFastCasualWhyCards(
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>,
    t: FastCasualTranslator,
) {
    if (cc.highlights && cc.highlights.length > 0) {
        return cc.highlights.slice(0, 4);
    }
    return [
        {
            title: t("why1Title"),
            desc: t("why1Desc"),
        },
        {
            title: t("why2Title"),
            desc: t("why2Desc"),
        },
        {
            title: t("why3Title"),
            desc: t("why3Desc"),
        },
        {
            title: t("why4Title"),
            desc: t("why4Desc"),
        },
    ];
}

export function buildFastCasualGallerySix(
    config: SiteTemplateRenderProps["config"],
) {
    return [
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
        config.heroImageUrl,
        ...(config.galleryImages ?? []),
    ].slice(0, 6);
}
