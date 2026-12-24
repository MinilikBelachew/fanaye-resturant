"use client";

import { ShoppingBag } from "lucide-react";
import type { Config } from "@puckeditor/core";
import { ImageUploadField } from "@/domains/site/puck/ImageUploadField";
import {
    TYPOGRAPHY_DEFAULTS,
    bodyStyle,
    titleStyle,
    typographyFields,
} from "@/domains/site/puck/siteTypography";
import { getSiteRender } from "./puckRenderContext";
import {
    SIZE_OPTIONS,
    headerPadding,
    heroMinHeight,
    parseLinks,
    parseNavLabels,
    resolveImage,
    sectionPadding,
} from "./puckStyleHelpers";
import type { SiteSectionProps } from "./puckTypes";

export const layoutBlocks: Pick<
    Config<SiteSectionProps>["components"],
    "Header" | "Hero" | "Footer"
> = {
    Header: {
        label: "Header",
        fields: {
            ...typographyFields(),
            showPhone: {
                type: "radio",
                options: [
                    { label: "Show phone", value: true },
                    { label: "Hide phone", value: false },
                ],
            },
            linksLabel: {
                type: "text",
                label: "Nav links (comma separated)",
            },
            navAlign: {
                type: "select",
                label: "Nav position",
                options: [
                    {
                        label: "Split (logo left, links right)",
                        value: "split",
                    },
                    {
                        label: "Logo · center links · CTA",
                        value: "brandCenter",
                    },
                    { label: "Left", value: "left" },
                    { label: "Center", value: "center" },
                    { label: "Right", value: "right" },
                ],
            },
            ctaLabel: {
                type: "text",
                label: "Header CTA (e.g. Book a table)",
            },
            ctaHref: {
                type: "text",
                label: "Header CTA link",
            },
            size: {
                type: "select",
                label: "Header size",
                options: SIZE_OPTIONS,
            },
            sticky: {
                type: "radio",
                options: [
                    { label: "Sticky", value: true },
                    { label: "Normal", value: false },
                ],
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            titleSize: "md",
            showPhone: true,
            linksLabel: "Menu,About,Contact",
            navAlign: "split",
            ctaLabel: "",
            ctaHref: "#contact",
            size: "md",
            sticky: true,
        },
        render: props => {
            const {
                showPhone,
                linksLabel,
                navAlign,
                ctaLabel,
                ctaHref,
                size,
                sticky,
            } = props;
            const ctx = getSiteRender();
            const links = parseNavLabels(linksLabel);
            const align = navAlign || "split";
            const logo = (
                <div className="flex items-center gap-3">
                    {ctx.theme.logoUrl ? (
                        <img
                            src={resolveImage(ctx.theme.logoUrl)}
                            alt={ctx.tenantName}
                            className="h-10 w-10 rounded-full border border-black/10 object-cover"
                        />
                    ) : (
                        <div
                            className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-normal text-white"
                            style={{ background: ctx.theme.primaryColor }}
                        >
                            {ctx.tenantName.slice(0, 1)}
                        </div>
                    )}
                    <span
                        className="font-normal tracking-tight"
                        style={titleStyle(props)}
                    >
                        {ctx.tenantName}
                    </span>
                </div>
            );
            const navLinks = (
                <nav
                    className="flex flex-wrap items-center justify-center gap-6 text-[11px] font-normal uppercase tracking-[0.2em]"
                    style={bodyStyle(props)}
                >
                    {links.map(link => (
                        <a
                            key={link.label}
                            href={link.href}
                            className="opacity-70 transition-opacity hover:opacity-100"
                        >
                            {link.label}
                        </a>
                    ))}
                </nav>
            );
            const headerCta = ctaLabel ? (
                <a
                    href={ctaHref || "#contact"}
                    className="inline-flex rounded-full border px-4 py-2 text-[11px] font-normal uppercase tracking-[0.18em] transition-colors hover:opacity-85"
                    style={{
                        borderColor: ctx.theme.primaryColor,
                        color: ctx.theme.textColor,
                        background: "transparent",
                    }}
                >
                    {ctaLabel}
                </a>
            ) : showPhone && ctx.phone ? (
                <a
                    href={`tel:${ctx.phone}`}
                    className="rounded-full px-3 py-1.5 text-xs font-normal uppercase tracking-[0.14em] text-white"
                    style={{ background: ctx.theme.primaryColor }}
                >
                    {ctx.phone}
                </a>
            ) : (
                <span className="w-24" />
            );

            return (
                <header
                    className={`${headerPadding(size)} ${
                        sticky ? "sticky top-0 z-20 backdrop-blur-md" : ""
                    }`}
                    style={{
                        background: `${ctx.theme.backgroundColor}f2`,
                        borderBottom: "1px solid rgba(0,0,0,.05)",
                    }}
                >
                    {align === "foodly" ? (
                        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
                            <div className="flex shrink-0 items-center gap-2.5">
                                {ctx.theme.logoUrl ? (
                                    <img
                                        src={resolveImage(ctx.theme.logoUrl)}
                                        alt=""
                                        className="size-9 rounded-full object-cover"
                                    />
                                ) : (
                                    <div
                                        className="flex size-9 items-center justify-center rounded-xl font-black text-sm text-white shadow-xs"
                                        style={{
                                            background:
                                                ctx.theme.primaryColor ||
                                                "#FDB913",
                                        }}
                                    >
                                        🍴
                                    </div>
                                )}
                                <span className="flex items-center gap-1 text-base font-extrabold tracking-tight text-slate-900">
                                    {ctx.tenantName}
                                </span>
                            </div>
                            <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 lg:flex">
                                <a
                                    href="#home"
                                    className="transition-colors hover:text-slate-900"
                                >
                                    Home
                                </a>
                                <a
                                    href="#menu"
                                    className="border-b-2 pb-0.5 font-bold text-slate-900"
                                    style={{
                                        borderColor:
                                            ctx.theme.primaryColor || "#FDB913",
                                    }}
                                >
                                    Menu
                                </a>
                                <a
                                    href="#about"
                                    className="transition-colors hover:text-slate-900"
                                >
                                    About
                                </a>
                                <a
                                    href="#hours"
                                    className="transition-colors hover:text-slate-900"
                                >
                                    Hours
                                </a>
                                <a
                                    href="#contact"
                                    className="transition-colors hover:text-slate-900"
                                >
                                    Contact
                                </a>
                            </nav>
                            <div className="flex shrink-0 items-center gap-3">
                                <div className="relative flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-700 hover:bg-slate-100">
                                    <ShoppingBag className="size-4" />
                                    <span
                                        className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full text-[9px] font-bold text-slate-900"
                                        style={{
                                            background:
                                                ctx.theme.primaryColor ||
                                                "#FDB913",
                                        }}
                                    >
                                        2
                                    </span>
                                </div>
                                <a
                                    href="#menu"
                                    className="rounded-full px-4 py-1.5 text-xs font-bold text-slate-900 shadow-xs transition-opacity hover:opacity-90"
                                    style={{
                                        background:
                                            ctx.theme.primaryColor || "#FDB913",
                                    }}
                                >
                                    Order Now
                                </a>
                            </div>
                        </div>
                    ) : align === "brandCenter" ? (
                        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4">
                            <div className="justify-self-start">{logo}</div>
                            <div className="hidden justify-self-center md:block">
                                {navLinks}
                            </div>
                            <div className="justify-self-end">{headerCta}</div>
                            <div className="col-span-3 md:hidden">
                                {navLinks}
                            </div>
                        </div>
                    ) : align === "split" ? (
                        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                            <div className="shrink-0">{logo}</div>
                            <div className="flex shrink-0 items-center gap-3">
                                <div className="hidden items-center gap-6 lg:flex">
                                    {navLinks}
                                </div>
                                {ctaLabel ? headerCta : null}
                                {!ctaLabel && showPhone && ctx.phone ? (
                                    <a
                                        href={`tel:${ctx.phone}`}
                                        className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs"
                                        style={{
                                            background: ctx.theme.primaryColor,
                                        }}
                                    >
                                        {ctx.phone}
                                    </a>
                                ) : null}
                            </div>
                        </div>
                    ) : (
                        <div
                            className={`mx-auto flex max-w-6xl flex-col gap-3 ${
                                align === "center"
                                    ? "items-center text-center"
                                    : align === "right"
                                      ? "items-end text-right"
                                      : "items-start"
                            }`}
                        >
                            {logo}
                            {navLinks}
                            {ctaLabel ? headerCta : null}
                        </div>
                    )}
                </header>
            );
        },
    },
    Hero: {
        label: "Hero",
        fields: {
            ...typographyFields(),
            layout: {
                type: "select",
                label: "Arrangement",
                options: [
                    {
                        label: "Full-bleed image + overlay text",
                        value: "overlay",
                    },
                    {
                        label: "Framed photo + centered title",
                        value: "framed",
                    },
                    { label: "Image left, text right", value: "imageLeft" },
                    {
                        label: "Text left, image right",
                        value: "imageRight",
                    },
                    { label: "Image top, text below", value: "imageTop" },
                    { label: "Text only (no image)", value: "textOnly" },
                ],
            },
            headline: { type: "text" },
            subheadline: { type: "textarea" },
            ctaLabel: { type: "text", label: "Primary CTA" },
            ctaHref: { type: "text", label: "Primary CTA link" },
            secondaryCtaLabel: { type: "text", label: "Secondary CTA" },
            secondaryCtaHref: { type: "text", label: "Secondary CTA link" },
            imageUrl: {
                type: "custom",
                label: "Hero image",
                render: ({ value, onChange }) => (
                    <ImageUploadField
                        value={String(value || "")}
                        onChange={onChange}
                        label="Hero image"
                    />
                ),
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
            overlay: {
                type: "select",
                label: "Overlay (full-bleed only)",
                options: [
                    { label: "Soft", value: "soft" },
                    { label: "Medium", value: "medium" },
                    { label: "Strong", value: "strong" },
                ],
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            titleSize: "2xl",
            bodySize: "lg",
            layout: "overlay",
            headline: "Welcome",
            subheadline: "Fresh plates and warm hospitality.",
            ctaLabel: "View menu",
            ctaHref: "#menu",
            secondaryCtaLabel: "Reserve",
            secondaryCtaHref: "#contact",
            imageUrl: "",
            size: "md",
            overlay: "medium",
        },
        render: props => {
            const ctx = getSiteRender();
            const layout = props.layout || "overlay";
            const bg = resolveImage(props.imageUrl);
            const opacity =
                props.overlay === "soft"
                    ? 0.2
                    : props.overlay === "strong"
                      ? 0.65
                      : 0.4;

            const softFull = ctx.theme.borderRadius === "full";
            const ctas = (
                <div className="mt-6 flex flex-wrap gap-3">
                    {props.ctaLabel ? (
                        <a
                            href={props.ctaHref || "#menu"}
                            className={
                                softFull
                                    ? "inline-flex rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90"
                                    : "inline-flex rounded-full px-6 py-2.5 text-xs font-normal uppercase tracking-[0.18em] text-white transition-opacity hover:opacity-90"
                            }
                            style={{
                                background: softFull
                                    ? ctx.theme.accentColor || "#171717"
                                    : ctx.theme.primaryColor,
                            }}
                        >
                            {props.ctaLabel}
                        </a>
                    ) : null}
                    {props.secondaryCtaLabel ? (
                        <a
                            href={props.secondaryCtaHref || "#contact"}
                            className={
                                softFull
                                    ? "inline-flex rounded-full border border-neutral-900/15 bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] transition-opacity hover:opacity-90"
                                    : "inline-flex rounded-full border border-current/25 px-6 py-2.5 text-xs font-normal uppercase tracking-[0.18em] transition-opacity hover:opacity-90"
                            }
                        >
                            {props.secondaryCtaLabel}
                        </a>
                    ) : null}
                </div>
            );

            const copy = (
                <div className="max-w-xl">
                    <h1
                        className="font-normal tracking-tight"
                        style={titleStyle(props)}
                    >
                        {props.headline}
                    </h1>
                    <p className="mt-3 opacity-85" style={bodyStyle(props)}>
                        {props.subheadline}
                    </p>
                    {ctas}
                </div>
            );

            if (layout === "overlay") {
                return (
                    <section
                        className={`relative flex items-end overflow-hidden ${heroMinHeight(props.size)} ${sectionPadding(props.size)}`}
                        style={{
                            background: bg
                                ? `linear-gradient(180deg, rgba(0,0,0,${opacity * 0.5}), rgba(0,0,0,${opacity})), url(${bg}) center/cover`
                                : `linear-gradient(135deg, ${ctx.theme.primaryColor}, ${ctx.theme.accentColor})`,
                            color: "#fff",
                        }}
                    >
                        <div className="relative z-10 mx-auto w-full max-w-6xl">
                            {copy}
                        </div>
                    </section>
                );
            }

            if (layout === "framed") {
                return (
                    <section
                        className="px-4 pb-6 pt-2 sm:px-6 lg:px-8"
                        style={{ background: ctx.theme.backgroundColor }}
                    >
                        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl border border-black/10 sm:rounded-3xl">
                            <div className="relative aspect-[16/10] w-full sm:aspect-[21/9]">
                                {bg ? (
                                    <img
                                        src={bg}
                                        alt=""
                                        className="absolute inset-0 size-full object-cover"
                                    />
                                ) : (
                                    <div
                                        className="absolute inset-0"
                                        style={{
                                            background: `linear-gradient(135deg, ${ctx.theme.primaryColor}, ${ctx.theme.accentColor})`,
                                        }}
                                    />
                                )}
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background: `linear-gradient(180deg, rgba(15,23,42,0.2) 0%, rgba(15,23,42,${0.4 + opacity * 0.35}) 100%)`,
                                    }}
                                />
                                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
                                    <span className="mb-3 text-[10px] font-normal uppercase tracking-[0.25em] opacity-80 sm:text-[11px]">
                                        Cuisine &amp; Hospitality
                                    </span>
                                    <h1
                                        className="max-w-4xl text-3xl font-normal leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl"
                                        style={{
                                            ...titleStyle(props),
                                            color: "#fff",
                                            fontFamily:
                                                "var(--site-font-display)",
                                            fontWeight: 400,
                                        }}
                                    >
                                        {props.headline}
                                    </h1>
                                    {props.subheadline ? (
                                        <p
                                            className="mt-4 max-w-xl text-sm font-normal opacity-90 sm:text-base"
                                            style={{
                                                ...bodyStyle(props),
                                                color: "#fff",
                                                fontWeight: 400,
                                            }}
                                        >
                                            {props.subheadline}
                                        </p>
                                    ) : null}
                                    {(props.ctaLabel ||
                                        props.secondaryCtaLabel) && (
                                        <div className="mt-7 flex flex-wrap justify-center gap-3">
                                            {props.ctaLabel ? (
                                                <a
                                                    href={
                                                        props.ctaHref || "#menu"
                                                    }
                                                    className="inline-flex rounded-full px-6 py-2.5 text-xs font-normal uppercase tracking-[0.18em] text-white transition-opacity hover:opacity-90"
                                                    style={{
                                                        background:
                                                            ctx.theme
                                                                .primaryColor,
                                                    }}
                                                >
                                                    {props.ctaLabel}
                                                </a>
                                            ) : null}
                                            {props.secondaryCtaLabel ? (
                                                <a
                                                    href={
                                                        props.secondaryCtaHref ||
                                                        "#contact"
                                                    }
                                                    className="inline-flex rounded-full border border-white/70 px-6 py-2.5 text-xs font-normal uppercase tracking-[0.18em] text-white transition-opacity hover:opacity-90"
                                                >
                                                    {props.secondaryCtaLabel}
                                                </a>
                                            ) : null}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                );
            }

            if (layout === "textOnly") {
                return (
                    <section
                        className={`${sectionPadding(props.size)} ${heroMinHeight("sm")}`}
                        style={{
                            background: `linear-gradient(135deg, ${ctx.theme.primaryColor}14, transparent)`,
                        }}
                    >
                        <div className="mx-auto flex max-w-6xl items-center">
                            {copy}
                        </div>
                    </section>
                );
            }

            if (layout === "imageTop") {
                return (
                    <section className={sectionPadding(props.size)}>
                        <div className="mx-auto max-w-6xl space-y-6">
                            {bg ? (
                                <img
                                    src={bg}
                                    alt=""
                                    className="aspect-[21/9] w-full rounded-3xl object-cover"
                                />
                            ) : null}
                            {copy}
                        </div>
                    </section>
                );
            }

            const imageFirst = layout === "imageLeft";
            const radius =
                ctx.theme.borderRadius === "none"
                    ? "rounded-none"
                    : ctx.theme.borderRadius === "full"
                      ? "rounded-[2.5rem] sm:rounded-[3rem]"
                      : "rounded-3xl";
            return (
                <section
                    className={`relative overflow-hidden ${sectionPadding(props.size)}`}
                    style={{
                        background: `radial-gradient(ellipse 70% 80% at 85% 40%, ${ctx.theme.primaryColor}22 0%, transparent 55%), ${ctx.theme.backgroundColor}`,
                    }}
                >
                    <div
                        className={`relative mx-auto grid max-w-6xl items-center gap-6 lg:gap-10 ${
                            ctx.viewport === "mobile" ||
                            ctx.viewport === "tablet"
                                ? "grid-cols-1"
                                : "grid-cols-1 lg:grid-cols-2"
                        }`}
                    >
                        <div className={imageFirst ? "order-2" : "order-1"}>
                            {copy}
                        </div>
                        <div
                            className={`relative ${imageFirst ? "order-1" : "order-2"}`}
                        >
                            {bg ? (
                                <div
                                    className={`relative overflow-hidden ${radius} shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)]`}
                                >
                                    <img
                                        src={bg}
                                        alt=""
                                        className="aspect-[4/5] w-full object-cover sm:aspect-[5/4]"
                                    />
                                    <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-4 sm:left-4 sm:right-4 flex items-center justify-between gap-2 rounded-xl sm:rounded-2xl border border-white/70 bg-white/95 px-3 py-2 sm:px-4 sm:py-3 shadow-sm backdrop-blur-sm">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-neutral-900">
                                                {ctx.tenantName}
                                            </p>
                                            <p className="truncate text-[11px] text-neutral-500">
                                                {ctx.tagline ||
                                                    "House favorite"}
                                            </p>
                                        </div>
                                        <span
                                            className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-white"
                                            style={{
                                                background:
                                                    ctx.theme.primaryColor,
                                            }}
                                        >
                                            Featured
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    className={`flex aspect-[5/4] items-center justify-center text-sm text-white ${radius}`}
                                    style={{
                                        background: ctx.theme.primaryColor,
                                    }}
                                >
                                    Upload a hero image
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            );
        },
    },
    Footer: {
        label: "Footer",
        fields: {
            ...typographyFields(),
            layout: {
                type: "select",
                label: "Footer layout",
                options: [
                    { label: "Brand + links", value: "brandLinks" },
                    { label: "Centered", value: "centered" },
                    { label: "Multi-column dense", value: "dense" },
                ],
            },
            note: { type: "text", label: "Copyright / note" },
            links: {
                type: "textarea",
                label: "Footer links (one per line: Label|url)",
            },
            columns: {
                type: "select",
                label: "Link columns",
                options: [
                    { label: "1", value: "1" },
                    { label: "2", value: "2" },
                    { label: "3", value: "3" },
                    { label: "4", value: "4" },
                ],
            },
            showSocial: {
                type: "radio",
                options: [
                    { label: "Show social", value: true },
                    { label: "Hide social", value: false },
                ],
            },
            instagram: { type: "text", label: "Instagram URL" },
            facebook: { type: "text", label: "Facebook URL" },
            tiktok: { type: "text", label: "TikTok URL" },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            layout: "brandLinks",
            note: "Powered by Restaurant OS",
            links: "Menu|#menu\nAbout|#about\nHours|#hours\nContact|#contact\nReservations|tel:",
            columns: "2",
            showSocial: true,
            instagram: "",
            facebook: "",
            tiktok: "",
            size: "md",
        },
        render: ({
            layout,
            note,
            links,
            columns,
            showSocial,
            instagram,
            facebook,
            tiktok,
            size,
        }) => {
            const ctx = getSiteRender();
            const parsed = parseLinks(links).map(link => ({
                ...link,
                href:
                    link.href === "tel:" && ctx.phone
                        ? `tel:${ctx.phone}`
                        : link.href,
            }));
            const grid =
                columns === "4"
                    ? "sm:grid-cols-2 lg:grid-cols-4"
                    : columns === "3"
                      ? "sm:grid-cols-3"
                      : columns === "1"
                        ? "grid-cols-1"
                        : "sm:grid-cols-2";
            const social = [
                {
                    label: "Instagram",
                    href: instagram || ctx.instagram || "",
                },
                { label: "Facebook", href: facebook || ctx.facebook || "" },
                { label: "TikTok", href: tiktok || ctx.tiktok || "" },
                { label: "Telegram", href: ctx.telegram || "" },
            ].filter((s): s is { label: string; href: string } =>
                Boolean(s.href),
            );

            if (layout === "centered") {
                return (
                    <footer
                        id="footer"
                        className={`border-t border-black/10 ${sectionPadding(size)} text-center text-sm`}
                    >
                        <p
                            className="text-lg font-normal"
                            style={{
                                fontFamily: "var(--site-font-display)",
                            }}
                        >
                            {ctx.tenantName}
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-4">
                            {parsed.map(link => (
                                <a
                                    key={`${link.label}-${link.href}`}
                                    href={link.href}
                                    className="opacity-75 hover:opacity-100"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                        {showSocial && social.length > 0 ? (
                            <div className="mt-4 flex flex-wrap justify-center gap-3">
                                {social.map(item => (
                                    <a
                                        key={item.label}
                                        href={item.href}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="rounded-full border border-black/10 px-3 py-1.5 text-[12px] font-normal hover:opacity-80"
                                    >
                                        {item.label}
                                    </a>
                                ))}
                            </div>
                        ) : null}
                        <p className="mt-6 opacity-60">{note}</p>
                    </footer>
                );
            }

            return (
                <footer
                    id="footer"
                    className={`border-t border-black/10 ${sectionPadding(size)} text-sm`}
                >
                    <div
                        className={`mx-auto grid max-w-6xl gap-8 ${
                            layout === "dense"
                                ? "md:grid-cols-[1fr_2fr]"
                                : "md:grid-cols-[1.2fr_1fr]"
                        }`}
                    >
                        <div>
                            <p
                                className="text-lg font-normal"
                                style={{
                                    fontFamily: "var(--site-font-display)",
                                }}
                            >
                                {ctx.tenantName}
                            </p>
                            <p className="mt-2 opacity-70">{note}</p>
                            {showSocial && social.length > 0 ? (
                                <div className="mt-4 flex flex-wrap gap-3">
                                    {social.map(item => (
                                        <a
                                            key={item.label}
                                            href={item.href}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="rounded-full border border-black/10 px-3 py-1.5 text-[12px] font-normal hover:opacity-80"
                                        >
                                            {item.label}
                                        </a>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                        <div className={`grid gap-2 ${grid}`}>
                            {parsed.map(link => (
                                <a
                                    key={`${link.label}-${link.href}`}
                                    href={link.href}
                                    className="opacity-75 hover:opacity-100"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    </div>
                </footer>
            );
        },
    },
};
