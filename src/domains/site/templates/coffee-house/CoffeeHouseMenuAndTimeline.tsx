"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll, useTransform } from "framer-motion";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { resolveMediaUrl } from "../shared";
import SiteMenuExplorer from "../SiteMenuExplorer";
import { buildCoffeeTimelineStages } from "./coffeeHouseData";

export function CoffeeHouseMenuAndTimeline({
    tenantName,
    config,
    menuItems,
    sand,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    menuItems: SiteTemplateRenderProps["menuItems"];
    sand: string;
}) {
    const t = useTranslations("siteTemplates.coffeeHouse");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};
    const [hoveredDishIdx, setHoveredDishIdx] = useState<number | null>(null);
    const [showFullMenu, setShowFullMenu] = useState(false);

    const timelineRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: timelineProgress } = useScroll({
        target: timelineRef,
        offset: ["start start", "end end"],
    });
    const timelineX = useTransform(timelineProgress, [0, 1], ["0%", "-26%"]);

    const signatureItems = menuItems.slice(0, 6);
    const timelineStages = buildCoffeeTimelineStages(config, t);

    return (
        <>
            {config.sections.menu ? (
                <section
                    id="menu"
                    className="bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28 relative"
                >
                    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-12">
                        <div className="pb-4 border-b border-[#F4EDE2]/12 flex items-center justify-between sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                            <span>{cc.menuEyebrow || t("menuEyebrow")}</span>
                            <span>{t("signaturesHover")}</span>
                        </div>

                        <h2 className="sumac-serif text-4xl sm:text-6xl lg:text-[68px] font-semibold leading-[1.05] tracking-[-0.02em]">
                            {cc.menuTitle || (
                                <>
                                    {t("menuTitlePart1")}{" "}
                                    <span style={{ color: sand }}>
                                        {t("menuTitleHighlight")}
                                    </span>
                                </>
                            )}
                        </h2>

                        <div
                            className="relative divide-y divide-[#F4EDE2]/12 border-y border-[#F4EDE2]/12"
                            onMouseLeave={() => setHoveredDishIdx(null)}
                        >
                            {signatureItems.map((item, idx) => {
                                const isActive = hoveredDishIdx === idx;
                                const isDimmed =
                                    hoveredDishIdx !== null && !isActive;
                                const dishImg = item.imageUrl
                                    ? resolveMediaUrl(item.imageUrl)
                                    : config.galleryImages[
                                          idx %
                                              Math.max(
                                                  1,
                                                  config.galleryImages.length,
                                              )
                                      ] || config.heroImageUrl;
                                return (
                                    <div
                                        key={item.id}
                                        onMouseEnter={() =>
                                            setHoveredDishIdx(idx)
                                        }
                                        onClick={() =>
                                            setHoveredDishIdx(
                                                isActive ? null : idx,
                                            )
                                        }
                                        className="relative py-6 sm:py-7 grid grid-cols-12 gap-4 items-center cursor-pointer transition-opacity duration-300"
                                        style={{
                                            opacity: isDimmed ? 0.3 : 1,
                                        }}
                                    >
                                        <span className="col-span-2 sm:col-span-1 sumac-mono text-xs text-[#9A9188]">
                                            {String(idx + 1).padStart(2, "0")}
                                        </span>
                                        <h3 className="col-span-10 sm:col-span-5 sumac-serif text-2xl sm:text-[38px] font-semibold tracking-[-0.02em] text-[#F4EDE2]">
                                            {item.name}
                                        </h3>
                                        <p className="col-span-8 sm:col-span-4 text-sm sm:text-[15px] text-[#9A9188] line-clamp-2">
                                            {item.description ||
                                                item.categoryName ||
                                                tc("preparedFresh")}
                                        </p>
                                        <span
                                            className="col-span-4 sm:col-span-2 text-right sumac-mono text-xs sm:text-sm"
                                            style={{ color: sand }}
                                        >
                                            {formatEtb(Number(item.price))}
                                        </span>

                                        {isActive ? (
                                            <motion.div
                                                initial={{
                                                    opacity: 0,
                                                    scale: 0.9,
                                                    rotate: -8,
                                                }}
                                                animate={{
                                                    opacity: 1,
                                                    scale: 1,
                                                    rotate: -5,
                                                }}
                                                className="hidden lg:block pointer-events-none absolute right-[18%] -top-10 z-20 w-48 h-36 overflow-hidden rounded-md shadow-2xl border border-[#F4EDE2]/20"
                                            >
                                                <img
                                                    src={dishImg}
                                                    alt={item.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </motion.div>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                            <p className="text-sm text-[#9A9188] max-w-md">
                                {t("oatAlmondNote")}
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowFullMenu(prev => !prev)}
                                className="rounded-full border border-[#F4EDE2]/30 px-6 py-2.5 text-[14px] font-medium text-[#F4EDE2] hover:border-[#D2AA7D] hover:text-[#D2AA7D] transition-colors cursor-pointer"
                            >
                                {showFullMenu
                                    ? t("hideFullMenu")
                                    : t("theFullMenu")}
                            </button>
                        </div>

                        {showFullMenu ? (
                            <div className="rounded-2xl bg-[#F3ECE1] text-[#14110F] p-4 sm:p-6">
                                <SiteMenuExplorer
                                    items={menuItems}
                                    accentColor={sand}
                                    variant="editorial"
                                    layout={config.menuLayout ?? "editorial"}
                                    title={t("fullMenuTitle")}
                                    subtitle={t("fullMenuSubtitle")}
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {config.sections.timeline !== false ? (
                <>
                    <section
                        ref={timelineRef}
                        className="bg-[#110E0C] text-[#F4EDE2] border-t border-[#F4EDE2]/10 lg:h-[185vh]"
                    >
                        <div className="lg:sticky lg:top-20 py-16 sm:py-24 overflow-hidden">
                            <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-10">
                                <div className="space-y-3">
                                    <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                                        {cc.timelineEyebrow ||
                                            t("timelineEyebrowDefault", {
                                                tenantUpper:
                                                    tenantName.toUpperCase(),
                                            })}
                                    </p>
                                    <h2 className="sumac-serif text-4xl sm:text-6xl font-semibold tracking-[-0.02em]">
                                        {cc.timelineTitle ||
                                            t("timelineTitleDefault")}
                                    </h2>
                                </div>

                                <motion.div
                                    style={{ x: timelineX }}
                                    className="hidden lg:flex gap-6 will-change-transform"
                                >
                                    {timelineStages.map(stage => (
                                        <div
                                            key={stage.title}
                                            className="w-[410px] shrink-0 space-y-3"
                                        >
                                            <div className="aspect-[16/10] w-full overflow-hidden bg-[#1b1613]">
                                                <img
                                                    src={stage.img}
                                                    alt={stage.title}
                                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                                />
                                            </div>
                                            <p
                                                className="sumac-mono text-[11px] uppercase tracking-[0.08em]"
                                                style={{ color: sand }}
                                            >
                                                {stage.time}
                                            </p>
                                            <h3 className="sumac-serif text-2xl font-semibold text-[#F4EDE2]">
                                                {stage.title}
                                            </h3>
                                            <p className="text-sm text-[#9A9188] leading-relaxed">
                                                {stage.desc}
                                            </p>
                                        </div>
                                    ))}
                                </motion.div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-5">
                                    {timelineStages.map((stage, idx) => (
                                        <motion.div
                                            key={stage.title}
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{
                                                once: true,
                                                amount: 0.2,
                                            }}
                                            transition={{
                                                duration: 0.5,
                                                delay: idx * 0.08,
                                            }}
                                            className="space-y-3"
                                        >
                                            <div className="aspect-[16/10] w-full overflow-hidden bg-[#1b1613]">
                                                <img
                                                    src={stage.img}
                                                    alt={stage.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <p
                                                className="sumac-mono text-[11px] uppercase tracking-[0.08em]"
                                                style={{ color: sand }}
                                            >
                                                {stage.time}
                                            </p>
                                            <h3 className="sumac-serif text-2xl font-semibold text-[#F4EDE2]">
                                                {stage.title}
                                            </h3>
                                            <p className="text-sm text-[#9A9188] leading-relaxed">
                                                {stage.desc}
                                            </p>
                                        </motion.div>
                                    ))}
                                </div>

                                <div className="hidden lg:block h-[2px] w-full bg-[#F4EDE2]/12 overflow-hidden">
                                    <motion.div
                                        style={{
                                            scaleX: timelineProgress,
                                            backgroundColor: sand,
                                        }}
                                        className="h-full w-full origin-left"
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="bg-[#F3ECE1] text-[#14110F] py-20 sm:py-28">
                        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-2">
                            <motion.p
                                initial={{ opacity: 0, x: -24 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.65 }}
                                className="sumac-serif text-5xl sm:text-7xl lg:text-[96px] font-semibold leading-none tracking-[-0.02em] text-[#3A3530]"
                            >
                                {cc.transitionTop || t("transitionTop")}
                            </motion.p>
                            <motion.p
                                initial={{ opacity: 0, x: 24 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.65, delay: 0.1 }}
                                className="sumac-serif text-5xl sm:text-7xl lg:text-[96px] font-semibold leading-none tracking-[-0.02em] text-right text-[#A67346]"
                            >
                                {cc.transitionBottom || t("transitionBottom")}
                            </motion.p>
                        </div>
                    </section>
                </>
            ) : null}
        </>
    );
}
