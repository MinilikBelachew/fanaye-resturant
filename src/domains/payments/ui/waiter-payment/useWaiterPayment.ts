import { useEffect, useMemo, useRef, useState } from "react";
import {
    useExtractReceiptMutation,
    usePayCashMutation,
    usePayTransferMutation,
    useUploadReceiptMutation,
} from "@/context/services/billingApi";
import { useGetEnabledPaymentBanksQuery } from "@/context/services/paymentBanksApi";
import type { Bill } from "@/domains/billing/domain/billingApi";
import { formatEtb } from "@/lib/money";
import {
    FALLBACK_PAYMENT_BANK_KEYS,
    paymentBankLabel,
} from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { useTranslations } from "next-intl";
import {
    dataUrlToFile,
    prepareReceiptPhotoDraft,
    readTransferUnderDue,
    isVerifierUnreachable,
} from "./receipt";
import {
    type BankProvider,
    asBankProvider,
    inferBankFromReference,
    clampMoney,
} from "./paymentInput";

export type WaiterPaymentPanelProps = {
    bill: Bill;
    tableSessionId: string;
    onSuccess?: () => void;
    hideCashCollection?: boolean;
};

export function useWaiterPayment({
    bill,
    tableSessionId,
    onSuccess,
    // Cashiers: hide Collect Cash — waiter collects cash; cashier keeps transfer only.
    hideCashCollection = false,
}: WaiterPaymentPanelProps) {
    const t = useTranslations("waiter");
    const total = Number(bill.total);
    const paidSoFar = Number(bill.amountPaid);
    const due = Math.max(0, total - paidSoFar);
    const [amount, setAmount] = useState(due.toFixed(2));
    const [reference, setReference] = useState("");
    const [bankProvider, setBankProvider] = useState<BankProvider>("cbe");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [accountSuffix, setAccountSuffix] = useState("");
    const [cameraOpen, setCameraOpen] = useState(false);
    const [photoModalOpen, setPhotoModalOpen] = useState(false);
    const [photoOnlyDraft, setPhotoOnlyDraft] = useState<{
        file: File;
        previewUrl: string;
    } | null>(null);
    const [preparingPhoto, setPreparingPhoto] = useState(false);
    const [photoModalError, setPhotoModalError] = useState("");
    const [_showManual, setShowManual] = useState(false);
    const [error, setError] = useState("");
    const photoCameraInputRef = useRef<HTMLInputElement>(null);
    const photoGalleryInputRef = useRef<HTMLInputElement>(null);
    const [pendingFallback, setPendingFallback] = useState<{
        channel: "TELEBIRR" | "BANK";
        fileId: string;
        reference: string;
        bank: BankProvider;
        portion: string;
    } | null>(null);
    const [payCash, { isLoading: payingCash }] = usePayCashMutation();
    const [payTransfer, { isLoading: payingTransfer }] =
        usePayTransferMutation();
    const [uploadReceipt, { isLoading: uploading }] =
        useUploadReceiptMutation();
    const [extractReceipt, { isLoading: extracting }] =
        useExtractReceiptMutation();
    const { data: enabledBanksRes } = useGetEnabledPaymentBanksQuery();
    const bankOptions = useMemo(() => {
        const banks = enabledBanksRes?.data?.banks ?? [];
        if (banks.length > 0) return banks.map(b => b.key);
        return [...FALLBACK_PAYMENT_BANK_KEYS];
    }, [enabledBanksRes]);
    const bankLabels = useMemo(() => {
        const map: Record<string, string> = {};
        for (const key of FALLBACK_PAYMENT_BANK_KEYS) {
            map[key] = paymentBankLabel(key);
        }
        for (const b of enabledBanksRes?.data?.banks ?? []) {
            map[b.key] = b.label;
        }
        return map;
    }, [enabledBanksRes]);
    const bankChannelHint = useMemo(() => {
        const map: Record<string, "BANK" | "TELEBIRR"> = {};
        for (const b of enabledBanksRes?.data?.banks ?? []) {
            map[b.key] =
                b.transferChannelHint === "TELEBIRR" ? "TELEBIRR" : "BANK";
        }
        return map;
    }, [enabledBanksRes]);

    useEffect(() => {
        if (!bankOptions.includes(bankProvider)) {
            setBankProvider(bankOptions[0] ?? "other");
        }
    }, [bankOptions, bankProvider]);

    const busy =
        payingCash ||
        payingTransfer ||
        uploading ||
        extracting ||
        preparingPhoto;
    const paid = bill.status === "PAID" || bill.status === "CLOSED" || due <= 0;

    useEffect(() => {
        return () => {
            if (photoOnlyDraft?.previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(photoOnlyDraft.previewUrl);
            }
        };
    }, [photoOnlyDraft]);

    function clearPhotoDraft() {
        setPhotoOnlyDraft(prev => {
            if (prev?.previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(prev.previewUrl);
            }
            return null;
        });
    }

    function closePhotoModal() {
        clearPhotoDraft();
        setPhotoModalError("");
        setPhotoModalOpen(false);
    }

    useEffect(() => {
        setAmount(due.toFixed(2));
    }, [due, bill.version]);

    async function collectCash() {
        // Cashier desk: Collect Cash disabled (waiters collect cash + drop).
        if (hideCashCollection) return;
        setError("");
        const portion = clampMoney(amount, due);
        if (!portion) {
            setError(t("portionAmountRequired"));
            return;
        }
        try {
            const result = await payCash({
                billId: bill.billId,
                tableSessionId,
                amount: portion,
                cashTendered: portion,
                expectedBillVersion: bill.version,
            }).unwrap();
            const remaining = Number(result.remainingAmount ?? 0);
            if (remaining > 0) {
                toast.success(
                    t("partialCashRecorded"),
                    t("remainingDue", { amount: formatEtb(remaining) }),
                );
            } else {
                toast.success(t("cashRecorded"), formatEtb(Number(portion)));
                onSuccess?.();
            }
        } catch (err) {
            const message = t("couldNotRecordCash");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    async function settleTransfer(args: {
        channel: "TELEBIRR" | "BANK";
        fileId: string;
        reference: string;
        bank: BankProvider;
        portion: string;
        allowUnverifiedFallback?: boolean;
    }) {
        const isPhotoOnly = args.reference === "PHOTO_ONLY";
        const result = await payTransfer({
            billId: bill.billId,
            tableSessionId,
            amount: args.portion,
            expectedBillVersion: bill.version,
            transferChannel: args.channel,
            fileId: args.fileId,
            reference: args.reference,
            bankProvider: args.bank,
            accountSuffix:
                !isPhotoOnly && args.channel === "BANK" && args.bank === "boa"
                    ? accountSuffix.trim() || undefined
                    : undefined,
            phoneNumber:
                !isPhotoOnly &&
                args.channel === "BANK" &&
                args.bank === "cbebirr"
                    ? phoneNumber.trim() || undefined
                    : undefined,
            allowUnverifiedFallback: args.allowUnverifiedFallback,
        }).unwrap();

        setPendingFallback(null);
        setReference("");
        const remaining = Number(result.remainingAmount ?? 0);
        if (remaining <= 0) {
            onSuccess?.();
        }
        const recordedTitle =
            args.channel === "TELEBIRR"
                ? t("telebirrRecorded")
                : args.bank === "other"
                  ? "Other payment recorded"
                  : t("bankTransferRecorded");
        if (result.tipAmount && Number(result.tipAmount) > 0) {
            toast.success(
                t("transferPaidWithTip", {
                    tip: formatEtb(Number(result.tipAmount)),
                }),
                remaining > 0
                    ? t("remainingDue", { amount: formatEtb(remaining) })
                    : formatEtb(Number(args.portion)),
            );
        } else if (remaining > 0) {
            toast.success(
                recordedTitle,
                t("remainingDue", { amount: formatEtb(remaining) }),
            );
        } else {
            toast.success(recordedTitle, formatEtb(Number(args.portion)));
        }
    }

    async function collectTransfer(dataUrl: string) {
        setError("");
        const portion = clampMoney(amount, due);
        if (!portion) {
            setError(t("portionAmountRequired"));
            setCameraOpen(false);
            return;
        }
        try {
            const receiptFile = dataUrlToFile(dataUrl, "transfer-receipt.jpg");

            let resolvedReference = "";
            let resolvedBank: BankProvider = bankProvider;

            if (bankProvider !== "other") {
                toast.info(t("readingReceipt"));
                try {
                    const extracted = await extractReceipt({
                        file: receiptFile,
                        transferChannel:
                            bankChannelHint[bankProvider] === "TELEBIRR" ||
                            bankProvider === "telebirr"
                                ? "TELEBIRR"
                                : "BANK",
                        bankProvider,
                    }).unwrap();
                    if (
                        extracted.reference &&
                        extracted.reference.length >= 4
                    ) {
                        resolvedReference = extracted.reference.trim();
                        setReference(resolvedReference);
                    }
                    const detected =
                        asBankProvider(extracted.bankProvider, bankOptions) ??
                        (resolvedReference
                            ? inferBankFromReference(resolvedReference)
                            : null);
                    if (detected) {
                        resolvedBank = detected;
                        setBankProvider(detected);
                    }
                    if (resolvedReference) {
                        toast.info(
                            t("referenceExtracted", {
                                reference: resolvedReference,
                            }),
                        );
                    }
                } catch (extractErr) {
                    toast.fromUnknown(extractErr, t("couldNotReadReference"));
                }
            }

            if (!resolvedReference && reference.trim().length >= 4) {
                resolvedReference = reference.trim();
            }

            if (resolvedBank !== "other" && resolvedReference.length < 4) {
                setError(t("referenceRequired"));
                setShowManual(true);
                setCameraOpen(false);
                return;
            }

            const channel: "TELEBIRR" | "BANK" =
                resolvedBank === "telebirr" ? "TELEBIRR" : "BANK";

            const uploaded = await uploadReceipt(receiptFile).unwrap();
            const transferPayload = {
                channel,
                fileId: uploaded.file.id,
                reference:
                    resolvedReference.length >= 4
                        ? resolvedReference
                        : "PHOTO_ONLY",
                bank: resolvedBank,
                portion,
                allowUnverifiedFallback:
                    resolvedBank === "other" ? true : undefined,
            };
            try {
                await settleTransfer(transferPayload);
                setCameraOpen(false);
            } catch (settleErr) {
                if (isVerifierUnreachable(settleErr)) {
                    setPendingFallback(transferPayload);
                    setError(
                        "Bank verification service is unreachable right now. You can submit with the uploaded receipt photo for manual review.",
                    );
                    setCameraOpen(false);
                    return;
                }
                throw settleErr;
            }
        } catch (err) {
            const under = readTransferUnderDue(err);
            if (under) {
                const message = t("transferUnderClaimed", {
                    verified: formatEtb(under.verifiedAmount),
                    short: formatEtb(under.remainingAmount),
                });
                setError(message);
                toast.error(t("transferUnderDueTitle"), message);
                setCameraOpen(false);
                return;
            }
            const message = t("couldNotSubmitTransfer");
            setError(message);
            setShowManual(true);
            toast.fromUnknown(err, message);
            setCameraOpen(false);
        }
    }

    async function selectPhotoOnlyFile(rawFile: File | null) {
        if (!rawFile) return;
        setPhotoModalError("");
        setError("");
        setPreparingPhoto(true);
        try {
            const prepared = await prepareReceiptPhotoDraft(rawFile);
            setPhotoOnlyDraft(prev => {
                if (prev?.previewUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(prev.previewUrl);
                }
                return prepared;
            });
        } catch {
            setPhotoModalError(
                "Could not load photo preview. Please try again.",
            );
        } finally {
            setPreparingPhoto(false);
        }
    }

    async function savePhotoOnlySettlement() {
        if (!photoOnlyDraft) return;
        setPhotoModalError("");
        setError("");
        const portion = clampMoney(amount, due);
        if (!portion) {
            setPhotoModalError(t("portionAmountRequired"));
            return;
        }
        try {
            const uploaded = await uploadReceipt(photoOnlyDraft.file).unwrap();
            const channel: "TELEBIRR" | "BANK" =
                bankChannelHint[bankProvider] === "TELEBIRR" ||
                bankProvider === "telebirr"
                    ? "TELEBIRR"
                    : "BANK";
            await settleTransfer({
                channel,
                fileId: uploaded.file.id,
                reference: "PHOTO_ONLY",
                bank: bankProvider,
                portion,
                allowUnverifiedFallback: true,
            });
            closePhotoModal();
        } catch (err) {
            const message = t("couldNotSubmitTransfer");
            setPhotoModalError(message);
            toast.fromUnknown(err, message);
        }
    }

    async function _collectManualTransfer() {
        setError("");
        const portion = clampMoney(amount, due);
        if (!portion) {
            setError(t("portionAmountRequired"));
            return;
        }
        const resolvedRef = reference.trim();
        if (resolvedRef.length < 4) {
            setError(t("referenceRequired"));
            return;
        }

        try {
            const channel: "TELEBIRR" | "BANK" =
                bankChannelHint[bankProvider] === "TELEBIRR" ||
                bankProvider === "telebirr"
                    ? "TELEBIRR"
                    : "BANK";
            const canvas = document.createElement("canvas");
            canvas.width = 400;
            canvas.height = 200;
            const ctx = canvas.getContext("2d");
            if (ctx) {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, 400, 200);
                ctx.fillStyle = "#111827";
                ctx.font = "16px sans-serif";
                ctx.fillText(`Manual Reference: ${resolvedRef}`, 20, 50);
                ctx.fillText(`Bank: ${bankProvider.toUpperCase()}`, 20, 80);
                ctx.fillText(`Amount: ${portion} ETB`, 20, 110);
            }
            const blob = await new Promise<Blob | null>(res =>
                canvas.toBlob(res, "image/jpeg", 0.7),
            );
            const manualFile = new File(
                [blob || new Uint8Array()],
                "manual-entry.jpg",
                { type: "image/jpeg" },
            );
            const uploaded = await uploadReceipt(manualFile).unwrap();
            const transferPayload = {
                channel,
                fileId: uploaded.file.id,
                reference: resolvedRef,
                bank: bankProvider,
                portion,
            };
            try {
                await settleTransfer(transferPayload);
            } catch (settleErr) {
                if (isVerifierUnreachable(settleErr)) {
                    setPendingFallback(transferPayload);
                    setError(
                        "Bank verification service is unreachable right now. You can submit with the receipt photo for manual review.",
                    );
                    return;
                }
                throw settleErr;
            }
        } catch (err) {
            const under = readTransferUnderDue(err);
            if (under) {
                const message = t("transferUnderClaimed", {
                    verified: formatEtb(under.verifiedAmount),
                    short: formatEtb(under.remainingAmount),
                });
                setError(message);
                toast.error(t("transferUnderDueTitle"), message);
                return;
            }
            const message = t("couldNotSubmitTransfer");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    return {
        bill,
        hideCashCollection,
        t,
        total,
        paidSoFar,
        due,
        amount,
        setAmount,
        reference,
        setReference,
        bankProvider,
        setBankProvider,
        phoneNumber,
        setPhoneNumber,
        accountSuffix,
        setAccountSuffix,
        cameraOpen,
        setCameraOpen,
        photoModalOpen,
        setPhotoModalOpen,
        photoOnlyDraft,
        preparingPhoto,
        photoModalError,
        setPhotoModalError,
        error,
        setError,
        photoCameraInputRef,
        photoGalleryInputRef,
        pendingFallback,
        payingCash,
        payingTransfer,
        extracting,
        bankOptions,
        bankLabels,
        busy,
        paid,
        closePhotoModal,
        collectCash,
        settleTransfer,
        collectTransfer,
        selectPhotoOnlyFile,
        savePhotoOnlySettlement,
    };
}
export type WaiterPaymentState = ReturnType<typeof useWaiterPayment>;
