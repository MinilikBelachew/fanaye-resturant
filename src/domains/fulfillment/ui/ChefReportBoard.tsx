"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    ChefHat,
    Clock,
    AlertTriangle,
    CheckCircle2,
    RefreshCw,
} from "lucide-react";
import {
    useGetChefReportQuery,
    useGetChefSettingsQuery,
    useGetStationsQuery,
    useListBranchChefsQuery,
} from "@/context/services/stationsApi";

function todayYmd() {
    return new Date().toISOString().slice(0, 10);
}

export default function ChefReportBoard() {
    const t = useTranslations("chefReport");
    const [fromDate, setFromDate] = useState(todayYmd);
    const [toDate, setToDate] = useState(todayYmd);
    const [chefId, setChefId] = useState("");
    const [stationId, setStationId] = useState("");

    const { data: settings, isLoading: loadingSettings } =
        useGetChefSettingsQuery();
    const enabled = settings?.chefAssignmentEnabled ?? false;

    const { data: chefs = [] } = useListBranchChefsQuery(undefined, {
        skip: !enabled,
    });
    const { data: stations = [] } = useGetStationsQuery(undefined, {
        skip: !enabled,
    });
    const {
        data: report,
        isLoading,
        isFetching,
        refetch,
    } = useGetChefReportQuery(
        {
            fromDate,
            toDate,
            ...(chefId ? { chefId } : {}),
            ...(stationId ? { stationId } : {}),
        },
        { skip: !enabled },
    );

    if (loadingSettings) {
        return <div className="h-32 animate-pulse rounded-2xl bg-muted/40" />;
    }

    if (!enabled) {
        return (
            <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center">
                <ChefHat className="mx-auto size-8 text-muted-foreground" />
                <h3 className="mt-3 text-sm font-bold text-foreground">
                    {t("offTitle")}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                    {t("offDesc")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="rounded-2xl border border-hairline bg-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        {t("fromDateLabel")}
                    </label>
                    <input
                        type="date"
                        value={fromDate}
                        onChange={e => setFromDate(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                </div>
                <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        {t("toDateLabel")}
                    </label>
                    <input
                        type="date"
                        value={toDate}
                        onChange={e => setToDate(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                </div>
                <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        {t("chefLabel")}
                    </label>
                    <select
                        value={chefId}
                        onChange={e => setChefId(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    >
                        <option value="">{t("allChefs")}</option>
                        {chefs.map(c => (
                            <option key={c.membershipId} value={c.membershipId}>
                                {c.displayName}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        {t("stationLabel")}
                    </label>
                    <select
                        value={stationId}
                        onChange={e => setStationId(e.target.value)}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    >
                        <option value="">{t("allStations")}</option>
                        {stations.map(s => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </div>
                <button
                    type="button"
                    onClick={() => void refetch()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary px-3 py-2 text-xs font-semibold hover:bg-secondary/80"
                >
                    <RefreshCw
                        className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                    />
                    <span>{t("refresh")}</span>
                </button>
            </div>

            {/* Results */}
            {isLoading ? (
                <div className="h-40 animate-pulse rounded-2xl bg-muted/40" />
            ) : !report || report.chefs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                    <p className="text-sm font-semibold text-foreground">
                        {t("emptyTitle")}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("emptyDesc")}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {report.chefs.map(chef => (
                        <div
                            key={chef.chefMembershipId}
                            className="rounded-2xl border border-hairline bg-card overflow-hidden shadow-subtle"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-secondary/35 px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold text-sm">
                                        {chef.chefName
                                            .slice(0, 2)
                                            .toUpperCase()}
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-foreground">
                                            {chef.chefName}
                                        </h3>
                                        {chef.specialty ? (
                                            <p className="text-[11px] text-muted-foreground">
                                                {chef.specialty}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-4 text-xs">
                                    <span className="font-mono font-bold text-foreground">
                                        {chef.totalQuantity} {t("dishesUnit")}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                        <CheckCircle2 className="size-3.5" />
                                        {chef.completedCount}/{chef.ticketCount}{" "}
                                        {t("doneLabel")}
                                    </span>
                                    {chef.avgPrepMinutes !== null ? (
                                        <span className="inline-flex items-center gap-1 text-muted-foreground font-mono">
                                            <Clock className="size-3.5" />
                                            {t("avgMins", {
                                                mins: chef.avgPrepMinutes,
                                            })}
                                        </span>
                                    ) : null}
                                    {chef.delayedCount > 0 ? (
                                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                                            <AlertTriangle className="size-3.5" />
                                            {chef.delayedCount}{" "}
                                            {t("delayedLabel")}
                                        </span>
                                    ) : null}
                                </div>
                            </div>

                            <div className="divide-y divide-hairline">
                                {chef.dishes.map(dish => (
                                    <div
                                        key={`${dish.itemName}-${dish.stationName}`}
                                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs"
                                    >
                                        <div>
                                            <span className="font-semibold text-foreground">
                                                {dish.itemName}
                                            </span>
                                            <span className="ml-2 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                                {dish.stationName}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 font-mono text-[11px]">
                                            <span className="font-bold text-foreground">
                                                {dish.totalQuantity}×
                                            </span>
                                            <span className="text-muted-foreground">
                                                {dish.completedCount}{" "}
                                                {t("doneLabel")}
                                            </span>
                                            {dish.avgPrepMinutes !== null ? (
                                                <span className="text-muted-foreground">
                                                    {dish.avgPrepMinutes}
                                                    {t("mAvgSuffix")}
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
