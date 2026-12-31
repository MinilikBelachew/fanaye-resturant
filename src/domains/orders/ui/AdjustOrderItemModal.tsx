"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Minus, Plus, RotateCcw, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    type OrderAdjustmentDisposition,
    type OrderAdjustmentRefundMethod,
    type OrderAdjustmentSettlementAction,
    useAdjustOrderItemQuantityMutation,
} from "@/context/services/ordersApi";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export type AdjustableOrderItem = {
    orderItemId: string;
    itemName: string;
    quantity: number;
    unitPrice?: number | string;
    version: number;
};

export type AdjustOrderBillContext = {
    status: string;
    total: number | string;
    amountPaid: number | string;
    canRefundOrVoid?: boolean;
    payments?: Array<{
        method: string;
        status: string;
        amount: string;
        transferChannel?: string | null;
        bankProvider?: string | null;
    }>;
};

export default function AdjustOrderItemModal({
    item,
    billContext,
    onClose,
    onAdjusted,
}: {
    item: AdjustableOrderItem | null;
    billContext?: AdjustOrderBillContext | null;
    onClose: () => void;
    onAdjusted?: () => void;
}) {
    const [newQty, setNewQty] = useState(1);
    const [disposition, setDisposition] =
        useState<OrderAdjustmentDisposition>("NOT_COOKED");
    const [settlementAction, setSettlementAction] =
        useState<OrderAdjustmentSettlementAction>("REFUND_EXCESS");
    const [refundMethod, setRefundMethod] =
        useState<OrderAdjustmentRefundMethod>("CASH");
    const [reason, setReason] = useState("");
    const [adjustQuantity, { isLoading }] =
        useAdjustOrderItemQuantityMutation();

    const activePayments = useMemo(
        () =>
            (billContext?.payments ?? []).filter(
                p => p.status === "SETTLED" || p.status === "VERIFIED",
            ),
        [billContext?.payments],
    );
    const hasCash = activePayments.some(p => p.method === "CASH");
    const hasTransfer = activePayments.some(p => p.method !== "CASH");

    const reduceCount = item ? Math.max(0, item.quantity - newQty) : 0;
    const unitNum = Number(item?.unitPrice ?? 0);
    const estReduction = unitNum * reduceCount;
    const billTotalNum = Number(billContext?.total ?? 0);
    const paidNum = Number(billContext?.amountPaid ?? 0);
    const projectedBillTotal = Math.max(0, billTotalNum - estReduction);
    const isSettledBill = Boolean(
        billContext &&
            ["PAID", "CLOSED", "REOPENED"].includes(billContext.status),
    );
    const needsSettlement = Boolean(
        billContext?.canRefundOrVoid &&
            (isSettledBill || (paidNum > 0 && projectedBillTotal < paidNum)),
    );
    const excessRefund = Math.max(0, paidNum - projectedBillTotal);

    useEffect(() => {
        if (!item) return;
        setNewQty(item.quantity > 1 ? item.quantity - 1 : 0);
        setDisposition("NOT_COOKED");
        setSettlementAction("REFUND_EXCESS");
        setRefundMethod(hasCash ? "CASH" : hasTransfer ? "TRANSFER" : "CASH");
        setReason("");
    }, [item, hasCash, hasTransfer]);

    if (!item) return null;

    async function handleSubmit() {
        if (!item) return;
        if (!reason.trim()) {
            toast.error("Reason required", "Explain why quantity is reduced.");
            return;
        }
        try {
            await adjustQuantity({
                orderItemId: item.orderItemId,
                newQuantity: newQty,
                disposition,
                reason: reason.trim(),
                expectedVersion: item.version,
                ...(needsSettlement
                    ? {
                          settlementAction,
                          ...(hasCash || hasTransfer ? { refundMethod } : {}),
                      }
                    : {}),
            }).unwrap();
            toast.success(
                newQty === 0
                    ? `Removed ${item.itemName}`
                    : `Adjusted ${item.itemName}: ${item.quantity} → ${newQty}`,
                needsSettlement
                    ? settlementAction === "VOID_AND_REOPEN"
                        ? "Payment voided · bill reopened as unpaid"
                        : `Excess payment refunded (${formatEtb(excessRefund)})`
                    : disposition === "NOT_COOKED"
                      ? "Bill, F&B & inventory updated"
                      : "Customer bill reduced · waste & inventory kept",
            );
            onAdjusted?.();
            onClose();
        } catch (err) {
            toast.fromUnknown(err, "Could not adjust item quantity.");
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] overflow-y-auto">
            <div className="w-full max-w-md rounded-2xl border border-hairline bg-card shadow-2xl overflow-hidden my-auto">
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                            Adjust Quantity / Mistake
                        </p>
                        <h3 className="text-base font-bold text-foreground">
                            {item.itemName} ({item.quantity}×)
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={() => !isLoading && onClose()}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        aria-label="Close"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="space-y-4 p-5 max-h-[75vh] overflow-y-auto">
                    {/* New Quantity Stepper */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                            Correct customer quantity (was {item.quantity})
                        </label>
                        <div className="flex items-center gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="size-9 p-0 rounded-full"
                                disabled={isLoading || newQty <= 0}
                                onClick={() =>
                                    setNewQty(q => Math.max(0, q - 1))
                                }
                            >
                                <Minus className="size-4" />
                            </Button>
                            <span className="min-w-12 text-center text-lg font-bold tabular-nums">
                                {newQty}×
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="size-9 p-0 rounded-full"
                                disabled={
                                    isLoading || newQty >= item.quantity - 1
                                }
                                onClick={() =>
                                    setNewQty(q =>
                                        Math.min(item.quantity - 1, q + 1),
                                    )
                                }
                            >
                                <Plus className="size-4" />
                            </Button>
                            {unitNum > 0 ? (
                                <span className="ml-auto text-xs font-medium text-muted-foreground">
                                    Bill -{formatEtb(estReduction)}
                                </span>
                            ) : null}
                        </div>
                    </div>

                    {/* Kitchen Disposition Choice */}
                    <div className="space-y-2">
                        <label className="text-xs font-medium text-foreground">
                            What happened in the kitchen?
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                            <button
                                type="button"
                                onClick={() => setDisposition("NOT_COOKED")}
                                className={cn(
                                    "rounded-xl border p-3 text-left transition-colors",
                                    disposition === "NOT_COOKED"
                                        ? "border-primary bg-primary/10"
                                        : "border-hairline bg-background hover:bg-secondary/40",
                                )}
                            >
                                <p className="text-xs font-semibold text-foreground">
                                    Human / Key-in Error (Not Cooked)
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                    Kitchen did not make the extra {reduceCount}
                                    ×. Reduces bill, payment, F&amp;B sold, and
                                    returns stock.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => setDisposition("COOKED_WASTE")}
                                className={cn(
                                    "rounded-xl border p-3 text-left transition-colors",
                                    disposition === "COOKED_WASTE"
                                        ? "border-amber-500 bg-amber-500/10"
                                        : "border-hairline bg-background hover:bg-secondary/40",
                                )}
                            >
                                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                    <AlertTriangle className="size-3.5 text-amber-600" />
                                    Actually Cooked {item.quantity} by Mistake
                                    (Waste)
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                    Reduces customer bill to {newQty}×, keeps
                                    inventory reduced for {item.quantity}×, and
                                    shows kitchen waste in F&amp;B.
                                </p>
                            </button>
                        </div>
                    </div>

                    {/* Paid / Closed Bill Refund or Void Settlement */}
                    {needsSettlement ? (
                        <div className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                    <RotateCcw className="size-3.5 text-rose-600" />
                                    Paid Bill Settlement
                                </p>
                                <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                                    Paid {formatEtb(paidNum)} → New{" "}
                                    {formatEtb(projectedBillTotal)}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSettlementAction("REFUND_EXCESS")
                                    }
                                    className={cn(
                                        "rounded-lg border p-2.5 text-left transition-colors",
                                        settlementAction === "REFUND_EXCESS"
                                            ? "border-rose-600 bg-background"
                                            : "border-hairline bg-background/70 hover:bg-background",
                                    )}
                                >
                                    <p className="text-xs font-semibold text-foreground">
                                        Refund Excess ({formatEtb(excessRefund)}
                                        ) &amp; Keep Paid
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                        Reduces payment record by{" "}
                                        {formatEtb(excessRefund)} in Payment,
                                        Cash &amp; Daily Close reports.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setSettlementAction("VOID_AND_REOPEN")
                                    }
                                    className={cn(
                                        "rounded-lg border p-2.5 text-left transition-colors",
                                        settlementAction === "VOID_AND_REOPEN"
                                            ? "border-rose-600 bg-background"
                                            : "border-hairline bg-background/70 hover:bg-background",
                                    )}
                                >
                                    <p className="text-xs font-semibold text-foreground">
                                        Void All Payments &amp; Reopen Bill
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                        Cancels all {formatEtb(paidNum)}{" "}
                                        payments and reopens the bill as unpaid
                                        for Cashier re-collection.
                                    </p>
                                </button>
                            </div>

                            {settlementAction === "REFUND_EXCESS" &&
                            hasCash &&
                            hasTransfer ? (
                                <div className="flex items-center gap-2 pt-1">
                                    <span className="text-[11px] text-muted-foreground">
                                        Refund channel first:
                                    </span>
                                    {(["CASH", "TRANSFER"] as const).map(m => (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={() => setRefundMethod(m)}
                                            className={cn(
                                                "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                                                refundMethod === m
                                                    ? "border-foreground bg-foreground text-background"
                                                    : "border-hairline bg-background text-muted-foreground",
                                            )}
                                        >
                                            {m === "CASH" ? "Cash" : "Transfer"}
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ) : null}

                    {/* Reason */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                            Reason (audit log)
                        </label>
                        <Input
                            value={reason}
                            onChange={e => setReason(e.target.value)}
                            placeholder="e.g. Waiter accidentally ordered 2 instead of 1"
                            disabled={isLoading}
                        />
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline bg-secondary/20 px-5 py-3">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={isLoading}
                        onClick={() => void handleSubmit()}
                        className="gap-1.5"
                    >
                        {isLoading ? (
                            <RestorchSpinner className="size-3.5" />
                        ) : null}
                        Apply Adjustment
                    </Button>
                </div>
            </div>
        </div>
    );
}
