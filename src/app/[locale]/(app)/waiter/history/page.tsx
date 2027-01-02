"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import WaiterHistoryPanel from "@/domains/floor/ui/WaiterHistoryPanel";

export default function Page() {
    const tExtra = useTranslations("waiterExtra");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tExtra("historyPageEyebrow")}
                title={tExtra("historyPageTitle")}
                description={tExtra("historyPageDesc")}
            />
            <WaiterHistoryPanel />
        </DashboardFrame>
    );
}
