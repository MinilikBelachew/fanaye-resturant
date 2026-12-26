"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Utensils } from "lucide-react";
import { formatEtb } from "@/lib/money";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { DishImageOrPlaceholder, SocialLinks } from "../shared";
import {
    FAMILY_BERRY,
    FAMILY_CARAMEL,
    type MenuDishItem,
} from "./familyKitchenData";

export function FamilyKitchenFooterAndModal({
    tenantName,
    config,
    profile,
    menuItems,
    selectedDish,
    onCloseDish,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    profile: SiteTemplateRenderProps["profile"];
    menuItems: SiteTemplateRenderProps["menuItems"];
    selectedDish: MenuDishItem | null;
    onCloseDish: () => void;
}) {
    const t = useTranslations("siteTemplates.familyKitchen");
    const tc = useTranslations("siteTemplates.common");
    return (
        <>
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
                                    {t("exploreHeading")}
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-xs uppercase font-medium">
                                    <a href="#top" className="hover:opacity-75">
                                        {tc("home")}
                                    </a>
                                    <a
                                        href="#about"
                                        className="hover:opacity-75"
                                    >
                                        {tc("about")}
                                    </a>
                                    <a
                                        href="#menu"
                                        className="hover:opacity-75"
                                    >
                                        {tc("menu")}
                                    </a>
                                    <a
                                        href="#gallery"
                                        className="hover:opacity-75"
                                    >
                                        {tc("gallery")}
                                    </a>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-white/60">
                                    {t("signatureDishesHeading")}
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
                                    {t("contactHeading")}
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
                            © {new Date().getFullYear()} {tenantName}.{" "}
                            {tc("allRightsReserved")}
                        </div>
                    </div>
                </footer>
            ) : null}

            {selectedDish ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    onClick={onCloseDish}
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
                                style={{ color: FAMILY_CARAMEL }}
                            >
                                {selectedDish.name}
                            </h3>
                            <p className="text-sm text-[#3B3B3B] leading-relaxed">
                                {selectedDish.description ||
                                    t("dishDescFallback")}
                            </p>
                            <p
                                className="text-2xl font-bold"
                                style={{ color: FAMILY_CARAMEL }}
                            >
                                {formatEtb(Number(selectedDish.price))}
                            </p>
                            <div className="divide-y divide-[#EBD8C8] border-y border-[#EBD8C8] text-xs">
                                <div className="py-2 flex justify-between">
                                    <span className="font-semibold uppercase text-[#7A7A7A]">
                                        {t("categoryLabel")}
                                    </span>
                                    <span className="font-bold uppercase">
                                        {selectedDish.categoryName ||
                                            t("houseSpecial")}
                                    </span>
                                </div>
                                <div className="py-2 flex justify-between">
                                    <span className="font-semibold uppercase text-[#7A7A7A]">
                                        {t("preparationLabel")}
                                    </span>
                                    <span className="font-bold uppercase">
                                        {t("freshToOrder")}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onCloseDish}
                                className="rounded-[10px] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white cursor-pointer"
                                style={{ backgroundColor: FAMILY_BERRY }}
                            >
                                {t("closeDetails")}
                            </button>
                        </div>
                    </motion.div>
                </div>
            ) : null}
        </>
    );
}
