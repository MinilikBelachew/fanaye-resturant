"use client";

import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { toast } from "@/lib/toast";
import {
    CASHIER_GRANT_KEYS,
    FNB_GRANT_KEYS,
    STOREKEEPER_GRANT_KEYS,
    SUPERVISOR_GRANT_KEYS,
    type RoleAccessGrantKey,
} from "@/domains/identity/domain/roleAccessGrants";

export default function RoleAccessSettingsPanel({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("roleAccess");
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const toggle = async (key: RoleAccessGrantKey, current: boolean) => {
        try {
            const next = !current;
            await updateSettings({
                branchId,
                [key]: next,
            }).unwrap();
            toast.success(next ? t("toastOn") : t("toastOff"));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("toastError");
            toast.error(msg);
        }
    };

    return (
        <div className="space-y-6">
            <div className="space-y-1">
                <h2 className="text-[13px] font-normal text-foreground sm:text-[15px] sm:font-medium">
                    {t("title")}
                </h2>
                <p className="max-w-3xl text-[12px] text-muted-foreground leading-relaxed">
                    {t("desc")}
                </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <GrantSection
                    title={t("cashierTitle")}
                    subtitle={t("cashierDesc")}
                    keys={CASHIER_GRANT_KEYS}
                    data={data as Record<string, boolean> | undefined}
                    disabled={isLoading || isSaving}
                    onToggle={toggle}
                    t={t}
                />
                <GrantSection
                    title={t("supervisorTitle")}
                    subtitle={t("supervisorDesc")}
                    keys={SUPERVISOR_GRANT_KEYS}
                    data={data as Record<string, boolean> | undefined}
                    disabled={isLoading || isSaving}
                    onToggle={toggle}
                    t={t}
                />
                <GrantSection
                    title={t("fnbTitle")}
                    subtitle={t("fnbDesc")}
                    keys={FNB_GRANT_KEYS}
                    data={data as Record<string, boolean> | undefined}
                    disabled={isLoading || isSaving}
                    onToggle={toggle}
                    t={t}
                />
                <GrantSection
                    title={t("storekeeperTitle")}
                    subtitle={t("storekeeperDesc")}
                    keys={STOREKEEPER_GRANT_KEYS}
                    data={data as Record<string, boolean> | undefined}
                    disabled={isLoading || isSaving}
                    onToggle={toggle}
                    t={t}
                />
            </div>
        </div>
    );
}

function GrantSection({
    title,
    subtitle,
    keys,
    data,
    disabled,
    onToggle,
    t,
}: {
    title: string;
    subtitle: string;
    keys: RoleAccessGrantKey[];
    data?: Record<string, boolean>;
    disabled: boolean;
    onToggle: (key: RoleAccessGrantKey, current: boolean) => void;
    t: ReturnType<typeof useTranslations>;
}) {
    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
                <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                    {title}
                </h3>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                    {subtitle}
                </p>
            </div>
            <div className="space-y-0">
                {keys.map(key => {
                    const enabled = data?.[key] === true;
                    return (
                        <div
                            key={key}
                            className="flex flex-wrap items-start justify-between gap-3 border-t border-hairline py-3.5 first:border-t-0 first:pt-0"
                        >
                            <div className="min-w-0 space-y-0.5 pr-2">
                                <h4 className="text-[13px] font-medium text-foreground">
                                    {t(`grants.${key}.title`)}
                                </h4>
                                <p className="max-w-md text-[12px] text-muted-foreground leading-relaxed">
                                    {t(`grants.${key}.desc`)}
                                </p>
                            </div>
                            <SettingsToggle
                                enabled={enabled}
                                disabled={disabled}
                                onToggle={() => onToggle(key, enabled)}
                                onLabel={t("badgeOn")}
                                offLabel={t("badgeOff")}
                            />
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
