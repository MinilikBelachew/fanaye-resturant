"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { DishImageOrPlaceholder, InlineWebsiteReviewForm } from "../shared";
import {
    FAMILY_BERRY,
    FAMILY_CARAMEL,
    type MenuDishItem,
} from "./familyKitchenData";

interface FamilyTestimonial {
    id: string;
    quote: string;
    name: string;
    role: string;
    img: string;
}

export function FamilyKitchenReviewsAndShowcase({
    slug,
    tenantName,
    config,
    menuItems,
    testimonials,
    onSelectDish,
}: {
    slug?: string | null;
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    menuItems: SiteTemplateRenderProps["menuItems"];
    testimonials: FamilyTestimonial[];
    onSelectDish: (item: MenuDishItem) => void;
}) {
    const t = useTranslations("siteTemplates.familyKitchen");
    const cc = config.customCopy ?? {};
    const dailyListLeft = menuItems.slice(0, 5);
    const dailyListRight = menuItems.slice(5, 10);
    const spotlightTitle = config.spotlightTitle || t("spotlightTitle");

    return (
        <>
            {config.sections.reviews !== false ? (
                <section
                    id="reviews"
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]"
                >
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {testimonials.slice(0, 3).map(rev => (
                                <motion.div
                                    key={rev.id}
                                    whileHover={{ y: -4 }}
                                    className="rounded-[16px] border border-[#F2E4D8] bg-white p-5 space-y-5 flex flex-col justify-between shadow-2xs"
                                >
                                    <div className="aspect-[16/10] overflow-hidden rounded-[12px]">
                                        <img
                                            src={rev.img}
                                            alt={rev.name}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                    <p
                                        className="text-sm font-medium leading-relaxed"
                                        style={{ color: FAMILY_CARAMEL }}
                                    >
                                        &ldquo;{rev.quote}&rdquo;
                                    </p>
                                    <div className="flex items-center gap-3 pt-2 border-t border-[#F2E4D8]">
                                        <div className="size-9 rounded-full bg-[#FFE6C8] flex items-center justify-center text-xs font-bold text-[#B27647]">
                                            {rev.name.slice(0, 1)}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold uppercase text-[#3B3B3B]">
                                                {rev.name}
                                            </p>
                                            <p className="text-[11px] text-[#7A7A7A]">
                                                {rev.role}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {slug ? (
                            <InlineWebsiteReviewForm
                                slug={slug}
                                tenantName={tenantName}
                                accent={FAMILY_BERRY}
                            />
                        ) : null}
                    </div>
                </section>
            ) : null}

            {config.sections.spotlight ? (
                <section className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]">
                    <div className="mx-auto max-w-[1360px] space-y-8">
                        <div className="text-center max-w-2xl mx-auto">
                            <h2
                                className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                style={{ color: FAMILY_CARAMEL }}
                            >
                                {t("treatsHeading")}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            <div className="lg:col-span-6 rounded-[16px] border border-[#F2E4D8] bg-[#FFFBF7] p-7 grid grid-cols-12 gap-4 items-center">
                                <div className="col-span-7 space-y-3">
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#B27647]">
                                        {spotlightTitle}
                                    </p>
                                    <h3
                                        className="lunarossa-display text-3xl sm:text-4xl uppercase leading-[0.95]"
                                        style={{ color: FAMILY_CARAMEL }}
                                    >
                                        {t("craftingMemories")}
                                    </h3>
                                    <a
                                        href="#menu"
                                        className="inline-flex items-center gap-2 rounded-[10px] px-5 py-2.5 text-xs font-semibold uppercase text-white"
                                        style={{
                                            backgroundColor: FAMILY_BERRY,
                                        }}
                                    >
                                        <span>{t("viewItems")}</span>
                                        <span>→</span>
                                    </a>
                                </div>
                                <div className="col-span-5 aspect-square overflow-hidden rounded-[12px]">
                                    <img
                                        src={
                                            config.galleryImages[0] ||
                                            config.heroImageUrl
                                        }
                                        alt={spotlightTitle}
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            </div>

                            <div
                                className="lg:col-span-6 relative overflow-hidden rounded-[16px] p-7 text-white flex flex-col justify-between min-h-[260px]"
                                style={{ backgroundColor: FAMILY_BERRY }}
                            >
                                <span className="pointer-events-none select-none lunarossa-display text-7xl sm:text-8xl uppercase text-[#7A1933] leading-none">
                                    {t("kitchenWatermark")}
                                </span>
                                <div className="relative z-10 grid grid-cols-12 gap-4 items-end">
                                    <div className="col-span-7 space-y-2">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                                            {t("dailySpecialsLabel")}
                                        </p>
                                        <h3 className="lunarossa-display text-3xl sm:text-4xl uppercase leading-[0.95]">
                                            {t("freshlyPreparedYours")}
                                        </h3>
                                    </div>
                                    <div className="col-span-5 aspect-[4/3] overflow-hidden rounded-[12px]">
                                        <img
                                            src={
                                                config.galleryImages[1] ||
                                                config.heroImageUrl
                                            }
                                            alt={t("dailySpecialsAlt")}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            <div
                                className="rounded-[16px] p-7 text-white flex flex-col items-center justify-between text-center gap-6"
                                style={{ backgroundColor: FAMILY_BERRY }}
                            >
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
                                        {t("dailyTableLabel")}
                                    </p>
                                    <h3 className="lunarossa-display text-3xl uppercase mt-1">
                                        {t("freshDelightsAlways")}
                                    </h3>
                                </div>

                                <div className="relative size-44 flex items-center justify-center">
                                    <motion.svg
                                        animate={{ rotate: 360 }}
                                        transition={{
                                            repeat: Infinity,
                                            duration: 18,
                                            ease: "linear",
                                        }}
                                        viewBox="0 0 180 180"
                                        className="absolute inset-0 size-full"
                                    >
                                        <defs>
                                            <path
                                                id="lr-ring-path"
                                                d="M 90, 90 m -70, 0 a 70,70 0 1,1 140,0 a 70,70 0 1,1 -140,0"
                                            />
                                        </defs>
                                        <text
                                            fill="#FFFFFF"
                                            fontSize="11"
                                            fontWeight="600"
                                            letterSpacing="3"
                                        >
                                            <textPath href="#lr-ring-path">
                                                {t("ringPathText")}
                                            </textPath>
                                        </text>
                                    </motion.svg>
                                    <div className="size-24 rounded-full overflow-hidden border-2 border-white/40">
                                        <img
                                            src={config.heroImageUrl}
                                            alt={tenantName}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </div>
                            </div>

                            {[dailyListLeft, dailyListRight].map(
                                (list, colIdx) => (
                                    <div
                                        key={colIdx}
                                        className="rounded-[16px] border border-[#F2E4D8] bg-[#FFFBF7] p-6 space-y-4"
                                    >
                                        <h4
                                            className="lunarossa-display text-2xl uppercase"
                                            style={{ color: FAMILY_CARAMEL }}
                                        >
                                            {t("dailyFavoritesHeading")}
                                        </h4>
                                        <div className="divide-y divide-[#F2E4D8]">
                                            {list.map(item => (
                                                <div
                                                    key={item.id}
                                                    onClick={() =>
                                                        onSelectDish(item)
                                                    }
                                                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:opacity-80"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="size-9 rounded-full overflow-hidden shrink-0 border border-[#F2E4D8]">
                                                            <DishImageOrPlaceholder
                                                                imageUrl={
                                                                    item.imageUrl
                                                                }
                                                                alt={item.name}
                                                                className="h-full w-full object-cover"
                                                                placeholderClassName="bg-[#FFE6C8]/65 text-[#B27647]"
                                                                iconClassName="size-4 opacity-65"
                                                            />
                                                        </div>
                                                        <span className="truncate text-xs font-bold uppercase text-[#3B3B3B]">
                                                            {item.name}
                                                        </span>
                                                    </div>
                                                    <span
                                                        className="text-xs font-bold shrink-0"
                                                        style={{
                                                            color: FAMILY_CARAMEL,
                                                        }}
                                                    >
                                                        {formatEtb(
                                                            Number(item.price),
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ),
                            )}
                        </div>
                    </div>
                </section>
            ) : null}

            {config.sections.gallery ? (
                <section
                    id="gallery"
                    className="relative bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8] overflow-hidden"
                >
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 left-10 h-28 w-5 -rotate-45 opacity-80"
                        style={{ backgroundColor: FAMILY_CARAMEL }}
                    />
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 left-20 h-28 w-5 -rotate-45 opacity-55"
                        style={{ backgroundColor: FAMILY_CARAMEL }}
                    />
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 right-10 h-28 w-5 rotate-45 opacity-80"
                        style={{ backgroundColor: FAMILY_CARAMEL }}
                    />
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 right-20 h-28 w-5 rotate-45 opacity-55"
                        style={{ backgroundColor: FAMILY_CARAMEL }}
                    />

                    <div className="relative z-10 mx-auto max-w-[1360px] space-y-12 text-center">
                        <h2
                            className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px] max-w-xl mx-auto"
                            style={{ color: FAMILY_CARAMEL }}
                        >
                            {cc.galleryTitle || t("galleryTitle")}
                        </h2>

                        <div className="relative max-w-4xl mx-auto pt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                            {[
                                config.galleryImages[0] || config.heroImageUrl,
                                config.heroImageUrl,
                                config.galleryImages[1] || config.heroImageUrl,
                            ].map((src, idx) => (
                                <motion.div
                                    key={`${src}-${idx}`}
                                    whileHover={{ scale: 1.04, rotate: 0 }}
                                    className={`overflow-hidden rounded-[16px] border-4 border-white shadow-xl aspect-[3/4] ${
                                        idx === 0
                                            ? "sm:-rotate-4"
                                            : idx === 2
                                              ? "sm:rotate-4"
                                              : "z-10"
                                    }`}
                                >
                                    <img
                                        src={src}
                                        alt={`${tenantName} collage ${idx + 1}`}
                                        className="h-full w-full object-cover"
                                    />
                                </motion.div>
                            ))}

                            <a
                                href="#menu"
                                className="hidden sm:flex absolute -top-2 left-1/2 -translate-x-1/2 z-20 size-24 rounded-full items-center justify-center text-white shadow-xl"
                                style={{ backgroundColor: FAMILY_CARAMEL }}
                            >
                                <motion.span
                                    animate={{ rotate: 360 }}
                                    transition={{
                                        repeat: Infinity,
                                        duration: 14,
                                        ease: "linear",
                                    }}
                                    className="text-[9px] font-bold uppercase tracking-widest text-center px-2"
                                >
                                    {t("exploreMenuOrb")}
                                </motion.span>
                            </a>
                        </div>
                    </div>
                </section>
            ) : null}
        </>
    );
}
