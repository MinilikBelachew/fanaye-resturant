"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import CashierBillRequests from "@/domains/payments/ui/CashierBillRequests";

export default function Page() {
    const tHeaders = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHeaders("eyebrow_floor")}
                title={tHeaders("title_bill_requests")}
                description={tHeaders("desc_bill_requests")}
            />
            <CashierBillRequests />
        </DashboardFrame>
    );
}
