"use client";

import { useEffect, useRef, useState } from "react";
import { Save, Target, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    useGetMenuEngineeringTargetsQuery,
    useUpdateMenuEngineeringTargetsMutation,
} from "@/context/services/menuEngineeringApi";
import { cn } from "@/lib/utils";

export function TargetsPopover({
    fallbackTarget,
    fallbackAlert,
}: {
    fallbackTarget: number;
    fallbackAlert: number;
}) {
    const t = useTranslations("menuEngineering");
    const [open, setOpen] = useState(false);
    const popoverRef = useRef<HTMLDivElement | null>(null);

    const { data } = useGetMenuEngineeringTargetsQuery();
    const [updateTargets, { isLoading: saving }] =
        useUpdateMenuEngineeringTargetsMutation();

    const [target, setTarget] = useState<number | null>(null);
    const [alert, setAlert] = useState<number | null>(null);
    const [saved, setSaved] = useState(false);

    const targetValue = target ?? data?.targetFoodCostPercent ?? fallbackTarget;
    const alertValue = alert ?? data?.foodCostAlertPercent ?? fallbackAlert;
    const dirty =
        targetValue !== (data?.targetFoodCostPercent ?? fallbackTarget) ||
        alertValue !== (data?.foodCostAlertPercent ?? fallbackAlert);

    async function handleSave() {
        await updateTargets({
            targetFoodCostPercent: targetValue,
            foodCostAlertPercent: alertValue,
        }).unwrap();
        setTarget(null);
        setAlert(null);
        setSaved(true);
        window.setTimeout(() => {
            setSaved(false);
            setOpen(false);
        }, 800);
    }

    // Click outside to dismiss
    useEffect(() => {
        if (!open) return;
        function onPointerDown(e: MouseEvent) {
            if (
                popoverRef.current &&
                !popoverRef.current.contains(e.target as Node)
            ) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, [open]);

    return (
        <div className="relative" ref={popoverRef}>
            <Button
                variant="outline"
                size="sm"
                onClick={() => setOpen(prev => !prev)}
                className={cn(
                    "h-8 gap-1.5 border-border/60 text-xs font-medium transition-colors",
                    open && "bg-muted text-foreground border-border",
                )}
            >
                <Target className="size-3.5 text-muted-foreground" />
                <span>
                    {t("targets.prefix")}{" "}
                    <span className="font-mono text-foreground font-medium">
                        {targetValue}%
                    </span>
                    <span className="text-muted-foreground/60"> / </span>
                    <span className="font-mono text-foreground font-medium">
                        {alertValue}%
                    </span>
                </span>
            </Button>

            {open ? (
                <div className="absolute right-0 top-10 z-40 w-80 rounded-xl border border-border/80 bg-background p-4 animate-in fade-in-50 zoom-in-95">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                            <Target className="size-3.5 text-muted-foreground" />
                            <span>{t("targets.title")}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>

                    <div className="mt-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                            <label className="text-xs text-muted-foreground">
                                {t("targets.targetFoodCost")}
                            </label>
                            <div className="flex items-center gap-1">
                                <input
                                    type="number"
                                    min={1}
                                    max={100}
                                    step={0.5}
                                    value={targetValue}
                                    onChange={e =>
                                        setTarget(
                                            Math.max(
                                                1,
                                                Math.min(
                                                    100,
                                                    Number(e.target.value) || 0,
                                                ),
                                            ),
                                        )
                                    }
                                    className="h-8 w-18 rounded-lg border border-border/70 bg-background px-2 text-right text-xs font-mono font-medium text-foreground focus:border-primary focus:outline-none"
                                />
                                <span className="text-xs text-muted-foreground">
                                    %
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            <label className="text-xs text-muted-foreground">
                                {t("targets.alertThreshold")}
                            </label>
                            <div className="flex items-center gap-1">
                                <input
                                    type="number"
                                    min={1}
                                    max={100}
                                    step={0.5}
                                    value={alertValue}
                                    onChange={e =>
                                        setAlert(
                                            Math.max(
                                                1,
                                                Math.min(
                                                    100,
                                                    Number(e.target.value) || 0,
                                                ),
                                            ),
                                        )
                                    }
                                    className="h-8 w-18 rounded-lg border border-border/70 bg-background px-2 text-right text-xs font-mono font-medium text-foreground focus:border-primary focus:outline-none"
                                />
                                <span className="text-xs text-muted-foreground">
                                    %
                                </span>
                            </div>
                        </div>

                        <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                            {t("targets.helpText", { alert: alertValue })}
                        </p>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setOpen(false)}
                                className="h-7.5 px-3 text-xs"
                            >
                                {t("targets.cancel")}
                            </Button>
                            <Button
                                size="sm"
                                disabled={!dirty || saving}
                                onClick={() => void handleSave()}
                                className="h-7.5 gap-1.5 px-3 text-xs font-medium"
                            >
                                {saving ? (
                                    <RestorchSpinner className="size-3 " />
                                ) : (
                                    <Save className="size-3" />
                                )}
                                {saved ? t("targets.saved") : t("targets.save")}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
