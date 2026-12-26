"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminTalentBoard from "@/domains/talent/ui/SuperAdminTalentBoard";

export default function SuperAdminTalentPage() {
    const tHdr = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("platformEyebrow")}
                title={tHdr("saTalentTitle")}
                description={tHdr("saTalentDesc")}
            />
            <SuperAdminTalentBoard />
        </DashboardFrame>
    );
}
