import { Camera, Check, ImagePlus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import { type BankProvider } from "./paymentInput";
import { type WaiterPaymentState } from "./useWaiterPayment";

export default function PhotoSettlement({
    payment,
}: {
    payment: WaiterPaymentState;
}) {
    const {
        t,
        tPay,
        amount,
        bankProvider,
        setBankProvider,
        photoModalOpen,
        photoOnlyDraft,
        preparingPhoto,
        photoModalError,
        photoCameraInputRef,
        photoGalleryInputRef,
        bankOptions,
        bankLabels,
        busy,
        closePhotoModal,
        selectPhotoOnlyFile,
        savePhotoOnlySettlement,
    } = payment;
    return (
        <>
            <input
                ref={photoCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={event => {
                    const file = event.target.files?.[0] ?? null;
                    event.target.value = "";
                    void selectPhotoOnlyFile(file);
                }}
            />
            <input
                ref={photoGalleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={event => {
                    const file = event.target.files?.[0] ?? null;
                    event.target.value = "";
                    void selectPhotoOnlyFile(file);
                }}
            />
            {photoModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-sm rounded-2xl border border-hairline bg-card p-5 shadow-xl space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                    {tPay("photoOnlyEyebrow")}
                                </p>
                                <h3 className="text-[16px] font-semibold">
                                    {tPay("attachReceiptPhotoTitle")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closePhotoModal}
                                disabled={busy}
                                className="rounded-lg p-1 text-slate-gray hover:bg-secondary/60 hover:text-foreground"
                                aria-label={tPay("closeAria")}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="rounded-xl border border-hairline bg-secondary/35 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11.5px] font-medium text-slate-gray">
                                    {t("bankProvider")}
                                </span>
                                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                    {tPay("selectedPrefix")}{" "}
                                    {bankLabels[bankProvider] ?? bankProvider}
                                </span>
                            </div>
                            <select
                                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-medium"
                                value={bankProvider}
                                disabled={busy}
                                onChange={event =>
                                    setBankProvider(
                                        event.target.value as BankProvider,
                                    )
                                }
                                aria-label={t("bankProvider")}
                            >
                                {bankOptions.map(opt => (
                                    <option key={opt} value={opt}>
                                        {bankLabels[opt] ?? opt}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {photoOnlyDraft ? (
                            <div className="space-y-3">
                                <div className="overflow-hidden rounded-xl border border-hairline bg-black/5">
                                    <img
                                        src={photoOnlyDraft.previewUrl}
                                        alt={tPay("receiptPreviewAlt")}
                                        className="max-h-56 w-full object-contain bg-black/85"
                                    />
                                    <div className="flex items-center justify-between border-t border-hairline bg-card px-3 py-2 text-[12px]">
                                        <span className="text-slate-gray">
                                            {tPay("saveAsPrefix")}{" "}
                                            <strong className="text-foreground">
                                                {bankLabels[bankProvider] ??
                                                    bankProvider}
                                            </strong>
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {formatEtb(Number(amount) || 0)}
                                        </span>
                                    </div>
                                </div>

                                {photoModalError ? (
                                    <p className="text-[12.5px] text-red-600">
                                        {photoModalError}
                                    </p>
                                ) : null}

                                <Button
                                    className="h-11 w-full gap-2 text-[13px] font-semibold"
                                    disabled={busy}
                                    onClick={() =>
                                        void savePhotoOnlySettlement()
                                    }
                                >
                                    <Check className="h-4 w-4" />
                                    {busy
                                        ? t("recording")
                                        : tPay("saveAndSettleBtn", {
                                              bank:
                                                  bankLabels[bankProvider] ??
                                                  bankProvider,
                                          })}
                                </Button>

                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-10 w-full gap-1.5 text-[12.5px]"
                                        disabled={busy}
                                        onClick={() =>
                                            photoCameraInputRef.current?.click()
                                        }
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        {tPay("retakePhotoBtn")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-10 w-full gap-1.5 text-[12.5px]"
                                        disabled={busy}
                                        onClick={() =>
                                            photoGalleryInputRef.current?.click()
                                        }
                                    >
                                        <ImagePlus className="h-3.5 w-3.5" />
                                        {tPay("changePhotoBtn")}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <p className="text-[13px] text-slate-gray">
                                    {tPay("photoOnlyHelp")}
                                </p>
                                {photoModalError ? (
                                    <p className="text-[12.5px] text-red-600">
                                        {photoModalError}
                                    </p>
                                ) : null}
                                <div className="flex flex-col gap-2.5">
                                    <Button
                                        className="h-11 w-full gap-2 text-[13px]"
                                        disabled={busy}
                                        onClick={() =>
                                            photoCameraInputRef.current?.click()
                                        }
                                    >
                                        <Camera className="h-4 w-4" />
                                        {preparingPhoto
                                            ? tPay("preparingPreview")
                                            : tPay("takePictureBtn")}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="h-11 w-full gap-2 text-[13px]"
                                        disabled={busy}
                                        onClick={() =>
                                            photoGalleryInputRef.current?.click()
                                        }
                                    >
                                        <ImagePlus className="h-4 w-4" />
                                        {preparingPhoto
                                            ? tPay("preparingPreview")
                                            : tPay("chooseFromGalleryBtn")}
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            ) : null}
        </>
    );
}
