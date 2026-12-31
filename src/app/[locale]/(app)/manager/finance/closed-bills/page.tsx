"use client";

import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import ClosedBillsAdjustmentBoard from "@/domains/finance/ui/ClosedBillsAdjustmentBoard";

export default function ManagerClosedBillsPage() {
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow="Finance · Post-Close Control"
                title="Closed Bills & Adjustments"
                description="Filter closed or paid tables, reduce mistaken items (not cooked or kitchen waste), and refund excess payment or void and reopen a bill before Daily Close is locked."
            />
            <ClosedBillsAdjustmentBoard />
        </DashboardFrame>
    );
}
