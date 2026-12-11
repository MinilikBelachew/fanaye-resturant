"use client";

import { useLocale } from "next-intl";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminPaymentBanksBoard from "@/domains/payments/ui/SuperAdminPaymentBanksBoard";

export default function SuperAdminPaymentBanksPage() {
    const isAm = useLocale() === "am";

    return (
        <AppShell>
            <div className="space-y-6">
                <PageHeader
                    eyebrow={isAm ? "ፕላትፎርም" : "Platform"}
                    title={isAm ? "የክፍያ ባንኮች" : "Payment Banks"}
                    description={
                        isAm
                            ? "በመድረኩ ላይ ያሉ የባንክ/ዋሌት አማራጮችን ያክሉ ወይም ያሰናክሉ። እያንዳንዱ ሬስቶራንት ከዚህ ዝርዝር ይመርጣል።"
                            : "Add or deactivate platform bank/wallet options. Each restaurant picks from this catalog."
                    }
                />
                <SuperAdminPaymentBanksBoard />
            </div>
        </AppShell>
    );
}
