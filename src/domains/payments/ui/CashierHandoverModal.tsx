"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    ArrowRight,
    CheckCircle2,
    DollarSign,
    ShieldCheck,
    Vault,
    X,
} from "lucide-react";
import {
    useHandoverCandidatesQuery,
    useHandoverMutation,
} from "@/context/services/shiftsApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { getStaffAvatarUrl } from "@/lib/avatars";
import type { ShiftHandoverResponse } from "@/domains/identity/domain/shift";

interface CashierHandoverModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentVersion: number;
    expectedCash?: number;
}

export default function CashierHandoverModal({
    isOpen,
    onClose,
    currentVersion,
    expectedCash = 0,
}: CashierHandoverModalProps) {
    const t = useTranslations("cashierHandover");
    const { data: candidates, isLoading: candidatesLoading } =
        useHandoverCandidatesQuery(undefined, { skip: !isOpen });
    const [executeHandover, { isLoading: submitting }] = useHandoverMutation();

    const [step, setStep] = useState<"count" | "incoming_pin" | "complete">(
        "count",
    );
    const [countedInput, setCountedInput] = useState(
        expectedCash > 0 ? String(expectedCash) : "",
    );
    const [floatInput, setFloatInput] = useState(
        expectedCash > 0 ? String(Math.min(2000, expectedCash)) : "0",
    );
    const [selectedCandidateId, setSelectedCandidateId] = useState("");
    const [incomingPin, setIncomingPin] = useState("");
    const [notes, setNotes] = useState("");
    const [error, setError] = useState("");
    const [completedSummary, setCompletedSummary] =
        useState<ShiftHandoverResponse | null>(null);

    const counted = Math.max(0, parseFloat(countedInput) || 0);
    const floatNext = Math.max(0, parseFloat(floatInput) || 0);
    const safeDrop = Math.max(0, counted - floatNext);
    const variance = counted - expectedCash;

    const selectedCandidate = useMemo(
        () => candidates?.find(c => c.membershipId === selectedCandidateId),
        [candidates, selectedCandidateId],
    );

    if (!isOpen) return null;

    const handleContinueToPin = () => {
        setError("");
        if (
            countedInput.trim() === "" ||
            Number.isNaN(parseFloat(countedInput))
        ) {
            setError(t("enterCountedRequired"));
            return;
        }
        if (counted < 0) {
            setError(t("countedNegativeError"));
            return;
        }
        if (floatNext > counted) {
            setError(t("floatExceedsCountedError"));
            return;
        }
        if (!selectedCandidateId) {
            setError(t("selectIncomingError"));
            return;
        }
        setStep("incoming_pin");
    };

    const handleConfirmHandover = async () => {
        setError("");
        if (!incomingPin || incomingPin.trim().length < 4) {
            setError(t("incomingPinRequiredError"));
            return;
        }

        try {
            const res = await executeHandover({
                expectedVersion: currentVersion,
                countedAmount: counted,
                floatForNextCashier: floatNext,
                incomingCashierMembershipId: selectedCandidateId,
                incomingCashierPin: incomingPin.trim(),
                notes: notes.trim() || undefined,
            }).unwrap();

            setCompletedSummary(res);
            setStep("complete");
            toast.success(t("handoverSuccessToast"));
        } catch (err: unknown) {
            const fallback = t("handoverFailedError");
            const msg =
                err && typeof err === "object" && "data" in err
                    ? (err as { data?: { message?: string } }).data?.message ||
                      fallback
                    : fallback;
            setError(msg);
            toast.error(msg);
        }
    };

    const handleClose = () => {
        setStep("count");
        setError("");
        setIncomingPin("");
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
        >
            <div className="fixed inset-0" onClick={handleClose} />
            <div className="relative z-10 w-full max-w-lg rounded-2xl border border-hairline bg-card p-6 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-hairline pb-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-normal text-brand">
                            <ShieldCheck className="size-3.5" />
                            {t("badgeTitle")}
                        </span>
                        <h3 className="mt-1.5 text-base font-normal tracking-tight text-foreground">
                            {step === "complete"
                                ? t("titleComplete")
                                : t("titleActive")}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                        aria-label={t("closeAria")}
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {error ? (
                    <div className="mt-4 rounded-xl border border-destructive-border bg-destructive-soft p-3 text-xs font-normal text-destructive">
                        {error}
                    </div>
                ) : null}

                {/* Step 1: Count & Split */}
                {step === "count" && (
                    <div className="mt-4 space-y-4">
                        {/* Expected Cash Tile */}
                        <div className="rounded-xl border border-hairline bg-secondary/30 p-3.5">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{t("expectedLedgerBalance")}</span>
                                <span className="font-normal text-foreground text-sm font-mono">
                                    ETB {expectedCash.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* Physical Cash Count */}
                        <div>
                            <label className="block text-xs font-normal text-foreground mb-1">
                                {t("countedCashLabel")}
                            </label>
                            <div className="relative">
                                <DollarSign className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                                <input
                                    type="number"
                                    min="0"
                                    step="0.5"
                                    value={countedInput}
                                    onChange={e =>
                                        setCountedInput(e.target.value)
                                    }
                                    placeholder="0.00"
                                    className="w-full rounded-xl border border-hairline bg-card pl-9 pr-3 py-2 text-sm font-normal text-foreground focus:border-brand focus:outline-none"
                                />
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                <span className="text-muted-foreground">
                                    {t("varianceLabel")}
                                </span>
                                <span
                                    className={cn(
                                        "font-normal",
                                        variance === 0
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : variance > 0
                                              ? "text-blue-600 dark:text-blue-400"
                                              : "text-destructive",
                                    )}
                                >
                                    {variance === 0
                                        ? t("varianceExact")
                                        : variance > 0
                                          ? t("varianceOverage", {
                                                amount: variance.toFixed(2),
                                            })
                                          : t("varianceShortage", {
                                                amount: variance.toFixed(2),
                                            })}
                                </span>
                            </div>
                        </div>

                        {/* Allocation: Float vs Safe Drop */}
                        <div className="rounded-xl border border-hairline bg-secondary/20 p-3.5 space-y-3">
                            <p className="text-xs font-normal text-foreground">
                                {t("drawerAllocationTitle")}
                            </p>
                            <div>
                                <label className="block text-[11px] text-muted-foreground mb-1">
                                    {t("floatNextLabel")}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max={counted}
                                    step="0.5"
                                    value={floatInput}
                                    onChange={e =>
                                        setFloatInput(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-hairline bg-card px-3 py-1.5 text-xs font-normal text-foreground focus:border-brand focus:outline-none"
                                />
                            </div>

                            <div className="flex items-center justify-between border-t border-hairline pt-2 text-xs">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <Vault className="size-3.5 text-amber-500" />
                                    {t("safeDropOffice")}
                                </span>
                                <span className="font-normal font-mono text-foreground">
                                    ETB {safeDrop.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        {/* Incoming Cashier Selection */}
                        <div>
                            <label className="block text-xs font-normal text-foreground mb-1.5">
                                {t("selectIncomingLabel")}
                            </label>
                            {candidatesLoading ? (
                                <div className="rounded-xl border border-hairline bg-secondary/20 p-3 text-center text-xs text-muted-foreground">
                                    {t("loadingCashiers")}
                                </div>
                            ) : candidates && candidates.length > 0 ? (
                                <div className="grid gap-2 max-h-48 overflow-y-auto pr-1">
                                    {candidates.map(candidate => {
                                        const isSelected =
                                            selectedCandidateId ===
                                            candidate.membershipId;
                                        return (
                                            <button
                                                key={candidate.membershipId}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedCandidateId(
                                                        candidate.membershipId,
                                                    )
                                                }
                                                className={cn(
                                                    "w-full flex items-center justify-between rounded-xl border p-2.5 text-left text-xs transition-colors cursor-pointer",
                                                    isSelected
                                                        ? "border-brand bg-brand-soft text-foreground"
                                                        : "border-hairline bg-card hover:bg-secondary/40 text-foreground",
                                                )}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="relative size-8 shrink-0 overflow-hidden rounded-full border border-hairline bg-secondary">
                                                        <img
                                                            src={getStaffAvatarUrl(
                                                                candidate.displayName,
                                                                candidate.photoUrl,
                                                            )}
                                                            alt={
                                                                candidate.displayName
                                                            }
                                                            className="size-full object-cover"
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-normal text-foreground truncate">
                                                            {
                                                                candidate.displayName
                                                            }
                                                        </p>
                                                        <span className="inline-block rounded-md bg-secondary px-1.5 py-0.2 text-[10px] font-normal text-muted-foreground">
                                                            {t("cashierBadge")}
                                                        </span>
                                                    </div>
                                                </div>
                                                {isSelected && (
                                                    <CheckCircle2 className="size-4 shrink-0 text-brand" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                                    {t("noOtherCashiers")}
                                </div>
                            )}
                        </div>

                        {/* Handover Note */}
                        <div>
                            <label className="block text-[11px] font-normal text-muted-foreground mb-1">
                                {t("notesOptional")}
                            </label>
                            <input
                                type="text"
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                placeholder={t("notesPlaceholder")}
                                className="w-full rounded-lg border border-hairline bg-card px-3 py-1.5 text-xs text-foreground focus:border-brand focus:outline-none"
                            />
                        </div>

                        {/* Actions */}
                        <div className="mt-5 flex items-center justify-end gap-2 border-t border-hairline pt-4">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="rounded-xl border border-hairline px-4 py-2 text-xs font-normal text-muted-foreground hover:bg-secondary cursor-pointer"
                            >
                                {t("cancelBtn")}
                            </button>
                            <button
                                type="button"
                                onClick={handleContinueToPin}
                                disabled={!selectedCandidateId || counted <= 0}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-normal text-white hover:bg-brand/90 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {t("nextVerifyBtn")}
                                <ArrowRight className="size-3.5" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 2: Incoming Cashier PIN Verification */}
                {step === "incoming_pin" && (
                    <div className="mt-4 space-y-4">
                        <div className="rounded-xl border border-hairline bg-secondary/30 p-4 text-center space-y-2">
                            <div className="relative mx-auto size-12 overflow-hidden rounded-full border border-hairline bg-secondary">
                                <img
                                    src={getStaffAvatarUrl(
                                        selectedCandidate?.displayName,
                                        selectedCandidate?.photoUrl,
                                    )}
                                    alt={
                                        selectedCandidate?.displayName ||
                                        t("cashierBadge")
                                    }
                                    className="size-full object-cover"
                                />
                            </div>
                            <h4 className="text-sm font-normal text-foreground">
                                {t("incomingVerificationTitle")}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                <span className="font-normal text-foreground">
                                    {selectedCandidate?.displayName}
                                </span>
                                {t("incomingPinPromptSuffix")}
                            </p>
                        </div>

                        {/* Handover Recap */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-lg border border-hairline bg-card p-2.5">
                                <p className="text-[10px] text-muted-foreground">
                                    {t("countedCashCard")}
                                </p>
                                <p className="font-normal font-mono text-foreground">
                                    ETB {counted.toFixed(2)}
                                </p>
                            </div>
                            <div className="rounded-lg border border-hairline bg-card p-2.5">
                                <p className="text-[10px] text-muted-foreground">
                                    {t("startingFloatCard")}
                                </p>
                                <p className="font-normal font-mono text-brand">
                                    ETB {floatNext.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        {/* PIN Input */}
                        <div>
                            <label className="block text-xs font-normal text-foreground mb-1 text-center">
                                {t("enter4DigitPin")}
                            </label>
                            <input
                                type="password"
                                maxLength={4}
                                autoFocus
                                value={incomingPin}
                                onChange={e =>
                                    setIncomingPin(
                                        e.target.value.replace(/\D/g, ""),
                                    )
                                }
                                placeholder="••••"
                                className="w-48 mx-auto block rounded-xl border border-hairline bg-card px-4 py-2 text-center text-lg tracking-[0.3em] font-mono text-foreground focus:border-brand focus:outline-none"
                            />
                        </div>

                        {/* Actions */}
                        <div className="mt-5 flex items-center justify-between gap-2 border-t border-hairline pt-4">
                            <button
                                type="button"
                                onClick={() => setStep("count")}
                                className="rounded-xl border border-hairline px-4 py-2 text-xs font-normal text-muted-foreground hover:bg-secondary cursor-pointer"
                            >
                                {t("backBtn")}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmHandover}
                                disabled={submitting || incomingPin.length < 4}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2 text-xs font-normal text-white hover:bg-brand/90 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {submitting
                                    ? t("transferringDrawer")
                                    : t("confirmCompleteBtn")}
                                <CheckCircle2 className="size-3.5" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 3: Complete Screen */}
                {step === "complete" && completedSummary && (
                    <div className="mt-4 space-y-4 text-center">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-7" />
                        </div>
                        <h4 className="text-base font-normal text-foreground">
                            {t("handoverCompleteTitle")}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                            {t("custodyFrom")}
                            <span className="font-normal text-foreground">
                                {completedSummary.outgoingCashierName}
                            </span>{" "}
                            {t("custodyTo")}
                            <span className="font-normal text-foreground">
                                {completedSummary.incomingCashierName}
                            </span>
                            {t("custodyPeriod")}
                        </p>

                        <div className="rounded-xl border border-hairline bg-secondary/30 p-4 space-y-2 text-left text-xs">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("physicalCashCountedRow")}
                                </span>
                                <span className="font-normal font-mono text-foreground">
                                    {completedSummary.countedAmountFormatted}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("floatTransferredRow")}
                                </span>
                                <span className="font-normal font-mono text-brand">
                                    {completedSummary.floatTransferredFormatted}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("safeDropDepositedRow")}
                                </span>
                                <span className="font-normal font-mono text-foreground">
                                    {completedSummary.safeDropAmountFormatted}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("reconVarianceRow")}
                                </span>
                                <span className="font-normal font-mono text-foreground">
                                    {completedSummary.varianceAmountFormatted}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-center">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="rounded-xl bg-brand px-6 py-2.5 text-xs font-normal text-white hover:bg-brand/90 transition-colors cursor-pointer"
                            >
                                {t("finishExitBtn")}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
