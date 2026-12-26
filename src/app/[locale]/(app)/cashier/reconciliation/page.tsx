"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierReconciliationPanel from "@/domains/cash/ui/CashierReconciliationPanel";

export default function Page() {
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("reconEyebrow")}
                title={t("reconTitle")}
                description={t("reconDesc")}
            />
            <CashierReconciliationPanel />
        </DashboardFrame>
    );
}
