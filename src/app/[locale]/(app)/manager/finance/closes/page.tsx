"use client";

import { useLocale } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DailyClosePanel from "@/domains/reporting/ui/DailyClosePanel";

export default function Page() {
    const isAm = useLocale() === "am";

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={isAm ? "ፋይናንስ" : "Finance"}
                title={isAm ? "የቀን መዝጊያዎች" : "Closes"}
                description={
                    isAm
                        ? "በቅደም ተከተል፡ ካሸር → አጽድቅ እና ቆልፍ → አስተናጋጆች → መሰናክሎች።"
                        : "Follow the flow: cashier drawer → approve & lock → waiter cash → clear blockers."
                }
            />
            <DailyClosePanel mode="manager" />
        </DashboardFrame>
    );
}
