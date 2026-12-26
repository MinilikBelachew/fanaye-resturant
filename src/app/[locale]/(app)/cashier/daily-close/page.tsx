"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DailyClosePanel from "@/domains/reporting/ui/DailyClosePanel";

export default function Page() {
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("dailyCloseEyebrow")}
                title={t("dailyCloseTitle")}
                description={t("dailyCloseDesc")}
            />
            <DailyClosePanel mode="cashier" />
        </DashboardFrame>
    );
}
