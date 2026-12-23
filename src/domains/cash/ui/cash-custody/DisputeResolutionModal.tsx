import { useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { AlertTriangle, X } from "lucide-react";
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
    isAmharic: boolean;
}

export default function DisputeResolutionModal({
    drop,
    isOpen,
    onClose,
    onResolved,
    isAmharic,
}: DisputeResolutionModalProps) {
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
            toast.error(
                isAmharic
                    ? "የክርክር መለያ አልተገኘም"
                    : "No dispute ID found for this drop.",
            );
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

            toast.success(
                isAmharic
                    ? "የገንዘብ ልዩነት በተሳካ ሁኔታ ተፈትቷል"
                    : "Cash dispute resolved successfully.",
            );
            onResolved();
        } catch (err) {
            toast.fromUnknown(
                err,
                isAmharic ? "ውሳኔውን ማስቀመጥ አልተቻለም" : "Failed to resolve dispute.",
            );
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
                                {isAmharic
                                    ? "የጥሬ ገንዘብ ልዩነት ውሳኔ"
                                    : "Resolve Cash Drop Discrepancy"}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {drop.waiterName} &rarr;{" "}
                                {drop.cashierName ||
                                    (isAmharic ? "ገንዘብ ተቀባይ" : "Cashier")}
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
                            {isAmharic ? "አስተናጋጁ የጠየቀው" : "Waiter Claimed"}
                        </span>
                        <div className="text-sm font-bold text-foreground mt-0.5">
                            {formatEtb(declared)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            {isAmharic ? "ገንዘብ ተቀባይ የቆጠረው" : "Cashier Counted"}
                        </span>
                        <div className="text-sm font-bold text-foreground mt-0.5">
                            {formatEtb(counted)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            {isAmharic ? "ልዩነት" : "Variance"}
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
                            {isAmharic ? "የተገለጸ ምክንያት፡ " : "Note: "}
                        </span>
                        <span>{drop.disputeReason}</span>
                    </div>
                ) : null}

                {/* Resolution Choice */}
                <div className="space-y-2.5">
                    <label className="text-xs font-semibold text-foreground">
                        {isAmharic ? "የአስተዳዳሪ ውሳኔ" : "Resolution Decision"}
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
                                    {isAmharic
                                        ? `የገንዘብ ተቀባዩን ቁጥር ተቀበል (${formatEtb(counted)})`
                                        : `Accept Cashier's Physical Count (${formatEtb(counted)})`}
                                </span>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {isAmharic
                                        ? "የጎደለው ወይም የተረፈው ገንዘብ እንደ የፈረቃ ልዩነት ይመዘገባል።"
                                        : "Tills will balance with the actual physical cash received."}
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
                                    {isAmharic
                                        ? `የአስተናጋጁን ጥያቄ ተቀበል (${formatEtb(declared)})`
                                        : `Accept Waiter's Declared Amount (${formatEtb(declared)})`}
                                </span>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {isAmharic
                                        ? "አስተናጋጁ ሙሉውን ገንዘብ እንዳስረከበ ይቆጠራል።"
                                        : "Waiter is credited with the full declared drop amount."}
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
                                    {isAmharic
                                        ? "ብጁ የተፈቀደ መጠን"
                                        : "Custom Approved Settlement"}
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
                        {isAmharic
                            ? "የአስተዳዳሪ ማስታወሻ (አማራጭ)"
                            : "Manager Resolution Note"}
                    </label>
                    <Textarea
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder={
                            isAmharic
                                ? "ለምሳሌ፡ ገንዘቡ በአስተናጋጁ ኪስ ውስጥ ተገኝቶ ተስተካክሏል..."
                                : "e.g., Shortage confirmed and paid back by staff..."
                        }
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
                        {isAmharic ? "ይቅር" : "Cancel"}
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
                                {isAmharic
                                    ? "በማስቀመጥ ላይ..."
                                    : "Saving resolution..."}
                            </>
                        ) : isAmharic ? (
                            "ውሳኔ አጽድቅ"
                        ) : (
                            "Confirm Resolution"
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
