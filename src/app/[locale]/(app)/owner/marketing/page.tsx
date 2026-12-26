"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import RestaurantMarketingBoard from "@/domains/marketing/ui/RestaurantMarketingBoard";

export default function Page() {
    const t = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("businessEyebrow")}
                title={t("marketingTitle")}
                description={t("marketingDesc")}
            />
            <RestaurantMarketingBoard />
        </DashboardFrame>
    );
}
