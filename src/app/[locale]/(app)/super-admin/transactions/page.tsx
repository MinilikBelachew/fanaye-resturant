"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminTransactionsBoard from "@/domains/tenancy/ui/SuperAdminTransactionsBoard";

export default function SuperAdminTransactionsPage() {
    const t = useTranslations("superAdmin.transactionsPage");
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("eyebrow")}
                title={t("title")}
                description={t("description")}
            />
            <SuperAdminTransactionsBoard />
        </DashboardFrame>
    );
}
