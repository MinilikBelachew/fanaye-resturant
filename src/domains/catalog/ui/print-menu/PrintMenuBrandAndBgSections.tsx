"use client";

import type React from "react";
import { LayoutGrid, Palette, Sparkles, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PRINT_MENU_TEMPLATES } from "./PrintMenuTemplateSheets";
import {
    BACKGROUND_MODES,
    GRADIENT_PAPER_PRESETS,
    SOLID_PAPER_SWATCHES,
    TEXTURE_PAPER_PRESETS,
    type PrintMenuSettings,
    type PrintMenuTranslateFn,
} from "./printMenuStudioTypes";

export function PrintMenuToggleSwitch({
    checked,
    onCheckedChange,
}: {
    checked: boolean;
    onCheckedChange: (val: boolean) => void;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onCheckedChange(!checked)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                checked ? "bg-amber-600" : "bg-slate-300"
            }`}
        >
            <span
                className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    checked ? "translate-x-5" : "translate-x-0"
                }`}
            />
        </button>
    );
}

export function PrintMenuBrandAndBgSections({
    settings,
    setSettings,
    tenantLogoUrl,
    isUploadingLogo,
    logoFileInputRef,
    onLogoFileUpload,
    t,
}: {
    settings: PrintMenuSettings;
    setSettings: React.Dispatch<React.SetStateAction<PrintMenuSettings>>;
    tenantLogoUrl: string | null;
    isUploadingLogo: boolean;
    logoFileInputRef: React.RefObject<HTMLInputElement | null>;
    onLogoFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    t: PrintMenuTranslateFn;
}) {
    return (
        <>
            {/* Template picker */}
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <LayoutGrid className="size-4 text-amber-600" />
                    {t("templatePickerTitle")}
                </div>
                <p className="text-[11px] text-slate-500">
                    {t("templatePickerDesc")}
                </p>
                <div className="grid grid-cols-1 gap-2 max-w-xs">
                    {PRINT_MENU_TEMPLATES.map(tpl => (
                        <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                                setSettings(prev => ({
                                    ...prev,
                                    templateId: tpl.id,
                                    ...(tpl.id === "aurora"
                                        ? {
                                              backgroundType: "solid" as const,
                                              backgroundColor: "#F7F1E3",
                                              showImages: true,
                                          }
                                        : tpl.id === "breakfast"
                                          ? {
                                                backgroundType:
                                                    "solid" as const,
                                                backgroundColor: "#F2EFE9",
                                                showImages: true,
                                                showDescriptions: false,
                                            }
                                          : {}),
                                }))
                            }
                            className={cn(
                                "rounded-xl border p-2.5 text-left transition-colors",
                                settings.templateId === tpl.id
                                    ? "border-slate-900 bg-slate-900 text-white"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300",
                            )}
                        >
                            <div
                                className="mb-2 h-10 w-full rounded-lg border border-black/5"
                                style={{ background: tpl.swatch }}
                            />
                            <span className="block text-[12px] font-semibold">
                                {t(
                                    tpl.id === "classic"
                                        ? "templateClassic"
                                        : tpl.id === "aurora"
                                          ? "templateAurora"
                                          : "templateBreakfast",
                                )}
                            </span>
                            <span
                                className={cn(
                                    "mt-0.5 block text-[10px] leading-snug",
                                    settings.templateId === tpl.id
                                        ? "text-white/70"
                                        : "text-slate-500",
                                )}
                            >
                                {t(
                                    tpl.id === "classic"
                                        ? "templateClassicDesc"
                                        : tpl.id === "aurora"
                                          ? "templateAuroraDesc"
                                          : "templateBreakfastDesc",
                                )}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Section 1: Header & Branding */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                    <Sparkles className="size-4 text-amber-600" />
                    {t("headerBrandingTitle")}
                </div>

                <div className="space-y-3 text-xs">
                    <div>
                        <Label className="text-xs font-semibold text-slate-700">
                            {t("menuTitle")}
                        </Label>
                        <Input
                            value={settings.title ?? ""}
                            onChange={e =>
                                setSettings(prev => ({
                                    ...prev,
                                    title: e.target.value,
                                }))
                            }
                            placeholder={t("menuTitlePlaceholder")}
                            className="mt-1 text-xs"
                        />
                    </div>

                    <div>
                        <Label className="text-xs font-semibold text-slate-700">
                            {t("subtitleTagline")}
                        </Label>
                        <Input
                            value={settings.subtitle ?? ""}
                            onChange={e =>
                                setSettings(prev => ({
                                    ...prev,
                                    subtitle: e.target.value,
                                }))
                            }
                            placeholder={t("subtitlePlaceholder")}
                            className="mt-1 text-xs"
                        />
                    </div>

                    <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <h5 className="font-semibold text-slate-900">
                                    {t("includeLogo")}
                                </h5>
                                <p className="text-[11px] text-slate-500">
                                    {t("includeLogoDesc")}
                                </p>
                            </div>
                            <PrintMenuToggleSwitch
                                checked={settings.showLogo}
                                onCheckedChange={checked =>
                                    setSettings(prev => ({
                                        ...prev,
                                        showLogo: checked,
                                    }))
                                }
                            />
                        </div>

                        {settings.showLogo ? (
                            <div className="space-y-2.5 pt-2 border-t border-slate-200/60">
                                <Label className="text-[11px] font-semibold text-slate-700">
                                    {t("logoSource")}
                                </Label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSettings(prev => ({
                                                ...prev,
                                                logoSource: "tenant",
                                            }))
                                        }
                                        className={`rounded-xl border p-2 text-left transition-all ${
                                            settings.logoSource === "tenant"
                                                ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold shadow-2xs"
                                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                    >
                                        <span className="block text-[11px]">
                                            {t("officialLogo")}
                                        </span>
                                        <span className="block text-[9px] text-slate-400 font-normal truncate">
                                            {tenantLogoUrl
                                                ? t("tenantBrand")
                                                : t("fromBranding")}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSettings(prev => ({
                                                ...prev,
                                                logoSource: "golden_cloche",
                                            }))
                                        }
                                        className={`rounded-xl border p-2 text-left transition-all ${
                                            settings.logoSource ===
                                            "golden_cloche"
                                                ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold shadow-2xs"
                                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                    >
                                        <span className="block text-[11px]">
                                            {t("goldenCloche")}
                                        </span>
                                        <span className="block text-[9px] text-slate-400 font-normal">
                                            {t("luxuryEmblem")}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSettings(prev => ({
                                                ...prev,
                                                logoSource: "custom",
                                            }))
                                        }
                                        className={`rounded-xl border p-2 text-left transition-all ${
                                            settings.logoSource === "custom"
                                                ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold shadow-2xs"
                                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                    >
                                        <span className="block text-[11px]">
                                            {t("customFile")}
                                        </span>
                                        <span className="block text-[9px] text-slate-400 font-normal">
                                            {t("uploadFile")}
                                        </span>
                                    </button>
                                </div>

                                {/* Custom Logo Upload / URL */}
                                {settings.logoSource === "custom" ? (
                                    <div className="flex gap-2 pt-1">
                                        <Input
                                            value={settings.customLogoUrl ?? ""}
                                            onChange={e =>
                                                setSettings(prev => ({
                                                    ...prev,
                                                    customLogoUrl:
                                                        e.target.value,
                                                }))
                                            }
                                            placeholder={t(
                                                "logoUrlPlaceholder",
                                            )}
                                            className="text-xs flex-1"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                logoFileInputRef.current?.click()
                                            }
                                            disabled={isUploadingLogo}
                                            className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1 shadow-2xs"
                                        >
                                            <Upload className="size-3 text-amber-600" />
                                            {isUploadingLogo
                                                ? t("uploading")
                                                : t("file")}
                                        </button>
                                        <input
                                            type="file"
                                            ref={logoFileInputRef}
                                            accept="image/*"
                                            onChange={onLogoFileUpload}
                                            className="hidden"
                                        />
                                    </div>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Section: Paper Background & Styling (Like Website Builder) */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                        <Palette className="size-4 text-amber-600" />
                        {t("paperBackgroundTitle")}
                    </div>

                    {/* Background Mode Selector */}
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
                        {BACKGROUND_MODES.map(m => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() =>
                                    setSettings(prev => ({
                                        ...prev,
                                        backgroundType: m.id,
                                    }))
                                }
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                                    settings.backgroundType === m.id
                                        ? "bg-white text-slate-900 shadow-2xs"
                                        : "text-slate-500 hover:text-slate-900"
                                }`}
                            >
                                {t(m.labelKey)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Mode 1: Solid Paper Color */}
                {settings.backgroundType === "solid" ? (
                    <div className="space-y-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-100 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-700">
                                {t("paperToneSwatches")}
                            </span>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                                <span className="text-[11px] text-slate-500 font-medium">
                                    {t("custom")}
                                </span>
                                <input
                                    type="color"
                                    value={settings.backgroundColor}
                                    onChange={e =>
                                        setSettings(prev => ({
                                            ...prev,
                                            backgroundColor: e.target.value,
                                        }))
                                    }
                                    className="size-6 cursor-pointer rounded-md border border-slate-300 p-0"
                                />
                            </label>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                            {SOLID_PAPER_SWATCHES.map(swatch => (
                                <button
                                    key={swatch.id}
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            backgroundColor: swatch.id,
                                        }))
                                    }
                                    className={`rounded-xl border p-2 text-left transition-all ${
                                        settings.backgroundColor === swatch.id
                                            ? "border-amber-600 bg-amber-50/70 font-semibold ring-1 ring-amber-500 shadow-2xs"
                                            : "border-slate-200 bg-white hover:bg-slate-50"
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5">
                                        <span
                                            style={{
                                                backgroundColor: swatch.id,
                                            }}
                                            className="size-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0"
                                        />
                                        <span className="text-xs font-semibold text-slate-800 truncate">
                                            {t(swatch.labelKey)}
                                        </span>
                                    </div>
                                    <span className="block text-[9px] text-slate-400 mt-0.5">
                                        {t(swatch.subKey)}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}

                {/* Mode 2: Paper Gradient */}
                {settings.backgroundType === "gradient" ? (
                    <div className="space-y-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-100 text-xs">
                        <span className="font-semibold text-slate-700 block">
                            {t("curatedGradients")}
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            {GRADIENT_PAPER_PRESETS.map(grad => (
                                <button
                                    key={grad.id}
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            backgroundGradient: grad.val,
                                        }))
                                    }
                                    style={{ background: grad.val }}
                                    className={`relative h-12 rounded-xl border p-2 text-left transition-all ${
                                        settings.backgroundGradient === grad.val
                                            ? "border-amber-600 ring-2 ring-amber-500/30 shadow-xs"
                                            : "border-slate-300"
                                    }`}
                                >
                                    <span className="absolute bottom-1 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-xs">
                                        {t(grad.labelKey)}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}

                {/* Mode 3: Parchment Texture */}
                {settings.backgroundType === "texture" ? (
                    <div className="space-y-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-100 text-xs">
                        <span className="font-semibold text-slate-700 block">
                            {t("menuTextures")}
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                            {TEXTURE_PAPER_PRESETS.map(tex => (
                                <button
                                    key={tex.id}
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            paperTextureUrl: tex.url,
                                        }))
                                    }
                                    className={`relative h-14 overflow-hidden rounded-xl border transition-all ${
                                        settings.paperTextureUrl === tex.url
                                            ? "border-amber-600 ring-2 ring-amber-500/30 shadow-xs"
                                            : "border-slate-200"
                                    }`}
                                >
                                    <img
                                        src={tex.url}
                                        alt={t(tex.labelKey)}
                                        className="size-full object-cover"
                                    />
                                    <span className="absolute bottom-1 left-1.5 rounded-md bg-black/60 px-1 py-0.5 text-[8px] font-bold text-white">
                                        {t(tex.labelKey)}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
