"use client";

import { useTranslations } from "next-intl";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export default function ZeroStockOrderSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("zeroStockOrderSettings");
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.blockOrdersOnZeroStock ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                blockOrdersOnZeroStock: next,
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
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                            {t("title")}
                        </h3>
                        <span
                            className={cn(
                                "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
                                enabled
                                    ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                                    : "border-hairline bg-secondary/60 text-muted-foreground",
                            )}
                        >
                            {enabled ? t("statusOn") : t("statusOff")}
                        </span>
                    </div>
                    <p className="max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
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
