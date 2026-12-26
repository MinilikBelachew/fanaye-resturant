"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DailyClosePanel from "@/domains/reporting/ui/DailyClosePanel";

export default function Page() {
    const t = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={t("financeEyebrow")}
                title={t("closesTitle")}
                description={t("managerClosesDesc")}
            />
            <DailyClosePanel mode="manager" />
        </DashboardFrame>
    );
}
