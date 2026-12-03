"use client";

import { Check, Volume2 } from "lucide-react";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { Button } from "@/components/ui/button";
import {
    KITCHEN_SOUND_PRESETS,
    playKitchenNewOrderChime,
    type KitchenSoundPreset,
} from "@/lib/kitchenSound";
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
    const activePreset: KitchenSoundPreset =
        (data?.kitchenOrderSoundPreset as KitchenSoundPreset | undefined) ??
        "chime";

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateSettings({
                branchId,
                kitchenOrderSoundEnabled: next,
            }).unwrap();
            if (next) {
                playKitchenNewOrderChime(activePreset);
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

    const handleSelectPreset = async (preset: KitchenSoundPreset) => {
        playKitchenNewOrderChime(preset);
        if (preset === activePreset) return;
        try {
            await updateSettings({
                branchId,
                kitchenOrderSoundPreset: preset,
            }).unwrap();
            const label =
                KITCHEN_SOUND_PRESETS.find(p => p.id === preset)?.label ??
                preset;
            toast.success(`Kitchen sound updated to "${label}".`);
        } catch (err: any) {
            toast.error(
                err?.data?.message || "Could not update kitchen sound preset.",
            );
        }
    };

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle space-y-4">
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
                            onClick={() =>
                                playKitchenNewOrderChime(activePreset)
                            }
                            className="h-8 text-xs"
                        >
                            <Volume2 className="mr-1.5 size-3.5" />
                            Test Active Sound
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

            {enabled && (
                <div className="border-t border-hairline pt-4">
                    <div className="mb-2.5 text-xs font-semibold text-foreground">
                        Select Kitchen Alert Sound
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {KITCHEN_SOUND_PRESETS.map(preset => {
                            const selected = preset.id === activePreset;
                            return (
                                <div
                                    key={preset.id}
                                    onClick={() =>
                                        void handleSelectPreset(preset.id)
                                    }
                                    className={`cursor-pointer rounded-xl border p-3 transition ${
                                        selected
                                            ? "border-emerald-500 bg-emerald-500/10"
                                            : "border-hairline bg-background hover:border-foreground/30"
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold text-foreground">
                                            {preset.label}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {preset.badge && (
                                                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                                    {preset.badge}
                                                </span>
                                            )}
                                            {selected && (
                                                <Check className="size-3.5 text-emerald-600" />
                                            )}
                                        </div>
                                    </div>
                                    <p className="mt-1 text-[11px] text-muted-foreground">
                                        {preset.description}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();
                                            playKitchenNewOrderChime(preset.id);
                                        }}
                                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-hairline px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
                                    >
                                        <Volume2 className="size-3" />
                                        Preview
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
