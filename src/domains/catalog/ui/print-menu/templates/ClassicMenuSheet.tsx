"use client";

import { Flame, Leaf } from "lucide-react";
import { GoldenClocheLogo } from "@/components/common/GoldenClocheLogo";
import { QrCodeSvg } from "@/components/common/QrCodeSvg";
import type { AdminTableQrItem } from "@/context/services/qrMenuApi";
import {
    adminMenuItemToCatalog,
    filePublicUrl,
} from "@/domains/catalog/application/mapAdminMenu";
import { formatEtb } from "@/lib/money";
import type {
    PrintMenuCategoryGroup,
    PrintMenuSettings,
    PrintMenuTranslateFn,
} from "../printMenuStudioTypes";

export function ClassicMenuSheet({
    settings,
    isDarkPaper,
    effectiveLogoUrl,
    activeCategories,
    currentTable,
    previewQrUrl,
    t,
}: {
    settings: PrintMenuSettings;
    isDarkPaper: boolean;
    effectiveLogoUrl: string | null;
    activeCategories: PrintMenuCategoryGroup[];
    currentTable: AdminTableQrItem | undefined;
    previewQrUrl: string;
    t: PrintMenuTranslateFn;
}) {
    return (
        <>
            {/* Header with Cloche Logo & Restaurant Title */}
            <div
                className={`relative border-b-2 pb-5 text-center ${
                    isDarkPaper ? "border-slate-700" : "border-slate-900"
                }`}
            >
                {settings.showLogo ? (
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center">
                        {effectiveLogoUrl ? (
                            <img
                                src={effectiveLogoUrl}
                                alt={t("restaurantLogoAlt")}
                                className="size-11 object-contain rounded-xl"
                                crossOrigin="anonymous"
                            />
                        ) : (
                            <GoldenClocheLogo className="size-11" size={44} />
                        )}
                    </div>
                ) : null}

                <h1
                    className={`text-2xl font-black uppercase tracking-widest ${
                        isDarkPaper
                            ? "text-amber-400"
                            : settings.colorPalette === "amber"
                              ? "text-slate-950"
                              : "text-black"
                    }`}
                >
                    {settings.title}
                </h1>
                <p
                    className={`mt-1 text-xs tracking-wider uppercase font-medium ${
                        isDarkPaper ? "text-slate-300" : "text-slate-600"
                    }`}
                >
                    {settings.subtitle}
                </p>

                {/* Hybrid QR Callout Box (Optional) */}
                {settings.showQrCode ? (
                    <div
                        className={`mt-4 mx-auto max-w-xl rounded-2xl border-2 p-3 flex items-center justify-between gap-4 ${
                            isDarkPaper
                                ? "border-slate-700 bg-slate-800/80 text-white"
                                : settings.colorPalette === "monochrome"
                                  ? "border-black bg-slate-50 text-black"
                                  : settings.colorPalette === "charcoal"
                                    ? "border-slate-800 bg-slate-100 text-slate-900"
                                    : "border-amber-600/40 bg-gradient-to-r from-amber-50/60 via-amber-50/30 to-amber-100/40 text-amber-950"
                        }`}
                    >
                        <div className="flex-1 text-left">
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-2.5 py-0.5 text-[9px] font-black text-white uppercase tracking-wider">
                                📱 {t("instantMobileOrder")}
                            </div>
                            <h4 className="mt-1 text-xs font-bold leading-tight">
                                {settings.qrHeadline}
                            </h4>
                            <p
                                className={`mt-0.5 text-[10px] ${
                                    isDarkPaper
                                        ? "text-slate-300"
                                        : "text-slate-600"
                                }`}
                            >
                                {settings.qrSubtext}
                            </p>
                            {settings.qrMode === "table_specific" &&
                            currentTable ? (
                                <span
                                    className={`mt-1 inline-block text-[10px] font-bold ${
                                        isDarkPaper
                                            ? "text-amber-400"
                                            : "text-amber-800"
                                    }`}
                                >
                                    {t("seatedAt")} {currentTable.displayName}
                                </span>
                            ) : null}
                        </div>

                        <div className="flex flex-col items-center flex-shrink-0 bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs">
                            <QrCodeSvg
                                value={previewQrUrl}
                                size={64}
                                fgColor="#000000"
                            />
                            <span className="mt-1 text-[7px] font-mono text-slate-500 uppercase tracking-tighter">
                                {t("scanWithCamera")}
                            </span>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Menu Categories & Items Grid — 1 col on narrow preview, 2 cols on print/desktop */}
            <div className="print-menu-categories mt-6 grid grid-cols-1 gap-y-5 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-6">
                {activeCategories.map(cat => (
                    <div
                        key={cat.name}
                        className="break-inside-avoid space-y-3"
                    >
                        {/* Category Title with Ornamental Line */}
                        <div className="flex min-w-0 items-center gap-2">
                            <h3
                                className={`truncate text-[11px] font-black uppercase tracking-wider sm:text-sm ${
                                    isDarkPaper
                                        ? "text-amber-400"
                                        : settings.colorPalette === "amber"
                                          ? "text-amber-800"
                                          : "text-black"
                                }`}
                            >
                                {cat.name}
                            </h3>
                            <div
                                className={`flex-1 border-b ${
                                    isDarkPaper
                                        ? "border-slate-700"
                                        : "border-slate-300"
                                }`}
                            />
                        </div>

                        {/* Dishes in Category */}
                        <div className="space-y-3">
                            {cat.items.map(item => {
                                const mappedItem = adminMenuItemToCatalog(item);
                                const dishImage =
                                    mappedItem.image ||
                                    filePublicUrl(item.imageUrl) ||
                                    item.imageUrl;

                                return (
                                    <div
                                        key={item.id}
                                        className="group flex items-start gap-2.5"
                                    >
                                        {/* Food Photo Thumbnail */}
                                        {settings.showImages ? (
                                            <div
                                                className={`size-11 shrink-0 overflow-hidden rounded-xl border shadow-xs ${
                                                    isDarkPaper
                                                        ? "border-slate-700 bg-slate-800"
                                                        : "border-slate-200 bg-slate-100"
                                                }`}
                                            >
                                                {dishImage ? (
                                                    <img
                                                        src={dishImage}
                                                        alt={item.name}
                                                        className="size-full object-cover"
                                                        crossOrigin="anonymous"
                                                    />
                                                ) : (
                                                    <div className="flex size-full items-center justify-center text-xs">
                                                        🍽️
                                                    </div>
                                                )}
                                            </div>
                                        ) : null}

                                        <div className="min-w-0 flex-1">
                                            {/* Dish Name, Dots, Price */}
                                            <div className="flex min-w-0 items-baseline gap-1 text-[11px] sm:text-xs">
                                                <span
                                                    className={`min-w-0 truncate font-bold ${
                                                        isDarkPaper
                                                            ? "text-white"
                                                            : "text-slate-950"
                                                    }`}
                                                >
                                                    {item.name}
                                                </span>
                                                {settings.showDotLeaders ? (
                                                    <span
                                                        className={`mb-1 min-w-[0.75rem] flex-1 border-b border-dotted ${
                                                            isDarkPaper
                                                                ? "border-slate-600"
                                                                : "border-slate-400"
                                                        }`}
                                                    />
                                                ) : null}
                                                <span
                                                    className={`shrink-0 whitespace-nowrap font-extrabold tabular-nums ${
                                                        isDarkPaper
                                                            ? "text-amber-400"
                                                            : settings.colorPalette ===
                                                                "amber"
                                                              ? "text-amber-900"
                                                              : "text-black"
                                                    }`}
                                                >
                                                    {formatEtb(
                                                        Number(item.price),
                                                    )}
                                                </span>
                                            </div>

                                            {/* Description & Badges */}
                                            {settings.showDescriptions &&
                                            item.description ? (
                                                <p
                                                    className={`mt-0.5 text-[10px] leading-tight ${
                                                        isDarkPaper
                                                            ? "text-slate-400"
                                                            : "text-slate-600"
                                                    }`}
                                                >
                                                    {item.description}
                                                </p>
                                            ) : null}

                                            {/* Dietary Badges */}
                                            {settings.showBadges &&
                                            item.badge ? (
                                                <div className="mt-1 flex items-center gap-1 text-[9px] font-semibold text-slate-500">
                                                    {item.badge ===
                                                    "FASTING" ? (
                                                        <span className="inline-flex items-center gap-0.5 text-emerald-700">
                                                            <Leaf className="size-2.5" />{" "}
                                                            {t("badgeFasting")}
                                                        </span>
                                                    ) : item.badge ===
                                                      "VEGETARIAN" ? (
                                                        <span className="inline-flex items-center gap-0.5 text-emerald-700">
                                                            <Leaf className="size-2.5" />{" "}
                                                            {t(
                                                                "badgeVegetarian",
                                                            )}
                                                        </span>
                                                    ) : item.badge ===
                                                      "SPICY" ? (
                                                        <span className="inline-flex items-center gap-0.5 text-rose-700">
                                                            <Flame className="size-2.5" />{" "}
                                                            {t("badgeSpicy")}
                                                        </span>
                                                    ) : (
                                                        <span className="text-amber-700 font-bold">
                                                            ★ {item.badge}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {/* Bottom Footer Note */}
            <div className="mt-8 border-t border-slate-200 pt-4 text-center text-[9px] font-medium tracking-wide text-slate-500">
                {t("footerNote")}
            </div>
        </>
    );
}
