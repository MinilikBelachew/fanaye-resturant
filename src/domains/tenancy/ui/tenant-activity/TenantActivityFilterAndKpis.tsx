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
import { Input } from "@/components/ui/input";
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
        <>
            <div className="rounded-2xl border border-hairline bg-card p-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex flex-wrap items-end gap-3">
                        {!fixedTenantId ? (
                            <div className="min-w-[200px]">
                                <label className="mb-1 block text-[11px] font-medium text-slate-gray">
                                    {t("restaurantTenant")}
                                </label>
                                <select
                                    value={a.selectedTenantId}
                                    onChange={e => {
                                        a.setSelectedTenantId(e.target.value);
                                        a.setSelectedBranchId("");
                                    }}
                                    className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-[12.5px] font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                            </div>
                        ) : null}

                        <div className="min-w-[190px]">
                            <label className="mb-1 block text-[11px] font-medium text-slate-gray">
                                {t("branch")}
                            </label>
                            <select
                                value={a.selectedBranchId}
                                onChange={e =>
                                    a.setSelectedBranchId(e.target.value)
                                }
                                className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-[12.5px] font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                            >
                                <option value="">
                                    {t("allBranches", {
                                        count: a.branches.length,
                                    })}
                                </option>
                                {a.branches.map(b => (
                                    <option key={b.id} value={b.id}>
                                        {b.name} (
                                        {a.effectiveTenantId
                                            ? b.displayCode
                                            : b.tenantName}
                                        )
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-gray">
                                {t("period")}
                            </label>
                            <div className="inline-flex h-9 items-center rounded-xl border border-hairline bg-background p-0.5">
                                {(
                                    [
                                        { id: "today", label: t("today") },
                                        {
                                            id: "yesterday",
                                            label: t("yesterday"),
                                        },
                                        { id: "7d", label: t("days7") },
                                        { id: "30d", label: t("days30") },
                                    ] as const
                                ).map(p => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => a.applyPreset(p.id)}
                                        className={cn(
                                            "h-8 rounded-lg px-2.5 text-[12px] font-medium transition-colors",
                                            a.datePreset === p.id
                                                ? "bg-foreground text-background"
                                                : "text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-end gap-2">
                            <div>
                                <label className="mb-1 block text-[11px] font-medium text-slate-gray">
                                    {t("from")}
                                </label>
                                <Input
                                    type="date"
                                    value={a.startDate}
                                    max={a.endDate}
                                    onChange={e => {
                                        a.setStartDate(e.target.value);
                                        a.setDatePreset("custom");
                                    }}
                                    className="h-9 w-[140px] rounded-xl text-[12px]"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[11px] font-medium text-slate-gray">
                                    {t("to")}
                                </label>
                                <Input
                                    type="date"
                                    value={a.endDate}
                                    min={a.startDate}
                                    onChange={e => {
                                        a.setEndDate(e.target.value);
                                        a.setDatePreset("custom");
                                    }}
                                    className="h-9 w-[140px] rounded-xl text-[12px]"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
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
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-background px-3 text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50"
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
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-background px-3 text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50"
                                >
                                    <Eye className="size-3.5 text-primary" />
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
                            className="h-9 gap-1.5 rounded-xl px-3 text-[12px]"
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
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between text-slate-gray">
                        <span className="text-[12px] font-medium">
                            {t("periodSalesGmv")}
                        </span>
                        <TrendingUp className="size-4 text-emerald-500" />
                    </div>
                    <p className="mt-2 text-[22px] font-bold tracking-tight tabular-nums text-foreground">
                        {formatEtb(a.summary?.totalGmv ?? 0)}
                    </p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("avgPerActiveDay")}{" "}
                        <strong className="font-semibold text-foreground">
                            {formatEtb(a.summary?.avgDailyGmv ?? 0)}
                        </strong>
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between text-slate-gray">
                        <span className="text-[12px] font-medium">
                            {t("cashVsDigital")}
                        </span>
                        <Wallet className="size-4 text-blue-500" />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
                        <div>
                            <p className="text-[11px] text-slate-gray">
                                {t("cash")}
                            </p>
                            <p className="text-[16px] font-bold text-emerald-600 dark:text-emerald-400">
                                {formatEtb(a.summary?.cashVolume ?? 0)}{" "}
                                <span className="text-[11px] font-normal">
                                    ({a.cashPct}%)
                                </span>
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-[11px] text-slate-gray">
                                {t("digitalTransfer")}
                            </p>
                            <p className="text-[16px] font-bold text-blue-600 dark:text-blue-400">
                                {formatEtb(a.summary?.digitalVolume ?? 0)}{" "}
                                <span className="text-[11px] font-normal">
                                    ({a.digitalPct}%)
                                </span>
                            </p>
                        </div>
                    </div>
                    <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                            className="bg-emerald-500 transition-all"
                            style={{ width: `${a.cashPct}%` }}
                        />
                        <div
                            className="bg-blue-500 transition-all"
                            style={{ width: `${a.digitalPct}%` }}
                        />
                    </div>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between text-slate-gray">
                        <span className="text-[12px] font-medium">
                            {t("ordersBillsTableVisits")}
                        </span>
                        <Receipt className="size-4 text-amber-500" />
                    </div>
                    <p className="mt-2 text-[22px] font-bold tracking-tight tabular-nums text-foreground">
                        {a.summary?.totalBills ?? 0}{" "}
                        <span className="text-[13px] font-normal text-slate-gray">
                            {t("billsSummary", {
                                paid: a.summary?.paidBills ?? 0,
                                unpaid: a.summary?.unpaidBills ?? 0,
                            })}
                        </span>
                    </p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("ordersSummary", {
                            orders: a.summary?.totalOrders ?? 0,
                            sessions: a.summary?.totalTableSessions ?? 0,
                        })}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between text-slate-gray">
                        <span className="text-[12px] font-medium">
                            {t("liveActiveTablesStaff")}
                        </span>
                        <UtensilsCrossed className="size-4 text-primary" />
                    </div>
                    <p className="mt-2 text-[22px] font-bold tracking-tight tabular-nums text-foreground">
                        {a.summary?.activeTablesCount ?? 0}{" "}
                        <span className="text-[14px] font-normal text-slate-gray">
                            {t("tablesActiveNow", {
                                total: a.summary?.totalTablesCount ?? 0,
                            })}
                        </span>
                    </p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("staffOnDuty", {
                            staff: a.summary?.activeStaffShiftsCount ?? 0,
                        })}{" "}
                        · {t("drops")}{" "}
                        <strong className="font-semibold text-foreground">
                            {formatEtb(a.summary?.cashDropsVolume ?? 0)}
                        </strong>
                    </p>
                </div>
            </div>

            {a.branches.length > 1 ? (
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => a.setSelectedBranchId("")}
                        className={cn(
                            "rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors",
                            !a.selectedBranchId
                                ? "border-foreground bg-foreground text-background"
                                : "border-hairline bg-card text-foreground hover:bg-secondary",
                        )}
                    >
                        {t("allBranches", { count: a.branches.length })}
                    </button>
                    {a.branches.map(b => (
                        <button
                            key={b.id}
                            type="button"
                            onClick={() =>
                                a.setSelectedBranchId(
                                    a.selectedBranchId === b.id ? "" : b.id,
                                )
                            }
                            className={cn(
                                "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors",
                                a.selectedBranchId === b.id
                                    ? "border-foreground bg-foreground text-background"
                                    : "border-hairline bg-card text-foreground hover:bg-secondary",
                            )}
                        >
                            <span>{b.name}</span>
                            <span
                                className={cn(
                                    "rounded-full px-1.5 py-0.2 text-[10px]",
                                    a.selectedBranchId === b.id
                                        ? "bg-background/20 text-background"
                                        : "bg-secondary text-slate-gray",
                                )}
                            >
                                {a.t("branchTablesRatio", {
                                    active: b.activeTables,
                                    total: b.totalTables,
                                    gmv: formatEtb(b.periodGmv),
                                })}
                            </span>
                        </button>
                    ))}
                </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => a.setActiveSection("daily")}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition-colors",
                            a.activeSection === "daily"
                                ? "bg-foreground text-background"
                                : "text-slate-gray hover:bg-secondary hover:text-foreground",
                        )}
                    >
                        <Calendar className="size-3.5" />
                        <span>
                            {t("dailyBreakdownTab", {
                                count: a.dailyRows.length,
                            })}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => a.setActiveSection("tables")}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition-colors",
                            a.activeSection === "tables"
                                ? "bg-foreground text-background"
                                : "text-slate-gray hover:bg-secondary hover:text-foreground",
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
                            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition-colors",
                            a.activeSection === "movements"
                                ? "bg-foreground text-background"
                                : "text-slate-gray hover:bg-secondary hover:text-foreground",
                        )}
                    >
                        <Activity className="size-3.5" />
                        <span>
                            {t("allMovementsTab", {
                                count: a.movements.length,
                            })}
                        </span>
                    </button>
                </div>
            </div>
        </>
    );
}
