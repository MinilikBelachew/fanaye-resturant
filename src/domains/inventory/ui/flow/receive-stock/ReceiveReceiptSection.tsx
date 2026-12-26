"use client";

import type { ChangeEvent, RefObject } from "react";
import { Receipt, Trash2, UploadCloud, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";

export function ReceiveReceiptSection({
    invoiceRef,
    onChangeInvoiceRef,
    note,
    onChangeNote,
    fileInputId,
    fileInputRef,
    receiptUrl,
    onClearReceiptUrl,
    onReceiptFile,
    onOpenPreview,
    isUploadingReceipt,
}: {
    invoiceRef: string;
    onChangeInvoiceRef: (value: string) => void;
    note: string;
    onChangeNote: (value: string) => void;
    fileInputId: string;
    fileInputRef: RefObject<HTMLInputElement | null>;
    receiptUrl: string | null;
    onClearReceiptUrl: () => void;
    onReceiptFile: (e: ChangeEvent<HTMLInputElement>) => void;
    onOpenPreview: () => void;
    isUploadingReceipt: boolean;
}) {
    const t = useTranslations("inventory");

    return (
        <>
            {/* Invoice ref & note (compact row) */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-foreground">
                        {t("fieldInvoiceRef")}
                    </label>
                    <input
                        type="text"
                        placeholder={t("fieldInvoiceRefPlaceholder")}
                        value={invoiceRef}
                        onChange={e => onChangeInvoiceRef(e.target.value)}
                        maxLength={80}
                        className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-foreground">
                        {t("fieldInternalNote")}
                    </label>
                    <input
                        type="text"
                        placeholder={t("fieldInternalNotePlaceholder")}
                        value={note}
                        onChange={e => onChangeNote(e.target.value)}
                        maxLength={200}
                        className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                    />
                </div>
            </div>

            {/* Receipt photo */}
            <div className="space-y-2">
                <label className="text-[12px] font-semibold text-foreground flex items-center gap-1.5">
                    <Receipt className="size-3.5 text-slate-gray" />
                    <span>{t("fieldReceiptPhoto")}</span>
                </label>

                <input
                    id={fileInputId}
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onReceiptFile}
                />

                {receiptUrl ? (
                    <div className="flex items-center gap-3 rounded-xl border border-hairline bg-secondary/30 p-3">
                        <img
                            src={receiptUrl}
                            alt={t("receiptAttachmentAlt")}
                            onClick={onOpenPreview}
                            className="size-14 rounded-lg object-cover border border-hairline cursor-pointer hover:opacity-90"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-medium text-foreground truncate">
                                {t("receiptPreview")}
                            </p>
                            <button
                                type="button"
                                onClick={onOpenPreview}
                                className="text-[11px] font-medium text-brand hover:underline"
                            >
                                {t("receiptViewFull")}
                            </button>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploadingReceipt}
                                className="rounded-lg border border-hairline bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-secondary"
                            >
                                {t("receiptUploadPrompt")}
                            </button>
                            <button
                                type="button"
                                onClick={onClearReceiptUrl}
                                className="rounded-lg p-1.5 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                            >
                                <Trash2 className="size-4" />
                            </button>
                        </div>
                    </div>
                ) : (
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-hairline bg-card/60 px-4 py-3 transition-colors hover:border-brand/40 hover:bg-card"
                    >
                        {isUploadingReceipt ? (
                            <RestorchSpinner className="size-4 text-brand" />
                        ) : (
                            <UploadCloud className="size-4 text-slate-gray" />
                        )}
                        <span className="text-[12px] text-slate-gray">
                            {isUploadingReceipt
                                ? t("receiptUploading")
                                : t("receiptUploadPrompt")}
                        </span>
                    </div>
                )}
            </div>
        </>
    );
}

export function ReceiveReceiptLightbox({
    open,
    receiptUrl,
    onClose,
}: {
    open: boolean;
    receiptUrl: string | null;
    onClose: () => void;
}) {
    const t = useTranslations("inventory");

    if (!open || !receiptUrl) return null;

    return (
        <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in"
            onClick={onClose}
        >
            <div
                className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-background border border-hairline p-2 shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
                    <span className="text-[13px] font-semibold text-foreground">
                        {t("receiptPhotoModalTitle")}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                <img
                    src={receiptUrl}
                    alt={t("receiptPreviewAlt")}
                    className="max-h-[82vh] w-full rounded-xl object-contain"
                />
            </div>
        </div>
    );
}
