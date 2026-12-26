"use client";

import { useState } from "react";
import Image from "next/image";
import { Sparkles, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

export default function LandingLogoShowcase() {
    const t = useTranslations("landingExtra.logos");
    const [selectedLogo, setSelectedLogo] = useState<number>(0);

    const systemLogos = [
        {
            id: 1,
            num: "01",
            name: t("items.1.name"),
            shortName: t("items.1.shortName"),
            file: "/media/logos/system_logo_1_unified_timeline.svg",
            coreSystemPillar: t("items.1.pillar"),
            description: t("items.1.description"),
            systemRole: t("items.1.role"),
            accent: t("items.1.accent"),
        },
        {
            id: 2,
            num: "02",
            name: t("items.2.name"),
            shortName: t("items.2.shortName"),
            file: "/media/logos/system_logo_2_station_dispatch.svg",
            coreSystemPillar: t("items.2.pillar"),
            description: t("items.2.description"),
            systemRole: t("items.2.role"),
            accent: t("items.2.accent"),
        },
        {
            id: 3,
            num: "03",
            name: t("items.3.name"),
            shortName: t("items.3.shortName"),
            file: "/media/logos/system_logo_3_tinaverify_custody.svg",
            coreSystemPillar: t("items.3.pillar"),
            description: t("items.3.description"),
            systemRole: t("items.3.role"),
            accent: t("items.3.accent"),
        },
        {
            id: 4,
            num: "04",
            name: t("items.4.name"),
            shortName: t("items.4.shortName"),
            file: "/media/logos/system_logo_4_fanaye_beacon.svg",
            coreSystemPillar: t("items.4.pillar"),
            description: t("items.4.description"),
            systemRole: t("items.4.role"),
            accent: t("items.4.accent"),
        },
        {
            id: 5,
            num: "05",
            name: t("items.5.name"),
            shortName: t("items.5.shortName"),
            file: "/media/logos/system_logo_5_kinetic_flow.svg",
            coreSystemPillar: t("items.5.pillar"),
            description: t("items.5.description"),
            systemRole: t("items.5.role"),
            accent: t("items.5.accent"),
        },
    ];

    const current = systemLogos[selectedLogo];

    return (
        <section
            id="logos"
            className="relative py-12 md:py-16 border-t border-border/60 bg-secondary/20"
        >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-0.5 text-[11px] font-medium text-muted-foreground">
                        <Sparkles className="size-3" />
                        <span>{t("badge")}</span>
                    </div>
                    <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                        {t("titlePrefix")}
                        <span className="text-foreground">
                            {t("titleHighlight")}
                        </span>
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
                        {t("description")}
                    </p>
                </div>

                {/* Selected Logo Featured Deep Dive Card */}
                <div className="mt-8 rounded-2xl border border-border bg-gradient-to-r from-card via-card to-card p-5 sm:p-7 backdrop-blur-xl">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                        <div className="md:col-span-3 flex justify-center">
                            <div className="relative size-28 rounded-2xl border border-border bg-background p-3 flex items-center justify-center">
                                <Image
                                    src={current.file}
                                    alt={current.name}
                                    fill
                                    className="object-contain p-3"
                                />
                            </div>
                        </div>

                        <div className="md:col-span-9 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-foreground">
                                    {t("systemLogoLabel")} {current.num}
                                </span>
                                <span className="rounded-full bg-secondary px-2 py-0.2 text-[10px] font-semibold text-muted-foreground">
                                    {current.systemRole}
                                </span>
                                <span className="rounded-full bg-secondary px-2 py-0.2 text-[10px] font-semibold text-foreground">
                                    {t("selectedForReview")}
                                </span>
                            </div>

                            <h3 className="text-lg sm:text-xl font-bold text-foreground">
                                {current.name}
                            </h3>

                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                {current.description}
                            </p>

                            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
                                <div>
                                    <span className="text-[10px] text-muted-foreground block">
                                        {t("systemPillarLabel")}
                                    </span>
                                    <span className="font-bold text-foreground">
                                        {current.coreSystemPillar}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-muted-foreground block">
                                        {t("paletteLabel")}
                                    </span>
                                    <span className="font-semibold text-foreground">
                                        {current.accent}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 5 System Logo Cards Selection Bar */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {systemLogos.map((opt, idx) => {
                        const isSelected = selectedLogo === idx;
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setSelectedLogo(idx)}
                                className={cn(
                                    "flex flex-col items-center justify-between rounded-xl border p-3 backdrop-blur-md transition-all cursor-pointer text-center",
                                    isSelected
                                        ? "border-foreground/30 bg-secondary ring-1 ring-foreground/15"
                                        : "border-border/70 bg-card/70 hover:border-border hover:bg-secondary/60",
                                )}
                            >
                                <div className="flex w-full items-center justify-between text-[10px] font-mono text-muted-foreground">
                                    <span>{opt.num}</span>
                                    {isSelected && (
                                        <Check className="size-3 text-foreground" />
                                    )}
                                </div>

                                <div className="relative size-16 my-2 transition-transform hover:scale-105">
                                    <Image
                                        src={opt.file}
                                        alt={opt.name}
                                        fill
                                        className="object-contain"
                                    />
                                </div>

                                <div className="w-full">
                                    <p className="text-xs font-bold text-foreground line-clamp-1">
                                        {opt.shortName}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">
                                        {opt.systemRole}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
