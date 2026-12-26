"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import RestaurantTalentBoard from "@/domains/talent/ui/RestaurantTalentBoard";

export default function Page() {
    const t = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("businessEyebrow")}
                title={t("talentPoolTitle")}
                description={t("talentPoolDesc")}
            />
            <RestaurantTalentBoard />
        </DashboardFrame>
    );
}
