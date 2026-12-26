import { useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { AlertTriangle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useResolveCashDropDisputeMutation } from "@/context/services/cashApi";
import type { CashDropOverviewItem } from "@/domains/cash/domain/cashApi";
import { formatEtb } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface DisputeResolutionModalProps {
    drop: CashDropOverviewItem;
    isOpen: boolean;
    onClose: () => void;
    onResolved: () => void;
}

export default function DisputeResolutionModal({
    drop,
    isOpen,
    onClose,
    onResolved,
}: DisputeResolutionModalProps) {
    const t = useTranslations("cashCustody");
    const [resolution, setResolution] = useState<
        "ACCEPT_COUNTED" | "ACCEPT_DECLARED" | "OTHER_APPROVED_AMOUNT"
    >("ACCEPT_COUNTED");
    const [customAmount, setCustomAmount] = useState<string>(
        drop.countedAmount || drop.declaredAmount,
    );
    const [note, setNote] = useState<string>("");

    const [resolveDispute, { isLoading: isResolving }] =
        useResolveCashDropDisputeMutation();

    if (!isOpen) return null;

    const declared = Number(drop.declaredAmount);
    const counted = Number(drop.countedAmount || 0);
    const variance = Number(drop.variance || counted - declared);

    async function handleResolve() {
        if (!drop.disputeId) {
            toast.error(t("missingDisputeIdError"));
            return;
        }

        try {
            await resolveDispute({
                disputeId: drop.disputeId,
                resolution,
                resolutionAmount:
                    resolution === "OTHER_APPROVED_AMOUNT"
                        ? Number(customAmount).toFixed(2)
                        : undefined,
                resolutionNote: note.trim() || undefined,
            }).unwrap();

            toast.success(t("disputeResolvedSuccess"));
            onResolved();
        } catch (err) {
            toast.fromUnknown(err, t("disputeResolveFailed"));
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-lg rounded-2xl border border-hairline bg-card shadow-2xl p-6 space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-hairline/60 pb-3">
                    <div className="flex items-center gap-2">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-foreground">
                                {t("resolveDiscrepancyTitle")}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {drop.waiterName} &rarr;{" "}
                                {drop.cashierName || t("cashierFallback")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* Discrepancy Breakdown Box */}
                <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-hairline bg-muted/30 p-3.5 text-center">
                    <div>
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            {t("waiterClaimedLabel")}
                        </span>
                        <div className="text-sm font-bold text-foreground mt-0.5">
                            {formatEtb(declared)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            {t("cashierCountedLabel")}
                        </span>
                        <div className="text-sm font-bold text-foreground mt-0.5">
                            {formatEtb(counted)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            {t("varianceLabel")}
                        </span>
                        <div
                            className={cn(
                                "text-sm font-bold mt-0.5",
                                variance < 0
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-emerald-600 dark:text-emerald-400",
                            )}
                        >
                            {variance > 0 ? "+" : ""}
                            {formatEtb(variance)}
                        </div>
                    </div>
                </div>

                {drop.disputeReason ? (
                    <div className="rounded-xl border border-hairline bg-amber-500/5 p-3 text-xs text-foreground">
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                            {t("disputeNotePrefix")}
                        </span>
                        <span>{drop.disputeReason}</span>
                    </div>
                ) : null}

                {/* Resolution Choice */}
                <div className="space-y-2.5">
                    <label className="text-xs font-semibold text-foreground">
                        {t("resolutionDecisionLabel")}
                    </label>

                    <div className="space-y-2 text-xs">
                        {/* Option 1: Accept Counted */}
                        <label
                            className={cn(
                                "flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-all",
                                resolution === "ACCEPT_COUNTED"
                                    ? "border-primary bg-primary-soft text-foreground font-medium"
                                    : "border-hairline hover:bg-muted/30 text-muted-foreground",
                            )}
                        >
                            <input
                                type="radio"
                                name="res-choice"
                                checked={resolution === "ACCEPT_COUNTED"}
                                onChange={() => setResolution("ACCEPT_COUNTED")}
                                className="mt-0.5"
                            />
                            <div>
                                <span className="font-semibold text-foreground">
                                    {t("acceptCountedOption", {
                                        amount: formatEtb(counted),
                                    })}
                                </span>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {t("acceptCountedHint")}
                                </p>
                            </div>
                        </label>

                        {/* Option 2: Accept Declared */}
                        <label
                            className={cn(
                                "flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-all",
                                resolution === "ACCEPT_DECLARED"
                                    ? "border-primary bg-primary-soft text-foreground font-medium"
                                    : "border-hairline hover:bg-muted/30 text-muted-foreground",
                            )}
                        >
                            <input
                                type="radio"
                                name="res-choice"
                                checked={resolution === "ACCEPT_DECLARED"}
                                onChange={() =>
                                    setResolution("ACCEPT_DECLARED")
                                }
                                className="mt-0.5"
                            />
                            <div>
                                <span className="font-semibold text-foreground">
                                    {t("acceptDeclaredOption", {
                                        amount: formatEtb(declared),
                                    })}
                                </span>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {t("acceptDeclaredHint")}
                                </p>
                            </div>
                        </label>

                        {/* Option 3: Other Custom Amount */}
                        <label
                            className={cn(
                                "flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-all",
                                resolution === "OTHER_APPROVED_AMOUNT"
                                    ? "border-primary bg-primary-soft text-foreground font-medium"
                                    : "border-hairline hover:bg-muted/30 text-muted-foreground",
                            )}
                        >
                            <input
                                type="radio"
                                name="res-choice"
                                checked={resolution === "OTHER_APPROVED_AMOUNT"}
                                onChange={() =>
                                    setResolution("OTHER_APPROVED_AMOUNT")
                                }
                                className="mt-0.5"
                            />
                            <div className="flex-1">
                                <span className="font-semibold text-foreground">
                                    {t("customApprovedOption")}
                                </span>
                                {resolution === "OTHER_APPROVED_AMOUNT" && (
                                    <div className="mt-2 flex items-center gap-2">
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={customAmount}
                                            onChange={e =>
                                                setCustomAmount(e.target.value)
                                            }
                                            placeholder="0.00"
                                            className="h-8 text-xs font-mono w-36"
                                        />
                                        <span className="text-xs font-semibold text-muted-foreground">
                                            ETB
                                        </span>
                                    </div>
                                )}
                            </div>
                        </label>
                    </div>
                </div>

                {/* Manager Notes */}
                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                        {t("managerNoteLabel")}
                    </label>
                    <Textarea
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder={t("managerNotePlaceholder")}
                        className="text-xs min-h-[60px] rounded-xl"
                    />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-hairline/60">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isResolving}
                        className="h-9 cursor-pointer"
                    >
                        {t("cancel")}
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleResolve}
                        disabled={isResolving}
                        className="h-9 gap-1.5 font-semibold cursor-pointer"
                    >
                        {isResolving ? (
                            <>
                                <RestorchSpinner className="size-4 " />
                                {t("savingResolution")}
                            </>
                        ) : (
                            t("confirmResolution")
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
