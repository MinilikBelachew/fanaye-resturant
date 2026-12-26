"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { TenantProfile } from "@/context/services/siteApi";
import {
    getTemplate,
    type PerTemplateConfig,
    type TemplateCustomCopy,
    type WebsiteTemplateId,
} from "@/domains/site/templates/restaurantTemplates";

export interface BranchFallbackData {
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    managerName?: string | null;
}

export function useTemplateCustomizer({
    templateId,
    branchData,
    initialConfig,
    initialProfile,
}: {
    templateId: WebsiteTemplateId;
    branchData?: BranchFallbackData | null;
    initialConfig: PerTemplateConfig;
    initialProfile?: TenantProfile | null;
}) {
    const t = useTranslations("websiteStudio");
    const templateMeta = getTemplate(templateId);

    const [activeTab, setActiveTab] = useState<"template" | "business">(
        "template",
    );
    const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">(
        "desktop",
    );
    const [isFullPreview, setIsFullPreview] = useState(false);

    const [config, setConfig] = useState<PerTemplateConfig>({
        ...initialConfig,
        managerName: initialConfig.managerName || branchData?.managerName || "",
    });
    const [profile, setProfile] = useState<TenantProfile>({
        tagline: initialProfile?.tagline ?? "",
        story: initialProfile?.story ?? "",
        phone: initialProfile?.phone ?? branchData?.phone ?? "",
        email: initialProfile?.email ?? branchData?.email ?? "",
        address: initialProfile?.address ?? branchData?.address ?? "",
        city: initialProfile?.city ?? branchData?.city ?? "",
        hours: initialProfile?.hours ?? t("defaultHours"),
        instagram: initialProfile?.instagram ?? "",
        facebook: initialProfile?.facebook ?? "",
        tiktok: initialProfile?.tiktok ?? "",
        telegram: initialProfile?.telegram ?? "",
    });

    const handleResetTemplate = () => {
        setConfig(templateMeta.defaultConfig);
    };

    const customCopy: TemplateCustomCopy = config.customCopy ?? {};
    const updateCustomCopy = (patch: Partial<TemplateCustomCopy>) => {
        setConfig(prev => ({
            ...prev,
            customCopy: {
                ...(prev.customCopy ?? {}),
                ...patch,
            },
        }));
    };

    const updateStatSlot = (
        idx: number,
        field: "num" | "label",
        val: string,
    ) => {
        const cur = customCopy.stats?.[idx] ?? { num: "", label: "" };
        const base = customCopy.stats ?? [
            { num: "", label: "" },
            { num: "", label: "" },
            { num: "", label: "" },
            { num: "", label: "" },
        ];
        const next = [...base];
        next[idx] = { ...cur, [field]: val };
        updateCustomCopy({ stats: next });
    };

    const updateHighlightSlot = (
        idx: number,
        field: "title" | "desc",
        val: string,
    ) => {
        const cur = customCopy.highlights?.[idx] ?? {
            title: "",
            desc: "",
            tag: "",
        };
        const base = customCopy.highlights ?? [
            { title: "", desc: "", tag: "" },
            { title: "", desc: "", tag: "" },
            { title: "", desc: "", tag: "" },
            { title: "", desc: "", tag: "" },
        ];
        const next = [...base];
        next[idx] = { ...cur, [field]: val };
        updateCustomCopy({ highlights: next });
    };

    return {
        templateMeta,
        activeTab,
        setActiveTab,
        viewport,
        setViewport,
        isFullPreview,
        setIsFullPreview,
        config,
        setConfig,
        profile,
        setProfile,
        customCopy,
        handleResetTemplate,
        updateCustomCopy,
        updateStatSlot,
        updateHighlightSlot,
    };
}

export type TemplateCustomizerState = ReturnType<typeof useTemplateCustomizer>;
