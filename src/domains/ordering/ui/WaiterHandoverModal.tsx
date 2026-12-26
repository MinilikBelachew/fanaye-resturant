"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    ArrowRight,
    CheckCircle2,
    DollarSign,
    ShieldCheck,
    UtensilsCrossed,
    X,
} from "lucide-react";
import {
    useWaiterHandoverCandidatesQuery,
    useWaiterHandoverMutation,
} from "@/context/services/shiftsApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { getStaffAvatarUrl } from "@/lib/avatars";
import type { WaiterShiftHandoverResponse } from "@/domains/identity/domain/shift";

interface WaiterHandoverModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentVersion: number;
    openTablesCount?: number;
    openTablesNames?: string[];
    cashOnHand?: number;
}

export default function WaiterHandoverModal({
    isOpen,
    onClose,
    currentVersion,
    openTablesCount = 0,
    openTablesNames = [],
    cashOnHand = 0,
}: WaiterHandoverModalProps) {
    const t = useTranslations("waiterHandover");
    const { data: candidates, isLoading: candidatesLoading } =
        useWaiterHandoverCandidatesQuery(undefined, { skip: !isOpen });
    const [executeHandover, { isLoading: submitting }] =
        useWaiterHandoverMutation();

    const [step, setStep] = useState<"details" | "incoming_pin" | "complete">(
        "details",
    );
    const [cashInput, setCashInput] = useState(
        cashOnHand > 0 ? String(cashOnHand) : "0",
    );
    const [selectedCandidateId, setSelectedCandidateId] = useState("");
    const [incomingPin, setIncomingPin] = useState("");
    const [notes, setNotes] = useState("");
    const [error, setError] = useState("");
    const [completedSummary, setCompletedSummary] =
        useState<WaiterShiftHandoverResponse | null>(null);

    const cashAmount = Math.max(0, parseFloat(cashInput) || 0);

    const selectedCandidate = useMemo(
        () => candidates?.find(c => c.membershipId === selectedCandidateId),
        [candidates, selectedCandidateId],
    );

    if (!isOpen) return null;

    const handleContinueToPin = () => {
        setError("");
        if (!selectedCandidateId) {
            setError(t("selectIncomingError"));
            return;
        }
        if (cashAmount > cashOnHand + 0.01) {
            setError(
                t("cashExceedsError", {
                    amount: cashAmount.toFixed(2),
                    max: cashOnHand.toFixed(2),
                }),
            );
            return;
        }
        setStep("incoming_pin");
    };

    const handleConfirmHandover = async () => {
        setError("");
        if (!incomingPin || incomingPin.trim().length < 4) {
            setError(t("pinRequiredError"));
            return;
        }

        try {
            const res = await executeHandover({
                expectedVersion: currentVersion,
                transferredCashAmount: cashAmount,
                incomingWaiterMembershipId: selectedCandidateId,
                incomingWaiterPin: incomingPin.trim(),
                notes: notes.trim() || undefined,
            }).unwrap();

            setCompletedSummary(res);
            setStep("complete");
            toast.success(t("successToast"));
        } catch (err: unknown) {
            const fallback = t("failedError");
            const msg =
                err && typeof err === "object" && "data" in err
                    ? (
                          err as {
                              data?: {
                                  message?: string;
                                  errors?: { transferredCashAmount?: string };
                              };
                          }
                      ).data?.message ||
                      (
                          err as {
                              data?: {
                                  errors?: { transferredCashAmount?: string };
                              };
                          }
                      ).data?.errors?.transferredCashAmount ||
                      fallback
                    : fallback;
            setError(msg);
            toast.error(msg);
        }
    };

    const handleClose = () => {
        setStep("details");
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
            <div className="relative z-10 w-full max-w-lg rounded-2xl border border-hairline bg-card p-6 animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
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
                                : step === "incoming_pin"
                                  ? t("titlePin")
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

                {/* Step 1: Handover Details */}
                {step === "details" && (
                    <div className="mt-4 space-y-4">
                        {/* Open Tables Section */}
                        <div className="rounded-xl border border-hairline bg-secondary/30 p-3.5 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-xs font-normal text-foreground">
                                    <UtensilsCrossed className="size-4 text-brand" />
                                    {t("activeTablesLabel")}
                                </span>
                                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-normal text-brand">
                                    {t("tablesCountBadge", {
                                        count: openTablesCount,
                                    })}
                                </span>
                            </div>
                            {openTablesCount > 0 ? (
                                <>
                                    <p className="text-[11px] text-muted-foreground">
                                        {t("activeTablesHint")}
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {openTablesNames.map((name, i) => (
                                            <span
                                                key={i}
                                                className="inline-flex items-center rounded-lg border border-hairline bg-card px-2.5 py-1 text-xs font-normal text-foreground"
                                            >
                                                {name}
                                            </span>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <p className="text-[11px] text-muted-foreground">
                                    {t("noOpenTablesHint")}
                                </p>
                            )}
                        </div>

                        {/* Physical Cash Handover */}
                        <div className="rounded-xl border border-hairline bg-secondary/20 p-3.5 space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-normal text-foreground flex items-center gap-1.5">
                                    <DollarSign className="size-4 text-emerald-600 dark:text-emerald-400" />
                                    {t("cashHandedOverLabel")}
                                </label>
                                <span className="text-[11px] font-normal text-muted-foreground">
                                    {t("pouchPrefix")} ETB{" "}
                                    {cashOnHand.toFixed(2)}
                                </span>
                            </div>
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    max={cashOnHand}
                                    step="0.5"
                                    value={cashInput}
                                    onChange={e => setCashInput(e.target.value)}
                                    placeholder="0.00"
                                    className="w-full rounded-xl border border-hairline bg-card pl-4 pr-3 py-2 text-sm font-normal text-foreground focus:border-brand focus:outline-none"
                                />
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                {t("cashHandedOverHint")}
                            </p>
                        </div>

                        {/* Incoming Waiter Selector */}
                        <div>
                            <label className="block text-xs font-normal text-foreground mb-1.5">
                                {t("selectIncomingLabel")}
                            </label>
                            {candidatesLoading ? (
                                <div className="rounded-xl border border-hairline bg-secondary/20 p-3 text-center text-xs text-muted-foreground">
                                    {t("loadingWaiters")}
                                </div>
                            ) : !candidates || candidates.length === 0 ? (
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                                    {t("noOtherWaiters")}
                                </div>
                            ) : (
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
                                                            {t("waiterBadge")}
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
                            )}
                        </div>

                        {/* Optional Notes */}
                        <div>
                            <label className="block text-xs font-normal text-foreground mb-1">
                                {t("notesOptional")}
                            </label>
                            <input
                                type="text"
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                placeholder={t("notesPlaceholder")}
                                className="w-full rounded-xl border border-hairline bg-card px-3 py-2 text-xs text-foreground focus:border-brand focus:outline-none"
                            />
                        </div>

                        {/* Continue Button */}
                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={handleContinueToPin}
                                disabled={!selectedCandidateId}
                                className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-normal text-white hover:bg-brand/90 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {t("continueToPinBtn")}
                                <ArrowRight className="size-4" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 2: Incoming Waiter PIN Confirmation */}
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
                                        t("waiterBadge")
                                    }
                                    className="size-full object-cover"
                                />
                            </div>
                            <h4 className="font-normal text-foreground text-sm">
                                {selectedCandidate?.displayName}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                {t("pinPromptDesc")}
                            </p>
                            <div className="mt-2 flex items-center justify-center gap-4 text-xs font-normal text-foreground">
                                <span className="rounded-md border border-hairline bg-card px-2.5 py-1">
                                    {t("activeTablesCard", {
                                        count: openTablesCount,
                                    })}
                                </span>
                                <span className="rounded-md border border-hairline bg-card px-2.5 py-1">
                                    ETB {cashAmount.toFixed(2)}{" "}
                                    {t("cashSuffix")}
                                </span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-normal text-foreground mb-1 text-center">
                                {t("incomingPinLabel")}
                            </label>
                            <input
                                type="password"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={4}
                                autoFocus
                                value={incomingPin}
                                onChange={e => setIncomingPin(e.target.value)}
                                placeholder="••••"
                                className="w-full rounded-xl border border-hairline bg-card px-4 py-2.5 text-center text-xl tracking-widest font-mono font-normal text-foreground focus:border-brand focus:outline-none"
                            />
                            <p className="mt-1 text-center text-[11px] text-muted-foreground">
                                {t("pinLegalNote")}
                            </p>
                        </div>

                        <div className="flex gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setStep("details")}
                                disabled={submitting}
                                className="flex-1 rounded-xl border border-hairline px-4 py-2.5 text-xs font-normal text-foreground hover:bg-secondary transition-colors cursor-pointer"
                            >
                                {t("backBtn")}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmHandover}
                                disabled={submitting || incomingPin.length < 4}
                                className="flex-2 flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-normal text-white hover:bg-brand/90 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {submitting
                                    ? t("confirmingBtn")
                                    : t("confirmTransferBtn")}
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 3: Success Summary */}
                {step === "complete" && completedSummary && (
                    <div className="mt-4 space-y-4 text-center">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-7" />
                        </div>
                        <div>
                            <h4 className="text-base font-normal text-foreground">
                                {t("completedHeading")}
                            </h4>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {t("completedDesc")}
                            </p>
                        </div>

                        <div className="rounded-xl border border-hairline bg-secondary/30 p-3.5 space-y-2 text-left text-xs">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("outgoingServerRow")}
                                </span>
                                <span className="font-normal text-foreground">
                                    {completedSummary.outgoingWaiterName}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("incomingServerRow")}
                                </span>
                                <span className="font-normal text-foreground">
                                    {completedSummary.incomingWaiterName}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("tablesTransferredRow")}
                                </span>
                                <span className="font-normal text-brand">
                                    {t("tablesCountBadge", {
                                        count: completedSummary.tablesTransferredCount,
                                    })}
                                </span>
                            </div>
                            {completedSummary.tablesTransferredNames?.length >
                                0 && (
                                <div className="text-[11px] text-muted-foreground pl-2">
                                    {completedSummary.tablesTransferredNames.join(
                                        ", ",
                                    )}
                                </div>
                            )}
                            <div className="flex justify-between border-t border-hairline pt-1.5">
                                <span className="text-muted-foreground">
                                    {t("cashTransferredRow")}
                                </span>
                                <span className="font-normal text-emerald-600 dark:text-emerald-400">
                                    {completedSummary.cashTransferredFormatted}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleClose}
                            className="w-full rounded-xl bg-brand px-4 py-2.5 text-xs font-normal text-white hover:bg-brand/90 transition-colors cursor-pointer"
                        >
                            {t("doneBtn")}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
