"use client";

import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useGetChefSettingsQuery,
    useListBranchChefsQuery,
} from "@/context/services/stationsApi";

export default function ChefLoadStrip() {
    const t = useTranslations("chefLoadStrip");
    const { data: settings } = useGetChefSettingsQuery();
    const enabled = settings?.chefAssignmentEnabled ?? false;
    const { data: chefs = [] } = useListBranchChefsQuery(undefined, {
        skip: !enabled,
        pollingInterval: 10_000,
    });

    if (!enabled || chefs.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-card/70 px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
                <ChefHat className="size-3.5 text-amber-600 dark:text-amber-400" />
                <span>{t("chefsLabel")}</span>
            </span>
            {chefs.map(chef => (
                <span
                    key={chef.membershipId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-secondary/60 px-2.5 py-1 text-xs font-medium text-foreground"
                >
                    <span>{chef.displayName}</span>
                    <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                            chef.activeItemCount > 0
                                ? "bg-amber-500 text-white"
                                : "bg-background text-muted-foreground"
                        }`}
                    >
                        {chef.activeItemCount}
                    </span>
                </span>
            ))}
        </div>
    );
}
