"use client";

import { Layers, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadField } from "@/domains/site/puck/ImageUploadField";
import type { TemplateCustomCopy } from "@/domains/site/templates/restaurantTemplates";
import { cn } from "@/lib/utils";
import {
    CUSTOM_COPY_TEXT_FIELDS,
    MENU_LAYOUT_OPTIONS,
    SECTION_LABELS,
} from "./customizerConstants";
import type {
    BranchFallbackData,
    TemplateCustomizerState,
} from "./useTemplateCustomizer";

export function CustomizerTemplateSidebar({
    state,
    branchData,
}: {
    state: TemplateCustomizerState;
    branchData?: BranchFallbackData | null;
}) {
    const t = useTranslations("websiteStudio");
    const {
        templateMeta,
        config,
        setConfig,
        customCopy,
        handleResetTemplate,
        updateCustomCopy,
        updateStatSlot,
        updateHighlightSlot,
    } = state;

    return (
        <>
            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("accentColor")}
                    </Label>
                    <button
                        type="button"
                        onClick={handleResetTemplate}
                        className="inline-flex items-center gap-1 text-[10px] font-normal text-muted-foreground hover:text-foreground"
                    >
                        <RotateCcw className="size-2.5" />
                        <span>{t("resetDefaults")}</span>
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    {templateMeta.accentPresets.map(hex => (
                        <button
                            key={hex}
                            type="button"
                            onClick={() =>
                                setConfig(prev => ({
                                    ...prev,
                                    accentColor: hex,
                                }))
                            }
                            className={cn(
                                "size-7 rounded-full border-2 transition",
                                config.accentColor === hex
                                    ? "border-foreground scale-110"
                                    : "border-transparent",
                            )}
                            style={{ backgroundColor: hex }}
                        />
                    ))}
                    <input
                        type="color"
                        value={config.accentColor}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                accentColor: e.target.value,
                            }))
                        }
                        className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
                    />
                </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("badgeText")}
                    </Label>
                    <Input
                        value={config.badgeText}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                badgeText: e.target.value,
                            }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("heroHeadline")}
                    </Label>
                    <Input
                        value={config.heroHeadline}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                heroHeadline: e.target.value,
                            }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("heroSubheadline")}
                    </Label>
                    <Textarea
                        rows={2}
                        value={config.heroSubheadline}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                heroSubheadline: e.target.value,
                            }))
                        }
                        className="mt-1 text-[11px] font-normal sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("buttonLabel")}
                    </Label>
                    <Input
                        value={config.ctaLabel}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                ctaLabel: e.target.value,
                            }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <ImageUploadField
                        label={t("heroPhotoLabel")}
                        value={config.heroImageUrl}
                        onChange={url =>
                            setConfig(prev => ({
                                ...prev,
                                heroImageUrl:
                                    url ||
                                    templateMeta.defaultConfig.heroImageUrl,
                            }))
                        }
                    />
                    <Input
                        value={config.heroImageUrl}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                heroImageUrl: e.target.value,
                            }))
                        }
                        placeholder={t("pasteImageUrlPlaceholder")}
                        className="mt-2 h-7 text-[11px] font-normal font-mono sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("branchManagerName")}
                    </Label>
                    <Input
                        value={config.managerName ?? ""}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                managerName: e.target.value,
                            }))
                        }
                        placeholder={
                            branchData?.managerName ||
                            t("branchManagerPlaceholder")
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("highlightTitle")}
                    </Label>
                    <Input
                        value={config.spotlightTitle}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                spotlightTitle: e.target.value,
                            }))
                        }
                        className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                    />
                </div>
                <div>
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("highlightNote")}
                    </Label>
                    <Textarea
                        rows={2}
                        value={config.spotlightNote}
                        onChange={e =>
                            setConfig(prev => ({
                                ...prev,
                                spotlightNote: e.target.value,
                            }))
                        }
                        className="mt-1 text-[11px] font-normal sm:text-xs"
                    />
                </div>
                <div className="space-y-3 pt-2 border-t border-border">
                    <Label className="text-[11px] font-normal text-muted-foreground">
                        {t("atmosphereGalleryPhotos")}
                    </Label>
                    {[0, 1, 2].map(idx => (
                        <div
                            key={idx}
                            className="rounded-xl border border-border p-2.5 space-y-2"
                        >
                            <ImageUploadField
                                label={t("galleryPhotoN", { index: idx + 1 })}
                                value={config.galleryImages[idx] ?? ""}
                                onChange={url =>
                                    setConfig(prev => {
                                        const next = [...prev.galleryImages];
                                        next[idx] = url;
                                        return { ...prev, galleryImages: next };
                                    })
                                }
                            />
                        </div>
                    ))}
                </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
                <Label className="text-[11px] font-normal text-muted-foreground">
                    {t("menuDisplayStyle")}
                </Label>
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                    {MENU_LAYOUT_OPTIONS.map(opt => {
                        const active =
                            (config.menuLayout ?? "cards") === opt.id;
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                    setConfig(prev => ({
                                        ...prev,
                                        menuLayout: opt.id,
                                    }))
                                }
                                className={cn(
                                    "rounded-xl border px-2.5 py-1.5 text-[11px] font-normal text-left transition sm:px-3 sm:py-2 sm:text-xs sm:font-medium",
                                    active
                                        ? "border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300"
                                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {t(opt.labelKey)}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center gap-1.5 text-[11px] font-normal text-muted-foreground">
                    <Layers className="size-3" />
                    <span>{t("visibleSections")}</span>
                </div>
                <div className="space-y-1.5">
                    {SECTION_LABELS.map(({ key, labelKey }) => (
                        <label
                            key={key}
                            className="flex items-center justify-between rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-normal cursor-pointer hover:bg-muted/40 sm:px-3 sm:py-2 sm:text-xs"
                        >
                            <span>{t(labelKey)}</span>
                            <input
                                type="checkbox"
                                checked={config.sections[key] !== false}
                                onChange={e =>
                                    setConfig(prev => ({
                                        ...prev,
                                        sections: {
                                            ...prev.sections,
                                            [key]: e.target.checked,
                                        },
                                    }))
                                }
                                className="size-4 accent-orange-600"
                            />
                        </label>
                    ))}
                </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-border">
                <Label className="text-[11px] font-normal text-muted-foreground">
                    {t("allSectionTexts")}
                </Label>
                <p className="text-[10px] font-normal text-muted-foreground">
                    {t("leaveBlankHint")}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                    {CUSTOM_COPY_TEXT_FIELDS.map(([field, labelKey, phKey]) => (
                        <div key={field}>
                            <Label className="text-[10px] font-normal text-muted-foreground">
                                {t(labelKey)}
                            </Label>
                            <Input
                                value={
                                    (customCopy[
                                        field as keyof TemplateCustomCopy
                                    ] as string) ?? ""
                                }
                                onChange={e =>
                                    updateCustomCopy({
                                        [field]: e.target.value,
                                    })
                                }
                                placeholder={t(phKey)}
                                className="mt-1 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                            />
                        </div>
                    ))}

                    <div>
                        <Label className="text-[10px] font-normal text-muted-foreground">
                            {t("marqueePhrasesLabel")}
                        </Label>
                        <Textarea
                            rows={3}
                            value={(customCopy.marqueeItems ?? []).join("\n")}
                            onChange={e => {
                                const lines = e.target.value
                                    .split("\n")
                                    .map(l => l.trim())
                                    .filter(Boolean);
                                updateCustomCopy({ marqueeItems: lines });
                            }}
                            placeholder={t("marqueePhrasesPlaceholder")}
                            className="mt-1 text-[11px] font-normal sm:text-xs"
                        />
                    </div>

                    <div className="space-y-2 pt-1">
                        <Label className="text-[10px] font-normal text-muted-foreground">
                            {t("statsLabel")}
                        </Label>
                        {[0, 1, 2, 3].map(idx => {
                            const cur = customCopy.stats?.[idx] ?? {
                                num: "",
                                label: "",
                            };
                            return (
                                <div
                                    key={idx}
                                    className="grid grid-cols-5 gap-1.5"
                                >
                                    <Input
                                        value={cur.num}
                                        onChange={e =>
                                            updateStatSlot(
                                                idx,
                                                "num",
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t(
                                            "statNumberPlaceholder",
                                            { index: idx + 1 },
                                        )}
                                        className="col-span-2 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                                    />
                                    <Input
                                        value={cur.label}
                                        onChange={e =>
                                            updateStatSlot(
                                                idx,
                                                "label",
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t("statLabelPlaceholder")}
                                        className="col-span-3 h-7 text-[11px] font-normal sm:h-8 sm:text-xs"
                                    />
                                </div>
                            );
                        })}
                    </div>

                    <div className="space-y-2 pt-1">
                        <Label className="text-[10px] font-normal text-muted-foreground">
                            {t("whyCardsLabel")}
                        </Label>
                        {[0, 1, 2, 3].map(idx => {
                            const cur = customCopy.highlights?.[idx] ?? {
                                title: "",
                                desc: "",
                                tag: "",
                            };
                            return (
                                <div
                                    key={idx}
                                    className="rounded-lg border border-border p-2 space-y-1.5"
                                >
                                    <Input
                                        value={cur.title}
                                        onChange={e =>
                                            updateHighlightSlot(
                                                idx,
                                                "title",
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t("cardTitlePlaceholder", {
                                            index: idx + 1,
                                        })}
                                        className="h-7 text-[11px] font-normal"
                                    />
                                    <Input
                                        value={cur.desc}
                                        onChange={e =>
                                            updateHighlightSlot(
                                                idx,
                                                "desc",
                                                e.target.value,
                                            )
                                        }
                                        placeholder={t("cardDescPlaceholder", {
                                            index: idx + 1,
                                        })}
                                        className="h-7 text-[11px] font-normal"
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </>
    );
}
