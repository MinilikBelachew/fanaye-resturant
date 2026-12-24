"use client";

import {
    Ban,
    Banknote,
    ChefHat,
    Package,
    UserRound,
    UtensilsCrossed,
    Wallet,
} from "lucide-react";
import type { useTranslations } from "next-intl";
import type {
    ReportsPeriod,
    ReportsSection,
} from "@/context/services/managerReportsApi";
import { cn } from "@/lib/utils";

export type TReports = ReturnType<typeof useTranslations<"managerReports">>;

export type ReportTab = Exclude<ReportsSection, "all"> | "chefs" | "custody";

export const SECTIONS: Array<{
    id: Exclude<ReportsSection, "all"> | "custody";
    icon: typeof UserRound;
}> = [
    { id: "waiters", icon: UserRound },
    { id: "cancels", icon: Ban },
    { id: "inventory", icon: Package },
    { id: "cash", icon: Wallet },
    { id: "custody", icon: Banknote },
    { id: "stations", icon: UtensilsCrossed },
    { id: "fb", icon: ChefHat },
];

export const VALID_PERIODS: ReportsPeriod[] = ["day", "week", "month"];

export function ReportStatGrid({
    items,
}: {
    items: Array<{
        label: string;
        value: string;
        hint?: string;
        accent?: boolean;
    }>;
}) {
    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {items.map((item, index) => (
                <div
                    key={item.label}
                    className={cn(
                        "rounded-xl border border-hairline bg-card px-3.5 py-3 transition-transform",
                        "hover:-translate-y-0.5",
                    )}
                    style={{ animationDelay: `${index * 40}ms` }}
                >
                    <p className="text-[9px] font-normal uppercase tracking-[0.07em] text-slate-gray sm:text-[10px]">
                        {item.label}
                    </p>
                    <p
                        className={cn(
                            "mt-0.5 text-[15px] font-normal tabular-nums tracking-tight sm:mt-1 sm:text-[18px] sm:font-semibold",
                            item.accent ? "text-brand" : "text-foreground",
                        )}
                    >
                        {item.value}
                    </p>
                    {item.hint ? (
                        <p className="mt-0.5 text-[10px] font-normal text-slate-gray sm:text-[11px]">
                            {item.hint}
                        </p>
                    ) : null}
                </div>
            ))}
        </div>
    );
}
