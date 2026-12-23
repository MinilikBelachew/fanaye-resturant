import { useState, useEffect } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { AlertTriangle, LogOut, X } from "lucide-react";
import {
    useCheckOutStayMutation,
    type RoomStay,
} from "@/context/services/roomsApi";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    draftToPaymentInput,
    emptyPaymentDraft,
    RoomPaymentFields,
} from "../RoomPaymentFields";

export default function CheckOutModal({
    stay,
    canUnpaidOverride,
    onClose,
    onOpenFolio,
}: {
    stay: RoomStay | null;
    canUnpaidOverride: boolean;
    onClose: () => void;
    onOpenFolio: (stayId: string) => void;
}) {
    const [checkOut, { isLoading }] = useCheckOutStayMutation();
    const [collectFinal, setCollectFinal] = useState(true);
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());
    const [markCleanImmediately, setMarkCleanImmediately] = useState(false);
    const [allowOverride, setAllowOverride] = useState(false);
    const [overrideReason, setOverrideReason] = useState("");

    useEffect(() => {
        if (!stay) return;
        const owes = stay.balanceRemaining > 0.01;
        setCollectFinal(owes);
        setPayDraft(
            emptyPaymentDraft(owes ? String(stay.balanceRemaining) : ""),
        );
        setMarkCleanImmediately(false);
        setAllowOverride(false);
        setOverrideReason("");
    }, [stay]);

    if (!stay) return null;

    const hasOpenFoodSession = Boolean(stay.openSessionId);
    const owes = stay.balanceRemaining > 0.01;

    async function handleConfirm(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const finalPayment =
            owes && collectFinal
                ? draftToPaymentInput(payDraft, "CHECK_OUT")
                : undefined;
        try {
            await checkOut({
                stayId: stay.id,
                finalPayment,
                markCleanImmediately,
                allowUnpaidOverride: allowOverride || undefined,
                overrideReason: overrideReason.trim() || undefined,
            }).unwrap();
            toast.success(
                `${stay.guestName} checked out · Room ${stay.roomNumber} marked ${markCleanImmediately ? "Available" : "Cleaning"}`,
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Check-out failed");
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label="Close"
            />
            <form
                onSubmit={handleConfirm}
                className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl"
            >
                <div className="flex items-start justify-between border-b border-hairline px-5 py-4">
                    <div>
                        <h3 className="text-[16px] font-semibold">
                            Check Out · Room {stay.roomNumber}
                        </h3>
                        <p className="text-[12px] text-slate-gray">
                            {stay.guestName} ·{" "}
                            {stay.stayMode === "DAY_USE"
                                ? `Day-Use (${Math.max(1, stay.hours || 1)} hr)`
                                : `${stay.nights} night(s)`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="space-y-4 overflow-y-auto px-5 py-4">
                    {hasOpenFoodSession && (
                        <div className="rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-[12px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                            <div className="flex items-center gap-1.5 font-semibold">
                                <AlertTriangle className="size-4" />
                                Open room service order (
                                {stay.openSessionStatus})
                            </div>
                            <p className="mt-1">
                                Post the food order to the room folio or close
                                the paid session before checking out.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onOpenFolio(stay.id);
                                }}
                                className="mt-2 text-[12px] font-semibold underline"
                            >
                                Open Folio to resolve →
                            </button>
                        </div>
                    )}

                    <div className="space-y-1.5 rounded-xl bg-secondary/40 p-3 text-[12px]">
                        <div className="flex justify-between">
                            <span className="text-slate-gray">
                                {stay.stayMode === "DAY_USE"
                                    ? stay.hourlyBilling
                                        ? `Day-Use (${Math.max(1, stay.hours || 1)} hr × ${formatEtb(stay.ratePerNight)}/hr)`
                                        : `Day-Use (${Math.max(1, stay.hours || 1)} hr)`
                                    : "Room nights"}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(stay.roomChargesTotal)}
                            </span>
                        </div>
                        {stay.breakfastChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    Breakfast
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.breakfastChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.foodChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    Room service food posted
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.foodChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.extraChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">Extras</span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.extraChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.discountTotal > 0 && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span>Discount</span>
                                <span className="tabular-nums">
                                    -{formatEtb(stay.discountTotal)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-hairline pt-1.5 font-semibold">
                            <span>Total due</span>
                            <span className="tabular-nums">
                                {formatEtb(stay.totalDue)}
                            </span>
                        </div>
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                            <span>Already paid</span>
                            <span className="tabular-nums">
                                {formatEtb(stay.amountPaid)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t border-hairline pt-1.5 text-[14px] font-bold">
                            <span>
                                {stay.balanceRemaining < -0.01
                                    ? "Credit owed to guest"
                                    : "Remaining balance"}
                            </span>
                            <span
                                className={cn(
                                    "tabular-nums",
                                    owes
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-emerald-700 dark:text-emerald-400",
                                )}
                            >
                                {formatEtb(Math.abs(stay.balanceRemaining))}
                            </span>
                        </div>
                    </div>

                    {owes && (
                        <div className="space-y-3 rounded-xl border border-hairline p-3">
                            <label className="flex cursor-pointer items-center justify-between text-[13px] font-semibold">
                                <span>Collect final payment now</span>
                                <input
                                    type="checkbox"
                                    checked={collectFinal}
                                    onChange={e =>
                                        setCollectFinal(e.target.checked)
                                    }
                                    className="size-4 accent-brand"
                                />
                            </label>
                            {collectFinal && (
                                <RoomPaymentFields
                                    compact
                                    value={payDraft}
                                    onChange={setPayDraft}
                                    suggestedFull={stay.balanceRemaining}
                                    amountLabel="Final payment (ETB)"
                                />
                            )}
                            {canUnpaidOverride && (
                                <div className="space-y-2 border-t border-hairline pt-2.5">
                                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-amber-700 dark:text-amber-300">
                                        <input
                                            type="checkbox"
                                            checked={allowOverride}
                                            onChange={e =>
                                                setAllowOverride(
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-3.5"
                                        />
                                        Manager override: check out with unpaid
                                        balance
                                    </label>
                                    {allowOverride && (
                                        <Input
                                            value={overrideReason}
                                            onChange={e =>
                                                setOverrideReason(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. Company invoice billing"
                                            className="h-8 rounded-xl text-[12px]"
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-slate-gray">
                        <input
                            type="checkbox"
                            checked={markCleanImmediately}
                            onChange={e =>
                                setMarkCleanImmediately(e.target.checked)
                            }
                            className="size-4 accent-brand"
                        />
                        Mark room Available immediately (skip Cleaning queue)
                    </label>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading || hasOpenFoodSession}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading ? (
                            <RestorchSpinner className="size-3.5" />
                        ) : (
                            <LogOut className="size-3.5" />
                        )}
                        Complete check out
                    </button>
                </div>
            </form>
        </div>
    );
}
