"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminMarketingDetail from "@/domains/marketing/ui/SuperAdminMarketingDetail";

export default function SuperAdminMarketingDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const tHdr = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("saMarketingDetailEyebrow")}
                title={tHdr("saMarketingDetailTitle")}
                description={tHdr("saMarketingDetailDesc")}
            />
            <SuperAdminMarketingDetail id={id} />
        </DashboardFrame>
    );
}
