"use client";

import { toast } from "@/lib/toast";
import type { jsPDF as JsPDFInstance } from "jspdf";

const DEFAULT_PDF_MESSAGES = {
    generating: "Generating PDF...",
    renderingReceipt: "Rendering {width}mm thermal POS receipt...",
    renderingMenu: "Rendering pixel-perfect vector menu via browser engine...",
    downloaded: "PDF Downloaded!",
    savedAs: "Saved directly as {filename}",
    exportFailed: "PDF Export Failed",
    exportFailedDesc:
        "Could not generate PDF. Please ensure all menu assets are accessible.",
    generatingMulti: "Generating Multi-Page PDF...",
    renderingPages: "Rendering all {count} pages of table cards...",
    savedAllPages: "Saved all {count} pages as {filename}",
    multiFailedDesc: "Could not generate multi-page PDF. Please try again.",
};

function detectPdfLocale(): "am" | "en" {
    if (typeof window === "undefined") return "en";
    return document.documentElement.lang?.startsWith("am") ||
        /^\/am(\/|$)/.test(window.location.pathname)
        ? "am"
        : "en";
}

function formatPdfMsg(
    template: string,
    vars?: Record<string, string | number>,
): string {
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (_, k) =>
        String(vars[k] ?? `{${k}}`),
    );
}

async function getPdfMessages(): Promise<typeof DEFAULT_PDF_MESSAGES> {
    const locale = detectPdfLocale();
    try {
        const mod =
            locale === "am"
                ? await import("@/locales/am/shared.json")
                : await import("@/locales/en/shared.json");
        return mod.pdfExport ?? DEFAULT_PDF_MESSAGES;
    } catch {
        return DEFAULT_PDF_MESSAGES;
    }
}

interface ExportPdfOptions {
    filename?: string;
    orientation?: "portrait" | "landscape";
    scale?: number;
    isReceipt?: boolean;
    format?: "a4" | "receipt";
    /** Scale the capture to fit a single A4 page (no multi-page split). */
    fitSinglePage?: boolean;
    /** Width in mm for thermal receipt export (defaults to 80, can be 58). */
    receiptWidthMm?: number;
}

/**
 * Direct Client-Side PDF Export for a single element (with multi-page slicing if long).
 * Uses the browser's native SVG <foreignObject> engine (via html-to-image) + jsPDF:
 * - Unlocks scrollHeight to prevent clipping on scrollable/overflow containers.
 * - 100% Pixel-Perfect match to preview.
 * - Direct download with ZERO browser print dialogs.
 */
