"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import InventoryBoard from "@/domains/inventory/ui/LazyInventoryBoard";

export default function Page() {
    const t = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("inventoryEyebrow")}
                title={t("materialsTitle")}
                description={t("materialsDesc")}
            />
            <InventoryBoard initialTab="materials" />
        </DashboardFrame>
    );
}
