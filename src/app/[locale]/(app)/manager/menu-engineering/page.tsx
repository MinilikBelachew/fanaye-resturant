"use client";

import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import MenuEngineeringBoard from "@/domains/menu-engineering/ui/LazyMenuEngineeringBoard";
import { useTranslations } from "next-intl";

export default function ManagerMenuEngineeringPage() {
    const tNav = useTranslations("appNav");
    const tHeader = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tNav("house")}
                title={tNav("menuEngineering")}
                description={tHeader("menuEngineeringDesc")}
            />
            <MenuEngineeringBoard />
        </DashboardFrame>
    );
}
