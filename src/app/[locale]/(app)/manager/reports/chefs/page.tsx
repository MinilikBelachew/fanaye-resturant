"use client";

import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import ChefReportBoard from "@/domains/fulfillment/ui/ChefReportBoard";

export default function ManagerChefReportPage() {
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow="Kitchen"
                title="Chef Daily Work Report"
                description="Track which dishes each chef prepared per day, quantities, and average prep times."
            />
            <ChefReportBoard />
        </DashboardFrame>
    );
}
