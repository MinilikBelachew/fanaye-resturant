import { getTranslations } from "next-intl/server";
import FinancePlaceholder from "@/domains/finance/ui/FinancePlaceholder";

export default async function OwnerFinanceReportsPage() {
    const tHdr = await getTranslations("pageHeaders");
    return (
        <FinancePlaceholder
            title={tHdr("financeReportsTitle")}
            description={tHdr("financeReportsDesc")}
            hint={tHdr("comingSoonDot")}
        />
    );
}
