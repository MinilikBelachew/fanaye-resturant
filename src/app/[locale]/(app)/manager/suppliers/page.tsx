"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import TenantSuppliersBoard from "@/domains/suppliers/ui/TenantSuppliersBoard";

export default function ManagerSuppliersPage() {
    const t = useTranslations("suppliers");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("tenant.eyebrow")}
                title={t("tenant.pageTitle")}
                description={t("tenant.pageDescription")}
            />
            <TenantSuppliersBoard />
        </DashboardFrame>
    );
}
