import type {
    PerTemplateConfig,
    SiteTemplateRenderProps,
} from "../restaurantTemplates";

export const FAMILY_CARAMEL = "#B27647";
export const FAMILY_BERRY = "#8F213E";

export type FamilyTranslator = (
    key: string,
    values?: Record<string, string | number>,
) => string;

export function buildFamilyServicesList(
    config: PerTemplateConfig,
    t: FamilyTranslator,
) {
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
        { title: t("srv1"), img: config.heroImageUrl },
        {
            title: t("srv2"),
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            title: t("srv3"),
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            title: t("srv4"),
            img: config.galleryImages[2] || config.heroImageUrl,
        },
        { title: t("srv5"), img: config.heroImageUrl },
        {
            title: t("srv6"),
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
    t: FamilyTranslator,
    tc: FamilyTranslator,
) {
    if (liveReviews.length > 0) {
        return liveReviews.map((r, i) => ({
            id: r.id,
            quote: r.comment || t("reviewFallback"),
            name: r.customerName || tc("verifiedGuest"),
            role: t("familyGuestRole"),
            img:
                config.galleryImages[
                    i % Math.max(1, config.galleryImages.length)
                ] || config.heroImageUrl,
        }));
    }
    return [
        {
            id: "lr-1",
            quote: t("rev1Quote"),
            name: t("rev1Name"),
            role: t("rev1Role"),
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            id: "lr-2",
            quote: t("rev2Quote"),
            name: t("rev2Name"),
            role: t("rev2Role"),
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            id: "lr-3",
            quote: t("rev3Quote"),
            name: t("rev3Name"),
            role: t("rev3Role"),
            img: config.galleryImages[2] || config.heroImageUrl,
        },
    ];
}

export function buildFamilyAboutStats(
    config: PerTemplateConfig,
    t: FamilyTranslator,
) {
    const cc = config.customCopy ?? {};
    if (cc.stats && cc.stats.length > 0) {
        return cc.stats.slice(0, 3);
    }
    return [
        {
            num: "10K+",
            label: t("stat1Label"),
            sub: t("stat1Sub"),
        },
        {
            num: "99%",
            label: t("stat2Label"),
            sub: t("stat2Sub"),
        },
        {
            num: "500+",
            label: t("stat3Label"),
            sub: t("stat3Sub"),
        },
    ];
}

export function buildFamilyProcessSteps(
    config: PerTemplateConfig,
    t: FamilyTranslator,
) {
    return [
        {
            num: "01",
            eyebrow: t("step1Eyebrow"),
            title: t("step1Title"),
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            num: "02",
            eyebrow: t("step2Eyebrow"),
            title: t("step2Title"),
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            num: "03",
            eyebrow: t("step3Eyebrow"),
            title: t("step3Title"),
            img: config.galleryImages[2] || config.heroImageUrl,
        },
        {
            num: "04",
            eyebrow: t("step4Eyebrow"),
            title: t("step4Title"),
            img: config.heroImageUrl,
        },
    ];
}

export type MenuDishItem = SiteTemplateRenderProps["menuItems"][number];
