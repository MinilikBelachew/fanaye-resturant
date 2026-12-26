"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import SiteMenuExplorer from "../SiteMenuExplorer";
import { DishImageOrPlaceholder } from "../shared";
import { FAST_CASUAL_COLORS, FAST_CASUAL_LEAF_BTN } from "./fastCasualData";

export function FastCasualMenuSection({
    config,
    menuItems,
}: Pick<SiteTemplateRenderProps, "config" | "menuItems">) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    const [showFullMenu, setShowFullMenu] = useState(false);
    const featuredDishes = menuItems.slice(0, 3);
    const cc = config.customCopy ?? {};

    return (
        <section
            id="menu"
            className="bg-[#920711] text-white py-16 sm:py-24 px-5 sm:px-8"
        >
            <div className="mx-auto max-w-6xl space-y-12">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85">
                            <span className="size-1.5 rounded-full bg-white" />
                            {cc.menuEyebrow || t("menuEyebrow")}
                        </p>
                        <h2 className="freshbox-display text-4xl sm:text-5xl uppercase text-white">
                            {cc.menuTitle || t("menuTitle")}
                        </h2>
                        <p className="text-sm text-white/80">
                            {cc.menuSubtitle || t("menuSubtitle")}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowFullMenu(prev => !prev)}
                        className={`${FAST_CASUAL_LEAF_BTN} px-7 py-3 text-xs font-semibold text-white`}
                        style={{ backgroundColor: FAST_CASUAL_COLORS.maroon }}
                    >
                        <span>
                            {showFullMenu
                                ? t("hideFullMenu")
                                : t("seeAllDishes", {
                                      count: menuItems.length,
                                  })}
                        </span>
                        <span>↗</span>
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {featuredDishes.map(item => (
                        <motion.div
                            key={item.id}
                            whileHover={{ y: -6 }}
                            className="overflow-hidden rounded-[20px] bg-[#5F070D] flex flex-col shadow-xl"
                        >
                            <div className="aspect-[4/3] w-full overflow-hidden bg-black/20">
                                <DishImageOrPlaceholder
                                    imageUrl={item.imageUrl}
                                    alt={item.name}
                                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                    placeholderClassName="bg-[#470509] text-[#FFC226]"
                                    iconClassName="size-10 opacity-55"
                                />
                            </div>
                            <div className="p-6 space-y-2">
                                <div className="flex items-baseline justify-between gap-3">
                                    <h4 className="freshbox-display text-2xl uppercase text-white">
                                        {item.name}
                                    </h4>
                                    <span className="freshbox-display text-2xl text-[#FFC226] shrink-0">
                                        {formatEtb(Number(item.price))}
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-white/75 line-clamp-2">
                                    {item.description ||
                                        item.categoryName ||
                                        tc("preparedFresh")}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {showFullMenu ? (
                    <div className="rounded-[24px] bg-[#FEF7E8] text-[#482820] p-4 sm:p-6">
                        <SiteMenuExplorer
                            items={menuItems}
                            accentColor={FAST_CASUAL_COLORS.crimson}
                            variant="grid-bold"
                            layout={config.menuLayout ?? "cards"}
                            title={t("fullMenuTitle")}
                            subtitle={t("fullMenuSubtitle")}
                        />
                    </div>
                ) : null}
            </div>
        </section>
    );
}

export function FastCasualAboutSection({
    tenantName,
    config,
    profile,
    statsList,
}: Pick<SiteTemplateRenderProps, "tenantName" | "config" | "profile"> & {
    statsList: Array<{ num: string; label: string }>;
}) {
    const t = useTranslations("siteTemplates.fastCasual");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};

    return (
        <section
            id="about"
            className="bg-[#FEF7E8] py-16 sm:py-24 px-5 sm:px-8"
        >
            <div className="mx-auto max-w-6xl space-y-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                    <div className="lg:col-span-5 flex justify-center">
                        <div className="relative w-full max-w-sm aspect-[4/5] rounded-t-full rounded-b-[20px] overflow-hidden border-4 border-[#920711] bg-[#920711] shadow-xl">
                            <img
                                src={
                                    config.galleryImages[0] ||
                                    config.heroImageUrl
                                }
                                alt={tenantName}
                                className="h-full w-full object-cover"
                            />
                        </div>
                    </div>

                    <div className="lg:col-span-7 space-y-5">
                        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#920711]">
                            <span className="size-1.5 rounded-full bg-[#920711]" />
                            {cc.aboutEyebrow || t("aboutEyebrow")}
                        </p>
                        <h2 className="freshbox-display text-4xl sm:text-5xl uppercase leading-[1.08] text-[#482820]">
                            {cc.aboutTitle || t("aboutTitle")}
                        </h2>
                        <p className="text-sm sm:text-base text-[#7F675C] leading-relaxed">
                            {profile?.story || t("storyFallback")}
                        </p>
                        {profile?.hours ? (
                            <div className="rounded-[16px] bg-[#FFE9B8]/60 px-5 py-3.5 text-sm text-[#482820]">
                                <span className="font-bold uppercase text-xs tracking-wider text-[#920711] block">
                                    {tc("hoursLabel")}
                                </span>
                                <span className="font-semibold">
                                    {profile.hours}
                                </span>
                            </div>
                        ) : null}
                        <div className="pt-1">
                            <a
                                href="#menu"
                                className={`${FAST_CASUAL_LEAF_BTN} px-7 py-3 text-xs font-semibold text-white`}
                                style={{
                                    backgroundColor: FAST_CASUAL_COLORS.maroon,
                                }}
                            >
                                <span>{tc("exploreMenu")}</span>
                                <span>↗</span>
                            </a>
                        </div>
                    </div>
                </div>

                {config.sections.stats !== false ? (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#482820]/15 py-10 text-center">
                        {statsList.map((st, idx) => (
                            <motion.div
                                key={st.label}
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{
                                    duration: 0.45,
                                    delay: idx * 0.08,
                                }}
                            >
                                <p className="freshbox-display text-4xl sm:text-5xl text-[#482820]">
                                    {st.num}
                                </p>
                                <p className="mt-1 text-xs sm:text-sm font-medium text-[#7F675C]">
                                    {st.label}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                ) : null}
            </div>
        </section>
    );
}
