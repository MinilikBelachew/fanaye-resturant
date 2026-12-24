"use client";

import type React from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import type { AdminTableQrItem } from "@/context/services/qrMenuApi";
import { AuroraMenuSheet, BreakfastMenuSheet } from "./PrintMenuTemplateSheets";
import type {
    PrintMenuCategoryGroup,
    PrintMenuSettings,
    PrintMenuTranslateFn,
} from "./printMenuStudioTypes";
import { ClassicMenuSheet } from "./templates/ClassicMenuSheet";

export function PrintMenuPaperPreview({
    previewViewportRef,
    paperSheetRef,
    settings,
    currentTable,
    zoomLevel,
    setZoomLevel,
    effectiveScale,
    effectiveLogoUrl,
    isDarkPaper,
    computedPaperBackground,
    activeCategories,
    previewQrUrl,
    t,
}: {
    previewViewportRef: React.RefObject<HTMLDivElement | null>;
    paperSheetRef: React.RefObject<HTMLDivElement | null>;
    settings: PrintMenuSettings;
    currentTable: AdminTableQrItem | undefined;
    zoomLevel: number;
    setZoomLevel: React.Dispatch<React.SetStateAction<number>>;
    effectiveScale: number;
    effectiveLogoUrl: string | null;
    isDarkPaper: boolean;
    computedPaperBackground: string;
    activeCategories: PrintMenuCategoryGroup[];
    previewQrUrl: string;
    t: PrintMenuTranslateFn;
}) {
    return (
        <div
            ref={previewViewportRef}
            className="flex w-full min-w-0 flex-col items-center lg:col-span-7"
        >
            {/* Paper Viewport Controls */}
            <div className="mb-3 flex w-full items-center justify-between px-1 text-xs font-semibold text-slate-500 sm:px-2">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
                    <span className="truncate">{t("a4Preview")}</span>
                    {settings.showQrCode &&
                    settings.qrMode === "table_specific" &&
                    currentTable ? (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] text-amber-900">
                            {currentTable.displayName}
                        </span>
                    ) : settings.showQrCode ? (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700">
                            {t("universal")}
                        </span>
                    ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setZoomLevel(z => Math.max(70, z - 10))}
                        className="flex size-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        title={t("zoomOut")}
                    >
                        <ZoomOut className="size-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono text-[11px]">
                        {zoomLevel}%
                    </span>
                    <button
                        type="button"
                        onClick={() => setZoomLevel(z => Math.min(130, z + 10))}
                        className="flex size-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        title={t("zoomIn")}
                    >
                        <ZoomIn className="size-3.5" />
                    </button>
                </div>
            </div>

            {/* Scaled preview shell — height matches visual scale so we don't get empty strips */}
            <div
                className="relative w-full overflow-x-auto overflow-y-visible pb-4"
                style={{
                    // 297mm ≈ 1123px at 96dpi; classic can grow taller
                    minHeight: `${Math.ceil(1123 * effectiveScale)}px`,
                }}
            >
                <div
                    style={{
                        width: `${794 * effectiveScale}px`,
                        margin: "0 auto",
                    }}
                >
                    <div
                        style={{
                            transform: `scale(${effectiveScale})`,
                            transformOrigin: "top left",
                            width: "210mm",
                        }}
                    >
                        {/* The Actual Printable Paper Sheet (210mm x 297mm A4 aspect) */}
                        <div
                            id="print-menu-canvas"
                            ref={paperSheetRef}
                            style={{
                                background:
                                    settings.templateId === "aurora"
                                        ? "#F7F1E3"
                                        : settings.templateId === "breakfast"
                                          ? "#F2EFE9"
                                          : computedPaperBackground,
                                height:
                                    settings.templateId === "classic"
                                        ? undefined
                                        : "297mm",
                                maxHeight:
                                    settings.templateId === "classic"
                                        ? undefined
                                        : "297mm",
                                overflow:
                                    settings.templateId === "classic"
                                        ? undefined
                                        : "hidden",
                                boxSizing: "border-box",
                            }}
                            className={`w-[210mm] min-h-[297mm] rounded-xs border border-slate-300/80 shadow-2xl transition-colors ${
                                settings.templateId !== "classic"
                                    ? "p-[10mm] font-sans text-slate-900"
                                    : "p-[14mm]"
                            } ${
                                settings.templateId === "classic"
                                    ? isDarkPaper
                                        ? "text-slate-100"
                                        : "text-slate-900"
                                    : ""
                            } ${
                                settings.templateId === "classic"
                                    ? settings.fontTheme === "serif"
                                        ? "font-serif"
                                        : settings.fontTheme === "bistro"
                                          ? "font-sans font-medium"
                                          : "font-sans"
                                    : ""
                            }`}
                        >
                            {settings.templateId === "aurora" ? (
                                <AuroraMenuSheet
                                    title={settings.title}
                                    subtitle={settings.subtitle}
                                    showLogo={settings.showLogo}
                                    logoUrl={effectiveLogoUrl}
                                    categories={activeCategories}
                                    showImages={settings.showImages}
                                    showDescriptions={settings.showDescriptions}
                                    showQrCode={settings.showQrCode}
                                    qrUrl={previewQrUrl}
                                    qrHeadline={settings.qrHeadline}
                                    qrSubtext={settings.qrSubtext}
                                    tableLabel={
                                        settings.qrMode === "table_specific" &&
                                        currentTable
                                            ? currentTable.displayName
                                            : null
                                    }
                                    footerNote={t("footerNote")}
                                />
                            ) : null}
                            {settings.templateId === "breakfast" ? (
                                <BreakfastMenuSheet
                                    title={settings.title}
                                    subtitle={settings.subtitle}
                                    showLogo={settings.showLogo}
                                    logoUrl={effectiveLogoUrl}
                                    categories={activeCategories}
                                    showImages={settings.showImages}
                                    showDescriptions={settings.showDescriptions}
                                    showQrCode={settings.showQrCode}
                                    qrUrl={previewQrUrl}
                                    qrHeadline={settings.qrHeadline}
                                    qrSubtext={settings.qrSubtext}
                                    tableLabel={
                                        settings.qrMode === "table_specific" &&
                                        currentTable
                                            ? currentTable.displayName
                                            : null
                                    }
                                    footerNote={t("footerNote")}
                                />
                            ) : null}
                            {settings.templateId === "classic" ? (
                                <ClassicMenuSheet
                                    settings={settings}
                                    isDarkPaper={isDarkPaper}
                                    effectiveLogoUrl={effectiveLogoUrl}
                                    activeCategories={activeCategories}
                                    currentTable={currentTable}
                                    previewQrUrl={previewQrUrl}
                                    t={t}
                                />
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
