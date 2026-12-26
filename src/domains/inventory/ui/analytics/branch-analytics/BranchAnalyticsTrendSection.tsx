"use client";

import {
    AlertTriangle,
    Trash2,
    TrendingUp,
    Truck,
    UtensilsCrossed,
} from "lucide-react";
import { useTranslations } from "next-intl";
import EmptyState from "@/components/custom/molecules/EmptyState";
import type { BranchAnalytics } from "@/context/services/inventoryApi";
import { formatEtb, formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
    STATUS_STYLES,
    SummaryCard,
    type DayItems,
} from "./branchAnalyticsTypes";

type TrendEntry = {
    date: string;
    used: number;
    received: number;
    label: string;
    dayName: string;
    usedPct: number;
    receivedPct: number;
};

export function BranchAnalyticsTrendSection({
    analytics,
    showMoney,
    trend,
    usedItemsByDay,
    receivedItemsByDay,
}: {
    analytics: BranchAnalytics;
    showMoney: boolean;
    trend: TrendEntry[];
    usedItemsByDay: DayItems[];
    receivedItemsByDay: DayItems[];
}) {
    const t = useTranslations("inventory");

    return (
        <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <SummaryCard
                    icon={<TrendingUp className="size-4 text-amber-600" />}
                    title={t("analyticsUsed")}
                    value={
                        showMoney
                            ? formatEtb(analytics.summary.usedValue)
                            : formatQty(analytics.summary.usedQty)
                    }
                    sub={
                        showMoney
                            ? `${formatQty(analytics.summary.usedQty)} qty`
                            : null
                    }
                />
                <SummaryCard
                    icon={<Trash2 className="size-4 text-rose-500" />}
                    title={t("analyticsWaste")}
                    value={
                        showMoney
                            ? formatEtb(analytics.summary.wasteValue)
                            : formatQty(analytics.summary.wasteQty)
                    }
                    sub={
                        showMoney
                            ? `${formatQty(analytics.summary.wasteQty)} qty`
                            : null
                    }
                />
                <SummaryCard
                    icon={<Truck className="size-4 text-amber-600" />}
                    title={t("analyticsIncoming")}
                    value={String(analytics.summary.incomingCount)}
                />
                {showMoney ? (
                    <SummaryCard
                        icon={
                            <UtensilsCrossed className="size-4 text-amber-600" />
                        }
                        title={t("analyticsStockValue")}
                        value={formatEtb(analytics.summary.stockValue)}
                        sub={
                            analytics.summary.lowStockCount > 0
                                ? `${analytics.summary.lowStockCount} ${t("analyticsLowStock")}`
                                : null
                        }
                    />
                ) : (
                    <SummaryCard
                        icon={
                            <AlertTriangle className="size-4 text-rose-500" />
                        }
                        title={t("analyticsLowStock")}
                        value={String(analytics.summary.lowStockCount)}
                    />
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="rounded-2xl border border-hairline bg-surface-card p-4 md:col-span-7 lg:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                            {t("analyticsTrendTitle")}
                        </h3>
                        <div className="flex items-center gap-3 text-xs text-slate-gray">
                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-amber-600" />
                                {t("analyticsTrendUsed")}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-emerald-500" />
                                {t("analyticsReceived")}
                            </span>
                        </div>
                    </div>
                    <div className="mt-4 flex h-44 items-end gap-2 sm:h-48">
                        {trend.length === 0 ? (
                            <div className="flex w-full items-center justify-center">
                                <EmptyState
                                    compact
                                    icon={TrendingUp}
                                    title={t("analyticsUsageEmptyTitle")}
                                    description={t("analyticsUsageEmpty")}
                                />
                            </div>
                        ) : (
                            trend.map((d, i) => {
                                const used = usedItemsByDay[i] ?? {
                                    items: [],
                                    extra: 0,
                                };
                                const received = receivedItemsByDay[i] ?? {
                                    items: [],
                                    extra: 0,
                                };
                                return (
                                    <div
                                        key={d.date}
                                        className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                                    >
                                        <div className="group relative flex h-36 w-full items-end justify-center gap-1">
                                            <div className="pointer-events-none absolute bottom-full left-1/2 z-20 hidden w-52 -translate-x-1/2 rounded-xl border border-hairline bg-surface-card p-2.5 text-left shadow-lg group-hover:block">
                                                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-gray">
                                                    {d.dayName} {d.label}
                                                </div>
                                                <div className="text-[11px] font-semibold text-amber-700">
                                                    {t("analyticsTrendUsed")}
                                                </div>
                                                {used.items.length === 0 ? (
                                                    <div className="text-[11px] text-slate-gray">
                                                        —
                                                    </div>
                                                ) : (
                                                    <>
                                                        {used.items.map(it => (
                                                            <div
                                                                key={
                                                                    it.ingredientId
                                                                }
                                                                className="flex items-center justify-between gap-3 text-[11px]"
                                                            >
                                                                <span className="truncate text-foreground">
                                                                    {it.name}
                                                                </span>
                                                                <span className="whitespace-nowrap text-slate-gray">
                                                                    {formatQty(
                                                                        it.qty,
                                                                    )}{" "}
                                                                    {it.unit}
                                                                </span>
                                                            </div>
                                                        ))}
                                                        {used.extra > 0 && (
                                                            <div className="text-[10px] text-slate-gray">
                                                                {t(
                                                                    "analyticsMoreCount",
                                                                    {
                                                                        count: used.extra,
                                                                    },
                                                                )}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                                <div className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                                                    {t("analyticsReceived")}
                                                </div>
                                                {received.items.length === 0 ? (
                                                    <div className="text-[11px] text-slate-gray">
                                                        —
                                                    </div>
                                                ) : (
                                                    <>
                                                        {received.items.map(
                                                            it => (
                                                                <div
                                                                    key={
                                                                        it.ingredientId
                                                                    }
                                                                    className="flex items-center justify-between gap-3 text-[11px]"
                                                                >
                                                                    <span className="truncate text-foreground">
                                                                        {
                                                                            it.name
                                                                        }
                                                                    </span>
                                                                    <span className="whitespace-nowrap text-slate-gray">
                                                                        {formatQty(
                                                                            it.qty,
                                                                        )}{" "}
                                                                        {
                                                                            it.unit
                                                                        }
                                                                    </span>
                                                                </div>
                                                            ),
                                                        )}
                                                        {received.extra > 0 && (
                                                            <div className="text-[10px] text-slate-gray">
                                                                {t(
                                                                    "analyticsMoreCount",
                                                                    {
                                                                        count: received.extra,
                                                                    },
                                                                )}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            <div
                                                className="w-2.5 rounded-t bg-amber-600"
                                                style={{
                                                    height: `${Math.max(d.usedPct, d.used > 0 ? 1.5 : 0)}%`,
                                                }}
                                            />
                                            <div
                                                className="w-2.5 rounded-t bg-emerald-500"
                                                style={{
                                                    height: `${Math.max(d.receivedPct, d.received > 0 ? 1.5 : 0)}%`,
                                                }}
                                            />
                                        </div>
                                        <div className="flex flex-col items-center gap-1 leading-none">
                                            <span className="text-[10px] text-slate-gray">
                                                {d.dayName}
                                            </span>
                                            <span className="text-[10px] text-slate-gray">
                                                {d.label}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="flex flex-col rounded-2xl border border-hairline bg-surface-card p-4 md:col-span-5 lg:col-span-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Truck className="size-4 text-amber-600" />
                        {t("analyticsIncoming")}
                    </h3>
                    {analytics.incomingTransfers.length === 0 ? (
                        <div className="flex flex-1 items-center justify-center">
                            <EmptyState
                                compact
                                icon={Truck}
                                title={t("analyticsIncomingEmptyTitle")}
                                description={t("analyticsIncomingEmpty")}
                            />
                        </div>
                    ) : (
                        <div className="mt-3 flex max-h-[220px] flex-col gap-2 overflow-y-auto sm:max-h-[240px]">
                            {analytics.incomingTransfers.map(tr => {
                                const st = STATUS_STYLES[tr.status];
                                const label = st
                                    ? t(st.labelKey as Parameters<typeof t>[0])
                                    : tr.status;
                                const badgeClass =
                                    st?.className ??
                                    "bg-slate-200 text-slate-700";
                                return (
                                    <div
                                        key={tr.id}
                                        className="rounded-xl border border-hairline bg-canvas-cream p-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-xs font-medium text-foreground">
                                                {tr.toName ??
                                                    tr.fromName ??
                                                    "—"}
                                            </span>
                                            <span
                                                className={cn(
                                                    "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                                                    badgeClass,
                                                )}
                                            >
                                                {label}
                                            </span>
                                        </div>
                                        {tr.fromName ? (
                                            <div className="mt-0.5 truncate text-[11px] text-slate-gray">
                                                {tr.fromName}
                                            </div>
                                        ) : null}
                                        {tr.sentAt ? (
                                            <div className="mt-1 text-[11px] text-slate-gray">
                                                {new Date(
                                                    tr.sentAt,
                                                ).toLocaleDateString(
                                                    undefined,
                                                    {
                                                        month: "short",
                                                        day: "numeric",
                                                    },
                                                )}{" "}
                                                ·{" "}
                                                {new Date(
                                                    tr.sentAt,
                                                ).toLocaleTimeString(
                                                    undefined,
                                                    {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    },
                                                )}
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
