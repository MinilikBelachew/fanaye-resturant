"use client";

import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import SuperAdminTransactionsBoard from "@/domains/tenancy/ui/SuperAdminTransactionsBoard";

export default function SuperAdminTransactionsPage() {
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow="Platform · Payments"
                title="Transactions"
                description="All restaurant payment collections across tenants. Filter by tenant, branch, and date."
            />
            <SuperAdminTransactionsBoard />
        </DashboardFrame>
    );
}
