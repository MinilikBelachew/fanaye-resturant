"use client";

import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { toast } from "@/lib/toast";

type GrantKey =
    | "cashierMayAssignTables"
    | "supervisorMayAssignTables"
    | "supervisorMayManageFloor";

export default function FloorAccessGrantsSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("floorAccessGrants");
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const cashierAssign = data?.cashierMayAssignTables ?? false;
    const supervisorAssign = data?.supervisorMayAssignTables ?? false;
    const supervisorFloor = data?.supervisorMayManageFloor ?? false;

    const toggle = async (key: GrantKey, current: boolean) => {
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
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
                <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                    {t("title")}
                </h3>
                <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                    {t("desc")}
                </p>
            </div>

            <GrantRow
                title={t("cashierAssignTitle")}
                desc={t("cashierAssignDesc")}
                enabled={cashierAssign}
                disabled={isLoading || isSaving}
                onToggle={() =>
                    void toggle("cashierMayAssignTables", cashierAssign)
                }
                onLabel={t("badgeOn")}
                offLabel={t("badgeOff")}
            />
            <GrantRow
                title={t("supervisorAssignTitle")}
                desc={t("supervisorAssignDesc")}
                enabled={supervisorAssign}
                disabled={isLoading || isSaving}
                onToggle={() =>
                    void toggle("supervisorMayAssignTables", supervisorAssign)
                }
                onLabel={t("badgeOn")}
                offLabel={t("badgeOff")}
            />
            <GrantRow
                title={t("supervisorFloorTitle")}
                desc={t("supervisorFloorDesc")}
                enabled={supervisorFloor}
                disabled={isLoading || isSaving}
                onToggle={() =>
                    void toggle("supervisorMayManageFloor", supervisorFloor)
                }
                onLabel={t("badgeOn")}
                offLabel={t("badgeOff")}
            />
        </section>
    );
}

function GrantRow({
    title,
    desc,
    enabled,
    disabled,
    onToggle,
    onLabel,
    offLabel,
}: {
    title: string;
    desc: string;
    enabled: boolean;
    disabled: boolean;
    onToggle: () => void;
    onLabel: string;
    offLabel: string;
}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-hairline pt-4 first:border-t-0 first:pt-0">
            <div className="min-w-0 space-y-1">
                <h4 className="text-[13px] font-medium text-foreground">
                    {title}
                </h4>
                <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                    {desc}
                </p>
            </div>
            <SettingsToggle
                enabled={enabled}
                disabled={disabled}
                onToggle={onToggle}
                onLabel={onLabel}
                offLabel={offLabel}
            />
        </div>
    );
}
