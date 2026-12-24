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

export function buildFastCasualPopularDishes(
    menuItems: SiteTemplateRenderProps["menuItems"],
): FastCasualPopularDishCard[] {
    const list = menuItems.slice(0, 10).map(item => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
    }));
    if (list.length === 0) {
        return [
            { id: "d1", name: "Signature Burger", imageUrl: null },
            { id: "d2", name: "Grill Platter", imageUrl: null },
            { id: "d3", name: "Crispy Fries", imageUrl: null },
            { id: "d4", name: "Club Sandwich", imageUrl: null },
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
): FastCasualTestimonial[] {
    if (liveReviews.length > 0) {
        return liveReviews.map((r, i) => ({
            id: r.id,
            quote:
                r.comment ||
                "Bold flavors, fast service, and always piping hot.",
            name: r.customerName || "Verified Guest",
            role: "Dining Guest",
            img:
                config.galleryImages[
                    i % Math.max(1, config.galleryImages.length)
                ] || config.heroImageUrl,
        }));
    }
    return [
        {
            id: "fb-1",
            quote: "The smash burgers and grilled platters arrive sizzling hot every single time. Easily our go-to spot.",
            name: "James Carter",
            role: "Food Blogger",
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            id: "fb-2",
            quote: "Crispy sides, bold house sauces, and friendly counter service that never keeps you waiting.",
            name: "Miriam K.",
            role: "Regular Guest",
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            id: "fb-3",
            quote: "Great portions, fresh ingredients, and unbeatable energy for lunch or late-night cravings.",
            name: "Daniel T.",
            role: "Local Foodie",
            img: config.galleryImages[2] || config.heroImageUrl,
        },
    ];
}

export function buildFastCasualFaqs(
    hours?: string | null,
): FastCasualFaqItem[] {
    return [
        {
            q: "Are your dishes prepared fresh to order?",
            a: "Yes—every burger, grill plate, and side is cooked fresh on the flat-top or open grill the moment your order hits the kitchen.",
        },
        {
            q: "Do you offer dine-in, takeout, and group platters?",
            a: "We welcome dine-in guests all day, pack takeout orders for quick pickup, and prepare catering platters for offices and events.",
        },
        {
            q: "What are your opening hours?",
            a: hours || "Open daily from morning through late evening.",
        },
        {
            q: "Can we customize spice levels or sauces?",
            a: "Of course. Let our counter or table team know your preferred spice level and house sauce pairing.",
        },
    ];
}

export function buildFastCasualStats(
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>,
    menuCount: number,
) {
    if (cc.stats && cc.stats.length > 0) {
        return cc.stats.slice(0, 4);
    }
    return [
        { num: "8K+", label: "Dishes Served Monthly" },
        {
            num: `${Math.max(menuCount, 24)}+`,
            label: "Signature Recipes",
        },
        { num: "80K+", label: "Happy Guests" },
        { num: "100%", label: "Fresh Daily Prep" },
    ];
}

export function buildFastCasualWhyCards(
    cc: NonNullable<SiteTemplateRenderProps["config"]["customCopy"]>,
) {
    if (cc.highlights && cc.highlights.length > 0) {
        return cc.highlights.slice(0, 4);
    }
    return [
        {
            title: "DELICIOUS FOOD",
            desc: "Bold house seasonings and flame-kissed grill classics.",
        },
        {
            title: "RELAXING AMBIENCE",
            desc: "Warm, upbeat dining room built for friends and family.",
        },
        {
            title: "FRIENDLY SERVICE",
            desc: "Fast, attentive counter and table hospitality.",
        },
        {
            title: "FRESH INGREDIENTS",
            desc: "Crisp produce, fresh-ground beef, and daily buns.",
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
