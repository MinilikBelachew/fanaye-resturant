"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import InventoryFoodLogBoard from "@/domains/inventory/ui/food-log/InventoryFoodLogBoard";

export default function ManagerInventoryFoodLogPage() {
    const t = useTranslations("inventory");

    return (
        <DashboardFrame>
            <PageHeader
                title={t("foodLog.title")}
                description={t("foodLog.description")}
                compact
            />
            <InventoryFoodLogBoard />
        </DashboardFrame>
    );
}
