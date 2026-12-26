"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import LiveFloorBoard from "@/domains/floor/ui/LiveFloorBoard";

export default function Page() {
    const t = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("businessEyebrow")}
                title={t("ownerLiveTitle")}
                description={t("ownerLiveDesc")}
            />
            <LiveFloorBoard />
        </DashboardFrame>
    );
}
