"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import ChefReportBoard from "@/domains/fulfillment/ui/ChefReportBoard";

export default function ManagerChefReportPage() {
    const tHdr = useTranslations("pageHeaders");
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("kitchenEyebrow")}
                title={tHdr("chefReportTitle")}
                description={tHdr("chefReportDesc")}
            />
            <ChefReportBoard />
        </DashboardFrame>
    );
}
