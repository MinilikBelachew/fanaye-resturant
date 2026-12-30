"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminSuppliersBoard from "@/domains/suppliers/ui/SuperAdminSuppliersBoard";

export default function SuperAdminSuppliersPage() {
    const t = useTranslations("suppliers");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("superAdmin.eyebrow")}
                title={t("superAdmin.pageTitle")}
                description={t("superAdmin.pageDescription")}
            />
            <SuperAdminSuppliersBoard />
        </DashboardFrame>
    );
}
