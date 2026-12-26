"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import WaiterPaymentsPanel from "@/domains/payments/ui/WaiterPaymentsPanel";

export default function Page() {
    const tExtra = useTranslations("waiterExtra");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tExtra("paymentsPageEyebrow")}
                title={tExtra("paymentsPageTitle")}
                description={tExtra("paymentsPageDesc")}
            />
            <WaiterPaymentsPanel />
        </DashboardFrame>
    );
}
