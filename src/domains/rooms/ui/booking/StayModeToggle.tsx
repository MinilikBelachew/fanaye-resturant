"use client";

import { BedDouble, Clock, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { type StayMode } from "@/context/services/roomsApi";
import { cn } from "@/lib/utils";

/** Shared 3-way selector for Overnight / Day-Use / Hourly billing. */
export function StayModeToggle({
    isDayUse,
    hourlyBilling,
    onChange,
}: {
    isDayUse: boolean;
    hourlyBilling: boolean;
    onChange: (mode: StayMode, hourly: boolean) => void;
}) {
    const t = useTranslations("rooms");
    return (
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
            <button
                type="button"
                onClick={() => onChange("OVERNIGHT", false)}
                className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                    !isDayUse
                        ? "bg-background text-foreground shadow-sm"
                        : "text-slate-gray hover:text-foreground",
                )}
            >
                <BedDouble className="size-3.5" />
                {t("stayModes.overnight")}
            </button>
            <button
                type="button"
                onClick={() => onChange("DAY_USE", false)}
                className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                    isDayUse && !hourlyBilling
                        ? "bg-background text-foreground shadow-sm"
                        : "text-slate-gray hover:text-foreground",
                )}
            >
                <Sun className="size-3.5" />
                {t("stayModes.dayUse")}
            </button>
            <button
                type="button"
                onClick={() => onChange("DAY_USE", true)}
                className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors",
                    isDayUse && hourlyBilling
                        ? "bg-background text-foreground shadow-sm"
                        : "text-slate-gray hover:text-foreground",
                )}
            >
                <Clock className="size-3.5" />
                {t("stayModes.hourly")}
            </button>
        </div>
    );
}
