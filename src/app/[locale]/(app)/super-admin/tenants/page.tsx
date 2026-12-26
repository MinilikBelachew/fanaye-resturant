"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import TenantsBoard from "@/domains/tenancy/ui/TenantsBoard";

export default function TenantsPage() {
    const tHdr = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("platformEyebrow")}
                title={tHdr("saTenantsTitle")}
                description={tHdr("saTenantsDesc")}
            />
            <TenantsBoard />
        </DashboardFrame>
    );
}
