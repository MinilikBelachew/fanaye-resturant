"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Camera, ImagePlus, X } from "lucide-react";
import {
    useExtractReceiptMutation,
    useUploadReceiptMutation,
} from "@/context/services/billingApi";
import { useGetEnabledPaymentBanksQuery } from "@/context/services/paymentBanksApi";
import CameraCapture from "@/domains/payments/ui/CameraCapture";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import {
    FALLBACK_PAYMENT_BANK_KEYS,
    paymentBankLabel,
} from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export type BankTransferCaptureValue = {
    bankProvider: string;
    referenceNumber: string;
    receiptImageUrl: string;
    accountSuffix?: string;
    phoneNumber?: string;
};

function dataUrlToFile(dataUrl: string, name: string): File {
    const [meta, data] = dataUrl.split(",");
    const mime = /data:(.*?);/.exec(meta)?.[1] ?? "image/jpeg";
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], name, { type: mime });
}

function inferBankFromReference(ref: string): string | null {
    const trimmed = ref.trim();
    if (!trimmed) return null;
    if (
        /mbreciept\.cbe\.com\.et/i.test(trimmed) ||
        /\bv2-[A-Za-z0-9_-]{8,}/i.test(trimmed)
    ) {
        return "cbe";
    }
    const upper = trimmed.toUpperCase();
    if (/^FT[A-Z0-9]{6,16}$/.test(upper)) return "cbe";
    if (/^[A-Z0-9]{8,14}$/.test(upper) && !upper.startsWith("FT")) {
        return "telebirr";
    }
    return null;
}

