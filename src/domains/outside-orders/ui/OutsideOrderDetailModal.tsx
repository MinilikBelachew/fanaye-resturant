"use client";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { parseQty } from "@/lib/parseQty";
import { asApiError } from "@/lib/apiError";

import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import Image from "next/image";
import {
    Boxes,
    Building2,
    Clock,
    MessageSquarePlus,
    Phone,
    Plus,
    Receipt,
    User,
    Utensils,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    useGetOutsideOrderQuery,
    useCloseOutsideOrderMutation,
    type OrderMaterialIssue,
} from "@/context/services/outsideOrdersApi";
import {
    useGenerateOutsideOrderBillMutation,
    useOutsideOrderBillQuery,
    useRequestOutsideOrderBillMutation,
} from "@/context/services/billingApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import AddOrderMenu from "@/domains/floor/ui/AddOrderMenu";
import IssueMaterialsModal from "./IssueMaterialsModal";
import ReturnMaterialsModal from "./ReturnMaterialsModal";
import RequestMaterialsModal from "./RequestMaterialsModal";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/context/hooks";

export default function OutsideOrderDetailModal({
    outsideOrderId,
    onClose,
}: {
    outsideOrderId: string;
    onClose: () => void;
}) {
    const isAm = useLocale() === "am";
    const polling = usePollingOptions("live");
    const {
        data: orderRes,
        isLoading,
        refetch,
    } = useGetOutsideOrderQuery(outsideOrderId, polling);
    const order = orderRes?.data;

    const [closeOrder, { isLoading: closing }] = useCloseOutsideOrderMutation();
    const { data: billRes, refetch: refetchBill } = useOutsideOrderBillQuery(
        outsideOrderId,
        polling,
    );
    const [requestBill, { isLoading: requestingBill }] =
        useRequestOutsideOrderBillMutation();
    const [generateOutsideBill, { isLoading: generatingBill }] =
        useGenerateOutsideOrderBillMutation();

    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [issueModalOpen, setIssueModalOpen] = useState(false);
    const [requestModalOpen, setRequestModalOpen] = useState(false);
    const [showPayment, setShowPayment] = useState(false);
    const [returningIssue, setReturningIssue] =
        useState<OrderMaterialIssue | null>(null);

    const session = useAppSelector(state => state.identity.session);
    const sessionWaiterCanGenerateBill = useAppSelector(
        state => state.identity.session?.waiterCanGenerateBill,
    );
    const { data: branchSettings } = useGetChefSettingsQuery(undefined, {
        skip: !session,
    });
    const waiterCanGenerateBill = Boolean(
        branchSettings?.waiterCanGenerateBill ?? sessionWaiterCanGenerateBill,
    );
    const userPermissions = session?.permissions || [];
    const canIssueMaterials = userPermissions.includes(
        "inventory.material.issue",
    );
    const _isWaiter = !canIssueMaterials;
    const billActionBusy = requestingBill || generatingBill;

    const allItems = useMemo(() => {
        if (!order?.orders) return [];
        return order.orders.flatMap(o =>
            o.items.map(i => ({ ...i, orderId: o.id })),
        );
    }, [order?.orders]);

    const materialIssues = useMemo(() => {
        return order?.materialIssues ?? [];
    }, [order?.materialIssues]);

    const materialsSummary = useMemo(() => {
        let totalIssued = 0;
        let totalReturned = 0;
        let totalShortfall = 0;
        let pendingReturns = 0;

        for (const issue of materialIssues) {
            if (["ISSUED", "RETURNED", "DISPUTED"].includes(issue.status)) {
                pendingReturns++;
            }
            for (const line of issue.lines) {
                totalIssued += parseQty(line.qtyIssued);
                totalReturned += parseQty(line.qtyReturned);
                totalShortfall += parseQty(line.qtyShortfall);
            }
        }

        return {
            totalIssued,
            totalReturned,
            totalShortfall,
            pendingReturns,
            isFullyCleared:
                totalIssued > 0 &&
                totalReturned + totalShortfall >= totalIssued &&
                pendingReturns === 0,
        };
    }, [materialIssues]);

    async function handleCloseOrder() {
        if (
            order?.requiresMaterialReturn &&
            materialsSummary.pendingReturns > 0
        ) {
            toast.error(
                "Cannot close: Materials still with waiter or pending chef audit.",
            );
            return;
        }

        try {
            await closeOrder(outsideOrderId).unwrap();
            toast.success("Outside order closed successfully.");
            void refetch();
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    "Failed to close outside order.",
            );
        }
    }

    const activeBill = billRes?.bill ?? null;
    const latestBillRequest = billRes?.billRequest ?? null;
    const billPending =
        !activeBill &&
        (latestBillRequest?.status === "PENDING" ||
            order?.status === "BILL_REQUESTED");
    const canRequestOrGenerateBill =
        Boolean(order) &&
        order?.status !== "CLOSED" &&
        !activeBill &&
        (!billPending || waiterCanGenerateBill) &&
        allItems.length > 0 &&
        (["OPEN", "ACTIVE_ORDER"].includes(order!.status) ||
            (waiterCanGenerateBill && order!.status === "BILL_REQUESTED"));

    async function handleRequestOrGenerateBill() {
        if (!order) return;
        const run = (version: number) =>
            waiterCanGenerateBill
                ? generateOutsideBill({
                      outsideOrderId,
                      expectedOutsideOrderVersion: version,
                  }).unwrap()
                : requestBill({
                      outsideOrderId,
                      expectedOutsideOrderVersion: version,
                  }).unwrap();
        const successTitle = waiterCanGenerateBill
            ? isAm
                ? "ሂሳብ ተፈጥሯል"
                : "Bill generated"
            : isAm
              ? "ሂሳብ ተጠይቋል"
              : "Bill requested";
        const successDesc = waiterCanGenerateBill
            ? isAm
                ? "አሁን ክፍያ መቀበል ይችላሉ።"
                : "You can collect payment now."
            : isAm
              ? "ገንዘብ ተቀባይ ሂሳቡን እንዲያዘጋጅ ተልኳል።"
              : "Cashier notified to generate the bill.";
        const failMsg = waiterCanGenerateBill
            ? "Failed to generate bill"
            : "Failed to request bill";
        try {
            await run(order.version);
            toast.success(successTitle, successDesc);
            if (waiterCanGenerateBill) setShowPayment(true);
            void refetch();
            void refetchBill();
        } catch (err: unknown) {
            if (asApiError(err).status === 409) {
                try {
                    const fresh = await refetchBill();
                    const nextVersion =
                        fresh.data?.outsideOrder.version ?? order.version;
                    await run(nextVersion);
                    toast.success(successTitle, successDesc);
                    if (waiterCanGenerateBill) setShowPayment(true);
                    void refetch();
                    void refetchBill();
                    return;
                } catch (retryErr) {
                    toast.fromUnknown(retryErr, failMsg);
                    return;
                }
            }
            toast.fromUnknown(err, failMsg);
        }
    }

    if (isLoading || !order) {
        return (
            <div className="fixed inset-0 z-50 flex justify-end">
                <button
                    type="button"
                    aria-label="Close"
                    className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                    onClick={onClose}
                />
                <div className="relative z-10 flex h-full w-full max-w-full flex-col border-l border-border bg-background p-8 text-center text-xs text-muted-foreground shadow-2xl sm:max-w-xl">
                    <RestorchSpinner className="size-5 mx-auto mb-2 text-primary" />
                    Loading outside order details...
                </div>
            </div>
        );
    }

    const isClosed = order.status === "CLOSED";

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <button
                type="button"
                aria-label="Close"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
            />
            <div className="relative z-10 flex h-full w-full max-w-full flex-col border-l border-border bg-background shadow-2xl animate-in slide-in-from-right duration-200 sm:max-w-xl">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-border/40 px-4 py-3 shrink-0 sm:px-5 sm:py-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Building2 className="size-4 text-foreground" />
                            <h3 className="text-sm font-medium text-foreground">
                                {order.destinationName}
                            </h3>
                            <span
                                className={cn(
                                    "px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider",
                                    order.status === "OPEN"
                                        ? "bg-sky-500/10 text-sky-600"
                                        : order.status === "CLOSED"
                                          ? "bg-muted text-muted-foreground"
                                          : "bg-amber-500/10 text-amber-600",
                                )}
                            >
                                {order.status}
                            </span>
                            {order.requiresMaterialReturn ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-600">
                                    Returnable Materials
                                </span>
                            ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <User className="size-3 text-muted-foreground" />
                                Waiter: {order.createdBy.employeeDisplayName}
                            </span>
                            {order.customerName ? (
                                <span className="flex items-center gap-1">
                                    Recipient: {order.customerName}
                                </span>
                            ) : null}
                            {order.customerPhone ? (
                                <span className="flex items-center gap-1">
                                    <Phone className="size-3 text-muted-foreground" />
                                    {order.customerPhone}
                                </span>
                            ) : null}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-1 text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto space-y-4 px-4 py-3 sm:space-y-5 sm:px-5 sm:py-4">
                    {/* Destination Note if present */}
                    {order.destinationNote ? (
                        <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                                Delivery Note:{" "}
                            </span>
                            {order.destinationNote}
                        </div>
                    ) : null}

                    {/* Section 1: Food & Beverage Items */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Utensils className="size-3.5 text-foreground" />
                                <h4 className="text-xs font-medium text-foreground">
                                    Order Items ({allItems.length})
                                </h4>
                            </div>
                            {!isClosed && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setAddMenuOpen(true)}
                                    className="h-7 text-xs gap-1.5"
                                >
                                    <Plus className="size-3" />
                                    Add Food Items
                                </Button>
                            )}
                        </div>

                        {allItems.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
                                No menu items added yet. Click &quot;Add Food
                                Items&quot; to send items to the kitchen.
                            </div>
                        ) : (
                            <div className="rounded-lg border border-border/60 divide-y divide-border/40">
                                {allItems.map(item => (
                                    <div
                                        key={item.id}
                                        className="flex items-center justify-between p-2.5 text-xs"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-foreground">
                                                {item.quantity}×
                                            </span>
                                            <span className="text-foreground">
                                                {item.itemNameSnapshot}
                                            </span>
                                            {item.modifiers?.length ? (
                                                <span className="text-[11px] text-muted-foreground">
                                                    (
                                                    {item.modifiers
                                                        .map(
                                                            m => m.nameSnapshot,
                                                        )
                                                        .join(", ")}
                                                    )
                                                </span>
                                            ) : null}
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={cn(
                                                    "px-1.5 py-0.5 rounded text-[10px] uppercase font-medium",
                                                    item.state === "READY"
                                                        ? "bg-emerald-500/10 text-emerald-600"
                                                        : item.state ===
                                                            "SERVED"
                                                          ? "bg-muted text-muted-foreground"
                                                          : "bg-sky-500/10 text-sky-600",
                                                )}
                                            >
                                                {item.state}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {formatEtb(
                                                    parseQty(
                                                        item.priceSnapshot ??
                                                            (
                                                                item as {
                                                                    unitPriceSnapshot?: unknown;
                                                                }
                                                            )
                                                                .unitPriceSnapshot ??
                                                            0,
                                                    ) * item.quantity,
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Section 2: Returnable Materials Custody */}
                    {order.requiresMaterialReturn ? (
                        <div className="space-y-3 pt-2 border-t border-border/40">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Boxes className="size-3.5 text-foreground" />
                                    <h4 className="text-xs font-medium text-foreground">
                                        Returnable Materials Custody
                                    </h4>
                                    {materialsSummary.totalIssued > 0 && (
                                        <span className="text-[11px] text-muted-foreground">
                                            ({materialsSummary.totalReturned}/
                                            {materialsSummary.totalIssued}{" "}
                                            returned)
                                        </span>
                                    )}
                                </div>
                                {!isClosed && (
                                    <>
                                        {canIssueMaterials ? (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    setIssueModalOpen(true)
                                                }
                                                className="h-7 text-xs gap-1.5"
                                            >
                                                <Boxes className="size-3" />
                                                Issue Materials (Chef)
                                            </Button>
                                        ) : (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    setRequestModalOpen(true)
                                                }
                                                className="h-7 text-xs gap-1.5 text-amber-600 border-amber-600/40"
                                            >
                                                <MessageSquarePlus className="size-3" />
                                                Request Materials
                                            </Button>
                                        )}
                                    </>
                                )}
                            </div>

                            {materialIssues.length === 0 ? (
                                <div className="rounded-lg border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
                                    No materials issued yet. Kitchen staff will
                                    issue materials when food is ready.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {materialIssues.map(issue => (
                                        <div
                                            key={issue.id}
                                            className="rounded-lg border border-border/60 bg-muted/10 p-3 space-y-2.5"
                                        >
                                            <div className="flex items-center justify-between border-b border-border/40 pb-2">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            "px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide",
                                                            issue.status ===
                                                                "APPROVED"
                                                                ? "bg-emerald-500/10 text-emerald-600"
                                                                : issue.status ===
                                                                    "RETURNED"
                                                                  ? "bg-sky-500/10 text-sky-600"
                                                                  : issue.status ===
                                                                      "DISPUTED"
                                                                    ? "bg-rose-500/10 text-rose-600"
                                                                    : "bg-amber-500/10 text-amber-600",
                                                        )}
                                                    >
                                                        {issue.status}
                                                    </span>
                                                    {issue.issuedBy && (
                                                        <span className="text-[11px] text-muted-foreground">
                                                            Issued by{" "}
                                                            {
                                                                issue.issuedBy
                                                                    .employeeDisplayName
                                                            }
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Issue actions based on role & status */}
                                                <div className="flex items-center gap-1.5">
                                                    {issue.status ===
                                                        "ISSUED" &&
                                                        !isClosed && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    setReturningIssue(
                                                                        issue,
                                                                    )
                                                                }
                                                                className="h-6 px-2 text-[11px]"
                                                            >
                                                                Record Return
                                                            </Button>
                                                        )}
                                                </div>
                                            </div>

                                            {/* Lines table */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {issue.lines.map(line => (
                                                    <div
                                                        key={line.id}
                                                        className="flex items-center justify-between p-2 rounded border border-border/40 bg-background/60"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            {line.material
                                                                ?.imageUrl ? (
                                                                <div className="size-7 rounded border border-border/60 overflow-hidden relative shrink-0">
                                                                    <Image
                                                                        src={
                                                                            line
                                                                                .material
                                                                                .imageUrl
                                                                        }
                                                                        alt={
                                                                            line.materialNameSnapshot
                                                                        }
                                                                        fill
                                                                        className="object-cover"
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <Boxes className="size-3.5 text-muted-foreground shrink-0" />
                                                            )}
                                                            <span className="text-xs font-medium text-foreground">
                                                                {
                                                                    line.materialNameSnapshot
                                                                }
                                                            </span>
                                                        </div>
                                                        <div className="text-right text-[11px]">
                                                            <div>
                                                                Issued:{" "}
                                                                <span className="font-medium">
                                                                    {parseQty(
                                                                        line.qtyIssued,
                                                                    )}
                                                                </span>
                                                            </div>
                                                            {parseQty(
                                                                line.qtyReturned,
                                                            ) > 0 ? (
                                                                <div className="text-emerald-600">
                                                                    Ret:{" "}
                                                                    {parseQty(
                                                                        line.qtyReturned,
                                                                    )}
                                                                </div>
                                                            ) : null}
                                                            {parseQty(
                                                                line.qtyShortfall,
                                                            ) > 0 ? (
                                                                <div className="text-rose-500 font-medium">
                                                                    Short:{" "}
                                                                    {parseQty(
                                                                        line.qtyShortfall,
                                                                    )}{" "}
                                                                    (
                                                                    {
                                                                        line.condition
                                                                    }
                                                                    )
                                                                </div>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {issue.note ? (
                                                <div className="text-[11px] text-muted-foreground italic">
                                                    Note: {issue.note}
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : null}

                    {/* Bill & Payment Section */}
                    {billPending ? (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-medium">
                                <Clock className="size-3.5 shrink-0" />
                                <span>
                                    {isAm
                                        ? "ሂሳብ ተጠይቋል · ገንዘብ ተቀባይ እስኪያዘጋጅ በመጠባበቅ ላይ"
                                        : "Bill requested · Waiting for cashier to generate"}
                                </span>
                            </div>
                        </div>
                    ) : null}

                    {activeBill ? (
                        <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs">
                                    <Receipt className="size-3.5 text-muted-foreground" />
                                    <span className="font-semibold text-foreground">
                                        {activeBill.billNumber}
                                    </span>
                                    <span className="rounded-full bg-background px-2 py-0.5 text-[10px] font-medium border border-border/50">
                                        {activeBill.status}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                        {formatEtb(Number(activeBill.total))}
                                    </span>
                                    {activeBill.status !== "PAID" ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={
                                                showPayment
                                                    ? "outline"
                                                    : "default"
                                            }
                                            className="h-7 text-[11px]"
                                            onClick={() =>
                                                setShowPayment(v => !v)
                                            }
                                        >
                                            {showPayment
                                                ? isAm
                                                    ? "ደብቅ"
                                                    : "Hide Payment"
                                                : isAm
                                                  ? "ክፍያ ተቀበል"
                                                  : "Collect Payment"}
                                        </Button>
                                    ) : null}
                                </div>
                            </div>

                            {showPayment && activeBill.status !== "PAID" ? (
                                <WaiterPaymentPanel
                                    bill={activeBill}
                                    tableSessionId={outsideOrderId}
                                    onSuccess={() => {
                                        setShowPayment(false);
                                        void refetchBill();
                                        void refetch();
                                    }}
                                />
                            ) : null}
                        </div>
                    ) : null}
                </div>

                {/* Footer Controls */}
                <div className="mt-auto flex shrink-0 flex-col gap-2.5 border-t border-border/40 bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5">
                    <div className="text-[11px] text-muted-foreground sm:text-xs">
                        {activeBill ? (
                            <span>
                                Bill:{" "}
                                <span className="font-medium text-foreground">
                                    {formatEtb(Number(activeBill.total))}
                                </span>{" "}
                                ({activeBill.status})
                            </span>
                        ) : billPending ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                                {isAm ? "ሂሳብ በመጠባበቅ ላይ" : "Bill Requested"}
                            </span>
                        ) : order.bills?.[0] ? (
                            <span>
                                Bill:{" "}
                                <span className="font-medium text-foreground">
                                    {formatEtb(
                                        parseQty(order.bills[0].totalAmount),
                                    )}
                                </span>{" "}
                                ({order.bills[0].status})
                            </span>
                        ) : (
                            <span>
                                {isAm
                                    ? "እስካሁን የወጣ ሂሳብ የለም"
                                    : "No bill issued yet"}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canRequestOrGenerateBill && (
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    waiterCanGenerateBill
                                        ? "default"
                                        : "outline"
                                }
                                disabled={billActionBusy}
                                onClick={handleRequestOrGenerateBill}
                                className="h-8 flex-1 text-xs sm:flex-none"
                            >
                                {billActionBusy ? (
                                    <>
                                        <RestorchSpinner className="mr-1.5 size-3.5" />
                                        {waiterCanGenerateBill
                                            ? isAm
                                                ? "በመፍጠር ላይ..."
                                                : "Generating..."
                                            : isAm
                                              ? "በመጠየቅ ላይ..."
                                              : "Requesting..."}
                                    </>
                                ) : (
                                    <>
                                        <Receipt className="mr-1.5 size-3.5" />
                                        {waiterCanGenerateBill
                                            ? isAm
                                                ? "ሂሳብ ፍጠር"
                                                : "Generate Bill"
                                            : isAm
                                              ? "ሂሳብ ጠይቅ"
                                              : "Request Bill"}
                                    </>
                                )}
                            </Button>
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            className="h-8 flex-1 text-xs sm:flex-none"
                        >
                            {isAm ? "ዝጋ" : "Close"}
                        </Button>

                        {!isClosed && (
                            <Button
                                type="button"
                                size="sm"
                                disabled={closing}
                                onClick={handleCloseOrder}
                                className="h-8 w-full text-xs bg-foreground text-background hover:bg-foreground/90 sm:w-auto"
                            >
                                {closing ? (
                                    <>
                                        <RestorchSpinner className="mr-1.5 size-3.5 " />
                                        Closing...
                                    </>
                                ) : (
                                    "Complete & Close Outside Order"
                                )}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Add Order Menu overlay */}
                {addMenuOpen ? (
                    <AddOrderMenu
                        outsideOrderId={outsideOrderId}
                        expectedVersion={order.version}
                        tableLabel={`Outside · ${order.destinationName}`}
                        onClose={() => {
                            setAddMenuOpen(false);
                            void refetch();
                        }}
                    />
                ) : null}

                {/* Issue Materials Modal */}
                {issueModalOpen ? (
                    <IssueMaterialsModal
                        outsideOrderId={outsideOrderId}
                        orderId={order.orders?.[0]?.id}
                        destinationName={order.destinationName}
                        onClose={() => setIssueModalOpen(false)}
                        onSuccess={() => void refetch()}
                    />
                ) : null}

                {/* Return Materials Modal */}
                {returningIssue ? (
                    <ReturnMaterialsModal
                        issue={returningIssue}
                        onClose={() => setReturningIssue(null)}
                        onSuccess={() => void refetch()}
                    />
                ) : null}

                {/* Request Materials Modal (Waiter) */}
                {requestModalOpen ? (
                    <RequestMaterialsModal
                        outsideOrderId={outsideOrderId}
                        destinationName={order.destinationName}
                        onClose={() => setRequestModalOpen(false)}
                        onSuccess={() => void refetch()}
                    />
                ) : null}
            </div>
        </div>
    );
}
