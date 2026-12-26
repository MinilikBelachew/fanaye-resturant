"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
    Clock,
    Flame,
    Mail,
    MapPin,
    Phone,
    Quote,
    Star,
    UserCheck,
} from "lucide-react";
import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import SiteMenuExplorer from "./SiteMenuExplorer";
import {
    resolveMediaUrl,
    SocialLinks,
    InlineWebsiteReviewForm,
} from "./shared";

export default function DarkSteakhouseSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const t = useTranslations("siteTemplates.darkSteakhouse");
    const tc = useTranslations("siteTemplates.common");
    const accent = config.accentColor || "#9A6B43";
    const heroImg = resolveMediaUrl(config.heroImageUrl);
    const badgeText = config.badgeText || t("badgeText");
    const heroHeadline = config.heroHeadline || t("heroHeadline");
    const heroSubheadline = config.heroSubheadline || t("heroSubheadline");
    const ctaText = config.ctaLabel || t("ctaLabel");
    const spotlightTitle = config.spotlightTitle || t("spotlightTitle");
    const spotlightNote = config.spotlightNote || t("spotlightNote");
    const addressLine = [profile?.address, profile?.city]
        .filter(Boolean)
        .join(", ");
    const mapsHref = addressLine
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine)}`
        : undefined;
    const gallery = (config.galleryImages ?? [])
        .slice(0, 3)
        .map(resolveMediaUrl);

    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const approvedReviews = approvedFeedback?.reviews ?? [];
    const totalApproved = approvedFeedback?.totalCount ?? 0;
    const averageApproved = approvedFeedback?.averageRating ?? 0;

    return (
        <div className="@container min-h-screen bg-[#EFE7DA] text-[#362013] overflow-x-hidden">
            {/* Sticky Cream Top Nav (matching Roast & Aroma screenshot) */}
            <header className="sticky top-0 z-30 border-b border-[#362013]/10 bg-[#EFE7DA]/95 backdrop-blur-md">
                <div className="mx-auto max-w-6xl px-4 @sm:px-6 h-16 flex items-center justify-between gap-3">
                    <span className="truncate text-base @sm:text-xl font-black uppercase tracking-tight text-[#362013]">
                        {tenantName}
                    </span>

                    <nav className="hidden @md:flex items-center gap-7 text-[11px] font-bold uppercase tracking-[0.2em] text-[#362013]/75">
                        {config.sections.menu ? (
                            <a href="#menu" className="hover:text-[#362013]">
                                {tc("menu")}
                            </a>
                        ) : null}
                        {config.sections.story ? (
                            <a href="#story" className="hover:text-[#362013]">
                                {tc("about")}
                            </a>
                        ) : null}
                        {config.sections.gallery ? (
                            <a href="#gallery" className="hover:text-[#362013]">
                                {tc("gallery")}
                            </a>
                        ) : null}
                        {config.sections.contact ? (
                            <a href="#contact" className="hover:text-[#362013]">
                                {tc("contact")}
                            </a>
                        ) : null}
                    </nav>

                    <a
                        href="#menu"
                        className="shrink-0 rounded-full bg-[#362013] px-4 @sm:px-5 py-2 @sm:py-2.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#EFE7DA] transition hover:opacity-90"
                    >
                        {ctaText}
                    </a>
                </div>
            </header>

            {/* Warm Cream Hero (Roast & Aroma style) */}
            {config.sections.hero ? (
                <section className="mx-auto max-w-6xl px-4 @sm:px-6 py-8 @sm:py-20 grid grid-cols-1 @lg:grid-cols-12 gap-8 @sm:gap-10 items-center">
                    <motion.div
                        initial={{ opacity: 0, y: 22 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, ease: "easeOut" }}
                        className="@lg:col-span-6 space-y-5 @sm:space-y-6"
                    >
                        <p
                            className="text-[11px] font-extrabold uppercase tracking-[0.25em]"
                            style={{ color: accent }}
                        >
                            {badgeText}
                        </p>
                        <h1 className="text-4xl @sm:text-6xl @lg:text-[68px] font-black uppercase tracking-tight leading-[0.96] text-[#362013] break-words">
                            {heroHeadline}
                        </h1>
                        <p className="text-sm @sm:text-lg text-[#362013]/80 leading-relaxed max-w-lg">
                            {profile?.tagline || heroSubheadline}
                        </p>
                        <div className="flex flex-col @sm:flex-row flex-wrap items-stretch @sm:items-center gap-3 pt-1">
                            <a
                                href="#menu"
                                className="rounded-full bg-[#362013] px-7 py-3.5 text-center text-xs font-extrabold uppercase tracking-[0.18em] text-[#EFE7DA] transition hover:opacity-90"
                            >
                                {ctaText}
                            </a>
                            {profile?.phone ? (
                                <a
                                    href={`tel:${profile.phone}`}
                                    className="rounded-full border border-[#362013]/30 bg-white/50 px-6 py-3.5 text-center text-xs font-bold uppercase tracking-[0.15em] text-[#362013] hover:bg-white/80"
                                >
                                    {tc("callPrefix", { phone: profile.phone })}
                                </a>
                            ) : null}
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, rotate: -1 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        className="@lg:col-span-6"
                    >
                        <div className="relative overflow-hidden rounded-[24px] @sm:rounded-[28px] border border-[#362013]/15 bg-[#E3D6C3] aspect-[4/3]">
                            <img
                                src={heroImg}
                                alt={tenantName}
                                className="h-full w-full object-cover transition duration-700 hover:scale-105"
                            />
                            {profile?.hours ? (
                                <div className="absolute bottom-3 left-3 right-3 @sm:bottom-4 @sm:left-4 @sm:right-auto rounded-2xl border border-[#362013]/10 bg-[#EFE7DA]/95 backdrop-blur-md px-3.5 @sm:px-4 py-2 @sm:py-2.5 flex items-center gap-2.5">
                                    <Clock
                                        className="size-4 shrink-0"
                                        style={{ color: accent }}
                                    />
                                    <span className="text-xs font-bold text-[#362013] truncate">
                                        {tc("openPrefix", {
                                            hours: profile.hours,
                                        })}
                                    </span>
                                </div>
                            ) : null}
                        </div>
                    </motion.div>
                </section>
            ) : null}

            {/* Animated Espresso Marquee Ticker */}
            <div className="overflow-hidden py-3.5 bg-[#362013] text-[#EFE7DA]">
                <motion.div
                    animate={{ x: ["0%", "-50%"] }}
                    transition={{
                        repeat: Infinity,
                        duration: 22,
                        ease: "linear",
                    }}
                    className="flex w-max items-center gap-8 whitespace-nowrap text-xs font-black uppercase tracking-[0.22em]"
                >
                    {[0, 1, 2, 3].map(i => (
                        <span
                            key={i}
                            className="inline-flex items-center gap-8"
                        >
                            <span>{tenantName}</span>
                            <span style={{ color: accent }}>•</span>
                            <span>{badgeText}</span>
                            <span style={{ color: accent }}>•</span>
                            <span>{profile?.hours || tc("dineInTakeout")}</span>
                            <span style={{ color: accent }}>•</span>
                        </span>
                    ))}
                </motion.div>
            </div>

            {/* Live Restaurant Menu on Warm Ivory */}
            {config.sections.menu ? (
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.55 }}
                    className="bg-[#FAF5EE] text-[#362013]"
                >
                    {config.sections.spotlight ? (
                        <div className="mx-auto max-w-6xl px-4 @sm:px-6 pt-12">
                            <div className="rounded-2xl border border-[#362013]/12 bg-[#EFE7DA]/70 p-5 @sm:p-6 flex flex-col @sm:flex-row @sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <Flame
                                        className="size-5 shrink-0"
                                        style={{ color: accent }}
                                    />
                                    <div>
                                        <h2 className="text-sm font-black uppercase tracking-wider text-[#362013]">
                                            {spotlightTitle}
                                        </h2>
                                        <p className="text-xs text-[#362013]/75">
                                            {spotlightNote}
                                        </p>
                                    </div>
                                </div>
                                {addressLine ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#362013] px-3.5 py-1.5 text-xs font-semibold text-[#EFE7DA] shrink-0">
                                        <MapPin
                                            className="size-3.5"
                                            style={{ color: accent }}
                                        />
                                        {addressLine}
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    ) : null}

                    <SiteMenuExplorer
                        items={menuItems}
                        accentColor={accent}
                        variant="cream"
                        layout={config.menuLayout ?? "cards"}
                        title={t("menuTitleUpper")}
                        subtitle={t("menuSubtitle")}
                    />
                </motion.div>
            ) : null}

            {/* 4. OUR STORY (Arch Photo + 3-Stat Row like Roast & Aroma) & GALLERY */}
            {config.sections.story || config.sections.gallery ? (
                <section
                    id="story"
                    className="bg-[#EFE7DA] text-[#362013] py-14 @sm:py-24 border-t border-[#362013]/10"
                >
                    <div className="mx-auto max-w-6xl px-4 @sm:px-6 space-y-14">
                        {config.sections.story ? (
                            <div className="grid grid-cols-1 @lg:grid-cols-12 gap-8 @lg:gap-12 items-center">
                                <motion.div
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.2 }}
                                    transition={{ duration: 0.55 }}
                                    className="@lg:col-span-5"
                                >
                                    <div className="overflow-hidden rounded-t-[140px] @sm:rounded-t-[200px] rounded-b-3xl border border-[#362013]/12 bg-[#E3D6C3] aspect-[4/5]">
                                        <img
                                            src={gallery[0] || heroImg}
                                            alt={`${tenantName} ${tc("about")}`}
                                            className="h-full w-full object-cover transition duration-700 hover:scale-105"
                                        />
                                    </div>
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true, amount: 0.2 }}
                                    transition={{ duration: 0.55, delay: 0.08 }}
                                    className="@lg:col-span-7 space-y-6"
                                >
                                    <div className="space-y-3">
                                        <p
                                            className="text-[11px] font-extrabold uppercase tracking-[0.25em]"
                                            style={{ color: accent }}
                                        >
                                            {t("ourStoryUpper")}
                                        </p>
                                        <h2 className="text-4xl @sm:text-5xl @lg:text-[54px] font-black uppercase tracking-tight leading-[0.96] text-[#362013]">
                                            {t("moreThanRestaurant")}
                                        </h2>
                                    </div>

                                    <p className="text-sm @sm:text-base text-[#362013]/80 leading-relaxed max-w-xl">
                                        {profile?.story || t("storyFallback")}
                                    </p>

                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            t("tagDineIn"),
                                            t("tagTakeout"),
                                            t("tagGroupTables"),
                                        ].map(tag => (
                                            <span
                                                key={tag}
                                                className="rounded-full border border-[#362013]/20 bg-[#FAF5EE] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#362013]"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-3 gap-4 @sm:gap-6 pt-6 border-t border-[#362013]/15">
                                        <div>
                                            <p className="text-2xl @sm:text-3xl font-black text-[#362013]">
                                                {menuItems.length > 0
                                                    ? `${menuItems.length}+`
                                                    : t("freshWord")}
                                            </p>
                                            <p className="mt-1 text-[10px] @sm:text-[11px] font-bold uppercase tracking-widest text-[#362013]/65">
                                                {t("dishesDrinksLabel")}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-2xl @sm:text-3xl font-black text-[#362013]">
                                                100%
                                            </p>
                                            <p className="mt-1 text-[10px] @sm:text-[11px] font-bold uppercase tracking-widest text-[#362013]/65">
                                                {t("madeFreshDailyLabel")}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-2xl @sm:text-3xl font-black text-[#362013]">
                                                {totalApproved > 0
                                                    ? `${averageApproved.toFixed(1)}★`
                                                    : t("dailyWord")}
                                            </p>
                                            <p className="mt-1 text-[10px] @sm:text-[11px] font-bold uppercase tracking-widest text-[#362013]/65">
                                                {totalApproved > 0
                                                    ? t("guestRatingLabel")
                                                    : t("openServiceLabel")}
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            </div>
                        ) : null}

                        {config.sections.gallery && gallery.length > 0 ? (
                            <div
                                id="gallery"
                                className="grid grid-cols-1 @sm:grid-cols-3 gap-4"
                            >
                                {gallery.map((src, idx) => (
                                    <motion.div
                                        key={`${src}-${idx}`}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.2 }}
                                        transition={{
                                            duration: 0.45,
                                            delay: idx * 0.08,
                                        }}
                                        className="overflow-hidden rounded-3xl border border-[#362013]/12 aspect-[4/3] bg-[#E3D6C3]"
                                    >
                                        <img
                                            src={src}
                                            alt={`${tenantName} ${idx + 1}`}
                                            className="h-full w-full object-cover transition duration-700 hover:scale-105"
                                        />
                                    </motion.div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* Approved Guest Ratings & Reviews + Inline Review Submission */}
            {config.sections.reviews !== false ? (
                <section className="bg-[#FAF5EE] text-[#362013] py-16 @sm:py-24 border-t border-[#362013]/10">
                    <div className="mx-auto max-w-6xl px-4 @sm:px-6 space-y-10">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.5 }}
                            className="flex flex-col @md:flex-row @md:items-end justify-between gap-6"
                        >
                            <div>
                                <p
                                    className="text-[11px] font-extrabold uppercase tracking-[0.25em]"
                                    style={{ color: accent }}
                                >
                                    {t("reviewsEyebrow")}
                                </p>
                                <h2 className="mt-2 text-4xl @sm:text-5xl font-black uppercase tracking-tight leading-[0.98] text-[#362013]">
                                    {t("lovedByGuests")}
                                </h2>
                            </div>

                            {totalApproved > 0 ? (
                                <div className="flex items-center gap-4 rounded-2xl border border-[#362013]/15 bg-[#EFE7DA] px-5 py-3.5">
                                    <span className="text-3xl font-black text-[#362013]">
                                        {averageApproved.toFixed(1)}
                                    </span>
                                    <div>
                                        <div className="flex items-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map(s => (
                                                <Star
                                                    key={s}
                                                    className={`size-4 ${
                                                        s <=
                                                        Math.round(
                                                            averageApproved,
                                                        )
                                                            ? "fill-amber-500 text-amber-500"
                                                            : "text-[#362013]/20"
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                        <p className="mt-0.5 text-[11px] font-semibold text-[#362013]/70">
                                            {t("basedOnReviews", {
                                                count: totalApproved,
                                                word:
                                                    totalApproved === 1
                                                        ? t(
                                                              "reviewWordSingular",
                                                          )
                                                        : t("reviewWordPlural"),
                                            })}
                                        </p>
                                    </div>
                                </div>
                            ) : null}
                        </motion.div>

                        {totalApproved > 0 ? (
                            <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-3 gap-4 @sm:gap-5">
                                {approvedReviews.slice(0, 6).map((rev, idx) => (
                                    <motion.div
                                        key={rev.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.15 }}
                                        transition={{
                                            duration: 0.45,
                                            delay: idx * 0.07,
                                        }}
                                        className="rounded-3xl border border-[#362013]/12 bg-[#EFE7DA]/80 p-5 @sm:p-6 flex flex-col justify-between gap-5"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-0.5">
                                                    {[1, 2, 3, 4, 5].map(s => (
                                                        <Star
                                                            key={s}
                                                            className={`size-3.5 ${
                                                                s <= rev.rating
                                                                    ? "fill-amber-500 text-amber-500"
                                                                    : "text-stone-300"
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                                <Quote
                                                    className="size-4 opacity-40"
                                                    style={{ color: accent }}
                                                />
                                            </div>
                                            {rev.comment ? (
                                                <p className="text-sm text-[#362013]/85 leading-relaxed">
                                                    “{rev.comment}”
                                                </p>
                                            ) : null}
                                        </div>

                                        <div className="pt-3 border-t border-[#362013]/10 flex items-center justify-between text-xs">
                                            <span className="font-bold text-[#362013]">
                                                {rev.customerName ||
                                                    tc("verifiedGuest")}
                                            </span>
                                            <span className="text-[#362013]/55">
                                                {new Date(
                                                    rev.createdAt,
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        ) : null}

                        <InlineWebsiteReviewForm
                            slug={slug}
                            tenantName={tenantName}
                            accent={accent}
                        />
                    </div>
                </section>
            ) : null}

            {/* 5. VISIT & DIRECT CONTACT (Warm Cream, NO Contact Form) */}
            {config.sections.contact ? (
                <section
                    id="contact"
                    className="bg-[#EFE7DA] text-[#362013] py-16 @sm:py-24 border-t border-[#362013]/10"
                >
                    <div className="mx-auto max-w-6xl px-4 @sm:px-6 grid grid-cols-1 @lg:grid-cols-12 gap-10 items-start">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.5 }}
                            className="@lg:col-span-5 space-y-5"
                        >
                            <p
                                className="text-[11px] font-extrabold uppercase tracking-[0.25em]"
                                style={{ color: accent }}
                            >
                                {t("visitContactEyebrow")}
                            </p>
                            <h2 className="text-4xl @sm:text-5xl font-black uppercase tracking-tight leading-[0.96] text-[#362013]">
                                {t("comeDine")}
                            </h2>
                            <p className="text-sm text-[#362013]/75 leading-relaxed">
                                {profile?.tagline || t("contactDescFallback")}
                            </p>

                            <div className="space-y-3 pt-1">
                                {addressLine ? (
                                    <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#362013]/12 bg-[#FAF5EE] p-4">
                                        <div className="flex items-start gap-3">
                                            <MapPin
                                                className="size-4 shrink-0 mt-0.5"
                                                style={{ color: accent }}
                                            />
                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#362013]/55">
                                                    {tc("addressLabel")}
                                                </p>
                                                <p className="text-sm font-bold text-[#362013]">
                                                    {addressLine}
                                                </p>
                                            </div>
                                        </div>
                                        {mapsHref ? (
                                            <a
                                                href={mapsHref}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="shrink-0 rounded-full bg-[#362013] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#EFE7DA]"
                                            >
                                                {tc("directions")}
                                            </a>
                                        ) : null}
                                    </div>
                                ) : null}

                                {profile?.hours ? (
                                    <div className="flex items-start gap-3 rounded-2xl border border-[#362013]/12 bg-[#FAF5EE] p-4">
                                        <Clock
                                            className="size-4 shrink-0 mt-0.5"
                                            style={{ color: accent }}
                                        />
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-[#362013]/55">
                                                {tc("hoursLabel")}
                                            </p>
                                            <p className="text-sm font-bold text-[#362013]">
                                                {profile.hours}
                                            </p>
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            <SocialLinks profile={profile} />
                        </motion.div>

                        <div className="@lg:col-span-7 grid grid-cols-1 @sm:grid-cols-3 gap-4">
                            {[
                                {
                                    key: "phone",
                                    label: tc("phoneLabel"),
                                    hint: tc("tapToCall"),
                                    value: profile?.phone || tc("notSetYet"),
                                    href: profile?.phone
                                        ? `tel:${profile.phone}`
                                        : undefined,
                                    Icon: Phone,
                                },
                                {
                                    key: "email",
                                    label: tc("emailLabel"),
                                    hint: tc("directEmail"),
                                    value: profile?.email || tc("notSetYet"),
                                    href: profile?.email
                                        ? `mailto:${profile.email}`
                                        : undefined,
                                    Icon: Mail,
                                },
                                {
                                    key: "manager",
                                    label: tc("branchManager"),
                                    hint: tc("onDuty"),
                                    value:
                                        config.managerName ||
                                        tc("floorManager"),
                                    href: undefined,
                                    Icon: UserCheck,
                                },
                            ].map((card, idx) => {
                                const CardIcon = card.Icon;
                                const cardBody = (
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.2 }}
                                        transition={{
                                            duration: 0.45,
                                            delay: idx * 0.08,
                                        }}
                                        whileHover={{ y: -4 }}
                                        className="h-full rounded-3xl border border-[#362013]/12 bg-[#362013] text-[#EFE7DA] p-5 @sm:p-6 flex flex-col justify-between gap-6 transition"
                                    >
                                        <div
                                            className="inline-flex size-11 items-center justify-center rounded-2xl"
                                            style={{
                                                backgroundColor: `${accent}26`,
                                                color: "#EFE7DA",
                                            }}
                                        >
                                            <CardIcon className="size-5" />
                                        </div>
                                        <div>
                                            <p
                                                className="text-[10px] font-bold uppercase tracking-[0.2em]"
                                                style={{ color: accent }}
                                            >
                                                {card.label}
                                            </p>
                                            <p className="mt-1.5 text-sm font-bold text-[#EFE7DA] break-all">
                                                {card.value}
                                            </p>
                                            <p className="mt-1 text-[11px] text-[#EFE7DA]/60">
                                                {card.hint}
                                            </p>
                                        </div>
                                    </motion.div>
                                );
                                return card.href ? (
                                    <a key={card.key} href={card.href}>
                                        {cardBody}
                                    </a>
                                ) : (
                                    <div key={card.key}>{cardBody}</div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mx-auto max-w-6xl px-4 @sm:px-6 mt-14 pt-6 border-t border-[#362013]/15 flex flex-col @sm:flex-row items-center justify-between gap-2 text-xs text-[#362013]/60">
                        <span>
                            © {new Date().getFullYear()} {tenantName}
                        </span>
                        <span>{tc("poweredByRestorch")}</span>
                    </div>
                </section>
            ) : null}
        </div>
    );
}
