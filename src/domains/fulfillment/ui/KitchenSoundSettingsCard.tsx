"use client";

import { Volume2 } from "lucide-react";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { Button } from "@/components/ui/button";
import { playKitchenNewOrderChime } from "@/lib/kitchenSound";
import { toast } from "@/lib/toast";

export default function KitchenSoundSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const enabled = data?.kitchenOrderSoundEnabled ?? false;

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                kitchenOrderSoundEnabled: next,
            }).unwrap();
            if (next) {
                playKitchenNewOrderChime();
            }
            toast.success(
                next
                    ? "Kitchen new-order sound & alert enabled."
                    : "Kitchen new-order sound disabled.",
            );
        } catch (err: any) {
            toast.error(
                err?.data?.message || "Could not update kitchen sound setting.",
            );
        }
    };

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                        <Volume2 className="size-5" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-foreground">
                            Kitchen New Order Sound &amp; Notification
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground max-w-xl">
                            Play a chime and show an alert on Kitchen &amp;
                            Station displays whenever a new order arrives from a
                            Waiter or Butchery.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {enabled ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => playKitchenNewOrderChime()}
                            className="h-8 text-xs"
                        >
                            <Volume2 className="mr-1.5 size-3.5" />
                            Test Sound
                        </Button>
                    ) : null}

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
                            {isSaving
                                ? "Saving..."
                                : enabled
                                  ? "Enabled"
                                  : "Disabled"}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}
