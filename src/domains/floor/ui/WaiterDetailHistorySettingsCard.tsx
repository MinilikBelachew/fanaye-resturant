"use client";

import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { setSession } from "@/context/slices/identitySlice";
import { toast } from "@/lib/toast";

/** Branch toggle: show History in the waiter side nav. */
export default function WaiterDetailHistorySettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("managerWaiterDetail");
    const dispatch = useAppDispatch();
    const session = useAppSelector(state => state.identity.session);
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.waiterDetailHistoryEnabled ?? true;

    const handleToggle = async () => {
        const next = !enabled;
        try {
            await updateSettings({
                branchId,
                waiterDetailHistoryEnabled: next,
            }).unwrap();
            if (
                session &&
                (!branchId ||
                    !session.branchId ||
                    branchId === session.branchId)
            ) {
                dispatch(
                    setSession({
                        ...session,
                        waiterDetailHistoryEnabled: next,
                    }),
                );
            }
            toast.success(
                next ? t("historySettingToastOn") : t("historySettingToastOff"),
            );
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("historySettingToastError");
            toast.error(msg);
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        {t("historySettingTitle")}
                    </h3>
                    <p className="text-[12px] text-muted-foreground leading-relaxed">
                        {t("historySettingDesc")}
                    </p>
                </div>
                <SettingsToggle
                    enabled={enabled}
                    disabled={isLoading || isSaving}
                    onToggle={() => void handleToggle()}
                    onLabel={t("historySettingOn")}
                    offLabel={t("historySettingOff")}
                />
            </div>
        </section>
    );
}
