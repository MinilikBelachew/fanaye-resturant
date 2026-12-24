"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Reconciliation } from "@/domains/cash/domain/reconciliationApi";
import type { DailyCloseWaiterLine } from "@/domains/reporting/domain/dailyCloseApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { FlowStep } from "./FlowStepCard";

type CashierReconStepProps = {
    recons: Reconciliation[];
    stepState: "done" | "action";
    reviewingReconId: string | null;
    approvingRecon: boolean;
    flaggingRecon: boolean;
    onApproveRecon: (reconciliationId: string) => void;
    onFlagRecon: (reconciliationId: string) => void;
};

export function CashierReconStep({
    recons,
    stepState,
    reviewingReconId,
    approvingRecon,
    flaggingRecon,
    onApproveRecon,
    onFlagRecon,
}: CashierReconStepProps) {
    const t = useTranslations("managerDailyClose");

    return (
        <FlowStep
            step={1}
            title={t("flowStep1")}
            hint={t("flowStep1Hint")}
            state={stepState}
            stateLabel={
                stepState === "done" ? t("flowDone") : t("flowNeedsAction")
            }
        >
            {recons.length > 0 ? (
                <ul className="mt-3 divide-y divide-hairline rounded-xl border border-hairline overflow-hidden">
                    {recons.map(recon => {
                        const variance = Number(recon.variance);
                        const isFlagged = recon.status === "FLAGGED";
                        const busy =
                            reviewingReconId === recon.reconciliationId &&
                            (approvingRecon || flaggingRecon);
                        return (
                            <li
                                key={recon.reconciliationId}
                                className="bg-background p-3 sm:p-4"
                            >
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-[14px] font-semibold text-foreground">
                                        {recon.cashierName ??
                                            t("cashierFallback")}
                                    </p>
                                    <Badge
                                        variant={
                                            isFlagged ? "warning" : "outline"
                                        }
                                    >
                                        {isFlagged
                                            ? t("cashierStatusFlagged")
                                            : t("cashierStatusSubmitted")}
                                    </Badge>
                                </div>
                                <div className="mt-3 grid grid-cols-3 gap-2">
                                    <div className="rounded-lg border border-hairline bg-secondary/30 px-2.5 py-2">
                                        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                            {t("expectedCash")}
                                        </p>
                                        <p className="mt-0.5 text-[13px] font-semibold tabular-nums sm:text-[14px]">
                                            {formatEtb(
                                                Number(recon.expectedCash),
                                            )}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-hairline bg-secondary/30 px-2.5 py-2">
                                        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                            {t("countedCash")}
                                        </p>
                                        <p className="mt-0.5 text-[13px] font-semibold tabular-nums sm:text-[14px]">
                                            {formatEtb(
                                                Number(recon.countedCash),
                                            )}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-hairline bg-secondary/30 px-2.5 py-2">
                                        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                            {t("cashierVariance")}
                                        </p>
                                        <p
                                            className={cn(
                                                "mt-0.5 text-[13px] font-semibold tabular-nums sm:text-[14px]",
                                                variance !== 0
                                                    ? "text-destructive"
                                                    : "text-foreground",
                                            )}
                                        >
                                            {formatEtb(variance)}
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-3 grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            onApproveRecon(
                                                recon.reconciliationId,
                                            )
                                        }
                                        className="h-10 rounded-full bg-foreground text-[13px] font-medium text-background disabled:opacity-50"
                                    >
                                        {busy && approvingRecon
                                            ? t("approving")
                                            : t("approve")}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={busy || isFlagged}
                                        onClick={() =>
                                            onFlagRecon(recon.reconciliationId)
                                        }
                                        className="h-10 rounded-full border border-hairline text-[13px] font-medium disabled:opacity-50"
                                    >
                                        {busy && flaggingRecon
                                            ? t("flag")
                                            : t("flag")}
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="text-[13px] text-slate-gray">
                    {t("cashierReviewEmpty")}
                </p>
            )}
        </FlowStep>
    );
}

type ManagerSignOffStepProps = {
    closeId: string | null;
    status: string;
    ready: boolean;
    approving: boolean;
    locking: boolean;
    stepState: "done" | "action" | "ready";
    onApprove: () => void;
    onLock: () => void;
};

export function ManagerSignOffStep({
    closeId,
    status,
    ready,
    approving,
    locking,
    stepState,
    onApprove,
    onLock,
}: ManagerSignOffStepProps) {
    const t = useTranslations("managerDailyClose");

    return (
        <FlowStep
            step={2}
            title={t("flowStep2")}
            hint={t("flowStep2Hint")}
            state={stepState}
            stateLabel={
                stepState === "done"
                    ? t("flowDone")
                    : stepState === "ready"
                      ? t("flowReady")
                      : t("flowNeedsAction")
            }
        >
            <div className="space-y-3">
                <p className="text-[13px] text-slate-gray">
                    {t("managerHint")}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                        type="button"
                        disabled={
                            !closeId ||
                            approving ||
                            status === "LOCKED" ||
                            status === "APPROVED"
                        }
                        onClick={onApprove}
                        className="h-11 rounded-full border border-hairline text-[13px] font-medium disabled:opacity-50"
                    >
                        {approving ? t("approving") : t("approve")}
                    </button>
                    <button
                        type="button"
                        disabled={
                            !closeId || locking || status === "LOCKED" || !ready
                        }
                        onClick={onLock}
                        className="h-11 rounded-full bg-foreground text-[13px] font-medium text-background disabled:opacity-50"
                    >
                        {locking ? t("locking") : t("lockDay")}
                    </button>
                </div>
                {!closeId ? (
                    <p className="text-[12px] text-slate-gray">
                        {t("createDraft")} — {t("stepPrepareWho")}
                    </p>
                ) : null}
                {!ready && closeId ? (
                    <p className="text-[12px] text-amber-800">
                        {t("forceCloseAllHint")}
                    </p>
                ) : null}
            </div>
        </FlowStep>
    );
}

type WaiterDropsStepProps = {
    isCashier: boolean;
    waiters: DailyCloseWaiterLine[];
    stepState: "done" | "action";
};

export function WaiterDropsStep({
    isCashier,
    waiters,
    stepState,
}: WaiterDropsStepProps) {
    const t = useTranslations("managerDailyClose");

    return (
        <FlowStep
            step={isCashier ? 1 : 3}
            title={t("flowStep3")}
            hint={t("flowStep3Hint")}
            state={stepState}
            stateLabel={
                stepState === "done" ? t("flowDone") : t("flowNeedsAction")
            }
        >
            {waiters.length > 0 ? (
                <>
                    <div className="divide-y divide-hairline sm:hidden">
                        {waiters.map(waiter => {
                            const still = Number(waiter.undroppedCash);
                            return (
                                <div
                                    key={waiter.shiftSessionId}
                                    className="px-3 py-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-[13px] font-semibold">
                                            {waiter.waiterName}
                                        </p>
                                        <p className="text-[11px] text-slate-gray">
                                            {waiter.ordersCreatedCount}{" "}
                                            {t("colOrders").toLowerCase()}
                                        </p>
                                    </div>
                                    <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                                        <div className="rounded-lg bg-secondary/40 px-2 py-1.5">
                                            <p className="text-slate-gray">
                                                {t("colCash")}
                                            </p>
                                            <p className="font-semibold tabular-nums">
                                                {formatEtb(
                                                    Number(
                                                        waiter.cashCollected,
                                                    ),
                                                )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-secondary/40 px-2 py-1.5">
                                            <p className="text-slate-gray">
                                                {t("colDropped")}
                                            </p>
                                            <p className="font-semibold tabular-nums">
                                                {formatEtb(
                                                    Number(waiter.cashDropped),
                                                )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-secondary/40 px-2 py-1.5">
                                            <p className="text-slate-gray">
                                                {t("colStill")}
                                            </p>
                                            <p
                                                className={cn(
                                                    "font-semibold tabular-nums",
                                                    still > 0
                                                        ? "text-destructive"
                                                        : undefined,
                                                )}
                                            >
                                                {formatEtb(still)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="hidden overflow-x-auto sm:block">
                        <table className="w-full text-left text-[13px]">
                            <thead>
                                <tr className="border-b border-hairline text-[11px] font-medium text-slate-gray">
                                    <th className="px-4 py-2">
                                        {t("colWaiter")}
                                    </th>
                                    <th className="px-4 py-2 text-right">
                                        {t("colOrders")}
                                    </th>
                                    <th className="px-4 py-2 text-right">
                                        {t("colCash")}
                                    </th>
                                    <th className="px-4 py-2 text-right">
                                        {t("colDropped")}
                                    </th>
                                    <th className="px-4 py-2 text-right">
                                        {t("colStill")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-hairline">
                                {waiters.map(waiter => (
                                    <tr key={waiter.shiftSessionId}>
                                        <td className="px-4 py-2.5 font-medium">
                                            {waiter.waiterName}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-slate-gray">
                                            {waiter.ordersCreatedCount}
                                        </td>
                                        <td className="px-4 py-2.5 text-right tabular-nums">
                                            {formatEtb(
                                                Number(waiter.cashCollected),
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5 text-right tabular-nums">
                                            {formatEtb(
                                                Number(waiter.cashDropped),
                                            )}
                                        </td>
                                        <td
                                            className={cn(
                                                "px-4 py-2.5 text-right font-medium tabular-nums",
                                                Number(waiter.undroppedCash) > 0
                                                    ? "text-destructive"
                                                    : "text-slate-gray",
                                            )}
                                        >
                                            {formatEtb(
                                                Number(waiter.undroppedCash),
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            ) : (
                <p className="text-[13px] text-slate-gray">
                    {t("waiterLinesHint")}
                </p>
            )}
        </FlowStep>
    );
}
