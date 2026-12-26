"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminTalentRequestDetail from "@/domains/talent/ui/SuperAdminTalentRequestDetail";

export default function SuperAdminTalentRequestDetailPage({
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
                eyebrow={tHdr("saTalentDetailEyebrow")}
                title={tHdr("saTalentDetailTitle")}
                description={tHdr("saTalentDetailDesc")}
            />
            <SuperAdminTalentRequestDetail id={id} />
        </DashboardFrame>
    );
}
