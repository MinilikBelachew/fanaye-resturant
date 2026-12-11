"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, ImagePlus, X } from "lucide-react";
import {
    useExtractReceiptMutation,
    useUploadReceiptMutation,
} from "@/context/services/billingApi";
import { useGetEnabledPaymentBanksQuery } from "@/context/services/paymentBanksApi";
import CameraCapture from "@/domains/payments/ui/CameraCapture";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    const fileRef = useRef<HTMLInputElement>(null);
    const [cameraOpen, setCameraOpen] = useState(false);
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
            label: paymentBankLabel(key),
            hint: key === "telebirr" ? "TELEBIRR" : "BANK",
        }));
    }, [enabledBanksRes]);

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

    async function attachFile(file: File, withExtract: boolean) {
        try {
            const next = { ...value };
            if (withExtract && value.bankProvider !== "other") {
                toast.info("Reading receipt…");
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
                        toast.success(
                            `Reference: ${extracted.reference.trim()}`,
                        );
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
                } catch (err) {
                    toast.fromUnknown(
                        err,
                        "Could not read reference from photo",
                    );
                }
            }
            const uploaded = await uploadReceipt(file).unwrap();
            next.receiptImageUrl = uploaded.file.path;
            onChange(next);
            toast.success(
                withExtract
                    ? "Receipt scanned and attached"
                    : "Receipt photo attached",
            );
        } catch (err) {
            toast.fromUnknown(err, "Receipt upload failed");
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
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                    <Label className="text-[11px]">Bank / wallet</Label>
                    <select
                        value={value.bankProvider}
                        onChange={e =>
                            onChange({
                                ...value,
                                bankProvider: e.target.value,
                            })
                        }
                        className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-[12px] outline-none focus:ring-2 focus:ring-ring/30"
                    >
                        {bankOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[11px]">
                        Reference #{" "}
                        <span className="text-slate-gray">(optional)</span>
                    </Label>
                    <Input
                        value={value.referenceNumber}
                        onChange={e => {
                            const next = e.target.value;
                            const inferred = inferBankFromReference(next);
                            onChange({
                                ...value,
                                referenceNumber: next,
                                ...(inferred &&
                                bankOptions.some(o => o.value === inferred)
                                    ? { bankProvider: inferred }
                                    : {}),
                            });
                        }}
                        placeholder="e.g. FT24341… / Telebirr ID"
                        className="h-9 rounded-xl text-[12px]"
                        autoCapitalize="characters"
                    />
                </div>
            </div>

            {value.bankProvider === "boa" ? (
                <Input
                    value={value.accountSuffix ?? ""}
                    onChange={e =>
                        onChange({ ...value, accountSuffix: e.target.value })
                    }
                    placeholder="Account suffix (last 5–8 digits)"
                    inputMode="numeric"
                    className="h-9 rounded-xl text-[12px]"
                />
            ) : null}
            {value.bankProvider === "cbebirr" ? (
                <Input
                    value={value.phoneNumber ?? ""}
                    onChange={e =>
                        onChange({ ...value, phoneNumber: e.target.value })
                    }
                    placeholder="Phone (09… or 251…)"
                    inputMode="tel"
                    className="h-9 rounded-xl text-[12px]"
                />
            ) : null}

            <div className="flex flex-col gap-2">
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full gap-2 rounded-xl border-foreground/15 bg-secondary/40 text-[12px] font-medium hover:bg-secondary/70"
                    disabled={busy}
                    onClick={() => setCameraOpen(true)}
                >
                    {extracting ? (
                        <RestorchSpinner className="size-3.5" />
                    ) : (
                        <Camera className="size-3.5" />
                    )}
                    {extracting ? "Reading receipt…" : "Scan receipt (verify)"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="h-10 w-full gap-2 rounded-xl border-foreground/15 bg-background text-[12px] font-medium hover:bg-secondary/40"
                    disabled={busy}
                    onClick={() => fileRef.current?.click()}
                >
                    {uploading && !extracting ? (
                        <RestorchSpinner className="size-3.5" />
                    ) : (
                        <ImagePlus className="size-3.5" />
                    )}
                    Photo only (no verify)
                </Button>
            </div>

            {previewSrc ? (
                <div className="relative overflow-hidden rounded-lg border border-hairline">
                    <img
                        src={previewSrc}
                        alt="Receipt"
                        className="h-24 w-full object-cover"
                    />
                    <button
                        type="button"
                        onClick={() =>
                            onChange({ ...value, receiptImageUrl: "" })
                        }
                        className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            ) : (
                <p className="text-[11px] text-slate-gray">
                    Scan to read the reference automatically, or attach a photo
                    for manual review.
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
                    title="Scan transfer receipt"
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
