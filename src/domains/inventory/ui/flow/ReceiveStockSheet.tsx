"use client";

import { ArrowDownToLine, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { ReceiveLineItemsSection } from "./receive-stock/ReceiveLineItemsSection";
import {
    ReceiveReceiptLightbox,
    ReceiveReceiptSection,
} from "./receive-stock/ReceiveReceiptSection";
import {
    parseReceiveDetails,
    type ReceiveStockSheetProps,
} from "./receive-stock/receiveStockTypes";
import { ReceiveVendorSection } from "./receive-stock/ReceiveVendorSection";
import { useReceiveStockSheet } from "./receive-stock/useReceiveStockSheet";

export { parseReceiveDetails, type ReceiveStockSheetProps };

export function ReceiveStockSheet({
    open,
    onClose,
    locationId,
    stockTargetName,
    showMoney = true,
    onSuccess,
}: ReceiveStockSheetProps) {
    const sheet = useReceiveStockSheet({
        open,
        onClose,
        locationId,
        onSuccess,
    });
    const { t } = sheet;

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
            <div className="flex-1" onClick={onClose} />
            <aside className="relative flex h-full w-full max-w-2xl flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand dark:bg-brand/20 dark:text-brand">
                            <ArrowDownToLine className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
                                {t("receiveSheetTitle")}
                            </h2>
                            <p className="text-[12px] text-slate-gray">
                                {stockTargetName
                                    ? t("receiveSummarySub", {
                                          name: stockTargetName,
                                      })
                                    : t("receiveSheetSubtitle")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* Form Content */}
                <form
                    onSubmit={sheet.handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        <ReceiveVendorSection
                            vendorControls={sheet.vendorLookup.controls}
                            vendorId={sheet.vendorId}
                            activeVendors={sheet.activeVendors}
                            selectedVendor={sheet.selectedVendor}
                            onChooseVendor={id => {
                                sheet.vendorLookup.choose(id);
                                sheet.setVendorId(id);
                            }}
                            vendorFormOpen={sheet.vendorFormOpen}
                            onOpenVendorForm={() =>
                                sheet.setVendorFormOpen(true)
                            }
                            onCloseVendorForm={() =>
                                sheet.setVendorFormOpen(false)
                            }
                            vendorForm={sheet.vendorForm}
                            setVendorForm={sheet.setVendorForm}
                            isCreatingVendor={sheet.isCreatingVendor}
                            onCreateVendor={() =>
                                void sheet.handleCreateVendor()
                            }
                        />

                        <ReceiveReceiptSection
                            invoiceRef={sheet.invoiceRef}
                            onChangeInvoiceRef={sheet.setInvoiceRef}
                            note={sheet.note}
                            onChangeNote={sheet.setNote}
                            fileInputId={sheet.fileInputId}
                            fileInputRef={sheet.fileInputRef}
                            receiptUrl={sheet.receiptUrl}
                            onClearReceiptUrl={() => sheet.setReceiptUrl(null)}
                            onReceiptFile={sheet.handleReceiptFile}
                            onOpenPreview={() =>
                                sheet.setPreviewReceiptOpen(true)
                            }
                            isUploadingReceipt={sheet.isUploadingReceipt}
                        />

                        <ReceiveLineItemsSection
                            controls={sheet.controls}
                            lines={sheet.lines}
                            validLinesCount={sheet.validLines.length}
                            resolvedIngredients={sheet.resolvedIngredients}
                            showMoney={showMoney}
                            triedSubmit={sheet.triedSubmit}
                            invoiceTotal={sheet.invoiceTotal}
                            onIngredientChange={sheet.handleIngredientChange}
                            onUpdateLine={sheet.updateLine}
                            onAddLine={sheet.addLine}
                            onRemoveLine={sheet.removeLine}
                        />
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between gap-3 border-t border-hairline px-6 py-4 bg-background">
                        <span className="text-[11px] text-slate-gray">
                            {sheet.validLines.length > 0
                                ? `${sheet.validLines.length} ${t("receiveItemsLabel") || "items"} ready`
                                : ""}
                        </span>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={sheet.isSubmitting}
                                className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground"
                            >
                                {t("cancelConfirm")}
                            </button>
                            <button
                                type="submit"
                                disabled={
                                    sheet.isSubmitting ||
                                    sheet.isUploadingReceipt
                                }
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[13px] font-semibold text-white shadow-sm transition-all hover:opacity-90 disabled:opacity-60"
                            >
                                {sheet.isSubmitting ? (
                                    <RestorchSpinner className="size-4 " />
                                ) : (
                                    <ArrowDownToLine className="size-4" />
                                )}
                                {sheet.isSubmitting
                                    ? t("receivingAction")
                                    : sheet.validLines.length > 1
                                      ? `${t("receiveStock")} (${sheet.validLines.length})`
                                      : t("receiveStock")}
                            </button>
                        </div>
                    </div>
                </form>
            </aside>

            <ReceiveReceiptLightbox
                open={sheet.previewReceiptOpen}
                receiptUrl={sheet.receiptUrl}
                onClose={() => sheet.setPreviewReceiptOpen(false)}
            />
        </div>
    );
}
