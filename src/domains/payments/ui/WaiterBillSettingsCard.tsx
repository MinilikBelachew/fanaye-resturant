"use client";

import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { toast } from "@/lib/toast";

type ToggleKey = "waiterCanGenerateBill" | "dispatcherCanGenerateBill";

/** Per-branch toggles for waiter / dispatcher self bill generation. */
export default function WaiterBillSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("waiter");
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const waiterEnabled = data?.waiterCanGenerateBill ?? false;
    const dispatcherEnabled = data?.dispatcherCanGenerateBill ?? false;

    const handleToggle = async (key: ToggleKey) => {
        const current =
            key === "waiterCanGenerateBill" ? waiterEnabled : dispatcherEnabled;
        const next = !current;
        try {
            await updateSettings({
                branchId,
                [key]: next,
            }).unwrap();
            if (key === "waiterCanGenerateBill") {
                toast.success(
                    next
                        ? t("selfBillSettingToastOn")
                        : t("selfBillSettingToastOff"),
                );
            } else {
                toast.success(
                    next
                        ? t("dispatcherSelfBillToastOn")
                        : t("dispatcherSelfBillToastOff"),
                );
            }
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                (key === "waiterCanGenerateBill"
                    ? t("selfBillSettingToastError")
                    : t("dispatcherSelfBillToastError"));
            toast.error(msg);
        }
    };

    const busy = isLoading || isSaving;

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="space-y-1">
                <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                    {t("staffSelfBillSettingTitle")}
                </h3>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                    {t("staffSelfBillSettingDesc")}
                </p>
            </div>

            <ul className="mt-3 divide-y divide-hairline border-t border-hairline">
                <li className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                        <p className="text-[12px] font-medium text-foreground">
                            {t("selfBillSettingTitle")}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            {t("selfBillSettingDesc")}
                        </p>
                    </div>
                    <SettingsToggle
                        enabled={waiterEnabled}
                        disabled={busy}
                        onToggle={() =>
                            void handleToggle("waiterCanGenerateBill")
                        }
                        onLabel={t("selfBillSettingToggleOn")}
                        offLabel={t("selfBillSettingToggleOff")}
                    />
                </li>
                <li className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0">
                    <div className="min-w-0">
                        <p className="text-[12px] font-medium text-foreground">
                            {t("dispatcherSelfBillTitle")}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            {t("dispatcherSelfBillDesc")}
                        </p>
                    </div>
                    <SettingsToggle
                        enabled={dispatcherEnabled}
                        disabled={busy}
                        onToggle={() =>
                            void handleToggle("dispatcherCanGenerateBill")
                        }
                        onLabel={t("selfBillSettingToggleOn")}
                        offLabel={t("selfBillSettingToggleOff")}
                    />
                </li>
            </ul>
        </section>
    );
}
