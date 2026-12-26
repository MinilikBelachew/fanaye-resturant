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

export type CoffeeTranslator = (
    key: string,
    values?: Record<string, string | number>,
) => string;

export function buildCoffeeMarqueePairs(
    config: PerTemplateConfig,
    t: CoffeeTranslator,
) {
    const cc = config.customCopy ?? {};
    const italics = [
        t("italicWarm"),
        t("italicFresh"),
        t("italicSlow"),
        t("italicHandcrafted"),
    ];
    if (cc.marqueeItems && cc.marqueeItems.length > 0) {
        return cc.marqueeItems.map((text, idx) => ({
            bold: text,
            italic: italics[idx % 4],
        }));
    }
    return [
        { bold: t("marquee1"), italic: t("italicWarm") },
        { bold: t("marquee2"), italic: t("italicFresh") },
        { bold: t("marquee3"), italic: t("italicSlow") },
        { bold: t("marquee4"), italic: t("italicHandcrafted") },
    ];
}

export function buildCoffeeTimelineStages(
    config: PerTemplateConfig,
    t: CoffeeTranslator,
) {
    const cc = config.customCopy ?? {};
    const defaults = [
        {
            time: t("stage1Time"),
            title: t("stage1Title"),
            desc: t("stage1Desc"),
        },
        {
            time: t("stage2Time"),
            title: t("stage2Title"),
            desc: t("stage2Desc"),
        },
        {
            time: t("stage3Time"),
            title: t("stage3Title"),
            desc: t("stage3Desc"),
        },
        {
            time: t("stage4Time"),
            title: t("stage4Title"),
            desc: t("stage4Desc"),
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

export function buildCoffeeCraftDeck(
    config: PerTemplateConfig,
    t: CoffeeTranslator,
) {
    const cc = config.customCopy ?? {};
    const defaults = [
        {
            tag: t("craft1Tag"),
            title: t("craft1Title"),
            desc: t("craft1Desc"),
        },
        {
            tag: t("craft2Tag"),
            title: t("craft2Title"),
            desc: t("craft2Desc"),
        },
        {
            tag: t("craft3Tag"),
            title: t("craft3Title"),
            desc: t("craft3Desc"),
        },
        {
            tag: t("craft4Tag"),
            title: t("craft4Title"),
            desc: t("craft4Desc"),
        },
    ];
    const eyebrows = [
        t("craftEyebrow1"),
        t("craftEyebrow2"),
        t("craftEyebrow3"),
        t("craftEyebrow4"),
    ];
    return (
        cc.highlights && cc.highlights.length > 0 ? cc.highlights : defaults
    ).map((c, idx) => ({
        tag: c.tag || t("craftTagDefault"),
        eyebrow: eyebrows[idx % 4],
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
    t: CoffeeTranslator,
    tCommon: CoffeeTranslator,
) {
    if (approvedReviews.length > 0) {
        return approvedReviews.slice(0, 5).map(r => ({
            id: r.id,
            quote: r.comment || t("reviewCommentFallback"),
            source: (r.customerName || tCommon("verifiedGuest")).toUpperCase(),
        }));
    }
    return [
        {
            id: "sumac-c-1",
            quote: t("rev1Quote"),
            source: t("rev1Source"),
        },
        {
            id: "sumac-c-2",
            quote: t("rev2Quote"),
            source: t("rev2Source"),
        },
        {
            id: "sumac-c-3",
            quote: t("rev3Quote"),
            source: t("rev3Source"),
        },
        {
            id: "sumac-c-4",
            quote: t("rev4Quote"),
            source: t("rev4Source"),
        },
        {
            id: "sumac-c-5",
            quote: t("rev5Quote"),
            source: t("rev5Source"),
        },
    ];
}