export async function exportElementToPdf(
    element: HTMLElement,
    options: ExportPdfOptions = {},
): Promise<boolean> {
    const {
        filename = "menu-export.pdf",
        orientation = "portrait",
        scale = 2.5,
        isReceipt = false,
        format = "a4",
        fitSinglePage = false,
        receiptWidthMm: customReceiptWidthMm,
    } = options;

    const receiptWidthMm =
        customReceiptWidthMm || (format === "receipt" || isReceipt ? 80 : 80);
    const msg = await getPdfMessages();

    toast.info(
        msg.generating,
        isReceipt
            ? formatPdfMsg(msg.renderingReceipt, { width: receiptWidthMm })
            : msg.renderingMenu,
    );

    try {
        const [{ toPng }, { jsPDF }] = await Promise.all([
            import("html-to-image"),
            import("jspdf"),
        ]);
        const width = element.scrollWidth || element.offsetWidth;
        const height = element.scrollHeight || element.offsetHeight;

        // Capture element using native browser rendering engine with unclipped dimensions
        const dataUrl = await toPng(element, {
            pixelRatio: scale,
            cacheBust: true,
            skipFonts: false,
            width,
            height,
            style: {
                overflow: "visible",
                maxHeight: "none",
                height: `${height}px`,
            },
            filter: node => {
                // Exclude interactive UI controls with .no-print class
                if (
                    node instanceof HTMLElement &&
                    node.classList.contains("no-print")
                ) {
                    return false;
                }
                return true;
            },
        });

        // Load into temporary image to read exact rendered aspect ratio
        const img = new Image();
        img.src = dataUrl;
        await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () =>
                reject(new Error("Failed to load captured menu image."));
        });

        let pdf: JsPDFInstance;

        if (isReceipt || format === "receipt") {
            // Thermal continuous slip dimensions (never slice across multiple pages)
            const targetWidthMm = customReceiptWidthMm || 80;
            const receiptHeightMm =
                Math.ceil((img.height * targetWidthMm) / img.width) + 8;
            pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: [targetWidthMm, receiptHeightMm],
                compress: true,
            });
            pdf.addImage(
                dataUrl,
                "PNG",
                0,
                4,
                targetWidthMm,
                receiptHeightMm - 8,
            );
        } else {
            pdf = new jsPDF({
                orientation,
                unit: "mm",
                format: "a4",
                compress: true,
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            const imgWidth = pageWidth;
            const imgHeight = (img.height * imgWidth) / img.width;

            if (fitSinglePage || imgHeight <= pageHeight + 3) {
                // Always one page: scale down if needed to fit A4.
                const scaleToFit = Math.min(
                    1,
                    pageWidth / imgWidth,
                    pageHeight / imgHeight,
                );
                const drawW = imgWidth * scaleToFit;
                const drawH = imgHeight * scaleToFit;
                const offsetX = (pageWidth - drawW) / 2;
                const offsetY = (pageHeight - drawH) / 2;
                pdf.addImage(dataUrl, "PNG", offsetX, offsetY, drawW, drawH);
            } else {
                // Multi-page slicing for longer menus
                let heightLeft = imgHeight;
                let position = 0;

                pdf.addImage(dataUrl, "PNG", 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;

                while (heightLeft > 0) {
                    position = heightLeft - imgHeight;
                    pdf.addPage();
                    pdf.addImage(
                        dataUrl,
                        "PNG",
                        0,
                        position,
                        imgWidth,
                        imgHeight,
                    );
                    heightLeft -= pageHeight;
                }
            }
        }

        img.src = "";
        pdf.save(filename);
        toast.success(msg.downloaded, formatPdfMsg(msg.savedAs, { filename }));
        return true;
    } catch (error) {
        console.error("Direct PDF export error:", error);
        toast.error(msg.exportFailed, msg.exportFailedDesc);
        return false;
    }
}

/**
 * Direct Client-Side PDF Export for an array of distinct page elements (e.g. Table QR Card sheets).
 * Guarantees every sheet is mapped 1:1 to a dedicated A4 page with zero cutoffs or broken cards.
 */
export async function exportElementsToMultiPagePdf(
    elements: HTMLElement[],
    options: ExportPdfOptions = {},
): Promise<boolean> {
    const {
        filename = "table-qr-stand-cards.pdf",
        orientation = "portrait",
        scale = 6.0,
    } = options;

    if (!elements.length) return false;
    const msg = await getPdfMessages();

    toast.info(
        msg.generatingMulti,
        formatPdfMsg(msg.renderingPages, { count: elements.length }),
    );

    try {
        const [{ toPng }, { jsPDF }] = await Promise.all([
            import("html-to-image"),
            import("jspdf"),
        ]);
        const pdf = new jsPDF({
            orientation,
            unit: "mm",
            format: "a4",
            compress: true,
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        for (let i = 0; i < elements.length; i++) {
            if (i > 0) {
                pdf.addPage("a4", orientation);
            }

            const el = elements[i];
            const dataUrl = await toPng(el, {
                pixelRatio: scale,
                cacheBust: true,
                skipFonts: false,
                backgroundColor: "#ffffff",
                filter: node => {
                    if (
                        node instanceof HTMLElement &&
                        node.classList.contains("no-print")
                    ) {
                        return false;
                    }
                    return true;
                },
            });

            pdf.addImage(dataUrl, "PNG", 0, 0, pageWidth, pageHeight);
        }

        pdf.save(filename);
        toast.success(
            msg.downloaded,
            formatPdfMsg(msg.savedAllPages, {
                count: elements.length,
                filename,
            }),
        );
        return true;
    } catch (error) {
        console.error("Multi-page PDF export error:", error);
        toast.error(msg.exportFailed, msg.multiFailedDesc);
        return false;
    }
}
