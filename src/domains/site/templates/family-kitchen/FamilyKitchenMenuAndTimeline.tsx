"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useScroll } from "framer-motion";
import { Star } from "lucide-react";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { DishImageOrPlaceholder, resolveMediaUrl } from "../shared";
import SiteMenuExplorer from "../SiteMenuExplorer";
import {
    FAMILY_BERRY,
    FAMILY_CARAMEL,
    buildFamilyProcessSteps,
    buildFamilyServicesList,
    type MenuDishItem,
} from "./familyKitchenData";

export function FamilyKitchenMenuAndTimeline({
    tenantName,
    config,
    menuItems,
    onSelectDish,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    menuItems: SiteTemplateRenderProps["menuItems"];
    onSelectDish: (item: MenuDishItem) => void;
}) {
    const t = useTranslations("siteTemplates.familyKitchen");
    const cc = config.customCopy ?? {};
    const [showFullMenu, setShowFullMenu] = useState(false);

    const servicesRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress: servicesScroll } = useScroll({
        target: servicesRef,
        offset: ["start center", "end center"],
    });
    const [activeServiceIdx, setActiveServiceIdx] = useState(0);

    const servicesList = useMemo(
        () => buildFamilyServicesList(config, t),
        [config, t],
    );

    useEffect(() => {
        if (!servicesScroll?.on) return undefined;
        return servicesScroll.on("change", latest => {
            const idx = Math.min(
                servicesList.length - 1,
                Math.max(0, Math.floor(latest * servicesList.length)),
            );
            setActiveServiceIdx(prev => (idx !== prev ? idx : prev));
        });
    }, [servicesScroll, servicesList.length]);

    const featuredDish = menuItems[0];
    const gridDishes = menuItems.slice(0, 8);
    const processSteps = buildFamilyProcessSteps(config, t);

    return (
        <>
            {config.sections.menu ? (
                <section
                    id="menu"
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8"
                >
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <div className="text-center max-w-2xl mx-auto space-y-2">
                            <h2
                                className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                style={{ color: FAMILY_CARAMEL }}
                            >
                                {cc.menuTitle || t("menuTitle")}
                            </h2>
                        </div>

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
                                            style={{ color: FAMILY_CARAMEL }}
                                        >
                                            {formatEtb(
                                                Number(featuredDish.price),
                                            )}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onSelectDish(featuredDish)
                                            }
                                            className="w-full rounded-[10px] py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-transform hover:scale-[1.02] cursor-pointer"
                                            style={{
                                                backgroundColor: FAMILY_BERRY,
                                            }}
                                        >
                                            {t("viewDetails")}
                                        </button>
                                    </motion.div>
                                </div>
                            </div>
                        ) : null}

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
                                            style={{ color: FAMILY_CARAMEL }}
                                        >
                                            {formatEtb(Number(item.price))}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onSelectDish(item)}
                                        className="w-full rounded-[10px] py-2 text-xs font-semibold uppercase tracking-wider text-white transition-transform hover:scale-[1.02] cursor-pointer"
                                        style={{
                                            backgroundColor: FAMILY_BERRY,
                                        }}
                                    >
                                        {t("viewDetails")}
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
                                    ? t("hideFullMenu")
                                    : t("browseAllDishes", {
                                          count: menuItems.length,
                                      })}
                            </button>
                        </div>

                        {showFullMenu ? (
                            <div className="rounded-[16px] border border-[#F2E4D8] bg-white p-4 sm:p-6">
                                <SiteMenuExplorer
                                    items={menuItems}
                                    accentColor={FAMILY_BERRY}
                                    variant="cards"
                                    layout={config.menuLayout ?? "cards"}
                                    title={t("fullMenuTitle")}
                                    subtitle={t("fullMenuSubtitle")}
                                />
                            </div>
                        ) : null}
                    </div>
                </section>
            ) : null}

            {config.sections.timeline !== false ? (
                <section className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]">
                    <div className="mx-auto max-w-[1360px] space-y-12">
                        <div className="text-center max-w-2xl mx-auto">
                            <h2
                                className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                                style={{ color: FAMILY_CARAMEL }}
                            >
                                {cc.timelineTitle || t("timelineTitle")}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {processSteps.map((step, idx) => {
                                const imgFirst = idx < 2;
                                const textBlock = (
                                    <div className="space-y-1">
                                        {!imgFirst ? (
                                            <p
                                                className="lunarossa-display text-[48px] leading-none"
                                                style={{
                                                    color: FAMILY_CARAMEL,
                                                }}
                                            >
                                                {step.num}
                                            </p>
                                        ) : null}
                                        <p className="text-xs font-bold uppercase tracking-wider text-[#8F213E]">
                                            {step.eyebrow}
                                        </p>
                                        <h5
                                            className="lunarossa-display text-[28px] uppercase leading-none"
                                            style={{ color: FAMILY_CARAMEL }}
                                        >
                                            {step.title}
                                        </h5>
                                        {imgFirst ? (
                                            <p
                                                className="lunarossa-display text-[48px] leading-none pt-1"
                                                style={{
                                                    color: FAMILY_CARAMEL,
                                                }}
                                            >
                                                {step.num}
                                            </p>
                                        ) : null}
                                    </div>
                                );
                                const imgBlock = (
                                    <div className="aspect-[4/3] overflow-hidden rounded-[12px] border border-[#F2E4D8]">
                                        <img
                                            src={step.img}
                                            alt={step.title}
                                            className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                                        />
                                    </div>
                                );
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
                                                {imgBlock}
                                                {textBlock}
                                            </>
                                        ) : (
                                            <>
                                                {textBlock}
                                                {imgBlock}
                                            </>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            ) : null}

            {config.sections.whyChoose !== false ? (
                <section
                    ref={servicesRef}
                    className="bg-[#FFF6EE] py-16 sm:py-24 px-4 sm:px-8 border-t border-[#EBD8C8]"
                >
                    <div className="mx-auto max-w-[1360px] space-y-10">
                        <h2
                            className="lunarossa-display text-4xl sm:text-5xl lg:text-[60px] uppercase leading-[0.92] tracking-[-1px]"
                            style={{ color: FAMILY_CARAMEL }}
                        >
                            {cc.whyChooseTitle || t("whyChooseTitle")}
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
                                    {cc.whyChooseEyebrow ||
                                        t("whyChooseEyebrow")}
                                </p>
                                <p className="mt-2 text-sm text-[#7A7A7A] leading-relaxed">
                                    {t("servicesHint")}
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
                                                color: FAMILY_CARAMEL,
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
        </>
    );
}
