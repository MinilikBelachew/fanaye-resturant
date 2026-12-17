"use client";

import { Check, Volume2 } from "lucide-react";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { Button } from "@/components/ui/button";
import {
    KITCHEN_SOUND_PRESETS,
    playKitchenNewOrderChime,
    speakKitchenNewOrders,
    type KitchenSoundPreset,
} from "@/lib/kitchenSound";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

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
    const voiceEnabled = data?.kitchenOrderVoiceAnnounceEnabled ?? false;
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
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not update kitchen sound setting.";
            toast.error(msg);
        }
    };

    const handleVoiceToggle = async () => {
        try {
            const next = !voiceEnabled;
            await updateSettings({
                branchId,
                kitchenOrderVoiceAnnounceEnabled: next,
            }).unwrap();
            if (next) {
                speakKitchenNewOrders([
                    { quantity: 2, itemName: "Vegetable Noodles" },
                ]);
            }
            toast.success(
                next
                    ? "Kitchen will call out item name and quantity."
                    : "Kitchen voice callout disabled.",
            );
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not update kitchen voice setting.";
            toast.error(msg);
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
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not update kitchen sound preset.";
            toast.error(msg);
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        Kitchen new-order sound
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        Play a chime and show an alert on kitchen &amp; station
                        displays when a new order arrives.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {enabled ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                playKitchenNewOrderChime(activePreset)
                            }
                            className="h-8 text-[11px]"
                        >
                            <Volume2 className="mr-1.5 size-3.5" />
                            Test
                        </Button>
                    ) : null}
                    <SettingsToggle
                        enabled={enabled}
                        disabled={isLoading || isSaving}
                        onToggle={() => void handleToggle()}
                    />
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-t border-hairline pt-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        Voice callout
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        When a new ticket arrives, speak the item name and
                        quantity (for example &quot;2 Vegetable Noodles&quot;).
                        Uses the tablet speaker. Mute on the kitchen screen
                        silences both chime and voice.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {voiceEnabled ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                speakKitchenNewOrders([
                                    {
                                        quantity: 2,
                                        itemName: "Vegetable Noodles",
                                    },
                                ])
                            }
                            className="h-8 text-[11px]"
                        >
                            <Volume2 className="mr-1.5 size-3.5" />
                            Test voice
                        </Button>
                    ) : null}
                    <SettingsToggle
                        enabled={voiceEnabled}
                        disabled={isLoading || isSaving}
                        onToggle={() => void handleVoiceToggle()}
                    />
                </div>
            </div>

            {enabled ? (
                <div className="mt-3 border-t border-hairline pt-3">
                    <p className="mb-2 text-[12px] font-medium text-foreground">
                        Alert sound
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {KITCHEN_SOUND_PRESETS.map(preset => {
                            const selected = preset.id === activePreset;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() =>
                                        void handleSelectPreset(preset.id)
                                    }
                                    className={cn(
                                        "rounded-lg border p-2.5 text-left transition",
                                        selected
                                            ? "border-primary/40 bg-primary/5"
                                            : "border-hairline hover:border-foreground/20",
                                    )}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[12px] font-semibold text-foreground">
                                            {preset.label}
                                        </span>
                                        {selected ? (
                                            <Check className="size-3.5 text-primary" />
                                        ) : null}
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">
                                        {preset.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : null}
        </section>
    );
}
