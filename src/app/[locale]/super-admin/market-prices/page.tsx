"use client";

import { useTranslations } from "next-intl";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminMarketPricesBoard from "@/domains/market-prices/ui/SuperAdminMarketPricesBoard";

export default function SuperAdminMarketPricesPage() {
    const tHdr = useTranslations("pageHeaders");

    return (
        <AppShell>
            <div className="space-y-6">
                <PageHeader
                    eyebrow={tHdr("marketPlatformEyebrow")}
                    title={tHdr("marketPricesTitle")}
                    description={tHdr("marketAdminDesc")}
                />
                <SuperAdminMarketPricesBoard />
            </div>
        </AppShell>
    );
}
