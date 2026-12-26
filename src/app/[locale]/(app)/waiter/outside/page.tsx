"use client";

import { useTranslations } from "next-intl";
import OutsideOrdersBoard from "@/domains/outside-orders/ui/OutsideOrdersBoard";

export default function WaiterOutsideOrdersPage() {
    const tExtra = useTranslations("waiterExtra");
    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            <OutsideOrdersBoard
                title={tExtra("outsidePageTitle")}
                subtitle={tExtra("outsidePageDesc")}
            />
        </div>
    );
}
