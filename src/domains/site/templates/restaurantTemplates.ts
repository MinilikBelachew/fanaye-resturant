import type {
    PublicMenuItem,
    SiteTheme,
    TenantProfile,
} from "@/context/services/siteApi";

export type WebsiteTemplateId =
    | "modern-bistro"
    | "dark-steakhouse"
    | "coffee-house"
    | "fast-casual"
    | "family-kitchen";

export interface SectionVisibility {
    hero: boolean;
    spotlight: boolean;
    menu: boolean;
    story: boolean;
    gallery: boolean;
    reviews?: boolean;
    contact: boolean;
    marquee?: boolean;
    whyChoose?: boolean;
    stats?: boolean;
    timeline?: boolean;
    hours?: boolean;
}

export interface TemplateCustomCopy {
    aboutEyebrow?: string;
    aboutTitle?: string;
    whyChooseEyebrow?: string;
    whyChooseTitle?: string;
    whyChooseSubtitle?: string;
    menuEyebrow?: string;
    menuTitle?: string;
    menuSubtitle?: string;
    timelineEyebrow?: string;
    timelineTitle?: string;
    transitionTop?: string;
    transitionBottom?: string;
    craftEyebrow?: string;
    craftTitle?: string;
    counterTitle?: string;
    counterSubtitle?: string;
    galleryEyebrow?: string;
    galleryTitle?: string;
    reviewsEyebrow?: string;
    reviewsTitle?: string;
    hoursEyebrow?: string;
    hoursTitle?: string;
    marqueeItems?: string[];
    stats?: Array<{ num: string; label: string }>;
    highlights?: Array<{ title: string; desc: string; tag?: string }>;
    timelineStages?: Array<{ time: string; title: string; desc: string }>;
}

export type MenuLayoutMode = "cards" | "editorial" | "grouped" | "showcase";

export interface PerTemplateConfig {
    accentColor: string;
    heroImageUrl: string;
    heroHeadline: string;
    heroSubheadline: string;
    badgeText: string;
    ctaLabel: string;
    spotlightTitle: string;
    spotlightNote: string;
    managerName?: string;
    menuLayout?: MenuLayoutMode;
    galleryImages: string[];
    sections: SectionVisibility;
    customCopy?: TemplateCustomCopy;
}

export interface WebsiteTemplateMeta {
    id: WebsiteTemplateId;
    name: string;
    tagline: string;
    vibe: string;
    category: string;
    defaultTheme: Partial<SiteTheme>;
    accentPresets: string[];
    defaultConfig: PerTemplateConfig;
}

export const DEFAULT_SECTIONS: SectionVisibility = {
    hero: true,
    spotlight: true,
    menu: true,
    story: true,
    gallery: true,
    reviews: true,
    contact: true,
    marquee: true,
    whyChoose: true,
    stats: true,
    timeline: true,
    hours: true,
};

const IMG = {
    bistroHero:
        "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?q=80&w=1600&auto=format&fit=crop",
    bistro1:
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop",
    bistro2:
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1000&auto=format&fit=crop",
    bistro3:
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=1000&auto=format&fit=crop",
    steakHero:
        "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1600&auto=format&fit=crop",
    steak1: "https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=1000&auto=format&fit=crop",
    steak2: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=1000&auto=format&fit=crop",
    coffeeHero:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1600&auto=format&fit=crop",
    coffee1:
        "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=1000&auto=format&fit=crop",
    coffee2:
        "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=1000&auto=format&fit=crop",
    grillHero:
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1600&auto=format&fit=crop",
    grill1: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=1000&auto=format&fit=crop",
    grill2: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1000&auto=format&fit=crop",
    familyHero:
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1600&auto=format&fit=crop",
    family1:
        "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?q=80&w=1000&auto=format&fit=crop",
    family2:
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1000&auto=format&fit=crop",
};

