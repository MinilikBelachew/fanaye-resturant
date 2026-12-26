"use client";

import { Building2, Palette } from "lucide-react";
import type { PublicMenuItem, TenantProfile } from "@/context/services/siteApi";
import type {
    PerTemplateConfig,
    WebsiteTemplateId,
} from "@/domains/site/templates/restaurantTemplates";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { CustomizerBusinessSidebar } from "./customizer/CustomizerBusinessSidebar";
import { CustomizerTemplateSidebar } from "./customizer/CustomizerTemplateSidebar";
import {
    CustomizerLivePreviewPane,
    CustomizerTopToolbar,
} from "./customizer/CustomizerToolbarAndPreview";
import {
    useTemplateCustomizer,
    type BranchFallbackData,
} from "./customizer/useTemplateCustomizer";

export interface CustomizationData {
    config: PerTemplateConfig;
    profile: TenantProfile;
}

interface TemplateCustomizerProps {
    templateId: WebsiteTemplateId;
    slug?: string | null;
    tenantName: string;
    branchName?: string | null;
    branchData?: BranchFallbackData | null;
    initialConfig: PerTemplateConfig;
    initialProfile?: TenantProfile | null;
    menuItems?: PublicMenuItem[];
    publicUrl?: string | null;
    isPublished?: boolean;
    busy?: boolean;
    publishing?: boolean;
    onSave: (data: CustomizationData) => Promise<void>;
    onPublish: (data: CustomizationData) => Promise<void>;
    onBack: () => void;
}

export default function TemplateCustomizer({
    templateId,
    slug,
    tenantName,
    branchData,
    initialConfig,
    initialProfile,
    menuItems = [],
    publicUrl,
    isPublished,
    busy,
    publishing,
    onSave,
    onPublish,
    onBack,
}: TemplateCustomizerProps) {
    const t = useTranslations("websiteStudio");
    const state = useTemplateCustomizer({
        templateId,
        branchData,
        initialConfig,
        initialProfile,
    });

    return (
        <div className="flex h-[calc(100svh-4.5rem)] flex-col bg-background overflow-hidden">
            <CustomizerTopToolbar
                state={state}
                publicUrl={publicUrl}
                isPublished={isPublished}
                busy={busy}
                publishing={publishing}
                onSave={() =>
                    void onSave({
                        config: state.config,
                        profile: state.profile,
                    })
                }
                onPublish={() =>
                    void onPublish({
                        config: state.config,
                        profile: state.profile,
                    })
                }
                onBack={onBack}
            />

            <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
                {!state.isFullPreview ? (
                    <aside className="w-full lg:w-[320px] shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-col min-h-0">
                        <div className="grid grid-cols-2 border-b border-border p-1 gap-1 bg-muted/30">
                            <button
                                type="button"
                                onClick={() => state.setActiveTab("template")}
                                className={cn(
                                    "flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-normal transition sm:gap-1.5 sm:py-2 sm:text-xs sm:font-medium",
                                    state.activeTab === "template"
                                        ? "bg-background text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Palette className="size-3" />
                                <span>{t("tabThisWebsite")}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => state.setActiveTab("business")}
                                className={cn(
                                    "flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-normal transition sm:gap-1.5 sm:py-2 sm:text-xs sm:font-medium",
                                    state.activeTab === "business"
                                        ? "bg-background text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Building2 className="size-3" />
                                <span>{t("tabRestaurantInfo")}</span>
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-4 sm:p-4 sm:space-y-5">
                            {state.activeTab === "template" ? (
                                <CustomizerTemplateSidebar
                                    state={state}
                                    branchData={branchData}
                                />
                            ) : (
                                <CustomizerBusinessSidebar state={state} />
                            )}
                        </div>
                    </aside>
                ) : null}

                <CustomizerLivePreviewPane
                    templateId={templateId}
                    slug={slug}
                    tenantName={tenantName}
                    menuItems={menuItems}
                    state={state}
                />
            </div>
        </div>
    );
}
