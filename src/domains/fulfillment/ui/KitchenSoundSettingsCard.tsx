"use client";

import { useTranslations } from "next-intl";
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
    const t = useTranslations("kitchenSound");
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
            toast.success(next ? t("soundEnabled") : t("soundDisabled"));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("soundUpdateError");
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
                    { quantity: 2, itemName: t("sampleItem") },
                ]);
            }
            toast.success(next ? t("voiceEnabled") : t("voiceDisabled"));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("voiceUpdateError");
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
            const label = t(`presets.${preset}.label`);
            toast.success(t("presetUpdated", { label }));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("presetUpdateError");
            toast.error(msg);
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        {t("title")}
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        {t("description")}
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
                            {t("test")}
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
                        {t("voiceCallout")}
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        {t("voiceCalloutDesc")}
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
                                        itemName: t("sampleItem"),
                                    },
                                ])
                            }
                            className="h-8 text-[11px]"
                        >
                            <Volume2 className="mr-1.5 size-3.5" />
                            {t("testVoice")}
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
                        {t("alertSound")}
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
                                            {t(`presets.${preset.id}.label`)}
                                        </span>
                                        {selected ? (
                                            <Check className="size-3.5 text-primary" />
                                        ) : null}
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">
                                        {t(`presets.${preset.id}.description`)}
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
