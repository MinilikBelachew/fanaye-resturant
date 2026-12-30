"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminHelpVideosBoard from "@/domains/help/ui/SuperAdminHelpVideosBoard";

export default function SuperAdminHelpVideosPage() {
    const t = useTranslations("helpVideos");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("superAdmin.eyebrow")}
                title={t("superAdmin.pageTitle")}
                description={t("superAdmin.pageDescription")}
            />
            <SuperAdminHelpVideosBoard />
        </DashboardFrame>
    );
}
