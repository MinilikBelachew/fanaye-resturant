"use client";

import { Warehouse } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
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
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Warehouse className="size-5" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-foreground">
                            {t("title")}
                        </h3>
                        <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
                            {t("description")}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    disabled={isLoading || isSaving}
                    onClick={() => void handleToggle()}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                        enabled
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "border border-border bg-secondary text-foreground hover:bg-secondary/80"
                    }`}
                >
                    <span
                        className={`size-2 rounded-full ${
                            enabled ? "bg-white" : "bg-muted-foreground"
                        }`}
                    />
                    <span>{enabled ? t("statusOn") : t("statusOff")}</span>
                </button>
            </div>
        </div>
    );
}
