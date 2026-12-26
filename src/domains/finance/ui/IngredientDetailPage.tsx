"use client";

import { use, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    ArrowLeft,
    CalendarRange,
    ChefHat,
    RefreshCw,
    Search,
    Truck,
    UserRound,
    UtensilsCrossed,
    X,
} from "lucide-react";

import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import {
    useGetFinanceInventoryItemOrdersQuery,
    useGetFinanceInventoryItemUsageQuery,
    type FinanceAudience,
    type FinancePeriod,
} from "../financeApi";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

function formatStockQty(value: number) {
    return (Math.round(value * 10000) / 10000).toLocaleString("en-US", {
        maximumFractionDigits: 4,
    });
}

type TabType = "orders" | "menu" | "vendors";

export default function IngredientDetailPage({
    params,
    searchParams,
    audience = "manager",
    backHref = "/manager/reports",
}: {
    params: Promise<{ ingredientId: string }>;
    searchParams?: Promise<{ period?: string; from?: string; to?: string }>;
    audience?: FinanceAudience;
    backHref?: string;
}) {
    const t = useTranslations("financeSummary.ingredientDetail");
    const { ingredientId } = use(params);
    const resolvedSearch = searchParams ? use(searchParams) : {};

    const initialPeriod: FinancePeriod =
        resolvedSearch.period === "day" ||
        resolvedSearch.period === "week" ||
        resolvedSearch.period === "month"
            ? resolvedSearch.period
            : "week";

    const [period, setPeriod] = useState<FinancePeriod>(initialPeriod);
    const [fromDate, setFromDate] = useState(resolvedSearch.from ?? "");
    const [toDate, setToDate] = useState(resolvedSearch.to ?? "");
    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>("orders");
    const [orderFilter, setOrderFilter] = useState("");

    const isCustomRange = Boolean(fromDate && toDate);

    const queryArgs = useMemo(
        () => ({
            audience,
            ingredientId,
            ...(isCustomRange ? { from: fromDate, to: toDate } : { period }),
        }),
        [audience, ingredientId, isCustomRange, fromDate, toDate, period],
    );

    const {
        data: usageData,
        isLoading: isUsageLoading,
        isFetching: isUsageFetching,
        refetch: refetchUsage,
    } = useGetFinanceInventoryItemUsageQuery(queryArgs);

    const {
        data: ordersData,
        isLoading: isOrdersLoading,
        isFetching: isOrdersFetching,
        refetch: refetchOrders,
    } = useGetFinanceInventoryItemOrdersQuery(queryArgs);

    const usage = usageData?.data;
    const orders = useMemo(() => ordersData?.data ?? [], [ordersData?.data]);
    const isRefreshing = isUsageFetching || isOrdersFetching;

    const filteredOrders = useMemo(() => {
        if (!orderFilter.trim()) return orders;
        const q = orderFilter.toLowerCase().trim();
        return orders.filter(
            o =>
                o.menuItemName.toLowerCase().includes(q) ||
                (o.waiterName && o.waiterName.toLowerCase().includes(q)) ||
                (o.tableDisplayName &&
                    o.tableDisplayName.toLowerCase().includes(q)) ||
                (o.orderId && o.orderId.toLowerCase().includes(q)),
        );
    }, [orders, orderFilter]);

    const totalOrdersIngredientQty = useMemo(() => {
        return orders.reduce(
            (sum, o) => sum + Number(o.ingredientQtyUsed || 0),
            0,
        );
    }, [orders]);

    const totalOrdersPlates = useMemo(() => {
        return orders.reduce((sum, o) => sum + Number(o.orderedQty || 0), 0);
    }, [orders]);

    const ingredientName =
        usage?.name ?? ordersData?.ingredientName ?? t("defaultName");
    const unit = usage?.unit ?? ordersData?.unit ?? t("defaultUnit");

    return (
        <DashboardFrame>
            {/* Top Navigation */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                    href={backHref}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-gray transition-colors hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    {t("backToReports")}
                </Link>

                {/* Period & Custom Date Picker */}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full border border-hairline bg-card p-0.5">
                        {(["day", "week", "month"] as const).map(p => (
                            <button
                                key={p}
                                type="button"
                                onClick={() => {
                                    setPeriod(p);
                                    setFromDate("");
                                    setToDate("");
                                }}
                                className={cn(
                                    "rounded-full px-3 py-1 text-[12px] font-medium transition-colors",
                                    !isCustomRange && period === p
                                        ? "bg-brand text-brand-foreground shadow-sm"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {p === "day"
                                    ? t("daily")
                                    : p === "week"
                                      ? t("weekly")
                                      : t("monthly")}
                            </button>
                        ))}
                    </div>

                    <div className="relative">
                        <Button
                            type="button"
                            variant={isCustomRange ? "default" : "outline"}
                            size="sm"
                            onClick={() => setDatePickerOpen(v => !v)}
                            className={cn(
                                "h-8 gap-1.5 rounded-full px-3 text-[12px] font-medium",
                                isCustomRange &&
                                    "bg-brand text-brand-foreground shadow-sm",
                            )}
                        >
                            <CalendarRange className="size-3.5" />
                            <span>
                                {isCustomRange
                                    ? `${fromDate} → ${toDate}`
                                    : t("customRange")}
                            </span>
                            {isCustomRange ? (
                                <span
                                    role="button"
                                    tabIndex={0}
                                    aria-label={t("clearRange")}
                                    onClick={e => {
                                        e.stopPropagation();
                                        setFromDate("");
                                        setToDate("");
                                        setDatePickerOpen(false);
                                    }}
                                    className="ml-1 inline-flex size-4 items-center justify-center rounded-full bg-black/10 hover:bg-black/20"
                                >
                                    <X className="size-3" />
                                </span>
                            ) : null}
                        </Button>
                        {datePickerOpen ? (
                            <div className="absolute right-0 top-10 z-50 rounded-2xl border border-hairline bg-card p-3 shadow-2xl">
                                <DualCalendarDatePicker
                                    from={fromDate}
                                    to={toDate}
                                    onApply={({ from, to }) => {
                                        setFromDate(from);
                                        setToDate(to);
                                        setDatePickerOpen(false);
                                    }}
                                    onClear={() => {
                                        setFromDate("");
                                        setToDate("");
                                        setDatePickerOpen(false);
                                    }}
                                />
                            </div>
                        ) : null}
                    </div>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            refetchUsage();
                            refetchOrders();
                        }}
                        disabled={isRefreshing}
                        className="h-8 gap-1.5 rounded-full px-3 text-[12px]"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isRefreshing && "animate-spin",
                            )}
                        />
                        {t("refresh")}
                    </Button>
                </div>
            </div>

            {/* Header Title & Breadcrumb */}
            <div className="mb-6 rounded-2xl border border-hairline bg-card p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-gray">
                            <span>{t("breadcrumbReports")}</span>
                            <span>/</span>
                            <span>{t("breadcrumbInventory")}</span>
                            <span>/</span>
                            <span className="text-brand">
                                {t("breadcrumbAudit")}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                {ingredientName}
                            </h1>
                            <Badge
                                variant="outline"
                                className="rounded-full text-[12px] font-normal"
                            >
                                {unit}
                            </Badge>
                            {usage?.unitCost ? (
                                <Badge
                                    variant="secondary"
                                    className="rounded-full text-[12px] font-normal tabular-nums"
                                >
                                    {t("costPrefix")}{" "}
                                    {formatEtb(Number(usage.unitCost))} / {unit}
                                </Badge>
                            ) : null}
                        </div>
                    </div>
                    {usage?.from && usage?.to ? (
                        <div className="rounded-xl border border-hairline bg-secondary/30 px-3 py-1.5 text-right">
                            <p className="text-[11px] font-medium text-slate-gray">
                                {t("auditWindow")}
                            </p>
                            <p className="text-[12px] font-semibold tabular-nums text-foreground">
                                {usage.from} → {usage.to}
                            </p>
                        </div>
                    ) : null}
                </div>
            </div>

            {/* KPI Cards: The Stock Bridge */}
            {isUsageLoading ? (
                <div className="flex items-center justify-center py-12 text-slate-gray">
                    <RestorchSpinner className="size-6 " />
                </div>
            ) : usage ? (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                        {/* Opening */}
                        <div className="rounded-xl border border-hairline bg-card p-3.5 shadow-xs">
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-gray">
                                {t("openingStock")}
                            </p>
                            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
                                {formatStockQty(usage.openingQty)}{" "}
                                <span className="text-xs font-normal text-slate-gray">
                                    {usage.unit}
                                </span>
                            </p>
                            <p className="text-[11px] tabular-nums text-slate-gray">
                                {formatEtb(Number(usage.openingValue))}
                            </p>
                        </div>

                        {/* Received */}
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 shadow-xs">
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-emerald-700 dark:text-emerald-400">
                                {t("receivedCard")}
                            </p>
                            <p className="mt-1 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                +{formatStockQty(usage.receivedQty)}{" "}
                                <span className="text-xs font-normal opacity-80">
                                    {usage.unit}
                                </span>
                            </p>
                            <p className="text-[11px] tabular-nums text-emerald-700/80 dark:text-emerald-400/80">
                                {formatEtb(Number(usage.receivedValue))}
                            </p>
                        </div>

                        {/* Consumed */}
                        <div className="rounded-xl border border-brand-border bg-brand-soft p-3.5 shadow-xs">
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-brand">
                                {t("consumedCard")}
                            </p>
                            <p className="mt-1 text-xl font-bold tabular-nums text-brand">
                                −{formatStockQty(usage.consumedQty)}{" "}
                                <span className="text-xs font-normal opacity-80">
                                    {usage.unit}
                                </span>
                            </p>
                            <p className="text-[11px] tabular-nums text-brand/80">
                                {formatEtb(Number(usage.consumedValue))}
                            </p>
                        </div>

                        {/* Waste */}
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 shadow-xs">
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-amber-700 dark:text-amber-400">
                                {t("wasteCard")}
                            </p>
                            <p className="mt-1 text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                                −{formatStockQty(usage.wasteQty)}{" "}
                                <span className="text-xs font-normal opacity-80">
                                    {usage.unit}
                                </span>
                            </p>
                            <p className="text-[11px] tabular-nums text-amber-700/80 dark:text-amber-400/80">
                                {formatEtb(Number(usage.wasteValue))}
                            </p>
                        </div>

                        {/* Closing */}
                        <div className="col-span-2 rounded-xl border border-hairline bg-card p-3.5 shadow-xs sm:col-span-1">
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-gray">
                                {t("closingCard")}
                            </p>
                            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
                                {formatStockQty(usage.closingQty)}{" "}
                                <span className="text-xs font-normal text-slate-gray">
                                    {usage.unit}
                                </span>
                            </p>
                            <p className="text-[11px] tabular-nums text-slate-gray">
                                {formatEtb(Number(usage.closingValue))}
                            </p>
                        </div>
                    </div>

                    {/* Stock Bridge Summary Strip */}
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-secondary/20 px-4 py-2.5 text-[12px] tabular-nums text-slate-gray">
                        <span className="font-semibold text-foreground">
                            {t("bridgeLabel")}
                        </span>
                        <span>
                            {t("startedWith", {
                                qty: formatStockQty(usage.openingQty),
                                unit: usage.unit,
                            })}
                        </span>
                        <span>→</span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                            {t("receivedWord", {
                                qty: formatStockQty(usage.receivedQty),
                            })}
                        </span>
                        <span>→</span>
                        <span className="text-brand">
                            {t("soldInOrders", {
                                qty: formatStockQty(usage.consumedQty),
                            })}
                        </span>
                        <span>→</span>
                        <span className="text-amber-600 dark:text-amber-400">
                            {t("wasteWord", {
                                qty: formatStockQty(usage.wasteQty),
                            })}
                        </span>
                        {usage.adjustedQty !== 0 ||
                        usage.transfersNetQty !== 0 ? (
                            <>
                                <span>→</span>
                                <span>
                                    {t("adjustmentsWord", {
                                        qty: formatStockQty(
                                            usage.transfersNetQty +
                                                usage.adjustedQty +
                                                usage.otherQty,
                                        ),
                                    })}
                                </span>
                            </>
                        ) : null}
                        <span>=</span>
                        <span className="font-bold text-foreground">
                            {t("closingWord", {
                                qty: formatStockQty(usage.closingQty),
                                unit: usage.unit,
                            })}
                        </span>
                    </div>
                </div>
            ) : null}

            {/* Navigation Tabs */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-2">
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab("orders")}
                        className={cn(
                            "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                            activeTab === "orders"
                                ? "bg-brand text-brand-foreground shadow-sm"
                                : "text-slate-gray hover:bg-secondary hover:text-foreground",
                        )}
                    >
                        <UtensilsCrossed className="size-3.5" />
                        <span>{t("tabOrders")}</span>
                        <Badge
                            variant={
                                activeTab === "orders" ? "secondary" : "outline"
                            }
                            className="rounded-full px-1.5 py-0 text-[10px]"
                        >
                            {orders.length}
                        </Badge>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("menu")}
                        className={cn(
                            "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                            activeTab === "menu"
                                ? "bg-brand text-brand-foreground shadow-sm"
                                : "text-slate-gray hover:bg-secondary hover:text-foreground",
                        )}
                    >
                        <ChefHat className="size-3.5" />
                        <span>{t("tabMenu")}</span>
                        <Badge
                            variant={
                                activeTab === "menu" ? "secondary" : "outline"
                            }
                            className="rounded-full px-1.5 py-0 text-[10px]"
                        >
                            {usage?.byMenu.length ?? 0}
                        </Badge>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("vendors")}
                        className={cn(
                            "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                            activeTab === "vendors"
                                ? "bg-brand text-brand-foreground shadow-sm"
                                : "text-slate-gray hover:bg-secondary hover:text-foreground",
                        )}
                    >
                        <Truck className="size-3.5" />
                        <span>{t("tabVendors")}</span>
                        <Badge
                            variant={
                                activeTab === "vendors"
                                    ? "secondary"
                                    : "outline"
                            }
                            className="rounded-full px-1.5 py-0 text-[10px]"
                        >
                            {usage?.receivedByVendor.length ?? 0}
                        </Badge>
                    </button>
                </div>

                {activeTab === "orders" && (
                    <div className="relative min-w-[240px]">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                        <input
                            type="search"
                            value={orderFilter}
                            onChange={e => setOrderFilter(e.target.value)}
                            placeholder={t("searchPlaceholder")}
                            className="h-8 w-full rounded-full border border-hairline bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-slate-gray focus:border-brand focus:outline-none"
                        />
                    </div>
                )}
            </div>

            {/* TAB CONTENT */}
            <div className="mt-4">
                {/* TAB 1: PER-ORDER BREAKDOWN */}
                {activeTab === "orders" && (
                    <div className="rounded-2xl border border-hairline bg-card shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
                            <div>
                                <h3 className="text-[13px] font-semibold text-foreground">
                                    {t("ordersAuditTitle")}
                                </h3>
                                <p className="text-[11px] text-slate-gray">
                                    {t("ordersAuditDesc")}
                                </p>
                            </div>
                            <div className="flex gap-4 text-[12px] tabular-nums text-slate-gray">
                                <span>
                                    {t("totalSoldLabel")}{" "}
                                    <strong className="text-foreground">
                                        {t("platesCount", {
                                            count: totalOrdersPlates,
                                        })}
                                    </strong>
                                </span>
                                <span>
                                    {t("depletedLabel")}{" "}
                                    <strong className="text-brand">
                                        {formatStockQty(
                                            totalOrdersIngredientQty,
                                        )}{" "}
                                        {unit}
                                    </strong>
                                </span>
                            </div>
                        </div>

                        {isOrdersLoading ? (
                            <div className="flex items-center justify-center py-12 text-slate-gray">
                                <RestorchSpinner className="size-5 " />
                            </div>
                        ) : filteredOrders.length === 0 ? (
                            <div className="py-12 text-center text-slate-gray">
                                <UtensilsCrossed className="mx-auto size-8 opacity-30" />
                                <p className="mt-2 text-[13px]">
                                    {orderFilter
                                        ? t("noMatchingOrders")
                                        : t("noOrdersDepleted")}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-[13px]">
                                    <thead>
                                        <tr className="border-b border-hairline bg-secondary/20 text-left text-[11px] uppercase tracking-[0.06em] text-slate-gray">
                                            <th className="px-4 py-2.5">
                                                {t("colDateTime")}
                                            </th>
                                            <th className="px-4 py-2.5">
                                                {t("colTable")}
                                            </th>
                                            <th className="px-4 py-2.5">
                                                {t("colWaiter")}
                                            </th>
                                            <th className="px-4 py-2.5">
                                                {t("colMenuItemSold")}
                                            </th>
                                            <th className="px-4 py-2.5 text-center">
                                                {t("colPlates")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colQtyUsed")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colCostAtTime")}
                                            </th>
                                            <th className="px-4 py-2.5 text-center">
                                                {t("colOrderId")}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-hairline">
                                        {filteredOrders.map(order => (
                                            <tr
                                                key={order.ledgerId}
                                                className="transition-colors hover:bg-secondary/30"
                                            >
                                                <td className="px-4 py-2.5 tabular-nums text-foreground">
                                                    <span className="font-medium">
                                                        {order.date}
                                                    </span>
                                                    <span className="ml-1.5 text-[11px] text-slate-gray">
                                                        {order.time}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    {order.tableDisplayName ? (
                                                        <Badge
                                                            variant="secondary"
                                                            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                                                        >
                                                            {
                                                                order.tableDisplayName
                                                            }
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-[12px] text-slate-gray">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                                        <UserRound className="size-3 text-slate-gray" />
                                                        {order.waiterName ||
                                                            t("staffFallback")}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 font-medium text-foreground">
                                                    {order.menuItemName}
                                                </td>
                                                <td className="px-4 py-2.5 text-center tabular-nums text-foreground">
                                                    {order.orderedQty}
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-brand">
                                                    {formatStockQty(
                                                        order.ingredientQtyUsed,
                                                    )}{" "}
                                                    <span className="text-[11px] font-normal text-slate-gray">
                                                        {order.ingredientUnit}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums text-slate-gray">
                                                    {formatEtb(
                                                        Number(
                                                            order.costAtTime,
                                                        ),
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5 text-center">
                                                    {order.orderId ? (
                                                        <span className="rounded bg-secondary/60 px-1.5 py-0.5 font-mono text-[11px] text-slate-gray">
                                                            #
                                                            {order.orderId.slice(
                                                                0,
                                                                6,
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-gray">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: MENU ITEM USAGE */}
                {activeTab === "menu" && (
                    <div className="rounded-2xl border border-hairline bg-card shadow-xs">
                        <div className="border-b border-hairline px-4 py-3">
                            <h3 className="text-[13px] font-semibold text-foreground">
                                {t("menuTitle")}
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                {t("menuDesc")}
                            </p>
                        </div>

                        {!usage?.byMenu || usage.byMenu.length === 0 ? (
                            <div className="py-12 text-center text-slate-gray">
                                <ChefHat className="mx-auto size-8 opacity-30" />
                                <p className="mt-2 text-[13px]">
                                    {t("noMenuConsumed")}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-[13px]">
                                    <thead>
                                        <tr className="border-b border-hairline bg-secondary/20 text-left text-[11px] uppercase tracking-[0.06em] text-slate-gray">
                                            <th className="px-4 py-2.5">
                                                {t("colMenuItem")}
                                            </th>
                                            <th className="px-4 py-2.5 text-center">
                                                {t("colPlatesSold")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colQtyConsumed")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colShare")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colTotalCost")}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-hairline">
                                        {usage.byMenu.map(item => (
                                            <tr
                                                key={
                                                    item.menuItemId ??
                                                    item.menuItemName
                                                }
                                                className="transition-colors hover:bg-secondary/30"
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    {item.menuItemName}
                                                </td>
                                                <td className="px-4 py-3 text-center tabular-nums text-foreground">
                                                    {item.plateCount}
                                                </td>
                                                <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                                                    {formatStockQty(
                                                        item.qtyConsumed,
                                                    )}{" "}
                                                    {usage.unit}
                                                </td>
                                                <td className="px-4 py-3 text-right tabular-nums text-slate-gray">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                                                            <div
                                                                className="h-full bg-brand"
                                                                style={{
                                                                    width: `${Math.min(100, item.share)}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="w-10 text-right">
                                                            {item.share}%
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                                                    {formatEtb(
                                                        Number(item.cost),
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 3: VENDOR RECEIVES */}
                {activeTab === "vendors" && (
                    <div className="rounded-2xl border border-hairline bg-card shadow-xs">
                        <div className="border-b border-hairline px-4 py-3">
                            <h3 className="text-[13px] font-semibold text-foreground">
                                {t("vendorsTitle")}
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                {t("vendorsDesc")}
                            </p>
                        </div>

                        {!usage?.receivedByVendor ||
                        usage.receivedByVendor.length === 0 ? (
                            <div className="py-12 text-center text-slate-gray">
                                <Truck className="mx-auto size-8 opacity-30" />
                                <p className="mt-2 text-[13px]">
                                    {t("noVendorReceives")}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-[13px]">
                                    <thead>
                                        <tr className="border-b border-hairline bg-secondary/20 text-left text-[11px] uppercase tracking-[0.06em] text-slate-gray">
                                            <th className="px-4 py-2.5">
                                                {t("colVendor")}
                                            </th>
                                            <th className="px-4 py-2.5 text-center">
                                                {t("colReceipts")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colQtyReceived")}
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                {t("colTotalAmount")}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-hairline">
                                        {usage.receivedByVendor.map(vendor => (
                                            <tr
                                                key={
                                                    vendor.vendorId ??
                                                    vendor.vendorName
                                                }
                                                className="transition-colors hover:bg-secondary/30"
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    {vendor.vendorName}
                                                </td>
                                                <td className="px-4 py-3 text-center tabular-nums text-slate-gray">
                                                    {t("invoiceCount", {
                                                        count: vendor.count,
                                                    })}
                                                </td>
                                                <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                    +
                                                    {formatStockQty(vendor.qty)}{" "}
                                                    {usage.unit}
                                                </td>
                                                <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                                                    {formatEtb(
                                                        Number(vendor.amount),
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </DashboardFrame>
    );
}
