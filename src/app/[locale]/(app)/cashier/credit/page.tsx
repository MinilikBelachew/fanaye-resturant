"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CreditDeskPanel from "@/domains/payments/ui/CreditDeskPanel";

export default function Page() {
    const t = useTranslations("credit");
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("eyebrow")}
                title={t("pageTitle")}
                description={t("pageDesc")}
            />
            <CreditDeskPanel />
        </DashboardFrame>
    );
}
