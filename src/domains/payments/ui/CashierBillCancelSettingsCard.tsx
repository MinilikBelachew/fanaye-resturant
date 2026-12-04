"use client";

import { ShieldAlert } from "lucide-react";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

export default function CashierBillCancelSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.cashierMayDecideBillCancellations ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                cashierMayDecideBillCancellations: next,
            }).unwrap();
            toast.success(
                next
                    ? "Cashier can now decide pending cancellations when generating a bill."
                    : "Pending cancellations now require Manager approval before billing.",
            );
        } catch (err: any) {
            toast.error(
                err?.data?.message ||
                    "Could not update cashier cancellation decision setting.",
            );
        }
    };

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <ShieldAlert className="size-5" />
                    </div>
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-foreground">
                                Cashier Decision on Pending Cancellations at
                                Billing
                            </h3>
                            <Badge variant={enabled ? "success" : "secondary"}>
                                {enabled ? "Cashier Pop-up On" : "Manager Only"}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                            Bills are always blocked while any item has an
                            unapproved cancellation request. When enabled,
                            clicking <strong>Generate Bill</strong> opens a
                            pop-up allowing the Cashier to Approve (remove from
                            bill) or Reject (keep on bill) if the Manager is
                            away, with full audit logging.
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
                    <span>{enabled ? "Enabled" : "Disabled"}</span>
                </button>
            </div>
        </div>
    );
}
