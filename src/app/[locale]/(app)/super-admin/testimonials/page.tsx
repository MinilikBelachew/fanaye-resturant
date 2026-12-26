"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminTestimonialsBoard from "@/domains/marketing/ui/SuperAdminTestimonialsBoard";

export default function SuperAdminTestimonialsPage() {
    const tHdr = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("platformEyebrow")}
                title={tHdr("saTestimonialsTitle")}
                description={tHdr("saTestimonialsDesc")}
            />
            <SuperAdminTestimonialsBoard />
        </DashboardFrame>
    );
}
