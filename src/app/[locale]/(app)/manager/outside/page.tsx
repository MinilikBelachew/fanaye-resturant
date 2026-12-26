"use client";

import { useTranslations } from "next-intl";
import OutsideOrdersBoard from "@/domains/outside-orders/ui/OutsideOrdersBoard";

export default function ManagerOutsideOrdersPage() {
    const tHeaders = useTranslations("pageHeaders");
    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto">
            <OutsideOrdersBoard
                title={tHeaders("title_branch_outside_orders")}
                subtitle={tHeaders("desc_branch_outside_orders")}
            />
        </div>
    );
}
