import type { SectionTypography } from "@/domains/site/puck/siteTypography";

export type WithTypography = SectionTypography;

export type SiteSectionProps = {
    Header: {
        showPhone: boolean;
        linksLabel: string;
        navAlign: string;
        ctaLabel: string;
        ctaHref: string;
        size: string;
        sticky: boolean;
    } & WithTypography;
    Hero: {
        headline: string;
        subheadline: string;
        ctaLabel: string;
        ctaHref: string;
        secondaryCtaLabel: string;
        secondaryCtaHref: string;
        imageUrl: string;
        layout: string;
        size: string;
        overlay: string;
    } & WithTypography;
    Menu: {
        title: string;
        subtitle: string;
        categoryFilter: string;
        layout: string;
        showImages: boolean;
        imageSize: string;
        columns: string;
        size: string;
    } & WithTypography;
    About: {
        title: string;
        body: string;
        imageUrl: string;
        layout: string;
        stats: string;
        size: string;
    } & WithTypography;
    Gallery: {
        title: string;
        imageUrls: string;
        columns: string;
        size: string;
    } & WithTypography;
    Arrangement: {
        title: string;
        imageUrls: string;
        warmTitle: string;
        warmBody: string;
        warmCtaLabel: string;
        warmCtaHref: string;
        darkTitle: string;
        darkBody: string;
        darkCtaLabel: string;
        darkCtaHref: string;
        size: string;
    } & WithTypography;
    Carousel: {
        title: string;
        imageUrls: string;
        captions: string;
        variant: string;
        height: string;
        interval: string;
        showArrows: boolean;
        showDots: boolean;
        size: string;
    } & WithTypography;
    Features: {
        title: string;
        subtitle: string;
        items: string;
        columns: string;
        layout: string;
        size: string;
    } & WithTypography;
    Testimonials: {
        title: string;
        items: string;
        size: string;
    } & WithTypography;
    CtaBanner: {
        title: string;
        body: string;
        ctaLabel: string;
        ctaHref: string;
        size: string;
    } & WithTypography;
    Hours: {
        title: string;
        rows: string;
        size: string;
    } & WithTypography;
    Contact: {
        title: string;
        showHours: boolean;
        showMapLink: boolean;
        size: string;
    } & WithTypography;
    Footer: {
        note: string;
        links: string;
        columns: string;
        layout: string;
        size: string;
        showSocial: boolean;
        instagram: string;
        facebook: string;
        tiktok: string;
    } & WithTypography;
};
