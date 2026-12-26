"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import WaiterCashDropPanel from "@/domains/cash/ui/WaiterCashDropPanel";

export default function Page() {
    const tExtra = useTranslations("waiterExtra");

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={tExtra("cashPageEyebrow")}
                title={tExtra("cashPageTitle")}
                description={tExtra("cashPageDesc")}
            />
            <WaiterCashDropPanel />
        </DashboardFrame>
    );
}
