"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import StaffDirectory from "@/domains/identity/ui/staff/LazyStaffDirectory";
import { RestorchLoader } from "@/components/common/RestorchLoader";

export default function CashierStaffAssignPage() {
    const tCommon = useTranslations("common");
    const router = useRouter();
    const { data, isLoading } = useGetChefSettingsQuery();

    useEffect(() => {
        if (isLoading) return;
        if (!data?.cashierMayAssignTables) {
            router.replace("/cashier");
        }
    }, [data?.cashierMayAssignTables, isLoading, router]);

    if (isLoading || !data?.cashierMayAssignTables) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <RestorchLoader size="lg" label={tCommon("loadingTitle")} />
            </div>
        );
    }

    return <StaffDirectory basePath="/cashier/staff" />;
}
