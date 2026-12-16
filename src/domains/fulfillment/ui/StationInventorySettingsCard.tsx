"use client";

import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { toast } from "@/lib/toast";

export default function StationInventorySettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("stationInventorySettings");
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.stationInventoryEnabled ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                stationInventoryEnabled: next,
            }).unwrap();
            toast.success(next ? t("toastEnabled") : t("toastDisabled"));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("errUpdate");
            toast.error(msg);
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        {t("title")}
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        {t("description")}
                    </p>
                </div>
                <SettingsToggle
                    enabled={enabled}
                    disabled={isLoading || isSaving}
                    onToggle={() => void handleToggle()}
                />
            </div>
        </section>
    );
}
