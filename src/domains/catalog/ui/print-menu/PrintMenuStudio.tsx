"use client";

import { FileDown, Printer, Save } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { StudioSkeleton } from "@/components/custom/molecules/Skeletons";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Button } from "@/components/ui/button";
import { PrintMenuBrandAndBgSections } from "./PrintMenuBrandAndBgSections";
import { PrintMenuContentAndStyleSections } from "./PrintMenuContentAndStyleSections";
import { PrintMenuPaperPreview } from "./PrintMenuPaperPreview";
import { usePrintMenuStudio } from "./usePrintMenuStudio";

export default function PrintMenuStudio() {
    const studio = usePrintMenuStudio();

    if (studio.isLoading) {
        return (
            <DashboardFrame>
                <StudioSkeleton />
            </DashboardFrame>
        );
    }

    return (
        <DashboardFrame>
            {/* CSS @media print rules for paper printing */}
            <style jsx global>{`
                @page {
                    size: A4 portrait;
                    margin: 10mm;
                }
                @media print {
                    body * {
                        visibility: hidden !important;
                    }
                    #print-menu-canvas,
                    #print-menu-canvas * {
                        visibility: visible !important;
                    }
                    #print-menu-canvas {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                        box-shadow: none !important;
                        border: none !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        transform: none !important;
                    }
                    #print-menu-canvas .print-menu-categories {
                        display: grid !important;
                        grid-template-columns: 1fr 1fr !important;
                        column-gap: 2rem !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                }
            `}</style>

            {/* Header Toolbar */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
                <PageHeader
                    eyebrow={studio.tNav("floor")}
                    title={studio.tNav("printMenu")}
                    description={studio.tManager("printMenuDescription")}
                />

                <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                        onClick={studio.handleExportPdf}
                        disabled={studio.isExportingPdf}
                        className="gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-xs"
                    >
                        {studio.isExportingPdf ? (
                            <RestorchSpinner className="size-4 text-white" />
                        ) : (
                            <FileDown className="size-4" />
                        )}
                        {studio.isExportingPdf
                            ? studio.tCommon("loading")
                            : studio.tCommon("exportPdf")}
                    </Button>

                    <Button
                        onClick={studio.handlePrint}
                        disabled={studio.isExportingPdf}
                        variant="outline"
                        className="gap-2 border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs"
                    >
                        <Printer className="size-4" />
                        {studio.tCommon("print")}
                    </Button>

                    <Button
                        onClick={studio.handleSave}
                        disabled={studio.isSaving}
                        variant="ghost"
                        className="gap-1.5 text-xs text-slate-600 hover:text-slate-900"
                    >
                        <Save className="size-3.5" />
                        {studio.isSaving
                            ? studio.tCommon("loading")
                            : studio.tCommon("save")}
                    </Button>
                </div>
            </div>

            {/* Main 2-Column Studio: Left Customizer / Right Paper Preview */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start no-print">
                {/* Left Customization Controls (5 cols) */}
                <div className="lg:col-span-5 space-y-5">
                    <PrintMenuBrandAndBgSections
                        settings={studio.settings}
                        setSettings={studio.setSettings}
                        tenantLogoUrl={studio.tenantLogoUrl}
                        isUploadingLogo={studio.isUploadingLogo}
                        logoFileInputRef={studio.logoFileInputRef}
                        onLogoFileUpload={studio.handleLogoFileUpload}
                        t={studio.translateStudio}
                    />
                    <PrintMenuContentAndStyleSections
                        settings={studio.settings}
                        setSettings={studio.setSettings}
                        selectedTableId={studio.selectedTableId}
                        onChangeSelectedTableId={studio.setSelectedTableId}
                        tables={studio.tables}
                        categoriesWithItems={studio.categoriesWithItems}
                        activeCategoriesCount={studio.activeCategories.length}
                        onToggleCategory={studio.toggleCategory}
                        onSelectAllCategories={studio.selectAllCategories}
                        onResetCategories={studio.resetCategorySelection}
                        t={studio.translateStudio}
                    />
                </div>

                {/* Right Interactive Paper Sheet Preview (7 cols) */}
                <PrintMenuPaperPreview
                    previewViewportRef={studio.previewViewportRef}
                    paperSheetRef={studio.paperSheetRef}
                    settings={studio.settings}
                    currentTable={studio.currentTable}
                    zoomLevel={studio.zoomLevel}
                    setZoomLevel={studio.setZoomLevel}
                    effectiveScale={studio.effectiveScale}
                    effectiveLogoUrl={studio.effectiveLogoUrl}
                    isDarkPaper={studio.isDarkPaper}
                    computedPaperBackground={studio.computedPaperBackground}
                    activeCategories={studio.activeCategories}
                    previewQrUrl={studio.previewQrUrl}
                    t={studio.translateStudio}
                />
            </div>
        </DashboardFrame>
    );
}
