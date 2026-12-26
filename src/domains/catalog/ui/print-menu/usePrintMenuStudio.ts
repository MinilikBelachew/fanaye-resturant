"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useAdminMenuItemsQuery,
    useUploadMenuImageMutation,
} from "@/context/services/menuApi";
import {
    useGetAdminQrMenuConfigQuery,
    useGetAdminTablesQrQuery,
    useUpdateAdminQrMenuConfigMutation,
} from "@/context/services/qrMenuApi";
import { useGetTenantSiteQuery } from "@/context/services/siteApi";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import { exportElementToPdf } from "@/lib/pdfExport";
import { toast } from "@/lib/toast";
import {
    buildPreviewQrUrl,
    buildPrintMenuPdfFilename,
    createDefaultPrintMenuSettings,
    resolveComputedPaperBackground,
    resolveEffectiveLogoUrl,
    resolveIsDarkPaper,
    type PrintMenuCategoryGroup,
    type PrintMenuSettings,
    type PrintMenuTranslateFn,
} from "./printMenuStudioTypes";

export function usePrintMenuStudio() {
    const tCommon = useTranslations("common");
    const tNav = useTranslations("appNav");
    const tManager = useTranslations("manager");
    const t = useTranslations("printMenuStudio");

    const { data: configData, isLoading: configLoading } =
        useGetAdminQrMenuConfigQuery();
    const { data: tablesData } = useGetAdminTablesQrQuery();
    const { data: menuData, isLoading: menuLoading } = useAdminMenuItemsQuery();
    const { data: siteData } = useGetTenantSiteQuery();
    const [updateConfig, { isLoading: isSaving }] =
        useUpdateAdminQrMenuConfigMutation();
    const [uploadImage, { isLoading: isUploadingLogo }] =
        useUploadMenuImageMutation();
    const logoFileInputRef = useRef<HTMLInputElement>(null);

    const tables = useMemo(
        () => tablesData?.tables || [],
        [tablesData?.tables],
    );
    const slug = tablesData?.slug?.trim() || "";
    const tenantLogoUrl = siteData?.data?.theme?.logoUrl || null;
    const tenantName = siteData?.data?.tenantName || t("defaultRestaurantName");

    const allItems = useMemo(() => menuData?.data || [], [menuData?.data]);

    // Group menu items by category
    const categoriesWithItems = useMemo<PrintMenuCategoryGroup[]>(() => {
        const map = new Map<string, typeof allItems>();
        for (const item of allItems) {
            const cat = item.categoryName || t("defaultCategoryName");
            if (!map.has(cat)) {
                map.set(cat, []);
            }
            map.get(cat)!.push(item);
        }
        return Array.from(map.entries()).map(([name, items]) => ({
            name,
            items,
        }));
    }, [allItems, t]);

    const [settings, setSettings] = useState<PrintMenuSettings>(() =>
        createDefaultPrintMenuSettings(tenantName, {
            subtitle: t("defaultSubtitle"),
            qrHeadline: t("defaultQrHeadline"),
            qrSubtext: t("defaultQrSubtext"),
        }),
    );
    const [selectedTableId, setSelectedTableId] = useState<string>("ALL");
    const [zoomLevel, setZoomLevel] = useState<number>(100);
    const [isExportingPdf, setIsExportingPdf] = useState(false);

    const paperSheetRef = useRef<HTMLDivElement>(null);
    const previewViewportRef = useRef<HTMLDivElement>(null);
    const [previewScale, setPreviewScale] = useState(1);

    // Fit the A4 sheet into the preview pane without crushing text into hairlines
    useEffect(() => {
        const el = previewViewportRef.current;
        if (!el || typeof ResizeObserver === "undefined") return;
        const fit = () => {
            const available = Math.max(280, el.clientWidth - 16);
            // ~794px ≈ 210mm at 96dpi
            const next = Math.min(1, available / 794);
            setPreviewScale(Number(next.toFixed(3)));
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const effectiveScale = (zoomLevel / 100) * previewScale;

    const activeCategories = useMemo(() => {
        if (settings.selectedCategories.length === 0) {
            return categoriesWithItems;
        }
        return categoriesWithItems.filter(c =>
            settings.selectedCategories.includes(c.name),
        );
    }, [categoriesWithItems, settings.selectedCategories]);

    const currentTable = useMemo(() => {
        return tables.find(table => table.id === selectedTableId) || tables[0];
    }, [tables, selectedTableId]);

    async function handleLogoFileUpload(
        e: React.ChangeEvent<HTMLInputElement>,
    ) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const res = await uploadImage(file).unwrap();
            const publicUrl = filePublicUrl(res.file.path) || res.file.path;
            setSettings(prev => ({
                ...prev,
                customLogoUrl: publicUrl || "",
                logoSource: "custom",
            }));
            toast.success(t("logoUploadedTitle"), t("logoUploadedDesc"));
        } catch {
            toast.error(t("logoUploadError"));
        }
    }

    const effectiveLogoUrl = useMemo(
        () => resolveEffectiveLogoUrl(settings, tenantLogoUrl),
        [settings, tenantLogoUrl],
    );

    const isDarkPaper = useMemo(() => resolveIsDarkPaper(settings), [settings]);

    const computedPaperBackground = useMemo(
        () => resolveComputedPaperBackground(settings, isDarkPaper),
        [settings, isDarkPaper],
    );

    function toggleCategory(catName: string) {
        setSettings(prev => {
            const current = prev.selectedCategories;
            const isSelected = current.includes(catName);
            if (isSelected) {
                return {
                    ...prev,
                    selectedCategories: current.filter(c => c !== catName),
                };
            }
            return { ...prev, selectedCategories: [...current, catName] };
        });
    }

    function selectAllCategories() {
        setSettings(prev => ({
            ...prev,
            selectedCategories: categoriesWithItems.map(c => c.name),
        }));
    }

    function resetCategorySelection() {
        setSettings(prev => ({ ...prev, selectedCategories: [] }));
    }

    async function handleSave() {
        try {
            await updateConfig({
                ...(configData || {}),
                welcomeMessage: settings.title,
                subtitle: settings.subtitle,
            }).unwrap();
            toast.success(t("savedToastTitle"), t("savedToastDesc"));
        } catch {
            toast.error(t("saveError"));
        }
    }

    // Direct Export to PDF using html-to-image + jsPDF (Option 1) - No direct print
    async function handleExportPdf() {
        if (!paperSheetRef.current || !slug) return;
        setIsExportingPdf(true);

        const prevZoom = zoomLevel;
        // Normalize zoom to 100% during export to capture exact 1:1 A4 physical aspect ratio
        if (zoomLevel !== 100) {
            setZoomLevel(100);
            await new Promise(r => setTimeout(r, 120));
        }

        const filename = buildPrintMenuPdfFilename(
            slug,
            settings,
            selectedTableId,
            currentTable,
        );

        try {
            await exportElementToPdf(paperSheetRef.current, {
                filename,
                scale: 2.5,
                orientation: "portrait",
                fitSinglePage: true,
            });
        } finally {
            if (prevZoom !== 100) {
                setZoomLevel(prevZoom);
            }
            setIsExportingPdf(false);
        }
    }

    // Direct PDF export trigger (zero window.print dialogs)
    function handlePrint() {
        void handleExportPdf();
    }

    const previewQrUrl = buildPreviewQrUrl(slug, settings.qrMode, currentTable);

    return {
        tCommon,
        tNav,
        tManager,
        t,
        translateStudio: t as unknown as PrintMenuTranslateFn,
        isLoading: configLoading || menuLoading,
        isSaving,
        isUploadingLogo,
        logoFileInputRef,
        tables,
        tenantLogoUrl,
        categoriesWithItems,
        activeCategories,
        currentTable,
        settings,
        setSettings,
        selectedTableId,
        setSelectedTableId,
        zoomLevel,
        setZoomLevel,
        isExportingPdf,
        paperSheetRef,
        previewViewportRef,
        effectiveScale,
        effectiveLogoUrl,
        isDarkPaper,
        computedPaperBackground,
        previewQrUrl,
        handleLogoFileUpload,
        toggleCategory,
        selectAllCategories,
        resetCategorySelection,
        handleSave,
        handlePrint,
        handleExportPdf,
    };
}
