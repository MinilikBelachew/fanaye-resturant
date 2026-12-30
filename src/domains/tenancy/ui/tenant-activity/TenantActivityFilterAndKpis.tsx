"use client";

import {
    Activity,
    Calendar,
    Crown,
    Eye,
    Receipt,
    RefreshCw,
    TrendingUp,
    UtensilsCrossed,
    Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { TenantActivityBoardState } from "./useTenantActivityBoard";

export function TenantActivityFilterAndKpis({
    a,
    fixedTenantId,
}: {
    a: TenantActivityBoardState;
    fixedTenantId?: string;
}) {
    const { t } = a;

    return (
        <div className="space-y-4">
            {/* Compact Single-Bar Filter & Actions Strip */}
            <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-card p-3 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                    {!fixedTenantId ? (
                        <select
                            aria-label={t("restaurantTenant")}
                            value={a.selectedTenantId}
                            onChange={e => {
                                a.setSelectedTenantId(e.target.value);
                                a.setSelectedBranchId("");
                            }}
                            className="h-8 rounded-lg border border-hairline bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-brand"
                        >
                            <option value="">
                                {t("allRestaurants", {
                                    count: a.tenants.length,
                                })}
                            </option>
                            {a.tenants.map(tItem => (
                                <option key={tItem.id} value={tItem.id}>
                                    {tItem.name} ({tItem.city})
                                </option>
                            ))}
                        </select>
                    ) : null}

                    <select
                        aria-label={t("branch")}
                        value={a.selectedBranchId}
                        onChange={e => a.setSelectedBranchId(e.target.value)}
                        className="h-8 rounded-lg border border-hairline bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-brand"
                    >
                        <option value="">
                            {t("allBranches", {
                                count: a.branches.length,
                            })}
                        </option>
                        {a.branches.map(b => (
                            <option key={b.id} value={b.id}>
                                {b.name} · {formatEtb(b.periodGmv)}
                            </option>
                        ))}
                    </select>

                    <div
                        role="group"
                        aria-label={t("period")}
                        className="inline-flex h-8 items-center rounded-lg border border-hairline bg-secondary/40 p-0.5"
                    >
                        {(
                            [
                                { id: "today", label: t("today") },
                                { id: "yesterday", label: t("yesterday") },
                                { id: "7d", label: t("days7") },
                                { id: "30d", label: t("days30") },
                            ] as const
                        ).map(p => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => a.applyPreset(p.id)}
                                className={cn(
                                    "h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors",
                                    a.datePreset === p.id
                                        ? "bg-card text-foreground shadow-2xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                        <input
                            type="date"
                            aria-label={t("from")}
                            value={a.startDate}
                            max={a.endDate}
                            onChange={e => {
                                a.setStartDate(e.target.value);
                                a.setDatePreset("custom");
                            }}
                            className="h-8 rounded-lg border border-hairline bg-background px-2 text-xs text-foreground outline-none focus:border-brand"
                        />
                        <span className="text-xs text-muted-foreground">→</span>
                        <input
                            type="date"
                            aria-label={t("to")}
                            value={a.endDate}
                            min={a.startDate}
                            onChange={e => {
                                a.setEndDate(e.target.value);
                                a.setDatePreset("custom");
                            }}
                            className="h-8 rounded-lg border border-hairline bg-background px-2 text-xs text-foreground outline-none focus:border-brand"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {a.effectiveTenantId ? (
                        <>
                            <button
                                type="button"
                                disabled={a.isImpersonating}
                                onClick={() =>
                                    void a.impersonate({
                                        tenantId: a.effectiveTenantId,
                                        targetRole: "OWNER_ADMIN",
                                        branchId:
                                            a.selectedBranchId || undefined,
                                    })
                                }
                                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
                            >
                                <Crown className="size-3.5 text-amber-500" />
                                <span>{t("viewAsOwner")}</span>
                            </button>
                            <button
                                type="button"
                                disabled={a.isImpersonating}
                                onClick={() =>
                                    void a.impersonate({
                                        tenantId: a.effectiveTenantId,
                                        targetRole: "MANAGER",
                                        branchId:
                                            a.selectedBranchId || undefined,
                                    })
                                }
                                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
                            >
                                <Eye className="size-3.5 text-brand" />
                                <span>{t("viewAsManager")}</span>
                            </button>
                        </>
                    ) : null}

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => a.refetch()}
                        disabled={a.isFetching}
                        className="h-8 gap-1.5 rounded-lg px-3 text-xs"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                a.isFetching && "animate-spin",
                            )}
                        />
                        <span>{t("refresh")}</span>
                    </Button>
                </div>
            </div>

            {/* Clean 4-Card KPI Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-hairline bg-card p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("periodSalesGmv")}
                        </span>
                        <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <TrendingUp className="size-3.5" />
                        </span>
                    </div>
                    <p className="mt-1.5 font-mono text-xl font-bold tracking-tight tabular-nums text-foreground">
                        {formatEtb(a.summary?.totalGmv ?? 0)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("avgPerActiveDay")}{" "}
                        <strong className="font-mono font-semibold text-foreground">
                            {formatEtb(a.summary?.avgDailyGmv ?? 0)}
                        </strong>
                    </p>
                </div>

                <div className="rounded-xl border border-hairline bg-card p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("cashVsDigital")}
                        </span>
                        <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <Wallet className="size-3.5" />
                        </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                        <div>
                            <p className="text-[10.5px] text-muted-foreground">
                                {t("cash")} ({a.cashPct}%)
                            </p>
                            <p className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                {formatEtb(a.summary?.cashVolume ?? 0)}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10.5px] text-muted-foreground">
                                {t("digitalTransfer")} ({a.digitalPct}%)
                            </p>
                            <p className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400">
                                {formatEtb(a.summary?.digitalVolume ?? 0)}
                            </p>
                        </div>
                    </div>
                    <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                            className="bg-emerald-500 transition-all"
                            style={{ width: `${a.cashPct}%` }}
                        />
                        <div
                            className="bg-sky-500 transition-all"
                            style={{ width: `${a.digitalPct}%` }}
                        />
                    </div>
                </div>

                <div className="rounded-xl border border-hairline bg-card p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("ordersBillsTableVisits")}
                        </span>
                        <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            <Receipt className="size-3.5" />
                        </span>
                    </div>
                    <p className="mt-1.5 font-mono text-xl font-bold tracking-tight tabular-nums text-foreground">
                        {a.summary?.totalBills ?? 0}{" "}
                        <span className="font-sans text-xs font-normal text-muted-foreground">
                            {t("billsSummary", {
                                paid: a.summary?.paidBills ?? 0,
                                unpaid: a.summary?.unpaidBills ?? 0,
                            })}
                        </span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("ordersSummary", {
                            orders: a.summary?.totalOrders ?? 0,
                            sessions: a.summary?.totalTableSessions ?? 0,
                        })}
                    </p>
                </div>

                <div className="rounded-xl border border-hairline bg-card p-3.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("liveActiveTablesStaff")}
                        </span>
                        <span className="flex size-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
                            <UtensilsCrossed className="size-3.5" />
                        </span>
                    </div>
                    <p className="mt-1.5 font-mono text-xl font-bold tracking-tight tabular-nums text-foreground">
                        {a.summary?.activeTablesCount ?? 0}{" "}
                        <span className="font-sans text-xs font-normal text-muted-foreground">
                            {t("tablesActiveNow", {
                                total: a.summary?.totalTablesCount ?? 0,
                            })}
                        </span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("staffOnDuty", {
                            staff: a.summary?.activeStaffShiftsCount ?? 0,
                        })}{" "}
                        · {t("drops")}{" "}
                        <strong className="font-mono font-semibold text-foreground">
                            {formatEtb(a.summary?.cashDropsVolume ?? 0)}
                        </strong>
                    </p>
                </div>
            </div>

            {/* Clean Segmented Tabs Bar (Matching Modern App Tabs) */}
            <div className="flex items-center border-b border-hairline pb-2.5">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-hairline/70 bg-secondary/50 p-1">
                    <button
                        type="button"
                        onClick={() => a.setActiveSection("daily")}
                        className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                            a.activeSection === "daily"
                                ? "border border-hairline/80 bg-card font-semibold text-foreground shadow-2xs"
                                : "border border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <Calendar className="size-3.5" />
                        <span>
                            {t("dailyBreakdownTab", {
                                count: a.unfilteredDailyRowsCount,
                            })}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => a.setActiveSection("tables")}
                        className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                            a.activeSection === "tables"
                                ? "border border-hairline/80 bg-card font-semibold text-foreground shadow-2xs"
                                : "border border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <UtensilsCrossed className="size-3.5" />
                        <span>
                            {t("liveFloorTablesTab", {
                                active: a.summary?.activeTablesCount ?? 0,
                                total: a.summary?.totalTablesCount ?? 0,
                            })}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => a.setActiveSection("movements")}
                        className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                            a.activeSection === "movements"
                                ? "border border-hairline/80 bg-card font-semibold text-foreground shadow-2xs"
                                : "border border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <Activity className="size-3.5" />
                        <span>
                            {t("allMovementsTab", {
                                count: a.totalMovements,
                            })}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}
