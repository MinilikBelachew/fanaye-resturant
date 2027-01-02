"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/context/hooks";
import {
    useConnectBillCreditMutation,
    useMarkBillCreditMutation,
    type CreditCustomer,
} from "@/context/services/creditApi";
import type { Bill } from "@/domains/billing/domain/billingApi";
import CreditCustomerPicker from "@/domains/payments/ui/CreditCustomerPicker";
import { toast } from "@/lib/toast";

export default function WaiterCreditPanel({ bill }: { bill: Bill }) {
    const t = useTranslations("credit");
    const enabled = useAppSelector(
        state => state.identity.session?.customerCreditEnabled === true,
    );
    const [picking, setPicking] = useState(false);
    const [markCredit, { isLoading: marking }] = useMarkBillCreditMutation();
    const [connect, { isLoading: connecting }] = useConnectBillCreditMutation();
    const busy = marking || connecting;
    const creditStatus = bill.creditStatus ?? "NONE";
    const payable = ["GENERATED", "PAYMENT_PENDING"].includes(bill.status);

    if (!enabled && creditStatus === "NONE") return null;
    if (!payable && creditStatus === "NONE") return null;

    const markOnly = async () => {
        try {
            await markCredit({ billId: bill.billId }).unwrap();
            toast.success(t("markedToast"));
        } catch (err) {
            toast.fromUnknown(err, t("markError"));
        }
    };

    const pickCustomer = async (customer: CreditCustomer) => {
        try {
            await connect({
                billId: bill.billId,
                creditCustomerId: customer.customerId,
            }).unwrap();
            setPicking(false);
            toast.success(t("pendingToast"));
        } catch (err) {
            toast.fromUnknown(err, t("connectError"));
        }
    };

    return (
        <div className="space-y-2 rounded-[14px] border border-hairline bg-card p-3">
            <p className="text-[12px] font-medium text-foreground">
                {t("waiterTitle")}
            </p>
            {creditStatus === "PENDING_APPROVAL" ? (
                <p className="text-[12px] text-muted-foreground">
                    {t("pendingStatus", {
                        name: bill.creditCustomerName ?? t("customer"),
                    })}
                </p>
            ) : null}
            {creditStatus === "UNASSIGNED" ? (
                <p className="text-[12px] text-muted-foreground">
                    {t("unassignedStatus")}
                </p>
            ) : null}
            {creditStatus === "ON_CREDIT" ? (
                <p className="text-[12px] text-muted-foreground">
                    {t("onCreditStatus", {
                        name: bill.creditCustomerName ?? t("customer"),
                    })}
                </p>
            ) : null}
            {enabled && payable && creditStatus === "NONE" ? (
                <div className="grid grid-cols-2 gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        className="h-8 rounded-xl text-[12px]"
                        disabled={busy}
                        onClick={() => void markOnly()}
                    >
                        {t("markCredit")}
                    </Button>
                    <Button
                        type="button"
                        className="h-8 rounded-xl text-[12px]"
                        disabled={busy}
                        onClick={() => setPicking(v => !v)}
                    >
                        {t("pickCustomer")}
                    </Button>
                </div>
            ) : null}
            {enabled &&
            (creditStatus === "UNASSIGNED" ||
                creditStatus === "PENDING_APPROVAL") ? (
                <Button
                    type="button"
                    variant="outline"
                    className="h-8 w-full rounded-xl text-[12px]"
                    disabled={busy}
                    onClick={() => setPicking(v => !v)}
                >
                    {t("pickCustomer")}
                </Button>
            ) : null}
            {picking ? (
                <CreditCustomerPicker
                    disabled={busy}
                    onPick={customer => void pickCustomer(customer)}
                />
            ) : null}
        </div>
    );
}
