"use client";

import { useLocale } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminPaymentBanksBoard from "@/domains/payments/ui/SuperAdminPaymentBanksBoard";

export default function SuperAdminPaymentBanksPage() {
    const isAm = useLocale() === "am";

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={isAm ? "ፕላትፎርም" : "Platform"}
                title={isAm ? "የክፍያ ባንኮች" : "Payment Banks"}
                description={
                    isAm
                        ? "በመድረኩ ላይ ያሉ የባንክ/ዋሌት አማራጮችን ያክሉ ወይም ያሰናክሉ። እያንዳንዱ ሬስቶራንት ከዚህ ዝርዝር ይመርጣል።"
                        : "Add or deactivate platform bank/wallet options. Each restaurant picks from this catalog."
                }
            />
            <SuperAdminPaymentBanksBoard />
        </DashboardFrame>
    );
}