export const WEBSITE_TEMPLATES: WebsiteTemplateMeta[] = [
    {
        id: "modern-bistro",
        name: "",
        tagline: "",
        vibe: "",
        category: "",
        accentPresets: ["#f37d2f", "#bc914c", "#0f766e", "#be123c"],
        defaultTheme: {
            primaryColor: "#131d1c",
            accentColor: "#f37d2f",
            backgroundColor: "#131d1c",
            textColor: "#ffffff",
            fontDisplay: "Gilda Display, Georgia, serif",
            fontBody: "Jost, system-ui, sans-serif",
        },
        defaultConfig: {
            accentColor: "#f37d2f",
            heroImageUrl: IMG.bistroHero,
            heroHeadline: "",
            heroSubheadline: "",
            badgeText: "",
            ctaLabel: "",
            spotlightTitle: "",
            spotlightNote: "",
            galleryImages: [IMG.bistro1, IMG.bistro2, IMG.bistro3],
            sections: { ...DEFAULT_SECTIONS },
        },
    },
    {
        id: "dark-steakhouse",
        name: "",
        tagline: "",
        vibe: "",
        category: "",
        accentPresets: ["#C88A4B", "#d97706", "#e11d48", "#10b981"],
        defaultTheme: {
            primaryColor: "#362013",
            accentColor: "#9A6B43",
            backgroundColor: "#EFE7DA",
            textColor: "#362013",
            fontDisplay: "Anton, Impact, sans-serif",
            fontBody: "Montserrat, Inter, system-ui, sans-serif",
        },
        defaultConfig: {
            accentColor: "#9A6B43",
            heroImageUrl: "/images/dining_table_round.jpg",
            heroHeadline: "",
            heroSubheadline: "",
            badgeText: "",
            ctaLabel: "",
            spotlightTitle: "",
            spotlightNote: "",
            managerName: "",
            galleryImages: [
                "/images/dining_table_round.jpg",
                "/images/dining_table_rect.jpg",
                "/images/dining_table_3d.jpg",
            ],
            sections: { ...DEFAULT_SECTIONS },
        },
    },
    {
        id: "coffee-house",
        name: "",
        tagline: "",
        vibe: "",
        category: "",
        accentPresets: ["#D2AA7D", "#822822", "#A67346", "#92400e"],
        defaultTheme: {
            primaryColor: "#110E0C",
            accentColor: "#D2AA7D",
            backgroundColor: "#110E0C",
            textColor: "#F4EDE2",
            fontDisplay: "Fraunces, Georgia, serif",
            fontBody: "Schibsted Grotesk, Inter, system-ui, sans-serif",
        },
        defaultConfig: {
            accentColor: "#D2AA7D",
            heroImageUrl: IMG.coffeeHero,
            heroHeadline: "",
            heroSubheadline: "",
            badgeText: "",
            ctaLabel: "",
            spotlightTitle: "",
            spotlightNote: "",
            galleryImages: [IMG.coffee1, IMG.coffee2, IMG.bistro2],
            sections: { ...DEFAULT_SECTIONS },
        },
    },
    {
        id: "fast-casual",
        name: "",
        tagline: "",
        vibe: "",
        category: "",
        accentPresets: ["#920711", "#FFC226", "#5F070D", "#0E5A3E"],
        defaultTheme: {
            primaryColor: "#920711",
            accentColor: "#920711",
            backgroundColor: "#FEF7E8",
            textColor: "#482820",
            fontDisplay: "Anton, Impact, sans-serif",
            fontBody: "Inter, system-ui, sans-serif",
        },
        defaultConfig: {
            accentColor: "#920711",
            heroImageUrl: IMG.grillHero,
            heroHeadline: "",
            heroSubheadline: "",
            badgeText: "",
            ctaLabel: "",
            spotlightTitle: "",
            spotlightNote: "",
            galleryImages: [IMG.grill1, IMG.grill2, IMG.bistro1],
            sections: { ...DEFAULT_SECTIONS },
        },
    },
    {
        id: "family-kitchen",
        name: "",
        tagline: "",
        vibe: "",
        category: "",
        accentPresets: ["#B27647", "#8F213E", "#2F1908", "#b45309"],
        defaultTheme: {
            primaryColor: "#B27647",
            accentColor: "#B27647",
            backgroundColor: "#FFF6EE",
            textColor: "#3B3B3B",
            fontDisplay: "Koulen, Impact, sans-serif",
            fontBody: "Poppins, system-ui, sans-serif",
        },
        defaultConfig: {
            accentColor: "#B27647",
            heroImageUrl: IMG.familyHero,
            heroHeadline: "",
            heroSubheadline: "",
            badgeText: "",
            ctaLabel: "",
            spotlightTitle: "",
            spotlightNote: "",
            galleryImages: [IMG.family1, IMG.family2, IMG.bistro1],
            sections: { ...DEFAULT_SECTIONS },
        },
    },
];

