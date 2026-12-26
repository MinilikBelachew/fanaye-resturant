"use client";

import { useParams } from "next/navigation";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import MenuEngineeringItemDetail from "@/domains/menu-engineering/ui/MenuEngineeringItemDetail";
import { useTranslations } from "next-intl";

export default function ManagerMenuEngineeringDetailPage() {
    const params = useParams();
    const itemId = params.itemId as string;
    const tNav = useTranslations("appNav");
    const tHeader = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tNav("menuEngineering")}
                title={tHeader("dishAnalyticsTitle")}
                description={tHeader("dishAnalyticsDesc")}
            />
            <div className="mt-6">
                <MenuEngineeringItemDetail
                    itemId={itemId}
                    backPath="/manager/menu-engineering"
                />
            </div>
        </DashboardFrame>
    );
}
