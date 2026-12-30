"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminAiBoard from "@/domains/tenancy/ui/SuperAdminAiBoard";

export default function SuperAdminAiPage() {
    const t = useTranslations("superAdmin.ai");

    return (
        <DashboardFrame className="max-w-none space-y-4">
            <PageHeader
                compact
                eyebrow={t("eyebrow")}
                title={t("pageTitle")}
                description={t("pageDesc")}
            />
            <SuperAdminAiBoard />
        </DashboardFrame>
    );
}
