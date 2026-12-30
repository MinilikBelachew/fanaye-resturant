"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    Building2,
    ChefHat,
    ChevronDown,
    ChevronUp,
    Clock3,
    Radio,
    Receipt,
    Search,
    UserRound,
    UtensilsCrossed,
    Users,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import {
    useGetSuperAdminLiveOpsQuery,
    type LiveOpsBranch,
    type LiveOpsOrder,
} from "@/context/services/superAdminApi";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

function statusTone(state: string): string {
    const s = state.toUpperCase();
    if (s === "READY" || s === "SERVED" || s === "DELIVERED" || s === "PAID") {
        return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    }
    if (
        s === "PREPARING" ||
        s === "IN_PROGRESS" ||
        s === "ACKNOWLEDGED" ||
        s === "PARTIAL"
    ) {
        return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    }
    if (s === "QUEUED" || s === "NEW" || s === "PENDING") {
        return "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300";
    }
    return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300";
}

function LiveOrderCard({
    order,
    t,
}: {
    order: LiveOpsOrder;
    t: ReturnType<typeof useTranslations<"superAdmin">>;
}) {
    const unpaidGap = Math.max(0, order.billTotal - order.amountPaid);
    return (
        <div
            className={cn(
                "rounded-xl border bg-background p-3.5 transition-colors",
                order.delayed
                    ? "border-rose-500/45 shadow-2xs"
                    : "border-hairline",
            )}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground">
                        {order.sourceLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <UserRound className="size-3.5 text-brand" />
                        <span>{t("liveOps.waiterLabel")}:</span>
                        <strong className="font-medium text-foreground">
                            {order.waiterName}
                        </strong>
                    </span>
                    <span
                        className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium",
                            order.delayed
                                ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                                : "border-hairline bg-secondary/60 text-muted-foreground",
                        )}
                    >
                        <Clock3 className="size-3" />
                        {order.delayed
                            ? t("liveOps.elapsedDelayed", {
                                  mins: order.elapsedMinutes,
                              })
                            : t("liveOps.elapsedMins", {
                                  mins: order.elapsedMinutes,
                              })}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                        {order.billNumber ? `${order.billNumber} · ` : ""}
                        {formatEtb(order.billTotal)}
                    </span>
                    <span
                        className={cn(
                            "rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase",
                            statusTone(order.billStatus),
                        )}
                    >
                        {order.billStatus}
                    </span>
                    {unpaidGap > 0 && order.billStatus === "PARTIAL" ? (
                        <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                            (
                            {t("liveOps.dueLabel", {
                                amt: formatEtb(unpaidGap),
                            })}
                            )
                        </span>
                    ) : null}
                </div>
            </div>

            <div className="divide-y divide-hairline rounded-lg border border-hairline bg-card/60">
                {order.items.map(item => (
                    <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                        <div className="min-w-0 flex-1">
                            <span className="font-mono font-semibold text-foreground">
                                {item.quantity}x
                            </span>{" "}
                            <span className="font-medium text-foreground">
                                {item.itemName}
                            </span>
                            {item.modifiers.length > 0 ? (
                                <span className="text-muted-foreground">
                                    {" "}
                                    ({item.modifiers.join(", ")})
                                </span>
                            ) : null}
                            {item.specialInstruction ? (
                                <span className="ml-1.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10.5px] text-amber-700 dark:text-amber-300">
                                    {item.specialInstruction}
                                </span>
                            ) : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[11px] text-muted-foreground">
                                {item.stationName}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                                {item.elapsedMinutes}m
                            </span>
                            <span
                                className={cn(
                                    "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                                    statusTone(item.state),
                                )}
                            >
                                {item.state}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function SuperAdminLiveOpsBoard() {
    const tHdr = useTranslations("pageHeaders");
    const t = useTranslations("superAdmin");
    const polling = usePollingOptions("live");

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [onlyLive, setOnlyLive] = useState(false);
    const [expandedOverrides, setExpandedOverrides] = useState<
        Record<string, boolean>
    >({});

    const { data, isLoading, isFetching, error, refetch } =
        useGetSuperAdminLiveOpsQuery(
            {
                page,
                limit: 20,
                ...(search.trim() ? { search: search.trim() } : {}),
                ...(onlyLive ? { onlyLive: "true" } : {}),
            },
            polling,
        );

    const summary = data?.summary;
    const branches = useMemo(() => data?.branches ?? [], [data?.branches]);
    const pagination = data?.pagination;

    const isBranchExpanded = (branch: LiveOpsBranch) => {
        if (branch.branchId in expandedOverrides) {
            return expandedOverrides[branch.branchId];
        }
        return (branch.activeOrders?.length ?? 0) > 0;
    };

    const toggleBranch = (branch: LiveOpsBranch) => {
        const next = !isBranchExpanded(branch);
        setExpandedOverrides(prev => ({
            ...prev,
            [branch.branchId]: next,
        }));
    };

    const setAllExpanded = (open: boolean) => {
        const next: Record<string, boolean> = {};
        branches.forEach(b => {
            next[b.branchId] = open;
        });
        setExpandedOverrides(next);
    };

    const preparingTotal = summary?.preparingItems ?? 0;
    const readyTotal = summary?.readyItems ?? 0;
    const delayedTotal = summary?.delayedItems ?? 0;
    const unpaidAmount = summary?.unpaidBillsAmount ?? 0;
    const staffClockedIn = summary?.activeStaffClockedIn ?? 0;

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={tHdr("platformEyebrow")}
                    title={tHdr("saLiveOpsTitle")}
                    description={tHdr("saLiveOpsDesc")}
                />
                <button
                    type="button"
                    onClick={() => void refetch()}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 self-start rounded-full border border-hairline bg-card px-3.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-secondary/60"
                >
                    <Radio
                        className={cn(
                            "size-3.5 text-emerald-500",
                            isFetching && "animate-pulse",
                        )}
                    />
                    {t("refresh")}
                </button>
            </div>

            {error ? (
                <div className="rounded-2xl border border-destructive-border bg-destructive-soft p-4 text-xs text-destructive">
                    {t("liveOps.errorLoadTelemetry")}
                </div>
            ) : null}

            {/* Upgraded 5 Live Telemetry KPI Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-brand/30 bg-gradient-to-br from-brand/10 via-card to-card p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("liveOps.kpiOpenOrders")}
                        </span>
                        <span className="flex size-8 items-center justify-center rounded-xl bg-brand/15 text-brand">
                            <UtensilsCrossed className="size-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground">
                        {isLoading ? "…" : (summary?.openOrders ?? 0)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("liveOps.kpiSessionsSub", {
                            count: summary?.openSessions ?? 0,
                        })}
                    </p>
                </div>

                <div
                    className={cn(
                        "rounded-2xl border bg-card p-4 shadow-2xs",
                        delayedTotal > 0
                            ? "border-rose-500/40"
                            : "border-hairline",
                    )}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("liveOps.kpiKdsLoad")}
                        </span>
                        <span
                            className={cn(
                                "flex size-8 items-center justify-center rounded-xl",
                                delayedTotal > 0
                                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                            )}
                        >
                            {delayedTotal > 0 ? (
                                <AlertTriangle className="size-4" />
                            ) : (
                                <ChefHat className="size-4" />
                            )}
                        </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <p className="font-mono text-2xl font-bold tracking-tight text-foreground">
                            {isLoading ? "…" : preparingTotal}
                        </p>
                        <span className="text-xs font-medium text-muted-foreground">
                            {t("liveOps.preparingWord")}
                        </span>
                        {delayedTotal > 0 ? (
                            <span className="ml-auto rounded-full bg-rose-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 dark:text-rose-300">
                                {t("liveOps.delayedCount", {
                                    count: delayedTotal,
                                })}
                            </span>
                        ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("liveOps.readyCountHint", { count: readyTotal })}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("liveOps.kpiUnpaidBills")}
                        </span>
                        <span className="flex size-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                            <Receipt className="size-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                        {isLoading ? "…" : formatEtb(unpaidAmount)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("liveOps.unpaidBillsCountHint", {
                            count: summary?.unpaidBills ?? 0,
                        })}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("liveOps.kpiStaffOnShift")}
                        </span>
                        <span className="flex size-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                            <Users className="size-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground">
                        {isLoading ? "…" : staffClockedIn}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("liveOps.kpiStaffHint")}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("liveOps.kpiLiveNetwork")}
                        </span>
                        <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <Building2 className="size-4" />
                        </span>
                    </div>
                    <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground">
                        {isLoading
                            ? "…"
                            : `${summary?.liveTenants ?? 0} / ${summary?.activeBranches ?? 0}`}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("liveOps.kpiNetworkHint")}
                    </p>
                </div>
            </div>

            {/* Template 2: Searchable Expandable Branch Accordions */}
            <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xs">
                <div className="flex flex-col gap-3 border-b border-hairline px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-[15px] font-semibold text-foreground">
                            {t("liveOps.branchNetworkTitle")}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            {t("liveOps.branchNetworkSubtitle")}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="search"
                                value={search}
                                onChange={e => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder={t("liveOps.searchPlaceholder")}
                                className="h-8 w-48 rounded-xl border border-hairline bg-background pr-2.5 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none sm:w-56"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setOnlyLive(v => !v);
                                setPage(1);
                            }}
                            className={cn(
                                "h-8 cursor-pointer rounded-xl border px-3 text-xs font-medium transition-colors",
                                onlyLive
                                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "border-hairline bg-background text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {t("liveOps.liveOnlyToggle")}
                        </button>

                        {branches.length > 0 ? (
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setAllExpanded(true)}
                                    className="h-8 cursor-pointer rounded-xl border border-hairline bg-background px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                                >
                                    {t("liveOps.expandAll")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAllExpanded(false)}
                                    className="h-8 cursor-pointer rounded-xl border border-hairline bg-background px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                                >
                                    {t("liveOps.collapseAll")}
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-xs text-muted-foreground">
                        <RestorchSpinner className="size-4" />
                        {t("liveOps.loadingLiveFloors")}
                    </div>
                ) : branches.length === 0 ? (
                    <p className="px-5 py-10 text-center text-xs text-muted-foreground">
                        {t("liveOps.emptyNoBranches")}
                    </p>
                ) : (
                    <div className="divide-y divide-hairline">
                        {branches.map(branch => {
                            const hot =
                                branch.openSessions > 0 ||
                                branch.openOrders > 0;
                            const isOpen = isBranchExpanded(branch);
                            const kds = branch.kds ?? {
                                queued: 0,
                                preparing: 0,
                                ready: 0,
                                delayed: 0,
                            };
                            const orders = branch.activeOrders ?? [];
                            return (
                                <div key={branch.branchId}>
                                    <div className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-secondary/30 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-semibold text-foreground">
                                                    {branch.branchName}
                                                </span>
                                                <Badge
                                                    variant={
                                                        hot
                                                            ? "success"
                                                            : "secondary"
                                                    }
                                                >
                                                    {hot
                                                        ? t("liveOps.badgeLive")
                                                        : t(
                                                              "liveOps.badgeQuiet",
                                                          )}
                                                </Badge>
                                                <span className="font-mono text-[11px] text-muted-foreground">
                                                    {branch.branchCode}
                                                </span>
                                                {kds.delayed > 0 ? (
                                                    <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 dark:text-rose-300">
                                                        {t(
                                                            "liveOps.delayedCount",
                                                            {
                                                                count: kds.delayed,
                                                            },
                                                        )}
                                                    </span>
                                                ) : null}
                                            </div>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                <Link
                                                    href={`/super-admin/tenants/${branch.tenantId}`}
                                                    className="font-medium text-foreground hover:underline"
                                                >
                                                    {branch.tenantName}
                                                </Link>
                                                {" · "}
                                                {t("liveOps.branchTableCount", {
                                                    count: branch.tableCount,
                                                })}
                                                {" · "}
                                                {t(
                                                    "liveOps.staffOnShiftCount",
                                                    {
                                                        count:
                                                            branch.clockedInStaff ??
                                                            0,
                                                    },
                                                )}
                                                {hot
                                                    ? ` · ${t(
                                                          "liveOps.kdsInline",
                                                          {
                                                              prep:
                                                                  kds.queued +
                                                                  kds.preparing,
                                                              ready: kds.ready,
                                                          },
                                                      )}`
                                                    : ""}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 text-xs">
                                            <span className="font-mono text-muted-foreground">
                                                {t("liveOps.metricSessions", {
                                                    count: branch.openSessions,
                                                })}
                                            </span>
                                            <span className="font-mono font-semibold text-foreground">
                                                {t("liveOps.metricOrders", {
                                                    count: branch.openOrders,
                                                })}
                                            </span>
                                            <span
                                                className={cn(
                                                    "font-mono",
                                                    (branch.unpaidAmount ?? 0) >
                                                        0
                                                        ? "font-semibold text-amber-700 dark:text-amber-300"
                                                        : "text-muted-foreground",
                                                )}
                                            >
                                                {formatEtb(
                                                    branch.unpaidAmount ?? 0,
                                                )}{" "}
                                                {t("liveOps.unpaidWord")}
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleBranch(branch)
                                                }
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-hairline bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand"
                                            >
                                                <span>
                                                    {isOpen
                                                        ? t("liveOps.hideBtn")
                                                        : t(
                                                              "liveOps.expandBtn",
                                                          )}
                                                </span>
                                                {isOpen ? (
                                                    <ChevronUp className="size-3.5" />
                                                ) : (
                                                    <ChevronDown className="size-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {isOpen ? (
                                        <div className="border-t border-hairline bg-secondary/20 px-5 py-4">
                                            {orders.length === 0 ? (
                                                <p className="rounded-xl border border-dashed border-hairline bg-card/60 px-4 py-6 text-center text-xs text-muted-foreground">
                                                    {t(
                                                        "liveOps.noOpenOrdersInBranch",
                                                    )}
                                                </p>
                                            ) : (
                                                <div className="space-y-2.5">
                                                    {orders.map(ord => (
                                                        <LiveOrderCard
                                                            key={ord.orderId}
                                                            order={ord}
                                                            t={t}
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>
                )}

                {(pagination?.totalPages ?? 1) > 1 ? (
                    <div className="flex items-center justify-between border-t border-hairline px-5 py-3 text-xs text-muted-foreground">
                        <span>
                            {t("liveOps.pageOf", {
                                page: pagination?.page ?? page,
                                total: pagination?.totalPages ?? 1,
                            })}
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                            >
                                {t("liveOps.prev")}
                            </button>
                            <button
                                type="button"
                                disabled={page >= (pagination?.totalPages ?? 1)}
                                onClick={() =>
                                    setPage(p =>
                                        Math.min(
                                            pagination?.totalPages ?? 1,
                                            p + 1,
                                        ),
                                    )
                                }
                                className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                            >
                                {t("liveOps.next")}
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