export default function BankTransferCapture({
    value,
    onChange,
    compact = false,
    className,
}: {
    value: BankTransferCaptureValue;
    onChange: (next: BankTransferCaptureValue) => void;
    compact?: boolean;
    className?: string;
}) {
    const tCap = useTranslations("cameraCapture");
    const fileRef = useRef<HTMLInputElement>(null);
    const [cameraOpen, setCameraOpen] = useState(false);
    const tBanks = useTranslations("paymentBanks");
    const [uploadReceipt, { isLoading: uploading }] =
        useUploadReceiptMutation();
    const [extractReceipt, { isLoading: extracting }] =
        useExtractReceiptMutation();
    const { data: enabledBanksRes } = useGetEnabledPaymentBanksQuery();

    const bankOptions = useMemo(() => {
        const banks = enabledBanksRes?.data?.banks ?? [];
        if (banks.length > 0) {
            return banks.map(b => ({
                value: b.key,
                label: b.label,
                hint: b.transferChannelHint,
            }));
        }
        return FALLBACK_PAYMENT_BANK_KEYS.map(key => ({
            value: key,
            label: paymentBankLabel(key, undefined, tBanks),
            hint: key === "telebirr" ? "TELEBIRR" : "BANK",
        }));
    }, [enabledBanksRes, tBanks]);

    const channelHint = useMemo(() => {
        const map: Record<string, "BANK" | "TELEBIRR"> = {};
        for (const opt of bankOptions) {
            map[opt.value] =
                opt.hint === "TELEBIRR" || opt.value === "telebirr"
                    ? "TELEBIRR"
                    : "BANK";
        }
        return map;
    }, [bankOptions]);

    useEffect(() => {
        if (!bankOptions.some(o => o.value === value.bankProvider)) {
            onChange({
                ...value,
                bankProvider: bankOptions[0]?.value ?? "cbe",
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- sync when catalog loads
    }, [bankOptions]);

    const busy = uploading || extracting;
    const previewSrc = value.receiptImageUrl
        ? filePublicUrl(value.receiptImageUrl) || value.receiptImageUrl
        : "";

    /** Upload receipt; optionally OCR in the background (no typing). */
    async function attachFile(file: File, withExtract: boolean) {
        try {
            const next = { ...value };
            if (withExtract && value.bankProvider !== "other") {
                try {
                    const extracted = await extractReceipt({
                        file,
                        transferChannel:
                            channelHint[value.bankProvider] ?? "BANK",
                        bankProvider: value.bankProvider,
                    }).unwrap();
                    if (
                        extracted.reference &&
                        extracted.reference.length >= 4
                    ) {
                        next.referenceNumber = extracted.reference.trim();
                    }
                    const detected = (extracted.bankProvider || "")
                        .trim()
                        .toLowerCase();
                    if (
                        detected &&
                        bankOptions.some(o => o.value === detected)
                    ) {
                        next.bankProvider = detected;
                    } else {
                        const inferred = inferBankFromReference(
                            next.referenceNumber,
                        );
                        if (
                            inferred &&
                            bankOptions.some(o => o.value === inferred)
                        ) {
                            next.bankProvider = inferred;
                        }
                    }
                } catch {
                    // Photo still uploads even if OCR fails — no txn typing needed.
                }
            }
            const uploaded = await uploadReceipt(file).unwrap();
            next.receiptImageUrl = uploaded.file.path;
            onChange(next);
            toast.success(tCap("receiptAttached"));
        } catch (err) {
            toast.fromUnknown(err, tCap("receiptUploadFailed"));
        }
    }

    return (
        <div
            className={cn(
                "space-y-2.5 rounded-xl border border-hairline bg-secondary/30 p-3",
                compact && "space-y-2 p-2.5",
                className,
            )}
        >
            <div className="space-y-1">
                <Label className="text-[11px]">{tCap("bankWalletLabel")}</Label>
                <Select
                    value={value.bankProvider}
                    onValueChange={next =>
                        onChange({
                            ...value,
                            bankProvider: next,
                        })
                    }
                >
                    <SelectTrigger className="h-9 w-full rounded-xl border-hairline bg-background text-[12px] shadow-none">
                        <SelectValue
                            placeholder={tCap("selectBankPlaceholder")}
                        />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl z-[200]">
                        {bankOptions.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-2 rounded-xl border-foreground/15 bg-secondary/40 text-[12px] font-semibold hover:bg-secondary/70"
                    disabled={busy}
                    onClick={() => setCameraOpen(true)}
                >
                    {extracting ? (
                        <RestorchSpinner className="size-3.5" />
                    ) : (
                        <Camera className="size-3.5" />
                    )}
                    {extracting ? tCap("scanning") : tCap("scan")}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 gap-2 rounded-xl border-foreground/15 bg-background text-[12px] font-semibold hover:bg-secondary/40"
                    disabled={busy}
                    onClick={() => fileRef.current?.click()}
                >
                    {uploading && !extracting ? (
                        <RestorchSpinner className="size-3.5" />
                    ) : (
                        <ImagePlus className="size-3.5" />
                    )}
                    {tCap("upload")}
                </Button>
            </div>

            {previewSrc ? (
                <div className="relative overflow-hidden rounded-lg border border-hairline">
                    <img
                        src={previewSrc}
                        alt={tCap("receiptAlt")}
                        className="h-24 w-full object-cover"
                    />
                    <button
                        type="button"
                        onClick={() =>
                            onChange({
                                ...value,
                                receiptImageUrl: "",
                                referenceNumber: "",
                            })
                        }
                        className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            ) : (
                <p className="text-[11px] text-slate-gray">
                    {tCap("scanOrUploadNoTyping")}
                </p>
            )}

            <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void attachFile(file, false);
                }}
            />

            {cameraOpen ? (
                <CameraCapture
                    title={tCap("scanTransferReceipt")}
                    isProcessing={busy}
                    onCancel={() => setCameraOpen(false)}
                    onCapture={dataUrl => {
                        setCameraOpen(false);
                        void attachFile(
                            dataUrlToFile(dataUrl, "transfer-receipt.jpg"),
                            true,
                        );
                    }}
                />
            ) : null}
        </div>
    );
}
