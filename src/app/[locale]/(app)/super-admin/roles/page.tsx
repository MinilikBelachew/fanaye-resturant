"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import RolesPermissionsBoard from "@/domains/rbac/ui/RolesPermissionsBoard";

export default function SuperAdminRolesPage() {
    const tHdr = useTranslations("pageHeaders");

    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={tHdr("platformEyebrow")}
                title={tHdr("saRolesTitle")}
                description={tHdr("saRolesDesc")}
            />
            <RolesPermissionsBoard />
        </DashboardFrame>
    );
}
