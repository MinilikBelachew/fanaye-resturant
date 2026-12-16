"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useGetInventoryNetworkStatusQuery } from "@/context/services/inventoryApi";
import InventoryAnalyticsBoard from "@/domains/inventory/ui/analytics/InventoryAnalyticsBoard";
import InventoryCentralAnalyticsBoard from "@/domains/inventory/ui/analytics/InventoryCentralAnalyticsBoard";

export default function StoreInventoryAnalyticsPage() {
    const t = useTranslations("inventory");
    const { data: networkRes, isLoading } = useGetInventoryNetworkStatusQuery();

    const network = networkRes?.data;
    const isMainWarehouseStorekeeper =
        network?.mode === "NETWORK" &&
        Boolean(network?.canOperateCentral) &&
        Boolean(network?.mainLocation);

    return (
        <DashboardFrame>
            {isLoading ? (
                <div className="flex min-h-[240px] items-center justify-center">
                    <RestorchSpinner />
                </div>
            ) : isMainWarehouseStorekeeper ? (
                <>
                    <PageHeader title={t("centralTitle")} compact />
                    <InventoryCentralAnalyticsBoard />
                </>
            ) : (
                <>
                    <PageHeader title={t("analyticsTitle")} compact />
                    <InventoryAnalyticsBoard />
                </>
            )}
        </DashboardFrame>
    );
}
