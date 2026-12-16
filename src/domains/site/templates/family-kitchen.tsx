"use client";

import { useMemo, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Star, Utensils } from "lucide-react";
import { useGetPublicApprovedFeedbackQuery } from "@/context/services/feedbackApi";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";
import SiteMenuExplorer from "./SiteMenuExplorer";
import {
    resolveMediaUrl,
    DishImageOrPlaceholder,
    SocialLinks,
    InlineWebsiteReviewForm,
} from "./shared";

export default function FamilyKitchenSite({
    slug,
    tenantName,
    config,
    profile,
    menuItems,
}: SiteTemplateRenderProps) {
    const caramel = "#B27647";
    const berry = "#8F213E";
    const _cream = "#FFF6EE";
    const _espresso = "#2F1908";
    const cc = config.customCopy ?? {};
    const lrHeroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: lrHeroScroll } = useScroll({
        target: lrHeroRef,
        offset: ["start start", "end start"],
    });
    const lrHeroImgY = useTransform(lrHeroScroll, [0, 1], [0, 38]);

    const [selectedDish, setSelectedDish] = useState<
        (typeof menuItems)[number] | null
    >(null);
    const [showFullMenu, setShowFullMenu] = useState(false);

    // Scroll-linked Services Section
    const servicesRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: servicesScroll } = useScroll({
        target: servicesRef,
        offset: ["start center", "end center"],
    });
    const [activeServiceIdx, setActiveServiceIdx] = useState(0);

    const servicesList = useMemo(
        () =>
            cc.highlights && cc.highlights.length > 0
                ? cc.highlights.slice(0, 6).map((h, i) => ({
                      title: h.title,
                      img:
                          config.galleryImages[
                              i % Math.max(1, config.galleryImages.length)
                          ] || config.heroImageUrl,
                  }))
                : [
                      {
                          title: "FAMILY PLATTERS",
                          img: config.heroImageUrl,
                      },
                      {
                          title: "TRADITIONAL STEWS",
                          img: config.galleryImages[0] || config.heroImageUrl,
                      },
                      {
                          title: "FRESH BAKED BREAD",
                          img: config.galleryImages[1] || config.heroImageUrl,
                      },
                      {
                          title: "HOUSE SPICES",
                          img: config.galleryImages[2] || config.heroImageUrl,
                      },
                      {
                          title: "GROUP DINING",
                          img: config.heroImageUrl,
                      },
                      {
                          title: "CHEF'S SPECIALS",
                          img: config.galleryImages[0] || config.heroImageUrl,
                      },
                  ],
        [cc.highlights, config.galleryImages, config.heroImageUrl],
    );

    // Sync active service with scroll progress
    servicesScroll.on("change", latest => {
        const idx = Math.min(
            servicesList.length - 1,
            Math.max(0, Math.floor(latest * servicesList.length)),
        );
        if (idx !== activeServiceIdx) {
            setActiveServiceIdx(idx);
        }
    });

    // Testimonials
    const { data: approvedFeedback } = useGetPublicApprovedFeedbackQuery(
        { slug: slug ?? "" },
        { skip: !slug || config.sections.reviews === false },
    );
    const liveReviews = approvedFeedback?.reviews ?? [];
    const testimonials =
        liveReviews.length > 0
            ? liveReviews.map((r, i) => ({
                  id: r.id,
                  quote:
                      r.comment ||
                      "Generous family platters, warm spices, and unforgettable hospitality.",
                  name: r.customerName || "Verified Guest",
                  role: "Family Guest",
                  img:
                      config.galleryImages[
                          i % Math.max(1, config.galleryImages.length)
                      ] || config.heroImageUrl,
              }))
            : [
                  {
                      id: "lr-1",
                      quote: "Every platter feels like it was cooked at home with generations of care. The bread and slow-simmered dishes are unmatched.",
                      name: "Abebe B.",
                      role: "Regular Guest",
                      img: config.galleryImages[0] || config.heroImageUrl,
                  },
                  {
                      id: "lr-2",
                      quote: "We brought the whole family for Sunday dinner and every single plate arrived steaming, aromatic, and generous.",
                      name: "Rahel M.",
                      role: "Family Diner",
                      img: config.galleryImages[1] || config.heroImageUrl,
                  },
                  {
                      id: "lr-3",
                      quote: "Warm staff, rich traditional flavors, and a dining room that welcomes everyone like family.",
                      name: "Yonas T.",
                      role: "Weekend Guest",
                      img: config.galleryImages[2] || config.heroImageUrl,
                  },
              ];

    const [reviewPage, _setReviewPage] = useState(0);
    const featuredDish = menuItems[0];
    const gridDishes = menuItems.slice(0, 8);
    const dailyListLeft = menuItems.slice(0, 5);
    const dailyListRight = menuItems.slice(5, 10);

    const aboutStats =
        cc.stats && cc.stats.length > 0
            ? cc.stats.slice(0, 3)
            : [
                  {
                      num: "10K+",
                      label: "HAPPY CUSTOMERS",
                      sub: "Cooked with care, loved by every family",
                  },
                  {
                      num: "99%",
                      label: "GUEST SATISFACTION",
                      sub: "Authentic flavors guests return for",
                  },
                  {
                      num: "500+",
                      label: "FIVE-STAR REVIEWS",
                      sub: "Rated five stars for warm hospitality",
                  },
              ];

    const processSteps = [
        {
            num: "01",
            eyebrow: "FRESH DISHES",
            title: "Cooked Daily Fresh",
            img: config.galleryImages[0] || config.heroImageUrl,
        },
        {
            num: "02",
            eyebrow: "ARTISAN CRAFT",
            title: "Pure Spice & Grain",
            img: config.galleryImages[1] || config.heroImageUrl,
        },
        {
            num: "03",
            eyebrow: "PURE TRADITION",
            title: "Simmered With Love",
            img: config.galleryImages[2] || config.heroImageUrl,
        },
        {
            num: "04",
            eyebrow: "SHARED TABLE",
            title: "Warm Family Joy",
            img: config.heroImageUrl,
        },
    ];

    return (
        <div
            className="min-h-screen bg-[#FFF6EE] text-[#3B3B3B] overflow-x-clip"
            style={{ fontFamily: "'Poppins', system-ui, sans-serif" }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Koulen&family=Poppins:wght@400;500;600;700;900&display=swap');
                .lunarossa-display { font-family: 'Koulen', Impact, sans-serif; }
            `}</style>

            {/* 1. Top Announcement Pill + Sticky Floating Caramel Navbar */}
            <div className="bg-[#FFF6EE] pt-3 px-4 sm:px-8 sticky top-0 z-30 pb-2">
                <div className="mx-auto max-w-[1360px] space-y-2.5">
                    <div className="flex justify-center">
                        <span className="rounded-full bg-white border border-[#F2E4D8] px-4 py-1 text-xs font-medium text-[#3B3B3B] shadow-2xs">
                            {config.badgeText}
                        </span>
                    </div>

                    <header
                        className="rounded-[12px] px-5 sm:px-7 h-16 flex items-center justify-between gap-4 text-white shadow-md"
                        style={{ backgroundColor: caramel }}
                    >
                        <a href="#top" className="flex items-center gap-2.5">
                            <Utensils className="size-5 text-white" />
                            <span className="lunarossa-display text-2xl tracking-wide uppercase text-white">
                                {tenantName}
                            </span>
                        </a>

                        <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-white/95">
                            <a href="#top" className="hover:opacity-75">
                                HOME
                            </a>
                            {config.sections.story ? (
                                <a href="#about" className="hover:opacity-75">
                                    ABOUT
                                </a>
                            ) : null}
                            {config.sections.menu ? (
                                <a href="#menu" className="hover:opacity-75">
                                    MENU
                                </a>
                            ) : null}
                            {config.sections.gallery ? (
                                <a href="#gallery" className="hover:opacity-75">
                                    GALLERY
                                </a>
                            ) : null}
                            {config.sections.reviews !== false ? (
                                <a href="#reviews" className="hover:opacity-75">
                                    REVIEWS
                                </a>
                            ) : null}
                        </nav>

                        <a
                            href="#menu"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white hover:text-[#B27647] transition-colors"
                        >
                            <span>Menu</span>
                            <span>→</span>
                        </a>
                    </header>
                </div>
            </div>

            {/* 2. Stacked Koulen Hero + Golden Peach Corner Backdrop + Scroll Parallax */}
            {config.sections.hero ? (
                <section
                    id="top"
                    ref={lrHeroRef}
                    className="relative bg-[#FFF6EE] pt-6 pb-16 sm:pb-24 px-4 sm:px-8 overflow-hidden"
                >
                    <div
                        className="pointer-events-none absolute top-0 right-0 w-[52%] h-[92%] rounded-bl-[140px] opacity-65"
                        style={{
                            background:
                                "linear-gradient(135deg, #FFE6C8 0%, #FBC07A 100%)",
                        }}
                    />

                    <div className="relative z-10 mx-auto max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.65 }}
                            className="lg:col-span-6 space-y-5"
                        >
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-baseline gap-3">
                                    <span
                                        className="lunarossa-display text-2xl sm:text-[28px] uppercase tracking-tight"
                                        style={{ color: caramel }}
                                    >
                                        ENDLESS
                                    </span>
                                    <span className="text-xs font-bold uppercase tracking-widest text-[#8F213E]">
                                        • {config.badgeText}
                                    </span>
                                </div>
                                <h1
                                    className="lunarossa-display text-6xl sm:text-8xl lg:text-[108px] uppercase leading-[0.84] tracking-[-2px]"
                                    style={{ color: caramel }}
                                >
                                    {config.heroHeadline}
                                </h1>
                                <p
                                    className="lunarossa-display text-2xl sm:text-[28px] uppercase tracking-tight pt-1"
                                    style={{ color: caramel }}
                                >
                                    TASTE THE JOY!
                                </p>
                            </div>

                            <p className="text-base text-[#3B3B3B] max-w-lg leading-[1.7]">
                                {profile?.tagline || config.heroSubheadline}
                            </p>

                            <div className="pt-2 flex flex-wrap items-center gap-3">
                                <a
                                    href="#menu"
                                    className="inline-flex items-center gap-2 rounded-[10px] px-8 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-transform hover:scale-[1.03]"
                                    style={{ backgroundColor: berry }}
                                >
                                    <span>
                                        {config.ctaLabel || "VIEW MENU"}
                                    </span>
                                    <span>→</span>
                                </a>
                            </div>
                        </motion.div>

                        <motion.div
                            style={{ y: lrHeroImgY }}
                            initial={{ opacity: 0, scale: 0.94, y: 18 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.75, delay: 0.1 }}
                            className="lg:col-span-6 relative will-change-transform"
                        >
                            <div className="overflow-hidden rounded-[20px] border-4 border-white shadow-2xl aspect-[4/3]">
                                <img
                                    src={config.heroImageUrl}
                                    alt={tenantName}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                            <motion.div
                                animate={{ y: [0, -6, 0] }}
                                transition={{
                                    repeat: Infinity,
                                    duration: 3.5,
                                    ease: "easeInOut",
                                }}
                                className="hidden sm:flex absolute -bottom-4 -left-4 rounded-2xl bg-white border border-[#F2E4D8] px-4 py-3 shadow-lg items-center gap-2.5"
                            >
                                <span
                                    className="size-2.5 rounded-full"
                                    style={{ backgroundColor: berry }}
                                />
                                <span className="text-xs font-bold uppercase tracking-wider text-[#B27647]">
                                    100% Fresh Daily
                                </span>
                            </motion.div>
                        </motion.div>
                    </div>
                </section>
            ) : null}

            {/* 3. About / Story & Animated Stats Bar */}
            {config.sections.story ? (
                <section
                    id="about"
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8"
                >
                    <div className="mx-auto max-w-[1360px] space-y-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.6 }}
                                className="lg:col-span-6 space-y-4"
                            >
                                <h2
                                    className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                    style={{ color: caramel }}
                                >
                                    {cc.aboutTitle ||
                                        "THE HEART BEHIND OUR KITCHEN"}
                                </h2>
                                <p className="text-base text-[#3B3B3B] leading-[1.7]">
                                    {profile?.story ||
                                        "Our family kitchen was created to share fresh, slow-cooked goodness made from traditional recipes and warm hospitality."}
                                </p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.65 }}
                                className="lg:col-span-6 grid grid-cols-2 gap-4"
                            >
                                <div className="aspect-[4/5] overflow-hidden rounded-[12px] border border-[#F2E4D8]">
                                    <img
                                        src={
                                            config.galleryImages[0] ||
                                            config.heroImageUrl
                                        }
                                        alt={`${tenantName} story 1`}
                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                    />
                                </div>
                                <div className="aspect-[4/5] overflow-hidden rounded-[12px] border border-[#F2E4D8] mt-6">
                                    <img
                                        src={
                                            config.galleryImages[1] ||
                                            config.heroImageUrl
                                        }
                                        alt={`${tenantName} story 2`}
                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-700"
                                    />
                                </div>
                            </motion.div>
                        </div>

                        {config.sections.stats !== false ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#EBD8C8] bg-[#FFFBF7]">
                                {aboutStats.map((st, idx) => (
                                    <motion.div
                                        key={st.label}
                                        initial={{ opacity: 0, y: 16 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 0.5,
                                            delay: idx * 0.1,
                                        }}
                                        className={`p-8 text-center space-y-1.5 ${
                                            idx > 0
                                                ? "border-t md:border-t-0 md:border-l border-[#EBD8C8]"
                                                : ""
                                        }`}
                                    >
                                        <p
                                            className="lunarossa-display text-5xl sm:text-[60px] leading-none"
                                            style={{ color: caramel }}
                                        >
                                            {st.num}
                                        </p>
                                        <p className="text-sm font-bold uppercase tracking-wide text-[#3B3B3B]">
                                            {st.label}
                                        </p>
                                        {"sub" in st && st.sub ? (
                                            <p className="text-xs text-[#7A7A7A]">
                                                {String(st.sub)}
                                            </p>
                                        ) : null}
                                    </motion.div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 4. Signature Products Showcase + Floating Featured Card + 4x2 Grid */}
            {config.sections.menu ? (
                <section
                    id="menu"
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8"
                >
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <div className="text-center max-w-2xl mx-auto space-y-2">
                            <h2
                                className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                style={{ color: caramel }}
                            >
                                {cc.menuTitle ||
                                    "OUR SIGNATURE DISHES CRAFTED WITH PASSION"}
                            </h2>
                        </div>

                        {/* Banner with Floating Featured Product Card */}
                        {featuredDish ? (
                            <div className="relative overflow-hidden rounded-[16px] border border-[#F2E4D8] min-h-[340px] sm:min-h-[420px]">
                                <img
                                    src={
                                        featuredDish.imageUrl
                                            ? resolveMediaUrl(
                                                  featuredDish.imageUrl,
                                              )
                                            : config.heroImageUrl
                                    }
                                    alt={featuredDish.name}
                                    className="absolute inset-0 h-full w-full object-cover"
                                />
                                <div className="relative z-10 p-5 sm:p-8 flex items-end min-h-[340px] sm:min-h-[420px]">
                                    <motion.div
                                        whileHover={{ y: -4 }}
                                        className="w-full max-w-xs rounded-[14px] bg-white p-5 shadow-2xl border border-[#F2E4D8] space-y-3 text-center"
                                    >
                                        <div className="mx-auto size-24 rounded-full overflow-hidden border-2 border-[#FFF6EE] shadow-sm">
                                            <DishImageOrPlaceholder
                                                imageUrl={featuredDish.imageUrl}
                                                alt={featuredDish.name}
                                                className="h-full w-full object-cover"
                                                placeholderClassName="bg-[#FFE6C8]/65 text-[#B27647]"
                                                iconClassName="size-7 opacity-65"
                                            />
                                        </div>
                                        <div className="flex justify-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map(s => (
                                                <Star
                                                    key={s}
                                                    className="size-3.5 fill-[#F5B918] text-[#F5B918]"
                                                />
                                            ))}
                                        </div>
                                        <h4 className="text-base font-black uppercase text-[#3B3B3B]">
                                            {featuredDish.name}
                                        </h4>
                                        <p
                                            className="text-lg font-bold"
                                            style={{ color: caramel }}
                                        >
                                            {formatEtb(
                                                Number(featuredDish.price),
                                            )}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedDish(featuredDish)
                                            }
                                            className="w-full rounded-[10px] py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-transform hover:scale-[1.02] cursor-pointer"
                                            style={{ backgroundColor: berry }}
                                        >
                                            VIEW DETAILS →
                                        </button>
                                    </motion.div>
                                </div>
                            </div>
                        ) : null}

                        {/* 4-Column Product Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {gridDishes.map((item, idx) => (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 18 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    whileHover={{ y: -5 }}
                                    viewport={{ once: true, amount: 0.15 }}
                                    transition={{
                                        duration: 0.45,
                                        delay: (idx % 4) * 0.06,
                                    }}
                                    className="rounded-[12px] border border-[#F2E4D8] bg-[#FFFBF7] p-5 flex flex-col items-center text-center justify-between gap-3 shadow-2xs hover:shadow-lg transition-shadow"
                                >
                                    <div className="size-28 rounded-full overflow-hidden border border-[#F2E4D8]">
                                        <DishImageOrPlaceholder
                                            imageUrl={item.imageUrl}
                                            alt={item.name}
                                            className="h-full w-full object-cover hover:scale-110 transition-transform duration-500"
                                            placeholderClassName="bg-[#FFE6C8]/65 text-[#B27647]"
                                            iconClassName="size-8 opacity-65"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="flex justify-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map(s => (
                                                <Star
                                                    key={s}
                                                    className="size-3 fill-[#F5B918] text-[#F5B918]"
                                                />
                                            ))}
                                        </div>
                                        <h4 className="text-sm font-black uppercase text-[#3B3B3B]">
                                            {item.name}
                                        </h4>
                                        <p
                                            className="text-base font-bold"
                                            style={{ color: caramel }}
                                        >
                                            {formatEtb(Number(item.price))}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDish(item)}
                                        className="w-full rounded-[10px] py-2 text-xs font-semibold uppercase tracking-wider text-white transition-transform hover:scale-[1.02] cursor-pointer"
                                        style={{ backgroundColor: berry }}
                                    >
                                        VIEW DETAILS →
                                    </button>
                                </motion.div>
                            ))}
                        </div>

                        <div className="text-center pt-2">
                            <button
                                type="button"
                                onClick={() => setShowFullMenu(p => !p)}
                                className="rounded-[10px] border border-[#B27647] px-7 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#B27647] hover:bg-[#B27647] hover:text-white transition-colors cursor-pointer"
                            >
                                {showFullMenu
                                    ? "HIDE FULL MENU"
                                    : `BROWSE ALL ${menuItems.length} DISHES →`}
                            </button>
                        </div>

                        {showFullMenu ? (
                            <div className="rounded-[16px] border border-[#F2E4D8] bg-white p-4 sm:p-6">
                                <SiteMenuExplorer
                                    items={menuItems}
                                    accentColor={berry}
                                    variant="cards"
                                    layout={config.menuLayout ?? "cards"}
                                    title="Full Kitchen Menu"
                                    subtitle="Traditional dishes & generous platters."
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 5. Our Process Checkerboard Timeline */}
            {config.sections.timeline !== false ? (
                <section className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]">
                    <div className="mx-auto max-w-[1360px] space-y-12">
                        <div className="text-center max-w-2xl mx-auto">
                            <h2
                                className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                style={{ color: caramel }}
                            >
                                {cc.timelineTitle ||
                                    "OUR PROCESS BEHIND EVERY PERFECT DISH"}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {processSteps.map((step, idx) => {
                                const imgFirst = idx < 2;
                                return (
                                    <motion.div
                                        key={step.num}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 0.5,
                                            delay: idx * 0.08,
                                        }}
                                        className="flex flex-col gap-5 border-r border-dashed border-[#B27647]/30 last:border-r-0 pr-0 sm:pr-4"
                                    >
                                        {imgFirst ? (
                                            <>
                                                <div className="aspect-[4/3] overflow-hidden rounded-[12px] border border-[#F2E4D8]">
                                                    <img
                                                        src={step.img}
                                                        alt={step.title}
                                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-xs font-bold uppercase tracking-wider text-[#8F213E]">
                                                        {step.eyebrow}
                                                    </p>
                                                    <h5
                                                        className="lunarossa-display text-[28px] uppercase leading-none"
                                                        style={{
                                                            color: caramel,
                                                        }}
                                                    >
                                                        {step.title}
                                                    </h5>
                                                    <p
                                                        className="lunarossa-display text-[48px] leading-none pt-1"
                                                        style={{
                                                            color: caramel,
                                                        }}
                                                    >
                                                        {step.num}
                                                    </p>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="space-y-1">
                                                    <p
                                                        className="lunarossa-display text-[48px] leading-none"
                                                        style={{
                                                            color: caramel,
                                                        }}
                                                    >
                                                        {step.num}
                                                    </p>
                                                    <p className="text-xs font-bold uppercase tracking-wider text-[#8F213E]">
                                                        {step.eyebrow}
                                                    </p>
                                                    <h5
                                                        className="lunarossa-display text-[28px] uppercase leading-none"
                                                        style={{
                                                            color: caramel,
                                                        }}
                                                    >
                                                        {step.title}
                                                    </h5>
                                                </div>
                                                <div className="aspect-[4/3] overflow-hidden rounded-[12px] border border-[#F2E4D8]">
                                                    <img
                                                        src={step.img}
                                                        alt={step.title}
                                                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 6. Sticky Scroll-Linked Services Section */}
            {config.sections.whyChoose !== false ? (
                <section
                    ref={servicesRef}
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]"
                >
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <h2
                            className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                            style={{ color: caramel }}
                        >
                            {cc.whyChooseTitle || "OUR KITCHEN SERVICES"}
                        </h2>

                        <div className="grid grid-cols-1 lg:grid-cols-12 border-t border-[#EBD8C8] pt-8 gap-8">
                            <div className="lg:col-span-4 lg:sticky lg:top-28 self-start">
                                <motion.div
                                    key={servicesList[activeServiceIdx]?.img}
                                    initial={{ opacity: 0.6, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.35 }}
                                    className="aspect-square overflow-hidden rounded-[12px] border border-[#F2E4D8]"
                                >
                                    <img
                                        src={
                                            servicesList[activeServiceIdx]
                                                ?.img || config.heroImageUrl
                                        }
                                        alt={
                                            servicesList[activeServiceIdx]
                                                ?.title || tenantName
                                        }
                                        className="h-full w-full object-cover"
                                    />
                                </motion.div>
                            </div>

                            <div className="lg:col-span-3 lg:border-x border-[#EBD8C8] lg:px-6 lg:sticky lg:top-28 self-start">
                                <p className="text-xs font-bold uppercase tracking-widest text-[#8F213E]">
                                    {cc.whyChooseEyebrow || "DAILY CRAFT"}
                                </p>
                                <p className="mt-2 text-sm text-[#7A7A7A] leading-relaxed">
                                    Hover, click, or scroll to explore our
                                    kitchen craft.
                                </p>
                            </div>

                            <div className="lg:col-span-5 space-y-4">
                                {servicesList.map((srv, idx) => {
                                    const active = idx === activeServiceIdx;
                                    return (
                                        <button
                                            key={srv.title}
                                            type="button"
                                            onMouseEnter={() =>
                                                setActiveServiceIdx(idx)
                                            }
                                            onClick={() =>
                                                setActiveServiceIdx(idx)
                                            }
                                            className="block w-full text-left lunarossa-display text-3xl sm:text-[44px] uppercase leading-[0.95] tracking-[-1px] transition-opacity duration-300 cursor-pointer"
                                            style={{
                                                color: caramel,
                                                opacity: active ? 1 : 0.3,
                                            }}
                                        >
                                            {srv.title}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 7. Testimonials 3-Column Carousel */}
            {config.sections.reviews !== false ? (
                <section
                    id="reviews"
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]"
                >
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {testimonials
                                .slice(reviewPage * 3, reviewPage * 3 + 3)
                                .map(t => (
                                    <motion.div
                                        key={t.id}
                                        whileHover={{ y: -4 }}
                                        className="rounded-[16px] border border-[#F2E4D8] bg-white p-5 space-y-5 flex flex-col justify-between shadow-2xs"
                                    >
                                        <div className="aspect-[16/10] overflow-hidden rounded-[12px]">
                                            <img
                                                src={t.img}
                                                alt={t.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <p
                                            className="text-sm font-medium leading-relaxed"
                                            style={{ color: caramel }}
                                        >
                                            &ldquo;{t.quote}&rdquo;
                                        </p>
                                        <div className="flex items-center gap-3 pt-2 border-t border-[#F2E4D8]">
                                            <div className="size-9 rounded-full bg-[#FFE6C8] flex items-center justify-center text-xs font-bold text-[#B27647]">
                                                {t.name.slice(0, 1)}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold uppercase text-[#3B3B3B]">
                                                    {t.name}
                                                </p>
                                                <p className="text-[11px] text-[#7A7A7A]">
                                                    {t.role}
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
                                accent={berry}
                            />
                        ) : null}
                    </div>
                </section>
            ) : null}

            {/* 8. Daily Treats & Burgundy Rotating-Ring Cards */}
            {config.sections.spotlight ? (
                <section className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]">
                    <div className="mx-auto max-w-[1360px] space-y-8">
                        <div className="text-center max-w-2xl mx-auto">
                            <h2
                                className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                style={{ color: caramel }}
                            >
                                DELICIOUS FRESH TREATS WAITING TO BE ENJOYED
                            </h2>
                        </div>

                        {/* Row 1 */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            <div className="lg:col-span-6 rounded-[16px] border border-[#F2E4D8] bg-[#FFFBF7] p-7 grid grid-cols-12 gap-4 items-center">
                                <div className="col-span-7 space-y-3">
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#B27647]">
                                        {config.spotlightTitle}
                                    </p>
                                    <h3
                                        className="lunarossa-display text-3xl sm:text-4xl uppercase leading-[0.95]"
                                        style={{ color: caramel }}
                                    >
                                        CRAFTING WARM MEMORIES EVERY DAY
                                    </h3>
                                    <a
                                        href="#menu"
                                        className="inline-flex items-center gap-2 rounded-[10px] px-5 py-2.5 text-xs font-semibold uppercase text-white"
                                        style={{ backgroundColor: berry }}
                                    >
                                        <span>VIEW ITEMS</span>
                                        <span>→</span>
                                    </a>
                                </div>
                                <div className="col-span-5 aspect-square overflow-hidden rounded-[12px]">
                                    <img
                                        src={
                                            config.galleryImages[0] ||
                                            config.heroImageUrl
                                        }
                                        alt={config.spotlightTitle}
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                            </div>

                            <div
                                className="lg:col-span-6 relative overflow-hidden rounded-[16px] p-7 text-white flex flex-col justify-between min-h-[260px]"
                                style={{ backgroundColor: berry }}
                            >
                                <span className="pointer-events-none select-none lunarossa-display text-7xl sm:text-8xl uppercase text-[#7A1933] leading-none">
                                    KITCHEN
                                </span>
                                <div className="relative z-10 grid grid-cols-12 gap-4 items-end">
                                    <div className="col-span-7 space-y-2">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                                            DAILY SPECIALS
                                        </p>
                                        <h3 className="lunarossa-display text-3xl sm:text-4xl uppercase leading-[0.95]">
                                            FRESHLY PREPARED, ALWAYS YOURS
                                        </h3>
                                    </div>
                                    <div className="col-span-5 aspect-[4/3] overflow-hidden rounded-[12px]">
                                        <img
                                            src={
                                                config.galleryImages[1] ||
                                                config.heroImageUrl
                                            }
                                            alt="Daily specials"
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Row 2: Rotating Circular Text Ring + 2 Menu Lists */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            <div
                                className="rounded-[16px] p-7 text-white flex flex-col items-center justify-between text-center gap-6"
                                style={{ backgroundColor: berry }}
                            >
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
                                        DAILY TABLE
                                    </p>
                                    <h3 className="lunarossa-display text-3xl uppercase mt-1">
                                        FRESH DELIGHTS, ALWAYS HERE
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
                                                * SWEET MOMENTS START HERE *
                                                SWEET MOMENTS START HERE *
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
                                            style={{ color: caramel }}
                                        >
                                            DAILY FAVORITES
                                        </h4>
                                        <div className="divide-y divide-[#F2E4D8]">
                                            {list.map(item => (
                                                <div
                                                    key={item.id}
                                                    onClick={() =>
                                                        setSelectedDish(item)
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
                                                            color: caramel,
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

            {/* 9. Tilted 3-Card Collage + Diagonal Caramel Stripes + Rotating Scalloped Badge */}
            {config.sections.gallery ? (
                <section
                    id="gallery"
                    className="relative bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8] overflow-hidden"
                >
                    {/* Diagonal Caramel Stripes */}
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 left-10 h-28 w-5 -rotate-45 opacity-80"
                        style={{ backgroundColor: caramel }}
                    />
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 left-20 h-28 w-5 -rotate-45 opacity-55"
                        style={{ backgroundColor: caramel }}
                    />
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 right-10 h-28 w-5 rotate-45 opacity-80"
                        style={{ backgroundColor: caramel }}
                    />
                    <div
                        className="hidden md:block pointer-events-none absolute -top-6 right-20 h-28 w-5 rotate-45 opacity-55"
                        style={{ backgroundColor: caramel }}
                    />

                    <div className="relative z-10 mx-auto max-w-[1360px] space-y-12 text-center">
                        <h2
                            className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px] max-w-xl mx-auto"
                            style={{ color: caramel }}
                        >
                            {cc.galleryTitle ||
                                "TASTE FRESHNESS IN EVERY SINGLE BITE"}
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
                                style={{ backgroundColor: caramel }}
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
                                    EXPLORE MENU •
                                </motion.span>
                            </a>
                        </div>
                    </div>
                </section>
            ) : null}

            {/* 10. Dark Espresso Footer (#2F1908) */}
            {config.sections.contact ? (
                <footer className="bg-[#2F1908] text-white pt-14 pb-8 px-4 sm:px-8">
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <div className="pb-6 border-b border-white/12 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <Utensils className="size-5 text-white" />
                                <span className="lunarossa-display text-2xl uppercase">
                                    {tenantName}
                                </span>
                            </div>
                            <SocialLinks profile={profile} isDark />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
                            <div className="space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-white/60">
                                    EXPLORE
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-xs uppercase font-medium">
                                    <a href="#top" className="hover:opacity-75">
                                        Home
                                    </a>
                                    <a
                                        href="#about"
                                        className="hover:opacity-75"
                                    >
                                        About
                                    </a>
                                    <a
                                        href="#menu"
                                        className="hover:opacity-75"
                                    >
                                        Menu
                                    </a>
                                    <a
                                        href="#gallery"
                                        className="hover:opacity-75"
                                    >
                                        Gallery
                                    </a>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-white/60">
                                    SIGNATURE DISHES
                                </p>
                                <div className="space-y-2">
                                    {menuItems.slice(0, 2).map(item => (
                                        <div
                                            key={item.id}
                                            className="flex items-center gap-2.5"
                                        >
                                            <div className="size-10 rounded-lg overflow-hidden shrink-0">
                                                <DishImageOrPlaceholder
                                                    imageUrl={item.imageUrl}
                                                    alt={item.name}
                                                    className="h-full w-full object-cover"
                                                    placeholderClassName="bg-[#4B2910] text-[#B27647]"
                                                    iconClassName="size-4 opacity-70"
                                                />
                                            </div>
                                            <span className="text-xs font-semibold uppercase">
                                                {item.name}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5 text-xs text-white/80">
                                <p className="font-bold uppercase tracking-wider text-white/60">
                                    CONTACT
                                </p>
                                {profile?.phone ? <p>{profile.phone}</p> : null}
                                {profile?.email ? <p>{profile.email}</p> : null}
                                {profile?.address ? (
                                    <p>{profile.address}</p>
                                ) : null}
                                {profile?.hours ? <p>{profile.hours}</p> : null}
                            </div>
                        </div>

                        <div className="border-t border-white/12 pt-6 text-center text-xs text-white/60">
                            © {new Date().getFullYear()} {tenantName}. ALL
                            RIGHTS RESERVED.
                        </div>
                    </div>
                </footer>
            ) : null}

            {/* Luna Rossa Product Detail Modal (/products/round-bread style) */}
            {selectedDish ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    onClick={() => setSelectedDish(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={e => e.stopPropagation()}
                        className="w-full max-w-3xl rounded-[20px] bg-[#FFF6EE] text-[#3B3B3B] p-6 sm:p-8 shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center max-h-[90vh] overflow-y-auto"
                    >
                        <div className="md:col-span-5 aspect-square overflow-hidden rounded-[16px] border border-[#F2E4D8]">
                            <DishImageOrPlaceholder
                                imageUrl={selectedDish.imageUrl}
                                alt={selectedDish.name}
                                className="h-full w-full object-cover"
                                placeholderClassName="bg-[#FFE6C8]/65 text-[#B27647]"
                                iconClassName="size-14 opacity-60"
                            />
                        </div>
                        <div className="md:col-span-7 space-y-4">
                            <h3
                                className="lunarossa-display text-4xl sm:text-5xl uppercase leading-[0.9] tracking-[-1px]"
                                style={{ color: caramel }}
                            >
                                {selectedDish.name}
                            </h3>
                            <p className="text-sm text-[#3B3B3B] leading-relaxed">
                                {selectedDish.description ||
                                    "Prepared fresh in our family kitchen with traditional spices and seasonal ingredients."}
                            </p>
                            <p
                                className="text-2xl font-bold"
                                style={{ color: caramel }}
                            >
                                {formatEtb(Number(selectedDish.price))}
                            </p>
                            <div className="divide-y divide-[#EBD8C8] border-y border-[#EBD8C8] text-xs">
                                <div className="py-2 flex justify-between">
                                    <span className="font-semibold uppercase text-[#7A7A7A]">
                                        CATEGORY
                                    </span>
                                    <span className="font-bold uppercase">
                                        {selectedDish.categoryName ||
                                            "House Special"}
                                    </span>
                                </div>
                                <div className="py-2 flex justify-between">
                                    <span className="font-semibold uppercase text-[#7A7A7A]">
                                        PREPARATION
                                    </span>
                                    <span className="font-bold uppercase">
                                        Fresh to Order
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedDish(null)}
                                className="rounded-[10px] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white cursor-pointer"
                                style={{ backgroundColor: berry }}
                            >
                                CLOSE DETAILS
                            </button>
                        </div>
                    </motion.div>
                </div>
            ) : null}
        </div>
    );
}
