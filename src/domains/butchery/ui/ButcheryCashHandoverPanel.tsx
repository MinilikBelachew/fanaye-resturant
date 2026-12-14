"use client";

import { useRef, useState } from "react";
import { Banknote, CheckCircle2, HandCoins } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import {
    useConfirmButcheryCashHandoverMutation,
    useCreateButcheryCashHandoverMutation,
    useGetButcheryCashSummaryQuery,
} from "@/context/services/butcheryApi";
import { useAppSelector } from "@/context/hooks";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export function ButcheryCashHandoverPanel({
    from,
    to,
    allowSubmit = true,
    hideWhenDisabled = false,
}: {
    from?: string;
    to?: string;
    allowSubmit?: boolean;
    hideWhenDisabled?: boolean;
}) {
    const roleCode = useAppSelector(
        state => state.identity.session?.roleCode ?? "",
    );
    const canConfirm =
        roleCode === "OWNER_ADMIN" ||
        roleCode === "MANAGER" ||
        roleCode === "CASHIER";

    const { data: res, isLoading } = useGetButcheryCashSummaryQuery(
        from || to ? { from, to } : undefined,
        { pollingInterval: 15_000 },
    );
    const summary = res?.data;

    const [createHandover, { isLoading: submitting }] =
        useCreateButcheryCashHandoverMutation();
    const [confirmHandover, { isLoading: confirming }] =
        useConfirmButcheryCashHandoverMutation();
    const handoverLock = useRef(false);
    const confirmLock = useRef(false);

    const [amount, setAmount] = useState("");
    const [note, setNote] = useState("");

    if (isLoading && !summary) {
        return (
            <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card p-8 text-xs text-slate-gray">
                <RestorchSpinner className="mr-2 size-4" />
                Loading butchery cash summary…
            </div>
        );
    }

    if (!summary || (hideWhenDisabled && !summary.enabled)) {
        return null;
    }

    async function handleHandover(e: React.FormEvent) {
        e.preventDefault();
        if (handoverLock.current || submitting) return;
        const fallback = summary?.drawer.cashInDrawer ?? 0;
        const parsed = amount.trim() ? Number(amount) : fallback;
        if (!Number.isFinite(parsed) || parsed <= 0) {
            toast.error("Enter a cash handover amount greater than 0");
            return;
        }
        handoverLock.current = true;
        try {
            await createHandover({
                amount: parsed,
                note: note.trim() || undefined,
            }).unwrap();
            toast.success(
                `Handover of ${formatEtb(parsed)} submitted for Cashier confirmation`,
            );
            setAmount("");
            setNote("");
        } catch (err) {
            toast.fromUnknown(err, "Could not submit cash handover");
        } finally {
            handoverLock.current = false;
        }
    }

    async function handleConfirm(id: string) {
        if (confirmLock.current || confirming) return;
        confirmLock.current = true;
        try {
            await confirmHandover(id).unwrap();
            toast.success("Butchery cash handover confirmed");
        } catch (err) {
            toast.fromUnknown(err, "Could not confirm handover");
        } finally {
            confirmLock.current = false;
        }
    }

    return (
        <section className="space-y-4 rounded-2xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <HandCoins className="size-4 text-brand" />
                    <div>
                        <h3 className="text-[14px] font-semibold">
                            Butchery Cash Drawer &amp; Handover
                        </h3>
                        <p className="text-[11px] text-slate-gray">
                            Approved takeaway meat cash collected vs. handed
                            over to Cashier ({summary.range.from}
                            {summary.range.to !== summary.range.from
                                ? ` → ${summary.range.to}`
                                : ""}
                            )
                        </p>
                    </div>
                </div>
                <span
                    className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums",
                        summary.drawer.cashInDrawer > 0.01
                            ? "bg-brand-soft text-brand"
                            : "bg-secondary text-slate-gray",
                    )}
                >
                    In drawer: {formatEtb(summary.drawer.cashInDrawer)}
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl bg-secondary/40 p-3">
                    <p className="text-[11px] text-slate-gray">
                        Approved Cash (Period)
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                        {formatEtb(summary.range.approvedCash)}
                    </p>
                    <p className="text-[10px] text-slate-gray">
                        {summary.range.approvedCount} approved ·{" "}
                        {summary.range.pendingCount} pending sale
                        {summary.range.pendingCount === 1 ? "" : "s"}
                    </p>
                </div>
                <div className="rounded-xl bg-secondary/40 p-3">
                    <p className="text-[11px] text-slate-gray">
                        Bank Transfers (Period)
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                        {formatEtb(summary.range.approvedTransfer)}
                    </p>
                    {summary.range.transferByChannel.length > 0 && (
                        <p className="truncate text-[10px] text-slate-gray">
                            {summary.range.transferByChannel
                                .map(c => `${c.channel}: ${formatEtb(c.total)}`)
                                .join(" · ")}
                        </p>
                    )}
                </div>
                <div className="rounded-xl bg-secondary/40 p-3">
                    <p className="text-[11px] text-slate-gray">
                        Confirmed Handed Over
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatEtb(summary.drawer.confirmedHandoverTotal)}
                    </p>
                </div>
                <div className="rounded-xl bg-secondary/40 p-3">
                    <p className="text-[11px] text-slate-gray">
                        Pending Confirmation
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                        {formatEtb(summary.drawer.pendingHandoverTotal)}
                    </p>
                </div>
            </div>

            {allowSubmit && (
                <form
                    onSubmit={handleHandover}
                    className="flex flex-col gap-2 rounded-xl border border-hairline bg-secondary/20 p-3 sm:flex-row"
                >
                    <Input
                        type="number"
                        min={0.01}
                        step="0.01"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        placeholder={
                            summary.drawer.cashInDrawer > 0
                                ? String(summary.drawer.cashInDrawer)
                                : "Cash amount (ETB)"
                        }
                        className="h-9 rounded-xl bg-background tabular-nums sm:w-44"
                    />
                    <Input
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder="Shift handover note (optional)"
                        className="h-9 flex-1 rounded-xl bg-background text-[12px]"
                    />
                    <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {submitting ? (
                            <RestorchSpinner className="size-3.5" />
                        ) : (
                            <Banknote className="size-3.5" />
                        )}
                        Hand over to Cashier
                    </button>
                </form>
            )}

            {summary.handovers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-hairline px-4 py-5 text-center text-[12px] text-slate-gray">
                    No butchery cash handovers recorded for this period yet.
                </p>
            ) : (
                <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline">
                    {summary.handovers.map(h => (
                        <div
                            key={h.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]"
                        >
                            <div>
                                <p className="font-semibold tabular-nums">
                                    {formatEtb(h.amount)}
                                    <span className="ml-2 text-[11px] font-normal text-slate-gray">
                                        by {h.handedOverByName || "Butcher"}
                                    </span>
                                </p>
                                <p className="text-[11px] text-slate-gray">
                                    {h.businessDate}
                                    {h.note ? ` · ${h.note}` : ""}
                                    {h.receivedByName
                                        ? ` · Confirmed by ${h.receivedByName}`
                                        : ""}
                                </p>
                            </div>
                            {h.status === "CONFIRMED" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                    <CheckCircle2 className="size-3" />
                                    Confirmed
                                </span>
                            ) : canConfirm ? (
                                <button
                                    type="button"
                                    disabled={confirming}
                                    onClick={() => void handleConfirm(h.id)}
                                    className="h-7 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    Confirm receipt
                                </button>
                            ) : (
                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                    Pending Cashier
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
