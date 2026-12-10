"use client";

import { Receipt } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

/** Per-branch toggle allowing waiters to generate table bills directly without a cashier queue. */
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

    const enabled = data?.waiterCanGenerateBill ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                waiterCanGenerateBill: next,
            }).unwrap();
            toast.success(
                next
                    ? t("selfBillSettingToastOn")
                    : t("selfBillSettingToastOff"),
            );
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("selfBillSettingToastError");
            toast.error(msg);
        }
    };

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <Receipt className="size-5" />
                    </div>
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-foreground">
                                {t("selfBillSettingTitle")}
                            </h3>
                            <Badge variant={enabled ? "success" : "secondary"}>
                                {enabled
                                    ? t("selfBillSettingBadgeOn")
                                    : t("selfBillSettingBadgeOff")}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                            {t("selfBillSettingDesc")}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    disabled={isLoading || isSaving}
                    onClick={() => void handleToggle()}
                    className="inline-flex items-center gap-2.5 text-xs font-semibold text-foreground disabled:opacity-50"
                >
                    <span
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                            enabled
                                ? "bg-emerald-600"
                                : "bg-muted-foreground/30"
                        }`}
                    >
                        <span
                            className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                                enabled ? "translate-x-6" : "translate-x-1"
                            }`}
                        />
                    </span>
                    <span>
                        {enabled
                            ? t("selfBillSettingToggleOn")
                            : t("selfBillSettingToggleOff")}
                    </span>
                </button>
            </div>
        </div>
    );
}
