import { useTranslations } from "next-intl";
import { CheckCircle2, Plus, ReceiptText, UserCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type StationDirectOrderRow } from "@/context/services/stationsApi";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function CounterTabDetailCard({
    order,
    waiters,
    selectedWaiterId,
    onSelectWaiter,
    requestingBill,
    assigningWaiter,
    onAddItems,
    onRequestBill,
    onAssignWaiter,
    onPaymentSuccess,
    onClose,
}: {
    order: StationDirectOrderRow;
    waiters: Array<{
        membershipId: string;
        shiftSessionId: string;
        displayName: string;
        roleCode: string;
    }>;
    selectedWaiterId: string;
    onSelectWaiter: (id: string) => void;
    requestingBill: boolean;
    assigningWaiter: boolean;
    onAddItems: (order: StationDirectOrderRow) => void;
    onRequestBill: (order: StationDirectOrderRow) => void;
    onAssignWaiter: (order: StationDirectOrderRow) => void;
    onPaymentSuccess: () => void;
    onClose?: () => void;
}) {
    const t = useTranslations("stationCounter");
    const isClosed = order.status === "CLOSED";
    const isPaid = isClosed || order.bill?.status === "PAID";
    const hasPaymentsStarted = Number(order.bill?.amountPaid ?? 0) > 0;
    const canHandoffToWaiter = !isPaid && !hasPaymentsStarted;

    return (
        <div className="space-y-4 rounded-2xl border border-hairline bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {order.destinationName}
                        </h3>
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                                isPaid
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                            )}
                        >
                            {order.bill?.status ?? order.status}
                        </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-gray">
                        {order.isSelfOwned
                            ? t("ownedByStation")
                            : t("ownedByWaiter", {
                                  name: order.assignedOwner.displayName,
                              })}
                    </p>
                </div>

                <div className="flex items-start gap-2">
                    <div className="text-right">
                        <p className="text-[15px] font-bold text-foreground">
                            {formatEtb(
                                Number(
                                    order.bill?.total ?? order.estimatedTotal,
                                ),
                            )}
                        </p>
                        {order.bill ? (
                            <p className="text-[11px] text-slate-gray">
                                #{order.bill.billNumber}
                            </p>
                        ) : null}
                    </div>
                    {onClose ? (
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg p-1 text-slate-gray hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="space-y-1.5">
                {order.items.map(it => (
                    <div
                        key={it.id}
                        className="flex items-start justify-between gap-2 text-xs"
                    >
                        <div className="min-w-0 text-foreground">
                            <span>
                                {it.quantity}× {it.itemName}
                            </span>
                            {it.modifiers.length > 0 ? (
                                <span className="ml-1 text-slate-gray">
                                    ({it.modifiers.join(", ")})
                                </span>
                            ) : null}
                        </div>
                        <span className="shrink-0 font-medium text-foreground">
                            {formatEtb(Number(it.lineTotal))}
                        </span>
                    </div>
                ))}
            </div>

            {/* Station self-owned flow: Add / Request Bill -> Collect Cash or Transfer */}
            {order.isSelfOwned && !isPaid && !order.bill ? (
                order.status === "BILL_REQUESTED" ? (
                    <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                        {t("waitingCashierBill")}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-2 border-t border-hairline pt-3 sm:grid-cols-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onAddItems(order)}
                            className="h-9 rounded-xl text-xs"
                        >
                            <Plus className="mr-1 size-3.5" />
                            {t("addMoreItems")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={requestingBill}
                            onClick={() => onRequestBill(order)}
                            className="h-9 rounded-xl text-xs font-semibold"
                        >
                            <ReceiptText className="mr-1.5 size-3.5" />
                            {t("requestBillBtn")}
                        </Button>
                    </div>
                )
            ) : null}

            {order.isSelfOwned && !isPaid && order.bill ? (
                <div className="border-t border-hairline pt-3">
                    <WaiterPaymentPanel
                        bill={order.bill}
                        tableSessionId={order.id}
                        onSuccess={onPaymentSuccess}
                    />
                </div>
            ) : null}

            {isPaid ? (
                <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="size-4" />
                    <span>{t("settledLabel")}</span>
                </div>
            ) : null}

            {/* Post-Order Hand Off to On-Shift Waiter (before payment settles) */}
            {canHandoffToWaiter ? (
                <div className="space-y-2 border-t border-hairline pt-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            {t("assignWaiterHeading")}
                        </p>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground">
                            {waiters.length}
                        </span>
                    </div>
                    {waiters.length > 0 ? (
                        <>
                            <div className="flex flex-wrap gap-1.5">
                                {waiters.map(w => {
                                    const active =
                                        selectedWaiterId === w.membershipId;
                                    return (
                                        <button
                                            key={w.membershipId}
                                            type="button"
                                            onClick={() =>
                                                onSelectWaiter(
                                                    active
                                                        ? ""
                                                        : w.membershipId,
                                                )
                                            }
                                            className={cn(
                                                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                                                active
                                                    ? "border-primary bg-primary-soft text-primary"
                                                    : "border-hairline bg-background text-foreground hover:bg-secondary",
                                            )}
                                        >
                                            {w.displayName}
                                        </button>
                                    );
                                })}
                            </div>
                            <Button
                                type="button"
                                variant="secondary"
                                disabled={assigningWaiter || !selectedWaiterId}
                                onClick={() => onAssignWaiter(order)}
                                className="h-9 w-full rounded-xl text-xs font-semibold"
                            >
                                <UserCheck className="mr-1.5 size-3.5" />
                                {t("assignToWaiterBtn")}
                            </Button>
                        </>
                    ) : (
                        <p className="text-xs text-slate-gray">
                            {t("noActiveWaiters")}
                        </p>
                    )}
                </div>
            ) : null}
        </div>
    );
}
