"use client";

import { useTranslations } from "next-intl";
import PageHeader from "@/components/custom/organisms/PageHeader";
import WaiterCashDropPanel from "@/domains/cash/ui/WaiterCashDropPanel";

export default function DispatcherCashPage() {
    const tExt = useTranslations("dispatcherExtra");
    return (
        <section className="space-y-5">
            <PageHeader
                eyebrow={tExt("cashEyebrow")}
                title={tExt("cashTitle")}
                description={tExt("cashDesc")}
            />
            <WaiterCashDropPanel />
        </section>
    );
}
