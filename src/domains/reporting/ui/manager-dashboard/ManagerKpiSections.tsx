"use client";

import {
    AlertTriangle,
    Ban,
    ChartNoAxesCombined,
    CircleDollarSign,
    Clock3,
    CookingPot,
    Receipt,
    ShoppingBag,
} from "lucide-react";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import { KpiStatsSkeleton } from "@/components/custom/molecules/Skeletons";
import KpiCard from "@/components/custom/organisms/KpiCard";
import type {
    ManagerDashboardPeriod,
    ManagerKpi,
} from "@/context/services/managerDashboardApi";
import { cn } from "@/lib/utils";
import type { ManagerTranslateFn } from "./actNowBuilders";
import { PERIODS, trendDirection } from "./managerDashboardTypes";

export function ManagerPeriodControls({
    period,
    fromDate,
    toDate,
    customPickerOpen,
    periodLabel,
    applyLabel,
    onSelectPeriod,
    onDismissPicker,
    onApplyCustomRange,
    onClearCustomRange,
}: {
    period: ManagerDashboardPeriod;
    fromDate: string;
    toDate: string;
    customPickerOpen: boolean;
    periodLabel: (id: ManagerDashboardPeriod) => string;
    applyLabel: string;
    onSelectPeriod: (id: ManagerDashboardPeriod) => void;
    onDismissPicker: () => void;
    onApplyCustomRange: (range: { from: string; to: string }) => void;
    onClearCustomRange: () => void;
}) {
    return (
        <div className="relative z-20 flex min-w-0 flex-col gap-2">
            <div className="no-scrollbar scrollbar-none -mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                {PERIODS.map(id => {
                    const active = period === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            onClick={() => onSelectPeriod(id)}
                            className={cn(
                                "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-medium leading-none transition-colors sm:px-3 sm:text-[12px]",
                                active
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            {periodLabel(id)}
                        </button>
                    );
                })}
            </div>
            {period === "custom" && customPickerOpen ? (
                <DualCalendarDatePicker
                    variant="popover"
                    from={fromDate || undefined}
                    to={toDate || undefined}
                    defaultSelectionMode="range"
                    applyLabel={applyLabel}
                    onDismiss={onDismissPicker}
                    onApply={onApplyCustomRange}
                    onClear={onClearCustomRange}
                />
            ) : null}
        </div>
    );
}

export function ManagerKpiSections({
    isLoading,
    isToday,
    kpis,
    collectionsTrend,
    collectionsTrendLabel,
    tManager,
}: {
    isLoading: boolean;
    isToday: boolean;
    kpis: ManagerKpi | undefined;
    collectionsTrend: string;
    collectionsTrendLabel: string;
    tManager: ManagerTranslateFn;
}) {
    if (isLoading) {
        return <KpiStatsSkeleton />;
    }

    return (
        <>
            <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-gray">
                    {tManager("sectionMoney")}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        compact
                        accent
                        label={
                            isToday
                                ? tManager("collectedToday")
                                : tManager("collected")
                        }
                        value={kpis?.collectionsFormatted ?? "ETB 0"}
                        hint={collectionsTrendLabel}
                        icon={<ChartNoAxesCombined className="size-3" />}
                        trend={{
                            value: collectionsTrend,
                            direction: trendDirection(collectionsTrend),
                        }}
                        sparkline={null}
                    />
                    <KpiCard
                        compact
                        label={tManager("billed")}
                        value={kpis?.billedFormatted ?? "ETB 0"}
                        hint={tManager("billedHint")}
                        icon={<Receipt className="size-3" />}
                        sparkline={null}
                    />
                    <KpiCard
                        compact
                        label={tManager("orders")}
                        value={kpis?.ordersFormatted ?? "0"}
                        hint={
                            isToday
                                ? tManager("ordersToday")
                                : tManager("ordersInPeriod")
                        }
                        icon={<ShoppingBag className="size-3" />}
                        sparkline={null}
                    />
                    <KpiCard
                        compact
                        label={tManager("collectionGap")}
                        value={kpis?.collectionGapFormatted ?? "ETB 0"}
                        hint={tManager("gapHint")}
                        icon={<CircleDollarSign className="size-3" />}
                        sparkline={null}
                    />
                </div>
            </div>

            <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-gray">
                    {tManager("sectionOps")}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        compact
                        label={tManager("avgPrep")}
                        value={kpis?.avgPrepTimeFormatted ?? "—"}
                        hint={
                            kpis?.avgPrepTimeTrendLabel ??
                            tManager("kitchenSpeed")
                        }
                        icon={<Clock3 className="size-3" />}
                        trend={{
                            value: kpis?.avgPrepTimeTrend ?? "0%",
                            direction: trendDirection(kpis?.avgPrepTimeTrend),
                        }}
                        sparkline={null}
                    />
                    <KpiCard
                        compact
                        label={tManager("stationBacklog")}
                        value={kpis?.stationBacklogFormatted ?? "0"}
                        hint={
                            kpis?.stationBacklogHint ??
                            tManager("stationsClear")
                        }
                        icon={<CookingPot className="size-3" />}
                        sparkline={null}
                    />
                    <KpiCard
                        compact
                        label={tManager("needsAttention")}
                        value={kpis?.pendingActionsFormatted ?? "0"}
                        hint={
                            kpis?.pendingActionsHint ??
                            tManager("nothingWaiting")
                        }
                        icon={<AlertTriangle className="size-3" />}
                        sparkline={null}
                    />
                    <KpiCard
                        compact
                        label={tManager("cancelledItems")}
                        value={kpis?.cancelledItemsFormatted ?? "0"}
                        hint={
                            (kpis?.cancelledItemsCount ?? 0) > 0
                                ? tManager("voidsInPeriod")
                                : tManager("noVoids")
                        }
                        icon={<Ban className="size-3" />}
                        sparkline={null}
                    />
                </div>
            </div>
        </>
    );
}
