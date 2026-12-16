"use client";

import { BarChart3 } from "lucide-react";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { Link } from "@/i18n/navigation";
import { toast } from "@/lib/toast";

export default function ChefAssignmentSettingsCard({
    branchId,
    reportHref,
}: {
    branchId?: string;
    reportHref?: string;
}) {
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateChefSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.chefAssignmentEnabled ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateChefSettings({
                branchId,
                chefAssignmentEnabled: next,
            }).unwrap();
            toast.success(
                next
                    ? "Chef assignment enabled for this branch."
                    : "Chef assignment disabled.",
            );
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not update chef assignment setting.";
            toast.error(msg);
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        Kitchen Chef Assignment
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        When on, station operators can assign dishes to chefs
                        and the chef daily report unlocks.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {enabled && reportHref ? (
                        <Link
                            href={reportHref}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline px-2.5 text-[11px] font-medium text-foreground hover:bg-muted/50"
                        >
                            <BarChart3 className="size-3.5" />
                            Report
                        </Link>
                    ) : null}
                    <SettingsToggle
                        enabled={enabled}
                        disabled={isLoading || isSaving}
                        onToggle={() => void handleToggle()}
                    />
                </div>
            </div>
        </section>
    );
}
