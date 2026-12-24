"use client";

import type React from "react";
import { Layers, Palette, QrCode } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminTableQrItem } from "@/context/services/qrMenuApi";
import { PrintMenuToggleSwitch } from "./PrintMenuBrandAndBgSections";
import {
    COLOR_PALETTE_OPTIONS,
    FONT_THEME_OPTIONS,
    type ColorPalette,
    type FontTheme,
    type PrintMenuCategoryGroup,
    type PrintMenuSettings,
    type PrintMenuTranslateFn,
} from "./printMenuStudioTypes";

export function PrintMenuContentAndStyleSections({
    settings,
    setSettings,
    selectedTableId,
    onChangeSelectedTableId,
    tables,
    categoriesWithItems,
    activeCategoriesCount,
    onToggleCategory,
    onSelectAllCategories,
    onResetCategories,
    t,
}: {
    settings: PrintMenuSettings;
    setSettings: React.Dispatch<React.SetStateAction<PrintMenuSettings>>;
    selectedTableId: string;
    onChangeSelectedTableId: (tableId: string) => void;
    tables: AdminTableQrItem[];
    categoriesWithItems: PrintMenuCategoryGroup[];
    activeCategoriesCount: number;
    onToggleCategory: (categoryName: string) => void;
    onSelectAllCategories: () => void;
    onResetCategories: () => void;
    t: PrintMenuTranslateFn;
}) {
    return (
        <>
            {/* Section 2: Hybrid QR Code Settings (OPTIONAL as requested) */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                        <QrCode className="size-4 text-amber-600" />
                        {t("hybridQrTitle")}
                    </div>
                    <PrintMenuToggleSwitch
                        checked={settings.showQrCode}
                        onCheckedChange={checked =>
                            setSettings(prev => ({
                                ...prev,
                                showQrCode: checked,
                            }))
                        }
                    />
                </div>

                <p className="text-xs text-slate-500">
                    {settings.showQrCode ? t("qrEnabled") : t("qrHidden")}
                </p>

                {settings.showQrCode ? (
                    <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
                        {/* QR Target Mode: Universal vs Table-Specific */}
                        <div>
                            <Label className="text-xs font-semibold text-slate-700">
                                {t("qrTargetMode")}
                            </Label>
                            <div className="mt-1.5 grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            qrMode: "universal",
                                        }))
                                    }
                                    className={`rounded-xl border p-2.5 text-left transition-all ${
                                        settings.qrMode === "universal"
                                            ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    <span className="block text-xs">
                                        {t("oneUniversal")}
                                    </span>
                                    <span className="block text-[10px] text-slate-400 font-normal">
                                        {t("oneUniversalDesc")}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            qrMode: "table_specific",
                                        }))
                                    }
                                    className={`rounded-xl border p-2.5 text-left transition-all ${
                                        settings.qrMode === "table_specific"
                                            ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    <span className="block text-xs">
                                        {t("tableSpecific")}
                                    </span>
                                    <span className="block text-[10px] text-slate-400 font-normal">
                                        {t("tableSpecificDesc")}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Table Selector if Table-Specific */}
                        {settings.qrMode === "table_specific" ? (
                            <div>
                                <Label className="text-xs font-semibold text-slate-700">
                                    {t("previewingTable")}
                                </Label>
                                <select
                                    value={selectedTableId}
                                    onChange={e =>
                                        onChangeSelectedTableId(e.target.value)
                                    }
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                                >
                                    {tables.map(table => (
                                        <option key={table.id} value={table.id}>
                                            {table.displayName} (
                                            {table.locationName ||
                                                t("mainFloor")}
                                            )
                                        </option>
                                    ))}
                                </select>
                                <p className="mt-1 text-[10px] text-slate-400">
                                    {t("tableSwitchHint")}
                                </p>
                            </div>
                        ) : null}

                        <div>
                            <Label className="text-xs font-semibold text-slate-700">
                                {t("calloutHeadline")}
                            </Label>
                            <Input
                                value={settings.qrHeadline ?? ""}
                                onChange={e =>
                                    setSettings(prev => ({
                                        ...prev,
                                        qrHeadline: e.target.value,
                                    }))
                                }
                                placeholder={t("calloutHeadlinePlaceholder")}
                                className="mt-1 text-xs"
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-semibold text-slate-700">
                                {t("calloutSubtitle")}
                            </Label>
                            <Input
                                value={settings.qrSubtext ?? ""}
                                onChange={e =>
                                    setSettings(prev => ({
                                        ...prev,
                                        qrSubtext: e.target.value,
                                    }))
                                }
                                placeholder={t("calloutSubtitlePlaceholder")}
                                className="mt-1 text-xs"
                            />
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Section 3: Design & Typography */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                    <Palette className="size-4 text-amber-600" />
                    {t("designTypography")}
                </div>

                <div className="space-y-3 text-xs">
                    {/* Font Theme */}
                    <div>
                        <Label className="text-xs font-semibold text-slate-700">
                            {t("fontStyle")}
                        </Label>
                        <div className="mt-1.5 grid grid-cols-3 gap-2">
                            {FONT_THEME_OPTIONS.map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            fontTheme: opt.id as FontTheme,
                                        }))
                                    }
                                    className={`rounded-xl border py-2 text-center text-xs transition-all ${
                                        settings.fontTheme === opt.id
                                            ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    {t(opt.labelKey)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Color Theme */}
                    <div>
                        <Label className="text-xs font-semibold text-slate-700">
                            {t("colorPalette")}
                        </Label>
                        <div className="mt-1.5 grid grid-cols-3 gap-2">
                            {COLOR_PALETTE_OPTIONS.map(opt => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                        setSettings(prev => ({
                                            ...prev,
                                            colorPalette:
                                                opt.id as ColorPalette,
                                        }))
                                    }
                                    className={`rounded-xl border py-2 text-center text-xs transition-all ${
                                        settings.colorPalette === opt.id
                                            ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    {t(opt.labelKey)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Content Toggles */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-slate-900 font-semibold block">
                                    {t("showFoodPhotos")}
                                </span>
                                <span className="text-[10px] text-slate-400 block">
                                    {t("showFoodPhotosDesc")}
                                </span>
                            </div>
                            <PrintMenuToggleSwitch
                                checked={settings.showImages}
                                onCheckedChange={checked =>
                                    setSettings(prev => ({
                                        ...prev,
                                        showImages: checked,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-slate-700">
                                {t("showDescriptions")}
                            </span>
                            <PrintMenuToggleSwitch
                                checked={settings.showDescriptions}
                                onCheckedChange={checked =>
                                    setSettings(prev => ({
                                        ...prev,
                                        showDescriptions: checked,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-slate-700">
                                {t("showBadges")}
                            </span>
                            <PrintMenuToggleSwitch
                                checked={settings.showBadges}
                                onCheckedChange={checked =>
                                    setSettings(prev => ({
                                        ...prev,
                                        showBadges: checked,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-slate-700">
                                {t("showDotLeaders")}
                            </span>
                            <PrintMenuToggleSwitch
                                checked={settings.showDotLeaders}
                                onCheckedChange={checked =>
                                    setSettings(prev => ({
                                        ...prev,
                                        showDotLeaders: checked,
                                    }))
                                }
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Section 4: Category Filtering */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                        <Layers className="size-4 text-amber-600" />
                        {t("categoriesInclude", {
                            count: activeCategoriesCount,
                        })}
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                        <button
                            type="button"
                            onClick={onSelectAllCategories}
                            className="text-amber-600 font-semibold hover:underline"
                        >
                            {t("all")}
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                            type="button"
                            onClick={onResetCategories}
                            className="text-slate-500 hover:underline"
                        >
                            {t("reset")}
                        </button>
                    </div>
                </div>

                <p className="text-xs text-slate-500">{t("categoriesDesc")}</p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                    {categoriesWithItems.map(cat => {
                        const isSelected =
                            settings.selectedCategories.length === 0 ||
                            settings.selectedCategories.includes(cat.name);
                        return (
                            <button
                                key={cat.name}
                                type="button"
                                onClick={() => onToggleCategory(cat.name)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                                    isSelected
                                        ? "bg-slate-900 text-white shadow-xs"
                                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                }`}
                            >
                                <span>{cat.name}</span>
                                <span className="text-[10px] opacity-70">
                                    ({cat.items.length})
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </>
    );
}
