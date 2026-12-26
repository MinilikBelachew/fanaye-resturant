"use client";

import { useTranslations } from "next-intl";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/custom/organisms/PageHeader";
import TenantMarketPricesBoard from "@/domains/market-prices/ui/TenantMarketPricesBoard";

export default function ManagerMarketPricesPage() {
    const tHdr = useTranslations("pageHeaders");
    return (
        <AppShell>
            <div className="space-y-6">
                <PageHeader
                    eyebrow={tHdr("marketSupplyEyebrow")}
                    title={tHdr("marketPricesTitle")}
                    description={tHdr("marketSupplyDesc")}
                />
                <TenantMarketPricesBoard />
            </div>
        </AppShell>
    );
}
