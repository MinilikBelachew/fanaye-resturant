"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierPaymentsLog from "@/domains/payments/ui/CashierPaymentsLog";

export default function Page() {
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("paymentsEyebrow")}
                title={t("paymentsTitle")}
                description={t("paymentsDesc")}
            />
            <CashierPaymentsLog />
        </DashboardFrame>
    );
}
