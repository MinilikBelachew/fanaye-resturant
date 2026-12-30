"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TenantActivityTableItem } from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
    categoryBadgeClass,
    MOVEMENT_CATEGORY_IDS,
} from "./tenantActivitySupport";
import type { TenantActivityBoardState } from "./useTenantActivityBoard";

export function TenantActivityTablesTab({
    a,
}: {
    a: TenantActivityBoardState;
}) {
    const { t } = a;
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="inline-flex items-center rounded-xl border border-hairline/70 bg-secondary/50 p-1">
                    {(
                        [
                            {
                                id: "all",
                                label: t("tableFilterAll", {
                                    count: a.totalTables,
                                }),
                            },
                            {
                                id: "occupied",
                                label: t("tableFilterOccupied", {
                                    count: a.occupied,
                                }),
                            },
                            {
                                id: "available",
                                label: t("tableFilterAvailable", {
                                    count: a.available,
                                }),
                            },
                        ] as const
                    ).map(f => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                                a.setTableFilter(f.id);
                                a.setTablesPage(1);
                            }}
                            className={cn(
                                "cursor-pointer rounded-lg px-3 py-1 text-xs font-medium transition-all",
                                a.tableFilter === f.id
                                    ? "border border-hairline/80 bg-card font-semibold text-foreground shadow-2xs"
                                    : "border border-transparent text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <div className="relative min-w-[240px]">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={a.tableSearch}
                        onChange={e => {
                            a.setTableSearch(e.target.value);
                            a.setTablesPage(1);
                        }}
                        placeholder={t("searchTablesPlaceholder")}
                        className="h-8 rounded-lg pl-8 text-xs"
                    />
                </div>
            </div>

            {a.filteredCount === 0 ? (
                <div className="rounded-2xl border border-hairline bg-card p-8 text-center text-[13px] text-slate-gray">
                    {t("noTablesMatch")}
                </div>
            ) : (
                <>
                    <div
                        className={cn(
                            "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
                            a.isFetching &&
                                "pointer-events-none opacity-60 transition-opacity",
                        )}
                    >
                        {a.paginatedTables.map(
                            (tblItem: TenantActivityTableItem) => (
                                <div
                                    key={tblItem.tableId}
                                    className={cn(
                                        "rounded-2xl border p-3.5 transition-colors",
                                        tblItem.status === "BILL_REQUESTED"
                                            ? "border-amber-500/40 bg-amber-500/5"
                                            : tblItem.isOccupied
                                              ? "border-emerald-500/40 bg-emerald-500/5"
                                              : "border-hairline bg-card",
                                    )}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[14px] font-bold text-foreground">
                                                    {tblItem.tableName}
                                                </span>
                                                {tblItem.isVip ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="border-amber-500/40 text-[10px] text-amber-600"
                                                    >
                                                        VIP
                                                    </Badge>
                                                ) : null}
                                            </div>
                                            <p className="text-[11px] text-slate-gray">
                                                {tblItem.branchName}
                                                {!a.effectiveTenantId
                                                    ? ` · ${tblItem.tenantName}`
                                                    : ""}
                                            </p>
                                        </div>
                                        <Badge
                                            variant={
                                                tblItem.isOccupied
                                                    ? "success"
                                                    : "secondary"
                                            }
                                            className="text-[10.5px]"
                                        >
                                            {tblItem.isOccupied
                                                ? t("occupied")
                                                : t("available")}
                                        </Badge>
                                    </div>

                                    <div className="mt-3 space-y-1 border-t border-hairline pt-2.5 text-[12px]">
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-gray">
                                                {t("waiter")}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {tblItem.waiterName ||
                                                    t("unassigned")}
                                            </span>
                                        </div>
                                        {tblItem.isOccupied ? (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-gray">
                                                        {t("ordersGuests")}
                                                    </span>
                                                    <span className="font-medium text-foreground">
                                                        {t("orderCount", {
                                                            count: tblItem.ordersCount,
                                                        })}
                                                        {tblItem.guestCount
                                                            ? ` ${t("guestCount", { count: tblItem.guestCount })}`
                                                            : ""}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-gray">
                                                        {t("runningBill")}
                                                    </span>
                                                    <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                        {formatEtb(
                                                            tblItem.runningBillTotal,
                                                        )}
                                                    </span>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex items-center justify-between text-slate-gray">
                                                <span>{t("session")}</span>
                                                <span>
                                                    {t("idleAvailable")}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ),
                        )}
                    </div>

                    {a.filteredCount > 0 ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card px-4 py-3">
                            <span className="text-[12px] text-slate-gray">
                                {t("showingTables", {
                                    start:
                                        (a.tablesPage - 1) * a.tablesPerPage +
                                        1,
                                    end: Math.min(
                                        a.tablesPage * a.tablesPerPage,
                                        a.filteredCount,
                                    ),
                                    total: a.filteredCount,
                                })}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-2.5 text-[12px]"
                                    disabled={a.tablesPage <= 1 || a.isFetching}
                                    onClick={() =>
                                        a.setTablesPage(p => Math.max(1, p - 1))
                                    }
                                >
                                    <ChevronLeft className="size-3.5 mr-1" />
                                    {t("previous")}
                                </Button>
                                <span className="px-2 font-mono text-[12px] text-muted-foreground">
                                    {t("pageOf", {
                                        page: a.tablesPage,
                                        total: a.totalTablePages,
                                    })}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-2.5 text-[12px]"
                                    disabled={
                                        a.tablesPage >= a.totalTablePages ||
                                        a.isFetching
                                    }
                                    onClick={() =>
                                        a.setTablesPage(p =>
                                            Math.min(a.totalTablePages, p + 1),
                                        )
                                    }
                                >
                                    {t("next")}
                                    <ChevronRight className="size-3.5 ml-1" />
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </>
            )}
        </div>
    );
}

export function TenantActivityMovementsTab({
    a,
}: {
    a: TenantActivityBoardState;
}) {
    const { t } = a;
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1">
                    {MOVEMENT_CATEGORY_IDS.map(catId => (
                        <button
                            key={catId}
                            type="button"
                            onClick={() => {
                                a.setMovementCategory(catId);
                                a.setMovementPage(1);
                            }}
                            className={cn(
                                "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                                a.movementCategory === catId
                                    ? "border-brand/40 bg-brand/10 text-brand"
                                    : "border-hairline bg-card text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {t(
                                `movementCategories.${catId}` as Parameters<
                                    typeof t
                                >[0],
                            )}
                        </button>
                    ))}
                </div>

                <div className="relative min-w-[240px]">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={a.movementSearch}
                        onChange={e => {
                            a.setMovementSearch(e.target.value);
                            a.setMovementPage(1);
                        }}
                        placeholder={t("filterMovementsPlaceholder")}
                        className="h-8 rounded-lg pl-8 text-xs"
                    />
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
                {a.movements.length === 0 ? (
                    <div className="p-8 text-center text-[13px] text-slate-gray">
                        {a.isLoading || a.isFetching
                            ? t("loadingMovements")
                            : t("noMovements")}
                    </div>
                ) : (
                    <>
                        <div
                            className={cn(
                                "divide-y divide-hairline",
                                a.isFetching &&
                                    "opacity-60 pointer-events-none transition-opacity",
                            )}
                        >
                            {a.movements.map(m => (
                                <div
                                    key={m.id}
                                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-secondary/40"
                                >
                                    <div className="flex min-w-0 items-start gap-3">
                                        <span
                                            className={cn(
                                                "mt-0.5 inline-flex shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                                                categoryBadgeClass(m.category),
                                            )}
                                        >
                                            {t(
                                                `movementCategories.${m.category}` as Parameters<
                                                    typeof t
                                                >[0],
                                            )}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-[13px] font-semibold text-foreground">
                                                {m.title}
                                            </p>
                                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                                {m.subtitle}
                                                {" · "}
                                                <span className="font-medium text-foreground">
                                                    {m.branchName}
                                                </span>
                                                {!a.effectiveTenantId
                                                    ? ` (${m.tenantName})`
                                                    : ""}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-4 text-right">
                                        {m.amount != null ? (
                                            <span className="font-mono text-[13px] font-bold tabular-nums text-foreground">
                                                {formatEtb(m.amount)}
                                            </span>
                                        ) : null}
                                        <div className="text-[11px] text-slate-gray">
                                            <p className="font-medium text-foreground">
                                                {m.actorName}
                                            </p>
                                            <p>
                                                {new Date(
                                                    m.timestamp,
                                                ).toLocaleString("en-GB", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-4 py-3 bg-card/60">
                            <div className="flex items-center gap-3 text-[12px] text-slate-gray">
                                <span>
                                    {t("showingMovements", {
                                        start:
                                            (a.movementPage - 1) *
                                                a.movementPageSize +
                                            1,
                                        end: Math.min(
                                            a.movementPage * a.movementPageSize,
                                            a.totalMovements,
                                        ),
                                        total: a.totalMovements,
                                    })}
                                </span>
                                <div className="flex items-center gap-1.5 pl-2 border-l border-hairline">
                                    <span className="text-[11px]">
                                        {t("perPage")}
                                    </span>
                                    {[15, 25, 50, 100].map(sz => (
                                        <button
                                            key={sz}
                                            type="button"
                                            onClick={() => {
                                                a.setMovementPageSize(sz);
                                                a.setMovementPage(1);
                                            }}
                                            className={cn(
                                                "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                                                a.movementPageSize === sz
                                                    ? "bg-foreground text-background font-semibold"
                                                    : "text-slate-gray hover:text-foreground hover:bg-secondary",
                                            )}
                                        >
                                            {sz}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-2.5 text-[12px]"
                                    disabled={
                                        a.movementPage <= 1 || a.isFetching
                                    }
                                    onClick={() =>
                                        a.setMovementPage(p =>
                                            Math.max(1, p - 1),
                                        )
                                    }
                                >
                                    <ChevronLeft className="size-3.5 mr-1" />
                                    {t("previous")}
                                </Button>
                                <span className="px-2 font-mono text-[12px] text-muted-foreground">
                                    {t("pageOf", {
                                        page: a.movementPage,
                                        total: a.totalMovementPages,
                                    })}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-2.5 text-[12px]"
                                    disabled={
                                        a.movementPage >=
                                            a.totalMovementPages || a.isFetching
                                    }
                                    onClick={() =>
                                        a.setMovementPage(p =>
                                            Math.min(
                                                a.totalMovementPages,
                                                p + 1,
                                            ),
                                        )
                                    }
                                >
                                    {t("next")}
                                    <ChevronRight className="size-3.5 ml-1" />
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
