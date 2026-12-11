"use client";

import { Receipt } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

type ToggleKey = "waiterCanGenerateBill" | "dispatcherCanGenerateBill";

function SettingSwitch({
    enabled,
    disabled,
    onToggle,
    onLabel,
    offLabel,
}: {
    enabled: boolean;
    disabled: boolean;
    onToggle: () => void;
    onLabel: string;
    offLabel: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={enabled}
            disabled={disabled}
            onClick={onToggle}
            className="inline-flex items-center gap-2.5 text-xs font-semibold text-foreground disabled:opacity-50"
        >
            <span
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    enabled ? "bg-emerald-600" : "bg-muted-foreground/30"
                }`}
            >
                <span
                    className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                        enabled ? "translate-x-6" : "translate-x-1"
                    }`}
                />
            </span>
            <span>{enabled ? onLabel : offLabel}</span>
        </button>
    );
}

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

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <Receipt className="size-5" />
                </div>
                <div className="space-y-1">
                    <h3 className="text-sm font-bold text-foreground">
                        {t("staffSelfBillSettingTitle")}
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                        {t("staffSelfBillSettingDesc")}
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-hairline bg-surface-ivory/40 p-3.5 dark:bg-card/40">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-semibold text-foreground">
                                {t("selfBillSettingTitle")}
                            </p>
                            <Badge
                                variant={
                                    waiterEnabled ? "success" : "secondary"
                                }
                            >
                                {waiterEnabled
                                    ? t("selfBillSettingBadgeOn")
                                    : t("selfBillSettingBadgeOff")}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                            {t("selfBillSettingDesc")}
                        </p>
                    </div>
                    <SettingSwitch
                        enabled={waiterEnabled}
                        disabled={isLoading || isSaving}
                        onToggle={() =>
                            void handleToggle("waiterCanGenerateBill")
                        }
                        onLabel={t("selfBillSettingToggleOn")}
                        offLabel={t("selfBillSettingToggleOff")}
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-hairline bg-surface-ivory/40 p-3.5 dark:bg-card/40">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-semibold text-foreground">
                                {t("dispatcherSelfBillTitle")}
                            </p>
                            <Badge
                                variant={
                                    dispatcherEnabled ? "success" : "secondary"
                                }
                            >
                                {dispatcherEnabled
                                    ? t("dispatcherSelfBillBadgeOn")
                                    : t("dispatcherSelfBillBadgeOff")}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                            {t("dispatcherSelfBillDesc")}
                        </p>
                    </div>
                    <SettingSwitch
                        enabled={dispatcherEnabled}
                        disabled={isLoading || isSaving}
                        onToggle={() =>
                            void handleToggle("dispatcherCanGenerateBill")
                        }
                        onLabel={t("selfBillSettingToggleOn")}
                        offLabel={t("selfBillSettingToggleOff")}
                    />
                </div>
            </div>
        </div>
    );
}
