"use client";

import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import SuperAdminLiveOpsBoard from "@/domains/super-admin/ui/SuperAdminLiveOpsBoard";

export default function LiveOpsPage() {
    return (
        <DashboardFrame>
            <SuperAdminLiveOpsBoard />
        </DashboardFrame>
    );
}
