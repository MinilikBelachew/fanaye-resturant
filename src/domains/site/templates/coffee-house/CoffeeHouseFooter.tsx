"use client";

import { useTranslations } from "next-intl";
import type { SiteTemplateRenderProps } from "../restaurantTemplates";
import { SocialLinks } from "../shared";

export function CoffeeHouseFooter({
    tenantName,
    config,
    profile,
    sand,
}: {
    tenantName: string;
    config: SiteTemplateRenderProps["config"];
    profile: SiteTemplateRenderProps["profile"];
    sand: string;
}) {
    const t = useTranslations("siteTemplates.coffeeHouse");
    const tc = useTranslations("siteTemplates.common");
    const cc = config.customCopy ?? {};

    return (
        <>
            {config.sections.contact && config.sections.hours !== false ? (
                <section className="relative bg-[#110E0C] text-[#F4EDE2] py-20 sm:py-28 overflow-hidden">
                    <img
                        src={config.galleryImages[2] || config.heroImageUrl}
                        alt={tenantName}
                        className="absolute inset-0 h-full w-full object-cover opacity-25"
                    />
                    <div className="relative z-10 mx-auto max-w-[1400px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                        <div className="lg:col-span-6 space-y-5">
                            <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                                {cc.hoursEyebrow || t("hoursEyebrow")}
                            </p>
                            <h2 className="sumac-serif text-4xl sm:text-6xl font-semibold leading-[1.05]">
                                {cc.hoursTitle || t("hoursTitle")}
                            </h2>
                            <p className="text-[16px] text-[#F4EDE2]/80 max-w-md leading-relaxed">
                                {profile?.tagline || t("footerTaglineFallback")}
                            </p>
                            <a
                                href="#menu"
                                className="inline-block rounded-full px-6 py-3 text-[14px] font-medium text-[#110E0C]"
                                style={{ backgroundColor: sand }}
                            >
                                {config.ctaLabel || t("seeTheMenu")}
                            </a>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="rounded-[4px] bg-[#110E0C]/80 backdrop-blur-md border border-[#F4EDE2]/14 p-8 space-y-5">
                                <p className="sumac-mono text-[11px] uppercase tracking-[0.12em] text-[#9A9188]">
                                    {t("hoursLocationHeading")}
                                </p>
                                <div className="divide-y divide-[#F4EDE2]/12 text-sm">
                                    {profile?.hours ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                {tc("hoursLabel")}
                                            </span>
                                            <span className="font-medium text-[#F4EDE2]">
                                                {profile.hours}
                                            </span>
                                        </div>
                                    ) : null}
                                    {profile?.address ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                {tc("addressLabel")}
                                            </span>
                                            <span className="font-medium text-[#F4EDE2] text-right">
                                                {profile.address}
                                            </span>
                                        </div>
                                    ) : null}
                                    {profile?.phone ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                {tc("phoneLabel")}
                                            </span>
                                            <a
                                                href={`tel:${profile.phone}`}
                                                className="font-medium hover:underline"
                                                style={{ color: sand }}
                                            >
                                                {profile.phone}
                                            </a>
                                        </div>
                                    ) : null}
                                    {profile?.email ? (
                                        <div className="py-3 flex justify-between gap-4">
                                            <span className="text-[#9A9188]">
                                                {tc("emailLabel")}
                                            </span>
                                            <a
                                                href={`mailto:${profile.email}`}
                                                className="font-medium hover:underline"
                                                style={{ color: sand }}
                                            >
                                                {profile.email}
                                            </a>
                                        </div>
                                    ) : null}
                                </div>
                                <SocialLinks profile={profile} isDark />
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}

            <footer className="bg-[#110E0C] text-[#F4EDE2] pt-14 pb-6 border-t border-[#F4EDE2]/10 overflow-hidden">
                <div className="mx-auto max-w-[1400px] px-5 sm:px-8 space-y-12">
                    <div className="flex flex-wrap items-center justify-between gap-4 sumac-mono text-[11px] uppercase tracking-[0.08em] text-[#9A9188]">
                        <span>
                            © {new Date().getFullYear()} {tenantName}
                        </span>
                        <span>{profile?.hours || t("freshRoastDaily")}</span>
                    </div>
                    <p
                        className="sumac-serif text-[16vw] font-bold uppercase leading-[0.8] tracking-[-0.03em] text-center select-none pointer-events-none"
                        style={{ color: "rgba(244, 237, 226, 0.04)" }}
                    >
                        {tenantName}
                    </p>
                </div>
            </footer>
        </>
    );
}
