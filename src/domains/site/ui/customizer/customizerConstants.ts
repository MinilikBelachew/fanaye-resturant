import type {
    MenuLayoutMode,
    SectionVisibility,
    TemplateCustomCopy,
} from "@/domains/site/templates/restaurantTemplates";

export const SECTION_LABELS: Array<{
    key: keyof SectionVisibility;
    label: string;
}> = [
    { key: "hero", label: "Hero Banner" },
    { key: "marquee", label: "Marquee Ticker Strip" },
    { key: "spotlight", label: "Featured / Counter Highlight" },
    { key: "menu", label: "Live Restaurant Menu" },
    { key: "story", label: "Story / About Section" },
    { key: "whyChoose", label: "Why Choose / Craft Cards" },
    { key: "stats", label: "Stats & Numbers Banner" },
    { key: "timeline", label: "Day Timeline & Transition" },
    { key: "gallery", label: "Photo Gallery / The Room" },
    { key: "reviews", label: "Approved Guest Ratings" },
    { key: "hours", label: "Opening Hours Block" },
    { key: "contact", label: "Contact & Footer" },
];

export const MENU_LAYOUT_OPTIONS: Array<{
    id: MenuLayoutMode;
    label: string;
}> = [
    { id: "cards", label: "Photo Cards" },
    { id: "editorial", label: "2-Column List" },
    { id: "grouped", label: "By Category" },
    { id: "showcase", label: "Showcase" },
];

export const CUSTOM_COPY_TEXT_FIELDS: Array<
    [keyof TemplateCustomCopy, string, string]
> = [
    ["aboutEyebrow", "About Eyebrow", "e.g. About / (01) THE ROASTERY"],
    ["aboutTitle", "About Heading", "e.g. Every Celebration Remarkable"],
    ["whyChooseEyebrow", "Why Choose / Craft Eyebrow", "e.g. Why Choose Us?"],
    [
        "whyChooseTitle",
        "Why Choose / Craft Heading",
        "e.g. More Than Dining...",
    ],
    ["menuEyebrow", "Menu Eyebrow", "e.g. Explore Menu Option"],
    ["menuTitle", "Menu Heading", "e.g. Signature Kitchen Menus"],
    ["timelineEyebrow", "Timeline Eyebrow", "e.g. (03) A DAY AT..."],
    [
        "timelineTitle",
        "Timeline Heading",
        "e.g. From the oven to the last espresso.",
    ],
    ["transitionTop", "Transition Line 1", "e.g. Roast first."],
    ["transitionBottom", "Transition Line 2", "e.g. Sweet later."],
    ["craftEyebrow", "Craft Deck Eyebrow", "e.g. (04) FROM THE OVEN & BAR"],
    ["craftTitle", "Craft Deck Heading", "e.g. Four ways we craft."],
    ["counterTitle", "Counter Feature Heading", "e.g. The espresso bar."],
    [
        "counterSubtitle",
        "Counter Feature Subtitle",
        "e.g. Ten counter seats facing the bar...",
    ],
    ["galleryEyebrow", "Gallery Eyebrow", "e.g. (05) THE ROOM"],
    ["galleryTitle", "Gallery Heading", "e.g. One oven. Warm mornings."],
    ["reviewsEyebrow", "Reviews Eyebrow", "e.g. Testimonial / GUEST NOTES"],
    ["reviewsTitle", "Reviews Heading", "e.g. What Our Guests Are Saying"],
    ["hoursEyebrow", "Hours Eyebrow", "e.g. Service Hours / (06) TODAY"],
    ["hoursTitle", "Hours Heading", "e.g. Pull up a chair by the bar."],
];
