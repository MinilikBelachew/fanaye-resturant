"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import InventoryBoard from "@/domains/inventory/ui/LazyInventoryBoard";

export default function ManagerInventoryTransfersPage() {
    const t = useTranslations("inventory");

    return (
        <DashboardFrame>
            <PageHeader title={t("title")} compact />
            <InventoryBoard />
        </DashboardFrame>
    );
}
