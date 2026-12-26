"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierPaymentDetail from "@/domains/payments/ui/CashierPaymentDetail";

export default function CashierPaymentDetailPage({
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
                eyebrow={t("paymentDetailEyebrow")}
                title={t("paymentDetailTitle")}
                description={t("paymentDetailDesc")}
            />
            <CashierPaymentDetail paymentId={paymentId} />
        </DashboardFrame>
    );
}
