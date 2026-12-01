"use client";

import { ChefHat, BarChart3 } from "lucide-react";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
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
        } catch (err: any) {
            toast.error(
                err?.data?.message ||
                    "Could not update chef assignment setting.",
            );
        }
    };

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <ChefHat className="size-5" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-foreground">
                            Kitchen Chef Assignment &amp; Work Report
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground max-w-xl">
                            Optional mode for kitchens with multiple chefs. When
                            ON, managers can register Chefs, Station Operators
                            can assign dishes to chefs, and the Chef Daily
                            Report is unlocked.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {enabled && reportHref ? (
                        <Link
                            href={reportHref}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary transition"
                        >
                            <BarChart3 className="size-3.5 text-amber-600 dark:text-amber-400" />
                            <span>Chef Report</span>
                        </Link>
                    ) : null}

                    <button
                        type="button"
                        disabled={isLoading || isSaving}
                        onClick={() => void handleToggle()}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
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
                        <span>
                            {enabled ? "ON · Enabled" : "OFF · Disabled"}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}
