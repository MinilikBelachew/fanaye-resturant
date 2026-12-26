"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import OwnerBackupSection from "@/domains/identity/ui/system-settings/OwnerBackupSection";

export default function OwnerBackupPage() {
    const t = useTranslations("pageHeaders");
    return (
        <DashboardFrame>
            <div className="space-y-6">
                <PageHeader
                    compact
                    eyebrow={t("businessSettingsEyebrow")}
                    title={t("ownerBackupTitle")}
                    description={t("ownerBackupDesc")}
                />
                <OwnerBackupSection showHeader={false} />
            </div>
        </DashboardFrame>
    );
}
