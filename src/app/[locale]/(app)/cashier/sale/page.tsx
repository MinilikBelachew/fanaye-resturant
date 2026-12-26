"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import BakeryNewSale from "@/domains/payments/ui/BakeryNewSale";

export default function Page() {
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("saleEyebrow")}
                title={t("saleTitle")}
                description={t("saleDesc")}
            />
            <BakeryNewSale />
        </DashboardFrame>
    );
}