const LEGACY_TEMPLATE_MAP: Record<string, WebsiteTemplateId> = {
    "foodly-modern": "modern-bistro",
    "harbor-bistro": "modern-bistro",
    "ember-kitchen": "dark-steakhouse",
    "garden-table": "family-kitchen",
    "coffee-house": "coffee-house",
    "urban-plate": "fast-casual",
};

export function normalizeTemplateId(raw?: unknown): WebsiteTemplateId {
    if (typeof raw === "string") {
        if (WEBSITE_TEMPLATES.some(t => t.id === raw)) {
            return raw as WebsiteTemplateId;
        }
        if (raw in LEGACY_TEMPLATE_MAP) {
            return LEGACY_TEMPLATE_MAP[raw];
        }
    }
    return "modern-bistro";
}

export function getTemplate(id?: unknown): WebsiteTemplateMeta {
    const normalized = normalizeTemplateId(id);
    return (
        WEBSITE_TEMPLATES.find(t => t.id === normalized) ?? WEBSITE_TEMPLATES[0]
    );
}

export function resolveTemplateConfig(
    templateId: WebsiteTemplateId,
    draftOrPublished?: Record<string, unknown> | null,
    theme?: Partial<SiteTheme> | null,
): PerTemplateConfig {
    const tpl = getTemplate(templateId);
    const allConfigs = (draftOrPublished?.templateConfigs ?? {}) as Partial<
        Record<string, Partial<PerTemplateConfig>>
    >;
    const saved = allConfigs[templateId] ?? {};

    const legacyHero =
        typeof draftOrPublished?.heroImageUrl === "string" &&
        draftOrPublished.heroImageUrl.trim()
            ? draftOrPublished.heroImageUrl
            : undefined;
    const legacySections = (draftOrPublished?.sections ?? undefined) as
        | Partial<SectionVisibility>
        | undefined;

    return {
        ...tpl.defaultConfig,
        ...saved,
        accentColor:
            saved.accentColor ||
            theme?.accentColor ||
            tpl.defaultConfig.accentColor,
        heroImageUrl:
            saved.heroImageUrl || legacyHero || tpl.defaultConfig.heroImageUrl,
        galleryImages:
            Array.isArray(saved.galleryImages) && saved.galleryImages.length > 0
                ? saved.galleryImages
                : tpl.defaultConfig.galleryImages,
        sections: {
            ...tpl.defaultConfig.sections,
            ...(legacySections ?? {}),
            ...(saved.sections ?? {}),
        },
        customCopy: {
            ...(tpl.defaultConfig.customCopy ?? {}),
            ...(saved.customCopy ?? {}),
        },
    };
}

export function buildSiteDataPayload(params: {
    templateId: WebsiteTemplateId;
    config: PerTemplateConfig;
    existingData?: Record<string, unknown> | null;
}): Record<string, unknown> {
    const prevConfigs = (params.existingData?.templateConfigs ?? {}) as Record<
        string,
        PerTemplateConfig
    >;
    return {
        templateId: params.templateId,
        sections: params.config.sections,
        heroImageUrl: params.config.heroImageUrl,
        templateConfigs: {
            ...prevConfigs,
            [params.templateId]: params.config,
        },
    };
}

export interface SiteTemplateRenderProps {
    templateId: WebsiteTemplateId;
    slug?: string | null;
    tenantName: string;
    config: PerTemplateConfig;
    profile?: TenantProfile | null;
    menuItems: PublicMenuItem[];
    logoUrl?: string | null;
}
