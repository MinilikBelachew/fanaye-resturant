"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierHomeStats from "@/domains/payments/ui/CashierHomeStats";

export default function Page() {
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("homeEyebrow")}
                title={t("homeTitle")}
                description={t("homeDesc")}
            />
            <CashierHomeStats />
        </DashboardFrame>
    );
}
