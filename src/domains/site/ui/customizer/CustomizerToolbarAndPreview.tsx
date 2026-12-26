"use client";

import {
    ArrowLeft,
    ExternalLink,
    Maximize2,
    Minimize2,
    Monitor,
    Rocket,
    Save,
    Smartphone,
    Tablet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import type { PublicMenuItem } from "@/context/services/siteApi";
import SiteTemplateRenderer from "@/domains/site/templates/SiteTemplateRenderer";
import type { WebsiteTemplateId } from "@/domains/site/templates/restaurantTemplates";
import { buildPublicSiteHost } from "@/lib/publicSiteUrl";
import { cn } from "@/lib/utils";
import type { TemplateCustomizerState } from "./useTemplateCustomizer";

export function CustomizerTopToolbar({
    state,
    publicUrl,
    isPublished,
    busy,
    publishing,
    onSave,
    onPublish,
    onBack,
}: {
    state: TemplateCustomizerState;
    publicUrl?: string | null;
    isPublished?: boolean;
    busy?: boolean;
    publishing?: boolean;
    onSave: () => void;
    onPublish: () => void;
    onBack: () => void;
}) {
    const t = useTranslations("websiteStudio");
    const tplName = t(`templates.${state.templateMeta.id}.name`);
    return (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onBack}
                    className="gap-1 rounded-xl h-7 px-2 text-[11px] font-normal sm:h-8 sm:gap-1.5 sm:text-xs"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>{t("backWebsites")}</span>
                </Button>
                <div className="h-4 w-px bg-border shrink-0" />
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                        <h1 className="text-[12px] font-medium text-foreground sm:text-sm truncate">
                            {tplName}
                        </h1>
                        {isPublished ? (
                            <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
                                {t("statusLive")}
                            </span>
                        ) : (
                            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-medium text-amber-600 dark:text-amber-400">
                                {t("statusDraft")}
                            </span>
                        )}
                    </div>
                    <p className="text-[10px] font-normal text-muted-foreground truncate">
                        {t("customizingSeparately", { name: tplName })}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="hidden md:flex items-center rounded-xl border border-border bg-background p-0.5 mr-2">
                    {(
                        [
                            { id: "desktop", icon: Monitor },
                            { id: "tablet", icon: Tablet },
                            { id: "mobile", icon: Smartphone },
                        ] as const
                    ).map(({ id, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => state.setViewport(id)}
                            className={cn(
                                "rounded-lg p-1.5 transition",
                                state.viewport === id
                                    ? "bg-secondary text-foreground"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                            title={id}
                            aria-label={t(`viewport_${id}`)}
                        >
                            <Icon className="size-4" />
                        </button>
                    ))}
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => state.setIsFullPreview(v => !v)}
                    className="rounded-xl gap-1 h-7 px-2 text-[10px] font-normal sm:h-8 sm:gap-1.5 sm:text-xs sm:font-medium"
                >
                    {state.isFullPreview ? (
                        <>
                            <Minimize2 className="size-3" />
                            <span>{t("showEditor")}</span>
                        </>
                    ) : (
                        <>
                            <Maximize2 className="size-3" />
                            <span className="hidden sm:inline">
                                {t("fullPreview")}
                            </span>
                        </>
                    )}
                </Button>

                {publicUrl && isPublished ? (
                    <a
                        href={publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-border px-2 py-1 text-[10px] font-normal hover:bg-secondary sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs sm:font-medium"
                    >
                        <span>{t("viewLive")}</span>
                        <ExternalLink className="size-3" />
                    </a>
                ) : null}

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy || publishing}
                    onClick={onSave}
                    className="rounded-xl gap-1 h-7 px-2 text-[10px] font-normal sm:h-8 sm:gap-1.5 sm:text-xs sm:font-medium"
                >
                    {busy ? (
                        <RestorchSpinner className="size-3" />
                    ) : (
                        <Save className="size-3" />
                    )}
                    <span>{t("saveDraft")}</span>
                </Button>

                <Button
                    type="button"
                    size="sm"
                    disabled={busy || publishing}
                    onClick={onPublish}
                    className="rounded-xl gap-1 h-7 px-2 text-[10px] font-normal bg-orange-600 hover:bg-orange-700 text-white sm:h-8 sm:gap-1.5 sm:text-xs sm:font-medium"
                >
                    {publishing ? (
                        <RestorchSpinner className="size-3" />
                    ) : (
                        <Rocket className="size-3" />
                    )}
                    <span>{t("publish")}</span>
                </Button>
            </div>
        </header>
    );
}

export function CustomizerLivePreviewPane({
    templateId,
    slug,
    tenantName,
    menuItems,
    state,
}: {
    templateId: WebsiteTemplateId;
    slug?: string | null;
    tenantName: string;
    menuItems: PublicMenuItem[];
    state: TemplateCustomizerState;
}) {
    const t = useTranslations("websiteStudio");
    return (
        <main className="flex-1 overflow-y-auto bg-muted/40 p-2 sm:p-5 flex justify-center">
            <div
                className={cn(
                    "@container w-full overflow-hidden bg-background border border-border transition-all h-fit",
                    state.viewport === "mobile"
                        ? "max-w-[390px] rounded-[28px]"
                        : state.viewport === "tablet"
                          ? "max-w-[768px] rounded-2xl"
                          : "max-w-full rounded-2xl",
                )}
            >
                <div className="flex items-center justify-between border-b border-border bg-muted/60 px-3.5 py-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                        <span className="size-2.5 rounded-full bg-rose-400/80" />
                        <span className="size-2.5 rounded-full bg-amber-400/80" />
                        <span className="size-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="font-mono truncate max-w-[220px] sm:max-w-sm">
                        {buildPublicSiteHost(slug || "preview")}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider">
                        {t(`viewport_${state.viewport}`)}
                    </span>
                </div>
                <SiteTemplateRenderer
                    templateId={templateId}
                    slug={slug}
                    tenantName={tenantName}
                    config={state.config}
                    profile={state.profile}
                    menuItems={menuItems}
                />
            </div>
        </main>
    );
}
