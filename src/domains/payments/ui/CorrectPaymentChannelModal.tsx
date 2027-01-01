"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Banknote, ImagePlus, Landmark, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useCorrectPaymentChannelMutation,
    useUploadReceiptMutation,
} from "@/context/services/billingApi";
import { useGetEnabledPaymentBanksQuery } from "@/context/services/paymentBanksApi";
import { useAppSelector } from "@/context/hooks";
import { formatEtb } from "@/lib/money";
import {
    FALLBACK_PAYMENT_BANK_KEYS,
    paymentBankLabel,
} from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export type CorrectablePayment = {
    paymentId: string;
    billNumber: string;
    waiterName?: string;
    tableName?: string;
    amount: string;
    method: string;
    bankProvider?: string | null;
    transferChannel?: string | null;
    channelLabel?: string;
    reference?: string | null;
    verifiedAmount?: string | null;
    receiptImagePath?: string | null;
};

export default function CorrectPaymentChannelModal({
    payment,
    onClose,
    onCorrected,
}: {
    payment: CorrectablePayment | null;
    onClose: () => void;
    onCorrected?: () => void;
}) {
    const tBanks = useTranslations("paymentBanks");
    const branchId = useAppSelector(state => state.identity.session?.branchId);
    const { data: enabledBanksRes } = useGetEnabledPaymentBanksQuery(
        branchId ? { branchId } : undefined,
        { skip: !payment },
    );
    const [uploadReceipt, { isLoading: uploading }] =
        useUploadReceiptMutation();
    const [correctChannel, { isLoading: saving }] =
        useCorrectPaymentChannelMutation();

    const bankOptions = useMemo(() => {
        const banks = enabledBanksRes?.data?.banks ?? [];
        if (banks.length > 0) {
            return banks.map(b => ({
                key: b.key,
                label: b.label,
                hint:
                    b.transferChannelHint === "TELEBIRR"
                        ? ("TELEBIRR" as const)
                        : ("BANK" as const),
            }));
        }
        return FALLBACK_PAYMENT_BANK_KEYS.map(key => ({
            key,
            label: paymentBankLabel(key, undefined, tBanks),
            hint:
                key === "telebirr" ? ("TELEBIRR" as const) : ("BANK" as const),
        }));
    }, [enabledBanksRes, tBanks]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [targetMethod, setTargetMethod] = useState<"CASH" | "TRANSFER">(
        "TRANSFER",
    );
    const [selectedBankKey, setSelectedBankKey] = useState("cbe");
    const [reference, setReference] = useState("");
    const [verifiedAmount, setVerifiedAmount] = useState("");
    const [reason, setReason] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!payment) return;
        setTargetMethod("TRANSFER");
        const initialBank =
            payment.bankProvider?.trim().toLowerCase() ||
            (payment.transferChannel?.toUpperCase() === "TELEBIRR"
                ? "telebirr"
                : bankOptions[0]?.key || "cbe");
        setSelectedBankKey(
            bankOptions.some(b => b.key === initialBank)
                ? initialBank
                : (bankOptions[0]?.key ?? "cbe"),
        );
        setReference(payment.reference ?? "");
        setVerifiedAmount(payment.verifiedAmount ?? "");
        setReason("");
        setSelectedFile(null);
        setPreviewUrl(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- reset form only when the target payment changes
    }, [payment]);

    useEffect(() => {
        if (!payment || bankOptions.length === 0) return;
        setSelectedBankKey(prev =>
            bankOptions.some(b => b.key === prev) ? prev : bankOptions[0].key,
        );
    }, [bankOptions, payment]);

    useEffect(() => {
        if (!selectedFile) {
            setPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(selectedFile);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedFile]);

    if (!payment) return null;

    const busy = uploading || saving;
    const pickedBank =
        bankOptions.find(b => b.key === selectedBankKey) ?? bankOptions[0];
    const currentLabel =
        payment.channelLabel ||
        (payment.method.toUpperCase() === "CASH"
            ? "Cash"
            : paymentBankLabel(
                  payment.bankProvider || payment.transferChannel,
                  undefined,
                  tBanks,
              ));

    async function handleSubmit() {
        if (!payment) return;
        if (!reason.trim()) {
            toast.error(
                "Reason required",
                "Explain why the payment channel is being changed.",
            );
            return;
        }
        if (targetMethod === "TRANSFER" && !pickedBank?.key) {
            toast.error("Select a bank", "Choose a digital bank or wallet.");
            return;
        }
        const trimmedVerified = verifiedAmount.trim();
        if (targetMethod === "TRANSFER" && trimmedVerified) {
            const num = Number(trimmedVerified);
            const paidNum = Number(payment.amount);
            if (!Number.isFinite(num) || num + 0.001 < paidNum) {
                toast.error(
                    "Invalid bank received amount",
                    `Must be at least ${formatEtb(paidNum)}.`,
                );
                return;
            }
        }

        try {
            let uploadedFileId: string | undefined;
            if (targetMethod === "TRANSFER" && selectedFile) {
                const uploaded = await uploadReceipt(selectedFile).unwrap();
                uploadedFileId = uploaded.file.id;
            }

            await correctChannel({
                paymentId: payment.paymentId,
                method: targetMethod,
                ...(targetMethod === "TRANSFER"
                    ? {
                          bankProvider: pickedBank.key,
                          transferChannel: pickedBank.hint,
                          ...(uploadedFileId ? { fileId: uploadedFileId } : {}),
                          ...(reference.trim()
                              ? { reference: reference.trim() }
                              : {}),
                          ...(trimmedVerified
                              ? { verifiedAmount: trimmedVerified }
                              : {}),
                      }
                    : {}),
                reason: reason.trim(),
            }).unwrap();

            toast.success(
                `Updated payment channel · #${payment.billNumber}`,
                targetMethod === "CASH"
                    ? "Switched to Cash across payment & daily close reports"
                    : `Switched to ${pickedBank.label} across payment & daily close reports`,
            );
            onCorrected?.();
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Could not update payment channel.");
        }
    }

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px] overflow-y-auto">
            <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                            <ArrowLeftRight className="size-3.5" />
                            Change Payment Channel
                        </p>
                        <h3 className="mt-0.5 text-base font-bold text-foreground">
                            Bill #{payment.billNumber} ·{" "}
                            {formatEtb(Number(payment.amount))}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {payment.waiterName ? `${payment.waiterName}` : ""}
                            {payment.waiterName && payment.tableName
                                ? " · "
                                : ""}
                            {payment.tableName ? payment.tableName : ""} ·
                            Currently <strong>{currentLabel}</strong>
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        aria-label="Close"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
                    {/* Method Switch: Digital vs Cash */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                            Correct payment method
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setTargetMethod("TRANSFER")}
                                className={cn(
                                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors",
                                    targetMethod === "TRANSFER"
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-hairline bg-background text-foreground hover:bg-secondary/40",
                                )}
                            >
                                <Landmark className="size-3.5" />
                                Digital / Bank
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => setTargetMethod("CASH")}
                                className={cn(
                                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors",
                                    targetMethod === "CASH"
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-hairline bg-background text-foreground hover:bg-secondary/40",
                                )}
                            >
                                <Banknote className="size-3.5" />
                                Cash
                            </button>
                        </div>
                    </div>

                    {targetMethod === "TRANSFER" ? (
                        <>
                            {/* Enabled Payment Banks Lookup */}
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="correct-payment-bank-select"
                                    className="text-xs font-medium text-foreground"
                                >
                                    Digital bank / wallet (branch lookup)
                                </label>
                                <select
                                    id="correct-payment-bank-select"
                                    value={selectedBankKey}
                                    disabled={busy}
                                    onChange={e =>
                                        setSelectedBankKey(e.target.value)
                                    }
                                    className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs font-medium text-foreground"
                                >
                                    {bankOptions.map(bank => (
                                        <option key={bank.key} value={bank.key}>
                                            {bank.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Optional Reference + Bank Received */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-foreground">
                                        Txn reference (optional)
                                    </label>
                                    <Input
                                        value={reference}
                                        disabled={busy}
                                        onChange={e =>
                                            setReference(e.target.value)
                                        }
                                        placeholder="e.g. FT2501..."
                                        className="h-9 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[11px] font-medium text-foreground">
                                        Bank received ETB (optional)
                                    </label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={verifiedAmount}
                                        disabled={busy}
                                        onChange={e =>
                                            setVerifiedAmount(e.target.value)
                                        }
                                        placeholder={payment.amount}
                                        className="h-9 text-xs"
                                    />
                                </div>
                            </div>

                            {/* Optional Receipt Photo Upload */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-medium text-foreground">
                                    Transfer receipt image (optional)
                                </label>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={e => {
                                        const file = e.target.files?.[0];
                                        if (file) setSelectedFile(file);
                                    }}
                                />
                                {previewUrl ? (
                                    <div className="space-y-2 rounded-xl border border-hairline bg-secondary/20 p-2.5">
                                        <img
                                            src={previewUrl}
                                            alt="Selected receipt preview"
                                            className="max-h-36 w-full rounded-lg object-contain bg-black/5"
                                        />
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="truncate text-slate-gray">
                                                {selectedFile?.name}
                                            </span>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                disabled={busy}
                                                onClick={() => {
                                                    setSelectedFile(null);
                                                    if (fileInputRef.current) {
                                                        fileInputRef.current.value =
                                                            "";
                                                    }
                                                }}
                                                className="h-6 px-2 text-xs text-rose-600"
                                            >
                                                Remove
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            disabled={busy}
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                            className="h-9 gap-1.5 rounded-xl text-xs"
                                        >
                                            <ImagePlus className="size-3.5" />
                                            {payment.receiptImagePath
                                                ? "Replace slip image (optional)"
                                                : "Upload slip image (optional)"}
                                        </Button>
                                        {payment.receiptImagePath ? (
                                            <span className="text-[11px] text-emerald-600 font-medium">
                                                Existing slip attached
                                            </span>
                                        ) : null}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : null}

                    {/* Reason */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                            Reason (audit log)
                        </label>
                        <Input
                            value={reason}
                            disabled={busy}
                            onChange={e => setReason(e.target.value)}
                            placeholder="e.g. Waiter selected Cash by mistake; guest paid CBE"
                            className="h-9 text-xs"
                        />
                    </div>

                    <p className="rounded-xl border border-hairline bg-secondary/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                        {targetMethod === "TRANSFER"
                            ? `Updates bill #${payment.billNumber} payment to ${pickedBank?.label ?? "Digital"} without reopening the closed table, and adjusts Cash vs Transfer totals, waiter undropped cash, and Daily Close.`
                            : `Switches bill #${payment.billNumber} payment back to Cash and restores waiter cash responsibility without reopening the closed table.`}
                    </p>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline bg-secondary/20 px-5 py-3">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleSubmit()}
                        className="gap-1.5"
                    >
                        {busy ? <RestorchSpinner className="size-3.5" /> : null}
                        {uploading
                            ? "Uploading slip..."
                            : saving
                              ? "Saving..."
                              : "Save Channel"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
