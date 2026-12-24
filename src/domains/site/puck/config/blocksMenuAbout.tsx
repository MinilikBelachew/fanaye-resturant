"use client";

import type { Config } from "@puckeditor/core";
import {
    GalleryUploadField,
    ImageUploadField,
} from "@/domains/site/puck/ImageUploadField";
import { SiteCarousel } from "@/domains/site/puck/SiteCarousel";
import {
    TYPOGRAPHY_DEFAULTS,
    titleStyle,
    typographyFields,
} from "@/domains/site/puck/siteTypography";
import { DISH_IMAGES } from "@/lib/media";
import { getSiteRender } from "./puckRenderContext";
import {
    SIZE_OPTIONS,
    parseLines,
    parsePipeRows,
    resolveImage,
    sectionPadding,
} from "./puckStyleHelpers";
import type { SiteSectionProps } from "./puckTypes";

export const aboutAndMediaBlocks: Pick<
    Config<SiteSectionProps>["components"],
    "About" | "Gallery" | "Arrangement" | "Carousel"
> = {
    About: {
        label: "About",
        fields: {
            ...typographyFields(),
            layout: {
                type: "select",
                label: "About arrangement",
                options: [
                    { label: "Text only", value: "text" },
                    { label: "Image left + text", value: "imageLeft" },
                    { label: "Text left + image", value: "imageRight" },
                    { label: "Text + stats row", value: "stats" },
                ],
            },
            title: { type: "text" },
            body: { type: "textarea" },
            imageUrl: {
                type: "custom",
                render: ({ value, onChange }) => (
                    <ImageUploadField
                        value={String(value || "")}
                        onChange={onChange}
                        label="About image"
                    />
                ),
            },
            stats: {
                type: "textarea",
                label: "Stats (one per line: Label|Value)",
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            layout: "imageRight",
            title: "Our story",
            body: "A place for gathering.",
            imageUrl: "",
            stats: "Years|12\nDishes|80+\nGuests daily|300",
            size: "md",
        },
        render: ({ layout, title, body, imageUrl, stats, size }) => {
            const img = resolveImage(imageUrl);
            const rows = parsePipeRows(stats, 2);
            const copy = (
                <div>
                    <h2
                        className="text-3xl font-normal tracking-tight"
                        style={{ fontFamily: "var(--site-font-display)" }}
                    >
                        {title}
                    </h2>
                    <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed opacity-80">
                        {body}
                    </p>
                    {layout === "stats" && rows.length > 0 ? (
                        <div className="mt-8 grid grid-cols-3 gap-4">
                            {rows.map(([label, value]) => (
                                <div key={`${label}-${value}`}>
                                    <p className="text-2xl font-normal">
                                        {value}
                                    </p>
                                    <p className="text-xs font-normal uppercase tracking-[0.16em] opacity-55">
                                        {label}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>
            );

            if (layout === "text" || layout === "stats" || !img) {
                return (
                    <section id="about" className={sectionPadding(size)}>
                        <div className="mx-auto max-w-3xl">{copy}</div>
                    </section>
                );
            }

            const imageFirst = layout === "imageLeft";
            return (
                <section id="about" className={sectionPadding(size)}>
                    <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2">
                        <div className={imageFirst ? "order-2" : "order-1"}>
                            {copy}
                        </div>
                        <div className={imageFirst ? "order-1" : "order-2"}>
                            <img
                                src={img}
                                alt=""
                                className="aspect-[4/5] w-full rounded-2xl border border-black/10 object-cover"
                            />
                        </div>
                    </div>
                </section>
            );
        },
    },
    Gallery: {
        label: "Gallery",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            imageUrls: {
                type: "custom",
                render: ({ value, onChange }) => (
                    <GalleryUploadField
                        value={String(value || "")}
                        onChange={onChange}
                    />
                ),
            },
            columns: {
                type: "select",
                label: "Columns",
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
            title: "Gallery",
            imageUrls: "",
            columns: "3",
            size: "md",
        },
        render: ({ title, imageUrls, columns, size }) => {
            const urls = parseLines(imageUrls).map(resolveImage);
            const cols =
                columns === "2"
                    ? "sm:grid-cols-2"
                    : columns === "4"
                      ? "sm:grid-cols-2 lg:grid-cols-4"
                      : "sm:grid-cols-3";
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
                        <div className={`mt-6 grid gap-3 ${cols}`}>
                            {urls.map(url => (
                                <img
                                    key={url}
                                    src={url}
                                    alt=""
                                    className="aspect-[4/3] w-full rounded-2xl border border-black/10 object-cover"
                                />
                            ))}
                        </div>
                    </div>
                </section>
            );
        },
    },
    Arrangement: {
        label: "Arrangement (pebble cards)",
        fields: {
            ...typographyFields(),
            title: { type: "text", label: "Optional title" },
            imageUrls: {
                type: "custom",
                label: "Images (use 3–4)",
                render: ({ value, onChange }) => (
                    <GalleryUploadField
                        value={String(value || "")}
                        onChange={onChange}
                    />
                ),
            },
            warmTitle: { type: "text", label: "Warm card title" },
            warmBody: { type: "textarea", label: "Warm card body" },
            warmCtaLabel: { type: "text", label: "Warm CTA" },
            warmCtaHref: { type: "text", label: "Warm CTA link" },
            darkTitle: { type: "text", label: "Dark card title" },
            darkBody: { type: "textarea", label: "Dark card body" },
            darkCtaLabel: { type: "text", label: "Dark CTA" },
            darkCtaHref: { type: "text", label: "Dark CTA link" },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "",
            imageUrls: "",
            warmTitle: "Taste the season",
            warmBody: "Bright plates and soft lighting for unhurried meals.",
            warmCtaLabel: "See menu",
            warmCtaHref: "#menu",
            darkTitle: "Reserve tonight",
            darkBody: "Ask for a patio table or a quiet corner inside.",
            darkCtaLabel: "Contact",
            darkCtaHref: "#contact",
            size: "md",
        },
        render: ({
            title,
            imageUrls,
            warmTitle,
            warmBody,
            warmCtaLabel,
            warmCtaHref,
            darkTitle,
            darkBody,
            darkCtaLabel,
            darkCtaHref,
            size,
        }) => {
            const ctx = getSiteRender();
            const urls = parseLines(imageUrls)
                .map(resolveImage)
                .filter(Boolean);
            const fallbacks = Object.values(DISH_IMAGES);
            const [a, b, c, d] = [
                urls[0] || fallbacks[0],
                urls[1] || fallbacks[1],
                urls[2] || fallbacks[2],
                urls[3] || fallbacks[3],
            ];
            const pebble = "rounded-[2rem] sm:rounded-[2.5rem]";
            return (
                <section className={sectionPadding(size)}>
                    <div className="mx-auto max-w-6xl">
                        {title?.trim() ? (
                            <h2
                                className="mb-8 text-3xl font-semibold tracking-tight"
                                style={{
                                    fontFamily: "var(--site-font-display)",
                                }}
                            >
                                {title}
                            </h2>
                        ) : null}
                        <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-2 lg:gap-5">
                            <div
                                className={`relative min-h-[280px] overflow-hidden lg:col-span-5 lg:row-span-2 ${pebble}`}
                            >
                                <img
                                    src={a}
                                    alt=""
                                    className="absolute inset-0 size-full object-cover"
                                />
                            </div>
                            <div
                                className={`relative min-h-[160px] overflow-hidden lg:col-span-3 ${pebble}`}
                            >
                                <img
                                    src={b}
                                    alt=""
                                    className="absolute inset-0 size-full object-cover"
                                />
                            </div>
                            <div
                                className={`flex flex-col justify-between p-6 lg:col-span-4 ${pebble}`}
                                style={{
                                    background: `${ctx.theme.primaryColor}22`,
                                }}
                            >
                                <div>
                                    <h3
                                        className="text-xl font-semibold tracking-tight"
                                        style={{
                                            fontFamily:
                                                "var(--site-font-display)",
                                        }}
                                    >
                                        {warmTitle}
                                    </h3>
                                    <p className="mt-2 text-sm opacity-70">
                                        {warmBody}
                                    </p>
                                </div>
                                {warmCtaLabel ? (
                                    <a
                                        href={warmCtaHref || "#menu"}
                                        className="mt-5 inline-flex w-fit rounded-full bg-neutral-900 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white"
                                    >
                                        {warmCtaLabel}
                                    </a>
                                ) : null}
                            </div>
                            <div
                                className={`flex flex-col justify-between p-6 text-white lg:col-span-4 ${pebble}`}
                                style={{
                                    background: `linear-gradient(135deg, #171717 0%, ${ctx.theme.primaryColor} 140%)`,
                                }}
                            >
                                <div>
                                    <h3
                                        className="text-xl font-semibold tracking-tight"
                                        style={{
                                            fontFamily:
                                                "var(--site-font-display)",
                                        }}
                                    >
                                        {darkTitle}
                                    </h3>
                                    <p className="mt-2 text-sm opacity-80">
                                        {darkBody}
                                    </p>
                                </div>
                                {darkCtaLabel ? (
                                    <a
                                        href={darkCtaHref || "#contact"}
                                        className="mt-5 inline-flex w-fit rounded-full px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white"
                                        style={{
                                            background: ctx.theme.primaryColor,
                                        }}
                                    >
                                        {darkCtaLabel}
                                    </a>
                                ) : null}
                            </div>
                            <div
                                className={`relative min-h-[160px] overflow-hidden lg:col-span-3 ${pebble}`}
                            >
                                <img
                                    src={c}
                                    alt=""
                                    className="absolute inset-0 size-full object-cover"
                                />
                                {d ? (
                                    <img
                                        src={d}
                                        alt=""
                                        className="absolute bottom-3 right-3 size-16 rounded-2xl border-2 border-white object-cover shadow-md sm:size-20"
                                    />
                                ) : null}
                            </div>
                        </div>
                    </div>
                </section>
            );
        },
    },
    Carousel: {
        label: "Carousel",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            variant: {
                type: "select",
                label: "Carousel UI",
                options: [
                    { label: "Fade crossfade", value: "fade" },
                    { label: "Horizontal slide", value: "slide" },
                    { label: "Peek cards (scroll)", value: "cards" },
                    { label: "Filmstrip + thumbs", value: "filmstrip" },
                    { label: "Caption overlay card", value: "captions" },
                    { label: "Coverflow 3-up", value: "coverflow" },
                ],
            },
            imageUrls: {
                type: "custom",
                render: ({ value, onChange }) => (
                    <GalleryUploadField
                        value={String(value || "")}
                        onChange={onChange}
                    />
                ),
            },
            captions: {
                type: "textarea",
                label: "Captions (one per line, same order as images)",
            },
            height: {
                type: "select",
                label: "Height",
                options: [
                    { label: "Short", value: "sm" },
                    { label: "Medium", value: "md" },
                    { label: "Tall", value: "lg" },
                ],
            },
            interval: {
                type: "select",
                label: "Autoplay speed",
                options: [
                    { label: "Off (manual)", value: "0" },
                    { label: "3s", value: "3000" },
                    { label: "4.5s", value: "4500" },
                    { label: "6s", value: "6000" },
                ],
            },
            showArrows: {
                type: "radio",
                options: [
                    { label: "Show arrows", value: true },
                    { label: "Hide arrows", value: false },
                ],
            },
            showDots: {
                type: "radio",
                options: [
                    { label: "Show dots", value: true },
                    { label: "Hide dots", value: false },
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
            title: "Moments",
            variant: "slide",
            imageUrls: "",
            captions: "",
            height: "md",
            interval: "4500",
            showArrows: true,
            showDots: true,
            size: "md",
        },
        render: props => {
            const {
                title,
                imageUrls,
                captions,
                variant,
                height,
                interval,
                showArrows,
                showDots,
                size,
            } = props;
            const ctx = getSiteRender();
            const urls = parseLines(imageUrls).map(resolveImage);
            const captionList = parseLines(captions);
            const heightClass =
                height === "sm"
                    ? "h-[280px]"
                    : height === "lg"
                      ? "h-[560px]"
                      : "h-[420px]";
            const intervalMs =
                interval === "0" ? 999999999 : Number(interval) || 4500;
            return (
                <section className={sectionPadding(size)}>
                    <div className="mx-auto max-w-6xl">
                        {title ? (
                            <h2
                                className="mb-6 font-normal tracking-tight"
                                style={titleStyle(props)}
                            >
                                {title}
                            </h2>
                        ) : null}
                        <SiteCarousel
                            images={urls}
                            captions={captionList}
                            variant={
                                (variant as
                                    | "fade"
                                    | "slide"
                                    | "cards"
                                    | "filmstrip"
                                    | "captions"
                                    | "coverflow") || "slide"
                            }
                            heightClass={heightClass}
                            intervalMs={intervalMs}
                            showArrows={showArrows !== false}
                            showDots={showDots !== false}
                            accentColor={ctx.theme.primaryColor}
                        />
                    </div>
                </section>
            );
        },
    },
};
