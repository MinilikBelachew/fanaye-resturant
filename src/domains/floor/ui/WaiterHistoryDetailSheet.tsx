"use client";

import { useState } from "react";
import { Receipt, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useGetBillQuery } from "@/context/services/billingApi";
import {
    waiterPerformanceApi,
    type WaiterOrderHistoryItem,
} from "@/context/services/waiterPerformanceApi";
import { CashierReceiptModal } from "@/domains/payments/ui/CashierReceiptModal";
import PaymentReceiptPreview from "@/domains/payments/ui/PaymentReceiptPreview";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Read-only seating detail for the logged-in waiter’s own history. */
export default function WaiterHistoryDetailSheet({
    row,
    onClose,
}: {
    row: WaiterOrderHistoryItem;
    onClose: () => void;
}) {
    const t = useTranslations("waiter");
    const tCommon = useTranslations("common");
    const [receiptOpen, setReceiptOpen] = useState(false);
    const { data, isLoading, isError } =
        waiterPerformanceApi.endpoints.waiterOwnHistoryDetail.useQuery(
            row.orderId,
        );
    const billId = data?.bill?.billId ?? row.billId ?? "";
    const { data: bill } = useGetBillQuery(billId, { skip: !billId });
    const billTotal = Number(data?.bill?.total ?? row.netSales);
    const orderSales = Number(
        data?.orderSales ?? row.orderSales ?? row.netSales,
    );
    const mismatch =
        Boolean(data?.bill) && Math.abs(billTotal - orderSales) > 0.009;

    return (
        <>
            <Dialog open onOpenChange={open => !open && onClose()}>
                <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto p-5">
                    <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                            <p className="text-[16px] font-semibold">
                                {data?.label ||
                                    (row.tableDisplayNumber
                                        ? `#${row.tableDisplayNumber}`
                                        : row.tableDisplayName)}
                            </p>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {row.billNumber || t("historyNoBillYet")} ·{" "}
                                {row.status}
                            </p>
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 rounded-full"
                            onClick={onClose}
                        >
                            <X className="size-3.5" />
                            {tCommon("close")}
                        </Button>
                    </div>

                    {isLoading ? (
                        <p className="text-[13px] text-slate-gray">
                            {t("historyLoadingDetail")}
                        </p>
                    ) : isError || !data ? (
                        <p className="text-[13px] text-destructive">
                            {t("historyDetailError")}
                        </p>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-[12px] text-slate-gray">
                                {t("historyReadOnlyHint")}
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2">
                                    <p className="text-[11px] text-slate-gray">
                                        {t("historyOrderTotal")}
                                    </p>
                                    <p className="text-[15px] font-semibold">
                                        {formatEtb(orderSales)}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2">
                                    <p className="text-[11px] text-slate-gray">
                                        {t("historyBillTotal")}
                                    </p>
                                    <p className="text-[15px] font-semibold">
                                        {data.bill
                                            ? formatEtb(billTotal)
                                            : t("historyNoBillYet")}
                                    </p>
                                </div>
                            </div>

                            {mismatch ? (
                                <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-800 dark:text-amber-200">
                                    {t("historyBillOrderMismatch", {
                                        order: formatEtb(orderSales),
                                        bill: formatEtb(billTotal),
                                    })}
                                </p>
                            ) : null}

                            <section>
                                <h3 className="text-[13px] font-semibold">
                                    {t("historyOrderTitle")}
                                </h3>
                                <div className="mt-2 space-y-2">
                                    {data.orders.flatMap(order => order.items)
                                        .length === 0 ? (
                                        <p className="text-[12px] text-slate-gray">
                                            {t("historyNoOrderItems")}
                                        </p>
                                    ) : (
                                        data.orders.flatMap(order =>
                                            order.items.map(item => (
                                                <div
                                                    key={item.orderItemId}
                                                    className="flex items-start justify-between gap-3 rounded-xl border border-hairline px-3 py-2"
                                                >
                                                    <div>
                                                        <p className="text-[13px] font-medium">
                                                            {item.quantity}×{" "}
                                                            {item.itemName}
                                                        </p>
                                                        <p className="text-[11px] text-slate-gray">
                                                            {item.state}
                                                        </p>
                                                    </div>
                                                    <p
                                                        className={cn(
                                                            "text-[13px] font-semibold",
                                                            [
                                                                "CANCELLED",
                                                                "VOIDED",
                                                                "CANNOT_PREPARE",
                                                            ].includes(
                                                                item.state,
                                                            ) &&
                                                                "text-slate-gray line-through",
                                                        )}
                                                    >
                                                        {formatEtb(
                                                            Number(
                                                                item.lineTotal,
                                                            ),
                                                        )}
                                                    </p>
                                                </div>
                                            )),
                                        )
                                    )}
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-[13px] font-semibold">
                                        {t("historyBillTitle")}
                                    </h3>
                                    {bill ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-8 rounded-full"
                                            onClick={() => setReceiptOpen(true)}
                                        >
                                            <Receipt className="size-3.5" />
                                            {t("historyViewReceipt")}
                                        </Button>
                                    ) : null}
                                </div>
                                {data.bill ? (
                                    <div className="mt-2 space-y-2">
                                        {data.bill.lines.map(line => (
                                            <div
                                                key={line.billLineId}
                                                className="flex items-start justify-between gap-3 rounded-xl border border-hairline px-3 py-2"
                                            >
                                                <div>
                                                    <p className="text-[13px] font-medium">
                                                        {line.quantity}×{" "}
                                                        {line.itemName}
                                                    </p>
                                                    {line.chargeStatus !==
                                                    "CHARGED" ? (
                                                        <p className="text-[11px] text-slate-gray">
                                                            {line.chargeStatus}
                                                        </p>
                                                    ) : null}
                                                </div>
                                                <p className="text-[13px] font-semibold">
                                                    {formatEtb(
                                                        Number(line.lineTotal),
                                                    )}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="mt-2 text-[12px] text-slate-gray">
                                        {t("historyNoBillYet")}
                                    </p>
                                )}
                            </section>

                            <section>
                                <h3 className="text-[13px] font-semibold">
                                    {t("historyPaymentsTitle")}
                                </h3>
                                {data.payments.length === 0 ? (
                                    <p className="mt-2 text-[12px] text-slate-gray">
                                        {t("historyNoPayments")}
                                    </p>
                                ) : (
                                    <div className="mt-2 space-y-2">
                                        {data.payments.map(payment => (
                                            <div
                                                key={payment.paymentId}
                                                className="rounded-xl border border-hairline px-3 py-2"
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <p className="text-[13px] font-medium">
                                                        {payment.method}
                                                        {payment.transferChannel
                                                            ? ` · ${payment.transferChannel}`
                                                            : ""}
                                                    </p>
                                                    <p className="text-[13px] font-semibold">
                                                        {formatEtb(
                                                            Number(
                                                                payment.amount,
                                                            ),
                                                        )}
                                                    </p>
                                                </div>
                                                {payment.receiptImagePath ? (
                                                    <div className="mt-2">
                                                        <PaymentReceiptPreview
                                                            path={
                                                                payment.receiptImagePath
                                                            }
                                                            label={t(
                                                                "historyReceiptImage",
                                                            )}
                                                        />
                                                    </div>
                                                ) : null}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <CashierReceiptModal
                open={receiptOpen}
                onOpenChange={setReceiptOpen}
                bill={bill ?? null}
                tableDisplayName={
                    row.tableDisplayNumber
                        ? `#${row.tableDisplayNumber}`
                        : row.tableDisplayName
                }
                showSendToWaiter={false}
            />
        </>
    );
}
