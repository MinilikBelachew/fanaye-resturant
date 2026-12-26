"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Check,
    Eye,
    Monitor,
    Pencil,
    Rocket,
    Smartphone,
    Sparkles,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PublicMenuItem, TenantProfile } from "@/context/services/siteApi";
import SiteTemplateRenderer from "@/domains/site/templates/SiteTemplateRenderer";
import {
    WEBSITE_TEMPLATES,
    resolveTemplateConfig,
    type WebsiteTemplateId,
    type WebsiteTemplateMeta,
} from "@/domains/site/templates/restaurantTemplates";

export default function WebsiteTemplatePicker({
    slug,
    tenantName,
    activeTemplateId,
    draftData,
    profile,
    menuItems = [],
    busy,
    onApply,
    onCancel,
}: {
    slug?: string | null;
    tenantName: string;
    activeTemplateId?: WebsiteTemplateId;
    draftData?: Record<string, unknown> | null;
    profile?: TenantProfile | null;
    menuItems?: PublicMenuItem[];
    busy?: boolean;
    onApply: (
        templateId: WebsiteTemplateId,
        action: "customize" | "publish",
    ) => void;
    onCancel?: () => void;
}) {
    const t = useTranslations("websiteStudio");
    const [selectedId, setSelectedId] = useState<WebsiteTemplateId>(
        activeTemplateId ?? "modern-bistro",
    );
    const [previewTemplate, setPreviewTemplate] =
        useState<WebsiteTemplateMeta | null>(null);
    const [previewViewport, setPreviewViewport] = useState<
        "desktop" | "mobile"
    >("desktop");

    return (
        <div className="flex flex-col gap-3 pb-4 sm:gap-6 sm:pb-12">
            {/* Header — compact on mobile so all 5 cards fit first viewport */}
            <div className="flex flex-col gap-2 sm:gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 text-[10px] font-normal text-orange-600 dark:text-orange-400 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-[11px] sm:font-medium">
                        <Sparkles className="size-2.5 sm:size-3" />
                        <span>{t("badge5Websites")}</span>
                    </span>
                    <h1 className="mt-1.5 text-base font-medium tracking-tight text-foreground sm:mt-2 sm:text-2xl sm:font-bold">
                        {t("chooseWebsiteFor", { name: tenantName })}
                    </h1>
                    <p className="mt-0.5 hidden text-sm text-muted-foreground sm:mt-1 sm:block">
                        {t("pickerSubtitle")}
                    </p>
                </div>

                {onCancel ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onCancel}
                        className="self-start rounded-full h-7 px-2.5 text-[11px] font-normal sm:h-8 sm:self-auto sm:text-xs sm:font-medium"
                    >
                        {t("backToCustomizer")}
                    </Button>
                ) : null}
            </div>

            {/* 5 Website Cards — 2-col on mobile so they fit the first screen */}
            <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                {WEBSITE_TEMPLATES.map(tpl => {
                    const isSelected = selectedId === tpl.id;
                    const isCurrent = activeTemplateId === tpl.id;
                    const cfg = resolveTemplateConfig(tpl.id, draftData);

                    return (
                        <div
                            key={tpl.id}
                            onClick={() => setSelectedId(tpl.id)}
                            className={cn(
                                "group cursor-pointer overflow-hidden rounded-xl border bg-card transition-all duration-200 flex flex-col justify-between sm:rounded-2xl",
                                isSelected
                                    ? "border-orange-500 ring-1 ring-orange-500/30 shadow-md sm:ring-2 sm:shadow-lg"
                                    : "border-border hover:border-foreground/30 hover:shadow-md",
                            )}
                        >
                            <div>
                                {/* Visual Hero Thumbnail */}
                                <div className="relative aspect-[16/9] w-full overflow-hidden bg-stone-900 sm:aspect-[16/10]">
                                    <img
                                        src={cfg.heroImageUrl}
                                        alt={t(`templates.${tpl.id}.name`)}
                                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                                    <div className="absolute top-1.5 left-1.5 flex items-center gap-1 sm:top-3 sm:left-3 sm:gap-2">
                                        <span className="rounded-full bg-black/65 backdrop-blur-md px-1.5 py-0.5 text-[8px] font-normal text-white border border-white/15 sm:px-2.5 sm:text-[10px] sm:font-medium">
                                            {t(`templates.${tpl.id}.category`)}
                                        </span>
                                        {isCurrent ? (
                                            <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[8px] font-medium text-white sm:px-2.5 sm:text-[10px]">
                                                {t("activeBadge")}
                                            </span>
                                        ) : null}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();
                                            setPreviewTemplate(tpl);
                                        }}
                                        className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-normal text-stone-900 shadow-sm hover:bg-white sm:top-3 sm:right-3 sm:gap-1 sm:px-2.5 sm:py-1 sm:text-[11px] sm:font-medium"
                                    >
                                        <Eye className="size-2.5 sm:size-3" />
                                        <span className="hidden xs:inline sm:inline">
                                            {t("previewBtn")}
                                        </span>
                                    </button>

                                    <div className="absolute bottom-1.5 left-1.5 right-1.5 text-white sm:bottom-3 sm:left-3 sm:right-3">
                                        <div className="flex items-center gap-1.5">
                                            <span
                                                className="size-2 rounded-full ring-1 ring-white/40 shrink-0 sm:size-2.5 sm:ring-2"
                                                style={{
                                                    backgroundColor:
                                                        cfg.accentColor,
                                                }}
                                            />
                                            <h3 className="text-[11px] font-medium leading-tight truncate sm:text-base sm:font-bold">
                                                {t(`templates.${tpl.id}.name`)}
                                            </h3>
                                        </div>
                                        <p className="mt-0.5 hidden text-[11px] text-white/80 line-clamp-1 sm:block">
                                            {t(`templates.${tpl.id}.vibe`)}
                                        </p>
                                    </div>
                                </div>

                                <div className="hidden p-4 space-y-2 sm:block">
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        {t(`templates.${tpl.id}.tagline`)}
                                    </p>
                                </div>
                            </div>

                            <div className="px-1.5 pb-1.5 pt-1 border-t border-border/60 flex items-center gap-1 sm:px-4 sm:pb-4 sm:pt-2 sm:gap-2">
                                <Button
                                    type="button"
                                    variant={isSelected ? "default" : "outline"}
                                    size="sm"
                                    disabled={busy}
                                    onClick={e => {
                                        e.stopPropagation();
                                        onApply(tpl.id, "customize");
                                    }}
                                    className="flex-1 rounded-lg h-7 px-1.5 text-[10px] font-normal gap-1 sm:rounded-xl sm:h-8 sm:text-xs sm:font-medium sm:gap-1.5"
                                >
                                    {busy && isSelected ? (
                                        <RestorchSpinner className="size-3" />
                                    ) : (
                                        <Pencil className="size-3" />
                                    )}
                                    <span>{t("customizeBtn")}</span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={busy}
                                    onClick={e => {
                                        e.stopPropagation();
                                        onApply(tpl.id, "publish");
                                    }}
                                    className="rounded-lg h-7 px-1.5 text-[10px] font-normal gap-1 sm:rounded-xl sm:h-8 sm:text-xs sm:font-medium sm:gap-1.5"
                                >
                                    <Rocket className="size-3" />
                                    <span className="hidden sm:inline">
                                        {t("publishBtn")}
                                    </span>
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Full-screen Live Preview Modal */}
            {previewTemplate ? (
                <div className="fixed inset-0 z-50 flex flex-col bg-background">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 sm:gap-3 sm:px-6 sm:py-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                            <span className="text-xs font-medium sm:text-sm sm:font-bold">
                                {t(`templates.${previewTemplate.id}.name`)}
                            </span>
                            <span className="hidden sm:inline text-xs text-muted-foreground">
                                {t("previewingWith", { name: tenantName })}
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2">
                            <div className="flex items-center rounded-lg border border-border bg-background p-0.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPreviewViewport("desktop")
                                    }
                                    className={cn(
                                        "rounded-md p-1.5 transition",
                                        previewViewport === "desktop"
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground",
                                    )}
                                    title={t("desktopViewport")}
                                >
                                    <Monitor className="size-3.5 sm:size-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewViewport("mobile")}
                                    className={cn(
                                        "rounded-md p-1.5 transition",
                                        previewViewport === "mobile"
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground",
                                    )}
                                    title={t("mobileViewport")}
                                >
                                    <Smartphone className="size-3.5 sm:size-4" />
                                </button>
                            </div>

                            <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                    const id = previewTemplate.id;
                                    setPreviewTemplate(null);
                                    onApply(id, "customize");
                                }}
                                className="rounded-xl gap-1 h-7 px-2 text-[11px] font-normal sm:h-8 sm:gap-1.5 sm:text-xs sm:font-medium"
                            >
                                <Check className="size-3" />
                                <span>{t("useThisWebsite")}</span>
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7 sm:size-9"
                                onClick={() => setPreviewTemplate(null)}
                            >
                                <X className="size-3.5 sm:size-4" />
                            </Button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto bg-muted/40 p-0 sm:p-6 flex justify-center">
                        <div
                            className={cn(
                                "@container w-full overflow-x-hidden bg-white transition-all",
                                previewViewport === "mobile"
                                    ? "max-w-[390px] rounded-3xl border border-border my-2"
                                    : "max-w-7xl rounded-2xl border border-border",
                            )}
                        >
                            <SiteTemplateRenderer
                                templateId={previewTemplate.id}
                                slug={slug}
                                tenantName={tenantName}
                                config={resolveTemplateConfig(
                                    previewTemplate.id,
                                    draftData,
                                )}
                                profile={profile}
                                menuItems={menuItems}
                            />
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
