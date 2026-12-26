"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierCashDropsQueue from "@/domains/cash/ui/CashierCashDropsQueue";
import { ButcheryCashHandoverPanel } from "@/domains/butchery/ui/ButcheryCashHandoverPanel";

export default function Page() {
    const t = useTranslations("cashierPages");

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={t("dropsEyebrow")}
                title={t("dropsTitle")}
                description={t("dropsDesc")}
            />
            <div className="space-y-6">
                <CashierCashDropsQueue />
                <ButcheryCashHandoverPanel
                    allowSubmit={false}
                    hideWhenDisabled
                />
            </div>
        </DashboardFrame>
    );
}
