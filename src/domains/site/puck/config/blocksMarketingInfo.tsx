"use client";

import { useTranslations } from "next-intl";
import type { Config } from "@puckeditor/core";
import {
    TYPOGRAPHY_DEFAULTS,
    typographyFields,
} from "@/domains/site/puck/siteTypography";
import { DISH_IMAGES } from "@/lib/media";
import { getSiteRender } from "./puckRenderContext";
import {
    SIZE_OPTIONS,
    cleanQuote,
    isLightColor,
    parsePipeRows,
    pickCtaSurface,
    sectionPadding,
    softPanelBorder,
} from "./puckStyleHelpers";
import type { SiteSectionProps } from "./puckTypes";

function ContactBlockView({
    title,
    showHours,
    showMapLink,
    size,
}: {
    title: string;
    showHours: boolean;
    showMapLink: boolean;
    size: string;
}) {
    const tc = useTranslations("siteTemplates.common");
    const tp = useTranslations("siteTemplates.puck");
    const ctx = getSiteRender();
    const mapQuery = encodeURIComponent(
        [ctx.address, ctx.city].filter(Boolean).join(", "),
    );
    return (
        <section id="contact" className={sectionPadding(size)}>
            <div className="mx-auto max-w-3xl">
                <h2
                    className="text-3xl font-normal tracking-tight"
                    style={{
                        fontFamily: "var(--site-font-display)",
                    }}
                >
                    {title}
                </h2>
                <dl className="mt-6 space-y-3 text-sm">
                    {ctx.address ? (
                        <div>
                            <dt className="opacity-55">{tc("addressLabel")}</dt>
                            <dd className="font-normal">
                                {ctx.address}
                                {ctx.city ? `, ${ctx.city}` : ""}
                            </dd>
                        </div>
                    ) : null}
                    {ctx.phone ? (
                        <div>
                            <dt className="opacity-55">{tc("phoneLabel")}</dt>
                            <dd className="font-normal">{ctx.phone}</dd>
                        </div>
                    ) : null}
                    {ctx.email ? (
                        <div>
                            <dt className="opacity-55">{tc("emailLabel")}</dt>
                            <dd className="font-normal">{ctx.email}</dd>
                        </div>
                    ) : null}
                    {showHours && ctx.hours ? (
                        <div>
                            <dt className="opacity-55">{tc("hours")}</dt>
                            <dd className="font-normal">{ctx.hours}</dd>
                        </div>
                    ) : null}
                </dl>
                {showMapLink && mapQuery ? (
                    <a
                        href={`https://maps.google.com/?q=${mapQuery}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-6 inline-flex rounded-full px-5 py-2 text-xs font-normal uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-90"
                        style={{
                            background: ctx.theme.primaryColor,
                        }}
                    >
                        {tp("openInMaps")}
                    </a>
                ) : null}
            </div>
        </section>
    );
}

export const marketingAndInfoBlocks: Pick<
    Config<SiteSectionProps>["components"],
    "Features" | "Testimonials" | "CtaBanner" | "Hours" | "Contact"
> = {
    Features: {
        label: "Features",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            subtitle: { type: "text" },
            items: {
                type: "textarea",
                label: "Features (one per line: Title|Description)",
            },
            layout: {
                type: "select",
                label: "Layout",
                options: [
                    { label: "Cards grid", value: "cards" },
                    {
                        label: "Pill bar (standalone strip)",
                        value: "pillBar",
                    },
                ],
            },
            columns: {
                type: "select",
                options: [
                    { label: "2", value: "2" },
                    { label: "3", value: "3" },
                    { label: "4", value: "4" },
                ],
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "Why guests return",
            subtitle: "Hospitality, flavor, and pace.",
            items: "Fresh daily|Ingredients sourced every morning\nFast service|From table to kitchen in minutes\nVerified pay|Secure transfer payment proof",
            layout: "cards",
            columns: "3",
            size: "md",
        },
        render: props => {
            const {
                title,
                subtitle,
                items,
                columns,
                layout = "cards",
                size,
            } = props;
            const sectionId =
                "id" in props && typeof props.id === "string"
                    ? props.id
                    : undefined;
            const ctx = getSiteRender();
            const rows = parsePipeRows(items, 2);
            const border = softPanelBorder(ctx.theme);
            const cols =
                columns === "2"
                    ? "sm:grid-cols-2"
                    : columns === "4"
                      ? "sm:grid-cols-2 lg:grid-cols-4"
                      : "sm:grid-cols-3";
            const pastel = [
                "rgba(220, 252, 231, 0.85)",
                "rgba(254, 243, 199, 0.9)",
                "rgba(255, 237, 213, 0.95)",
                "rgba(252, 231, 243, 0.9)",
                "rgba(237, 233, 254, 0.9)",
            ];
            const rounded =
                ctx.theme.borderRadius === "none"
                    ? "rounded-xl"
                    : ctx.theme.borderRadius === "full"
                      ? "rounded-[2rem]"
                      : "rounded-2xl";
            const isPerkStrip = columns === "4" && !title?.trim();

            if (layout === "pillBar") {
                const thumbs = Object.values(DISH_IMAGES);
                return (
                    <section id={sectionId} className={sectionPadding(size)}>
                        <div className="mx-auto max-w-6xl">
                            <div
                                className="flex flex-col gap-4 rounded-full px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-6"
                                style={{
                                    background: `linear-gradient(90deg, #171717 0%, ${ctx.theme.primaryColor} 100%)`,
                                }}
                            >
                                {rows.slice(0, 4).map(([heading, desc], i) => (
                                    <div
                                        key={`${heading}-${desc}`}
                                        className="flex min-w-0 flex-1 items-center gap-3 text-white"
                                    >
                                        <img
                                            src={thumbs[i % thumbs.length]}
                                            alt=""
                                            className="size-11 shrink-0 rounded-full object-cover ring-2 ring-white/30"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium">
                                                {heading}
                                            </p>
                                            <p className="truncate text-[11px] opacity-75">
                                                {desc}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                );
            }

            return (
                <section id={sectionId} className={sectionPadding(size)}>
                    <div className="mx-auto max-w-6xl">
                        {title?.trim() ? (
                            <h2
                                className="text-3xl font-normal tracking-tight"
                                style={{
                                    fontFamily: "var(--site-font-display)",
                                }}
                            >
                                {title}
                            </h2>
                        ) : null}
                        {subtitle ? (
                            <p className="mt-2 text-sm opacity-70">
                                {subtitle}
                            </p>
                        ) : null}
                        <div
                            className={`grid gap-4 ${cols} ${title?.trim() ? "mt-8" : ""}`}
                        >
                            {rows.map(([heading, desc], index) => (
                                <div
                                    key={`${heading}-${desc}`}
                                    className={`${rounded} p-5 ${isPerkStrip ? "border border-black/5 bg-white shadow-sm" : ""}`}
                                    style={
                                        isPerkStrip
                                            ? undefined
                                            : {
                                                  border: `1px solid ${border}`,
                                                  background: isLightColor(
                                                      ctx.theme.backgroundColor,
                                                  )
                                                      ? pastel[
                                                            index %
                                                                pastel.length
                                                        ]
                                                      : "rgba(255,255,255,0.06)",
                                              }
                                    }
                                >
                                    {!isPerkStrip ? (
                                        <div
                                            className="mb-3 flex size-10 items-center justify-center rounded-full text-sm font-medium text-white"
                                            style={{
                                                background:
                                                    ctx.theme.primaryColor,
                                            }}
                                        >
                                            {heading.slice(0, 1)}
                                        </div>
                                    ) : (
                                        <div
                                            className="mb-3 h-1.5 w-10 rounded-full"
                                            style={{
                                                background:
                                                    ctx.theme.primaryColor,
                                            }}
                                        />
                                    )}
                                    <h3 className="font-medium">{heading}</h3>
                                    <p className="mt-2 text-sm opacity-70">
                                        {desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            );
        },
    },
    Testimonials: {
        label: "Testimonials",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            items: {
                type: "textarea",
                label: "Quotes (one per line: Quote|Name)",
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "Guest love",
            items: "Best tibs in Bole.|Hiwot\nPerfect for family dinners.|Dawit\nService feels personal every time.|Sara",
            size: "md",
        },
        render: ({ title, items, size }) => {
            const ctx = getSiteRender();
            const rows = parsePipeRows(items, 2);
            const border = softPanelBorder(ctx.theme);
            return (
                <section className={sectionPadding(size)}>
                    <div className="mx-auto max-w-6xl">
                        <h2
                            className="text-3xl font-normal tracking-tight"
                            style={{
                                fontFamily: "var(--site-font-display)",
                            }}
                        >
                            {title}
                        </h2>
                        <div className="mt-8 grid gap-4 md:grid-cols-3">
                            {rows.map(([quote, name]) => (
                                <blockquote
                                    key={`${quote}-${name}`}
                                    className="rounded-2xl p-5"
                                    style={{
                                        border: `1px solid ${border}`,
                                        background: isLightColor(
                                            ctx.theme.backgroundColor,
                                        )
                                            ? "rgba(15,23,42,0.03)"
                                            : "rgba(255,255,255,0.06)",
                                    }}
                                >
                                    <p className="text-sm font-normal italic leading-relaxed opacity-85">
                                        “{cleanQuote(quote)}”
                                    </p>
                                    <footer className="mt-4 text-xs font-normal uppercase tracking-[0.16em] opacity-55">
                                        {name}
                                    </footer>
                                </blockquote>
                            ))}
                        </div>
                    </div>
                </section>
            );
        },
    },
    CtaBanner: {
        label: "CTA Banner",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            body: { type: "textarea" },
            ctaLabel: { type: "text" },
            ctaHref: { type: "text" },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "Ready tonight?",
            body: "Walk in or call ahead — we keep tables moving.",
            ctaLabel: "Call us",
            ctaHref: "tel:",
            size: "md",
        },
        render: ({ title, body, ctaLabel, ctaHref, size }) => {
            const ctx = getSiteRender();
            const href =
                ctaHref === "tel:" && ctx.phone
                    ? `tel:${ctx.phone}`
                    : ctaHref || "#contact";
            const surface = pickCtaSurface(ctx.theme);
            return (
                <section className={sectionPadding(size)}>
                    <div
                        className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl border border-black/10 px-8 py-10 md:flex-row md:items-center"
                        style={{
                            background: surface.bg,
                            color: surface.text,
                        }}
                    >
                        <div>
                            <h2
                                className="text-3xl font-normal tracking-tight"
                                style={{
                                    fontFamily: "var(--site-font-display)",
                                    color: surface.text,
                                }}
                            >
                                {title}
                            </h2>
                            <p
                                className="mt-2 max-w-xl text-sm font-normal opacity-90"
                                style={{ color: surface.text }}
                            >
                                {body}
                            </p>
                        </div>
                        {ctaLabel ? (
                            <a
                                href={href}
                                className="inline-flex rounded-full px-6 py-2.5 text-xs font-normal uppercase tracking-[0.18em] transition-opacity hover:opacity-90"
                                style={{
                                    background: surface.buttonBg,
                                    color: surface.buttonText,
                                }}
                            >
                                {ctaLabel}
                            </a>
                        ) : null}
                    </div>
                </section>
            );
        },
    },
    Hours: {
        label: "Hours",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            rows: {
                type: "textarea",
                label: "Hours (one per line: Day|Time)",
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "Opening hours",
            rows: "Mon–Thu|10:00 – 22:00\nFri–Sat|10:00 – 00:00\nSun|11:00 – 21:00",
            size: "md",
        },
        render: ({ title, rows, size }) => {
            const parsed = parsePipeRows(rows, 2);
            return (
                <section id="hours" className={sectionPadding(size)}>
                    <div className="mx-auto max-w-3xl">
                        <h2
                            className="text-3xl font-normal tracking-tight"
                            style={{
                                fontFamily: "var(--site-font-display)",
                            }}
                        >
                            {title}
                        </h2>
                        <dl className="mt-6 divide-y divide-black/10">
                            {parsed.map(([day, time]) => (
                                <div
                                    key={`${day}-${time}`}
                                    className="flex items-center justify-between gap-4 py-3 text-sm"
                                >
                                    <dt className="font-normal">{day}</dt>
                                    <dd className="opacity-70">{time}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>
            );
        },
    },
    Contact: {
        label: "Contact",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            showHours: {
                type: "radio",
                options: [
                    { label: "Show hours", value: true },
                    { label: "Hide hours", value: false },
                ],
            },
            showMapLink: {
                type: "radio",
                options: [
                    { label: "Show map link", value: true },
                    { label: "Hide map link", value: false },
                ],
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "Visit us",
            showHours: true,
            showMapLink: true,
            size: "md",
        },
        render: ({ title, showHours, showMapLink, size }) => (
            <ContactBlockView
                title={title}
                showHours={showHours}
                showMapLink={showMapLink}
                size={size}
            />
        ),
    },
};
