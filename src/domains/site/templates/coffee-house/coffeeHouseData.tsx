"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import type { PerTemplateConfig } from "../restaurantTemplates";

export const COFFEE_TERRACOTTA = "#822822";

export function SumacRevealWord({
    word,
    index,
    total,
    progress,
    accentWord,
}: {
    word: string;
    index: number;
    total: number;
    progress: ReturnType<typeof useScroll>["scrollYProgress"];
    accentWord?: boolean;
}) {
    const start = (index / total) * 0.72;
    const end = Math.min(1, start + 0.14);
    const opacity = useTransform(progress, [start, end], [0.16, 1]);
    return (
        <motion.span
            style={{ opacity, color: accentWord ? "#A67346" : "#14110F" }}
            className="inline-block mr-[0.26em]"
        >
            {word}
        </motion.span>
    );
}

export function galleryPoolOrFallback(
    galleryImages: string[] | undefined,
    heroImageUrl: string,
): string[] {
    const list = (galleryImages ?? []).filter(Boolean);
    return list.length > 0 ? list : [heroImageUrl];
}

export function buildCoffeeMarqueePairs(config: PerTemplateConfig) {
    const cc = config.customCopy ?? {};
    if (cc.marqueeItems && cc.marqueeItems.length > 0) {
        return cc.marqueeItems.map((text, idx) => ({
            bold: text,
            italic: ["warm", "fresh", "slow", "handcrafted"][idx % 4],
        }));
    }
    return [
        { bold: "Single-origin pour-overs", italic: "warm" },
        { bold: "Artisan croissants & sourdough", italic: "fresh" },
        { bold: "Small-batch espresso", italic: "slow" },
        { bold: "Morning bakes from 4:30 AM", italic: "handcrafted" },
    ];
}

export function buildCoffeeTimelineStages(config: PerTemplateConfig) {
    const cc = config.customCopy ?? {};
    const defaults = [
        {
            time: "6:30 AM",
            title: "First Crack & Oven",
            desc: "Laminated butter croissants and country sourdough pulled golden from the deck oven.",
        },
        {
            time: "9:00 AM",
            title: "Single-Origin Pour",
            desc: "Washed Ethiopian highland beans ground to order and brewed slow over glass.",
        },
        {
            time: "2:00 PM",
            title: "Afternoon Pastry",
            desc: "Cardamom buns, tartlets, and velvety flat whites for unhurried conversation.",
        },
        {
            time: "6:00 PM",
            title: "Evening Espresso",
            desc: "Rich dark-roast pulls, warm cakes, and a quiet corner as the lights dim.",
        },
    ];
    return (
        cc.timelineStages && cc.timelineStages.length > 0
            ? cc.timelineStages
            : defaults
    ).map((st, idx) => ({
        ...st,
        img:
            config.galleryImages[
                idx % Math.max(1, config.galleryImages.length)
            ] || config.heroImageUrl,
    }));
}

export function buildCoffeeCraftDeck(config: PerTemplateConfig) {
    const cc = config.customCopy ?? {};
    const defaults = [
        {
            tag: "Small-batch roast",
            title: "Single-origin highland beans",
            desc: "Roasted in small batches for bright floral aromatics, cocoa sweetness, and zero bitterness.",
        },
        {
            tag: "Deck oven",
            title: "72-hour laminated pastry",
            desc: "Cultured butter folded into crisp, honeycombed layers and baked fresh before sunrise.",
        },
        {
            tag: "Pour-over bar",
            title: "Hand-poured filter coffee",
            desc: "Water temperature, grind size, and bloom timed to the second for clean clarity in every cup.",
        },
        {
            tag: "Sweet table",
            title: "Warm tarts & seasonal cakes",
            desc: "Roasted nuts, caramelized honey, and seasonal fruit folded into light, balanced bakes.",
        },
    ];
    return (
        cc.highlights && cc.highlights.length > 0 ? cc.highlights : defaults
    ).map((c, idx) => ({
        tag: c.tag || "House Craft",
        eyebrow: [
            "ROASTERY · DAILY",
            "BAKERY · 4:30 AM",
            "BREW · PRECISION",
            "PASTRY · HOUSE-MADE",
        ][idx % 4],
        title: c.title,
        desc: c.desc,
        img:
            config.galleryImages[
                idx % Math.max(1, config.galleryImages.length)
            ] || config.heroImageUrl,
    }));
}

export function buildCoffeeReviewCards(
    approvedReviews: Array<{
        id: string;
        comment?: string | null;
        customerName?: string | null;
    }>,
) {
    if (approvedReviews.length > 0) {
        return approvedReviews.slice(0, 5).map(r => ({
            id: r.id,
            quote:
                r.comment ||
                "Best morning coffee and flaky pastries in the neighborhood.",
            source: (r.customerName || "VERIFIED GUEST").toUpperCase(),
        }));
    }
    return [
        {
            id: "sumac-c-1",
            quote: "The espresso has remarkable clarity and the croissants arrive still warm from the deck oven.",
            source: "MORNING COFFEE JOURNAL",
        },
        {
            id: "sumac-c-2",
            quote: "A calm, architectural room filled with the aroma of roasted beans and browned butter.",
            source: "CITY PLATE",
        },
        {
            id: "sumac-c-3",
            quote: "Every detail—from the pour-over timing to the sourdough crust—feels deeply intentional.",
            source: "THE TABLE REVIEW",
        },
        {
            id: "sumac-c-4",
            quote: "Our favorite morning ritual in town. Unhurried hospitality and extraordinary pastries.",
            source: "LOCAL ROAST GUIDE",
        },
        {
            id: "sumac-c-5",
            quote: "Rich single-origin brews paired with honest, handcrafted baking. Worth planning your morning around.",
            source: "EAT LOCAL WEEKLY",
        },
    ];
}
