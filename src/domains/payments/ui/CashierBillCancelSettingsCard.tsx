"use client";

import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { toast } from "@/lib/toast";

export default function CashierBillCancelSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("managerApprovals");
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.cashierMayDecideBillCancellations ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                cashierMayDecideBillCancellations: next,
            }).unwrap();
            toast.success(next ? t("settingToastOn") : t("settingToastOff"));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("settingToastError");
            toast.error(msg);
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        {t("settingTitle")}
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        {t("settingDesc")}
                    </p>
                </div>
                <SettingsToggle
                    enabled={enabled}
                    disabled={isLoading || isSaving}
                    onToggle={() => void handleToggle()}
                    onLabel={t("settingBadgeOn")}
                    offLabel={t("settingBadgeOff")}
                />
            </div>
        </section>
    );
}
