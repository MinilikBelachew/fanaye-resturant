"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminPaymentBanksBoard from "@/domains/payments/ui/SuperAdminPaymentBanksBoard";

export default function SuperAdminPaymentBanksPage() {
    const tHdr = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("platformEyebrow")}
                title={tHdr("saPaymentBanksTitle")}
                description={tHdr("saPaymentBanksDesc")}
            />
            <SuperAdminPaymentBanksBoard />
        </DashboardFrame>
    );
}
