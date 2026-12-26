"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierPaymentDetail from "@/domains/payments/ui/CashierPaymentDetail";

export default function CashierClosedBillDetailPage({
    params,
}: {
    params: Promise<{ paymentId: string }>;
}) {
    const { paymentId } = use(params);
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("closedDetailEyebrow")}
                title={t("closedDetailTitle")}
                description={t("closedDetailDesc")}
            />
            <CashierPaymentDetail
                paymentId={paymentId}
                backHref="/cashier/closed"
            />
        </DashboardFrame>
    );
}
