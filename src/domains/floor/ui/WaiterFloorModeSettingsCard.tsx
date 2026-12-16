"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useUpdateChefSettingsMutation,
} from "@/context/services/stationsApi";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { setSession } from "@/context/slices/identitySlice";
import { Label } from "@/components/ui/label";
import { formatEthiopianLocalTime } from "@/lib/ethiopian-calendar";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type FloorMode = "SHIFT" | "ROSTER";

function pad2(n: number) {
    return String(n).padStart(2, "0");
}

function formatCutoffOption(hour: number, isAmharic: boolean): string {
    const gc = `${pad2(hour)}:00`;
    const eth = formatEthiopianLocalTime(`${pad2(hour)}:00`);
    const ethLabel = isAmharic
        ? `${eth.ethHour}:00 ${eth.periodAm}`
        : `${eth.ethHour}:00 ${eth.periodEn}`;
    return `${gc} G.C. · ${ethLabel} E.C.`;
}

/** Branch setting: clock-in shifts vs daily table roster (no clock-in). */
export default function WaiterFloorModeSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("floorModeSettings");
    const locale = useLocale();
    const isAmharic = locale === "am";
    const dispatch = useAppDispatch();
    const session = useAppSelector(state => state.identity.session);
    const { data, isLoading } = useGetChefSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateChefSettingsMutation();

    const mode: FloorMode =
        data?.waiterFloorMode === "ROSTER" ? "ROSTER" : "SHIFT";
    const cutoffFromApi = data?.businessDayCutoffHour ?? 0;
    const [cutoffDraft, setCutoffDraft] = useState(String(cutoffFromApi));

    useEffect(() => {
        setCutoffDraft(String(cutoffFromApi));
    }, [cutoffFromApi]);

    const cutoffOptions = useMemo(
        () =>
            Array.from({ length: 24 }, (_, hour) => ({
                hour,
                label: formatCutoffOption(hour, isAmharic),
            })),
        [isAmharic],
    );

    const syncSession = (next: {
        waiterFloorMode: FloorMode;
        businessDayCutoffHour: number;
    }) => {
        if (!session) return;
        if (branchId && session.branchId && branchId !== session.branchId) {
            return;
        }
        dispatch(
            setSession({
                ...session,
                waiterFloorMode: next.waiterFloorMode,
                businessDayCutoffHour: next.businessDayCutoffHour,
            }),
        );
    };

    const saveMode = async (nextMode: FloorMode) => {
        if (nextMode === mode) return;
        try {
            const result = await updateSettings({
                branchId,
                waiterFloorMode: nextMode,
            }).unwrap();
            syncSession({
                waiterFloorMode:
                    result.waiterFloorMode === "ROSTER" ? "ROSTER" : "SHIFT",
                businessDayCutoffHour: result.businessDayCutoffHour ?? 0,
            });
            toast.success(
                nextMode === "ROSTER"
                    ? t("floorModeToastRoster")
                    : t("floorModeToastShift"),
            );
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("floorModeToastError");
            toast.error(msg);
        }
    };

    const saveCutoff = async (raw: string) => {
        const parsed = Number.parseInt(raw, 10);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 23) {
            toast.error(t("floorModeCutoffInvalid"));
            setCutoffDraft(String(cutoffFromApi));
            return;
        }
        if (parsed === cutoffFromApi) return;
        try {
            const result = await updateSettings({
                branchId,
                businessDayCutoffHour: parsed,
            }).unwrap();
            syncSession({
                waiterFloorMode:
                    result.waiterFloorMode === "ROSTER" ? "ROSTER" : "SHIFT",
                businessDayCutoffHour: result.businessDayCutoffHour ?? parsed,
            });
            toast.success(t("floorModeCutoffToast"));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                t("floorModeToastError");
            toast.error(msg);
            setCutoffDraft(String(cutoffFromApi));
        }
    };

    const busy = isLoading || isSaving;

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="space-y-1">
                <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                    {t("floorModeTitle")}
                </h3>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                    {t("floorModeDesc")}
                </p>
            </div>

            <div
                role="radiogroup"
                aria-label={t("floorModeTitle")}
                className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
                <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "SHIFT"}
                    disabled={busy}
                    onClick={() => void saveMode("SHIFT")}
                    className={cn(
                        "rounded-lg border px-3.5 py-3 text-left transition-colors disabled:opacity-50",
                        mode === "SHIFT"
                            ? "border-primary bg-primary/5 text-foreground"
                            : "border-hairline text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                    )}
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-normal sm:text-[13px] sm:font-medium">
                            {t("floorModeShiftLabel")}
                        </p>
                        <span
                            className={cn(
                                "size-3.5 shrink-0 rounded-full border",
                                mode === "SHIFT"
                                    ? "border-primary bg-primary"
                                    : "border-muted-foreground/40",
                            )}
                        />
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-80">
                        {t("floorModeShiftHint")}
                    </p>
                </button>
                <button
                    type="button"
                    role="radio"
                    aria-checked={mode === "ROSTER"}
                    disabled={busy}
                    onClick={() => void saveMode("ROSTER")}
                    className={cn(
                        "rounded-lg border px-3.5 py-3 text-left transition-colors disabled:opacity-50",
                        mode === "ROSTER"
                            ? "border-primary bg-primary/5 text-foreground"
                            : "border-hairline text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                    )}
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-normal sm:text-[13px] sm:font-medium">
                            {t("floorModeRosterLabel")}
                        </p>
                        <span
                            className={cn(
                                "size-3.5 shrink-0 rounded-full border",
                                mode === "ROSTER"
                                    ? "border-primary bg-primary"
                                    : "border-muted-foreground/40",
                            )}
                        />
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-80">
                        {t("floorModeRosterHint")}
                    </p>
                </button>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-hairline pt-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-[12px] font-medium text-foreground">
                        {t("floorModeCutoffTitle")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                        {t("floorModeCutoffDesc")}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                        {t("floorModeCutoffDualHint")}
                    </p>
                </div>
                <div className="w-full sm:w-auto sm:min-w-[16rem]">
                    <Label
                        htmlFor="business-day-cutoff"
                        className="mb-1 block text-[11px] text-muted-foreground"
                    >
                        {t("floorModeCutoffLabel")}
                    </Label>
                    <select
                        id="business-day-cutoff"
                        disabled={busy}
                        value={cutoffDraft}
                        onChange={e => {
                            setCutoffDraft(e.target.value);
                            void saveCutoff(e.target.value);
                        }}
                        className="h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-[12px]"
                    >
                        {cutoffOptions.map(opt => (
                            <option key={opt.hour} value={opt.hour}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </section>
    );
}
