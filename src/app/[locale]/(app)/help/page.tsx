"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import HelpVideosCenter from "@/domains/help/ui/HelpVideosCenter";

export default function HelpVideosPage() {
    const t = useTranslations("helpVideos");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("eyebrow")}
                title={t("pageTitle")}
                description={t("pageDescription")}
            />
            <HelpVideosCenter />
        </DashboardFrame>
    );
}
