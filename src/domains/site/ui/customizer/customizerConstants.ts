import type {
    MenuLayoutMode,
    SectionVisibility,
    TemplateCustomCopy,
} from "@/domains/site/templates/restaurantTemplates";

export const SECTION_LABELS: Array<{
    key: keyof SectionVisibility;
    labelKey: string;
}> = [
    { key: "hero", labelKey: "sec_hero" },
    { key: "marquee", labelKey: "sec_marquee" },
    { key: "spotlight", labelKey: "sec_spotlight" },
    { key: "menu", labelKey: "sec_menu" },
    { key: "story", labelKey: "sec_story" },
    { key: "whyChoose", labelKey: "sec_whyChoose" },
    { key: "stats", labelKey: "sec_stats" },
    { key: "timeline", labelKey: "sec_timeline" },
    { key: "gallery", labelKey: "sec_gallery" },
    { key: "reviews", labelKey: "sec_reviews" },
    { key: "hours", labelKey: "sec_hours" },
    { key: "contact", labelKey: "sec_contact" },
];

export const MENU_LAYOUT_OPTIONS: Array<{
    id: MenuLayoutMode;
    labelKey: string;
}> = [
    { id: "cards", labelKey: "menuLayout_cards" },
    { id: "editorial", labelKey: "menuLayout_editorial" },
    { id: "grouped", labelKey: "menuLayout_grouped" },
    { id: "showcase", labelKey: "menuLayout_showcase" },
];

export const CUSTOM_COPY_TEXT_FIELDS: Array<
    [keyof TemplateCustomCopy, string, string]
> = [
    ["aboutEyebrow", "copy_aboutEyebrow", "copy_aboutEyebrowPh"],
    ["aboutTitle", "copy_aboutTitle", "copy_aboutTitlePh"],
    ["whyChooseEyebrow", "copy_whyChooseEyebrow", "copy_whyChooseEyebrowPh"],
    ["whyChooseTitle", "copy_whyChooseTitle", "copy_whyChooseTitlePh"],
    ["menuEyebrow", "copy_menuEyebrow", "copy_menuEyebrowPh"],
    ["menuTitle", "copy_menuTitle", "copy_menuTitlePh"],
    ["timelineEyebrow", "copy_timelineEyebrow", "copy_timelineEyebrowPh"],
    ["timelineTitle", "copy_timelineTitle", "copy_timelineTitlePh"],
    ["transitionTop", "copy_transitionTop", "copy_transitionTopPh"],
    ["transitionBottom", "copy_transitionBottom", "copy_transitionBottomPh"],
    ["craftEyebrow", "copy_craftEyebrow", "copy_craftEyebrowPh"],
    ["craftTitle", "copy_craftTitle", "copy_craftTitlePh"],
    ["counterTitle", "copy_counterTitle", "copy_counterTitlePh"],
    ["counterSubtitle", "copy_counterSubtitle", "copy_counterSubtitlePh"],
    ["galleryEyebrow", "copy_galleryEyebrow", "copy_galleryEyebrowPh"],
    ["galleryTitle", "copy_galleryTitle", "copy_galleryTitlePh"],
    ["reviewsEyebrow", "copy_reviewsEyebrow", "copy_reviewsEyebrowPh"],
    ["reviewsTitle", "copy_reviewsTitle", "copy_reviewsTitlePh"],
    ["hoursEyebrow", "copy_hoursEyebrow", "copy_hoursEyebrowPh"],
    ["hoursTitle", "copy_hoursTitle", "copy_hoursTitlePh"],
];
