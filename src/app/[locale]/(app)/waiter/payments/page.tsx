"use client";

import { useLocale } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import WaiterPaymentsPanel from "@/domains/payments/ui/WaiterPaymentsPanel";

export default function Page() {
    const isAm = useLocale() === "am";

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={isAm ? "ፈረቃ" : "Shift"}
                title={isAm ? "ክፍያዎች" : "Payments"}
                description={
                    isAm
                        ? "እርስዎ የሰበሰቡት ክፍያዎች። ጥሬ ገንዘብ እስከሚያስረክቡ ድረስ በእጅዎ ይቆያል።"
                        : "Payments you already collected. Cash stays with you until cash drop."
                }
            />
            <WaiterPaymentsPanel />
        </DashboardFrame>
    );
}
