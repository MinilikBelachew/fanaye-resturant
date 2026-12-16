"use client";

import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Boxes,
    Building2,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Coffee,
    MapPin,
    Plus,
    RefreshCw,
    Search,
    ShieldAlert,
    Store,
    User,
    Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useListOutsideOrdersQuery,
    type DestinationType,
} from "@/context/services/outsideOrdersApi";
import NewOutsideOrderModal from "./NewOutsideOrderModal";
import OutsideOrderDetailModal from "./OutsideOrderDetailModal";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

type TabFilter = "all" | "active" | "materials_out" | "closed";

function destinationIcon(type: DestinationType | string) {
    switch (type) {
        case "BUILDING":
            return Building2;
        case "CAFE":
            return Coffee;
        case "KIOSK":
            return Store;
        default:
            return MapPin;
    }
}

function getDestinationTypeLabel(
    type: DestinationType | string,
    isAm: boolean,
) {
    if (isAm) {
        switch (type) {
            case "BUILDING":
                return "ህንጻ";
            case "CAFE":
                return "ካፌ";
            case "KIOSK":
                return "ኪዮስክ";
            default:
                return "አድራሻ";
        }
    }
    return type.toLowerCase().replace("_", " ");
}

export default function OutsideOrdersBoard({
    title,
    subtitle,
}: {
    title?: string;
    subtitle?: string;
}) {
    const isAm = useLocale() === "am";
    const displayTitle =
        title ?? (isAm ? "የውጭ ማድረሻ ትዕዛዞች" : "Outside Delivery Orders");
    const displaySubtitle =
        subtitle ??
        (isAm
            ? "ከሬስቶራንት ውጭ ማድረሻዎችን እና ተመላሽ እቃዎችን ይከታተሉ"
            : "Track off-premises deliveries and returnable materials");

    const [search, setSearch] = useState("");
    const [tab, setTab] = useState<TabFilter>("active");
    const [page, setPage] = useState(1);
    const ORDERS_PER_PAGE = 9;
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

    const {
        data: listRes,
        isLoading,
        refetch,
        isFetching,
    } = useListOutsideOrdersQuery();
    const orders = useMemo(() => listRes?.data ?? [], [listRes?.data]);

    // KPI stats
    const stats = useMemo(() => {
        let active = 0;
        let materialsOut = 0;
        let pendingAudit = 0;
        let closed = 0;

        for (const o of orders) {
            if (o.status === "CLOSED") {
                closed++;
            } else {
                active++;
            }
            if (o.requiresMaterialReturn && !o.materialsSummary.allReturned) {
                const issued = Number(o.materialsSummary.totalIssued) || 0;
                const returned = Number(o.materialsSummary.totalReturned) || 0;
                materialsOut += Math.max(0, issued - returned);
            }
            if (o.materialsSummary.hasDispute) {
                pendingAudit++;
            }
        }

        return { active, materialsOut, pendingAudit, closed };
    }, [orders]);

    // Filtering
    const filteredOrders = useMemo(() => {
        return orders.filter(o => {
            // Tab filter
            if (tab === "active" && o.status === "CLOSED") return false;
            if (tab === "closed" && o.status !== "CLOSED") return false;
            if (tab === "materials_out") {
                if (!o.requiresMaterialReturn || o.materialsSummary.allReturned)
                    return false;
            }

            // Search filter
            if (!search.trim()) return true;
            const q = search.toLowerCase();
            return (
                o.destinationName.toLowerCase().includes(q) ||
                (o.customerName && o.customerName.toLowerCase().includes(q)) ||
                (o.customerPhone && o.customerPhone.includes(q)) ||
                o.waiter.name.toLowerCase().includes(q)
            );
        });
    }, [orders, tab, search]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredOrders.length / ORDERS_PER_PAGE),
    );
    const paginatedOrders = useMemo(() => {
        const start = (page - 1) * ORDERS_PER_PAGE;
        return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
    }, [filteredOrders, page]);

    return (
        <div className="space-y-3 sm:space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                        {displayTitle}
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                        {displaySubtitle}
                    </p>
                </div>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="h-9 flex-1 gap-2 sm:flex-none"
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                isFetching && "animate-spin",
                            )}
                        />
                        <span className="sm:inline">
                            {isAm ? "አድስ" : "Refresh"}
                        </span>
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setIsCreateOpen(true)}
                        className="h-9 flex-1 gap-2 sm:flex-none"
                    >
                        <Plus className="size-4" />
                        {isAm ? "አዲስ ትዕዛዝ" : "New Order"}
                    </Button>
                </div>
            </div>

            {/* KPI Cards — compact on phones */}
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
                <div className="rounded-lg border bg-card p-2.5 transition-colors hover:border-sky-500/40 md:p-4">
                    <div className="flex items-center gap-2.5 md:gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 md:size-10">
                            <Building2 className="size-4 text-sky-600 md:size-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-lg font-semibold tabular-nums text-foreground md:text-2xl">
                                {stats.active}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground md:text-xs">
                                {isAm ? "ንቁ" : "Active"}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border bg-card p-2.5 transition-colors hover:border-amber-500/40 md:p-4">
                    <div className="flex items-center gap-2.5 md:gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 md:size-10">
                            <Boxes className="size-4 text-amber-600 md:size-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-lg font-semibold tabular-nums text-foreground md:text-2xl">
                                {stats.materialsOut}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground md:text-xs">
                                {isAm ? "የወጡ እቃዎች" : "Materials Out"}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border bg-card p-2.5 transition-colors hover:border-rose-500/40 md:p-4">
                    <div className="flex items-center gap-2.5 md:gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 md:size-10">
                            <ShieldAlert className="size-4 text-rose-600 md:size-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-lg font-semibold tabular-nums text-foreground md:text-2xl">
                                {stats.pendingAudit}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground md:text-xs">
                                {isAm ? "አለመግባባቶች" : "Disputes"}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border bg-card p-2.5 transition-colors hover:border-emerald-500/40 md:p-4">
                    <div className="flex items-center gap-2.5 md:gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 md:size-10">
                            <CheckCircle2 className="size-4 text-emerald-600 md:size-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-lg font-semibold tabular-nums text-foreground md:text-2xl">
                                {stats.closed}
                            </div>
                            <div className="truncate text-[10px] text-muted-foreground md:text-xs">
                                {isAm ? "የተጠናቀቁ" : "Completed"}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters & Search */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
                <div className="-mx-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    <button
                        type="button"
                        onClick={() => {
                            setTab("active");
                            setPage(1);
                        }}
                        className={cn(
                            "shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 sm:py-2 sm:text-sm",
                            tab === "active"
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted/40 text-muted-foreground hover:bg-muted",
                        )}
                    >
                        {isAm ? "ንቁ" : "Active"}{" "}
                        <span className="ml-0.5 text-[10px] opacity-75 sm:ml-1 sm:text-xs">
                            ({stats.active})
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setTab("materials_out");
                            setPage(1);
                        }}
                        className={cn(
                            "shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 sm:py-2 sm:text-sm",
                            tab === "materials_out"
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted/40 text-muted-foreground hover:bg-muted",
                        )}
                    >
                        {isAm ? "የወጡ እቃዎች" : "Materials Out"}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setTab("all");
                            setPage(1);
                        }}
                        className={cn(
                            "shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 sm:py-2 sm:text-sm",
                            tab === "all"
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted/40 text-muted-foreground hover:bg-muted",
                        )}
                    >
                        {isAm ? "ሁሉም" : "All"}{" "}
                        <span className="ml-0.5 text-[10px] opacity-75 sm:ml-1 sm:text-xs">
                            ({orders.length})
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setTab("closed");
                            setPage(1);
                        }}
                        className={cn(
                            "shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 sm:py-2 sm:text-sm",
                            tab === "closed"
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted/40 text-muted-foreground hover:bg-muted",
                        )}
                    >
                        {isAm ? "የተዘጉ" : "Closed"}{" "}
                        <span className="ml-0.5 text-[10px] opacity-75 sm:ml-1 sm:text-xs">
                            ({stats.closed})
                        </span>
                    </button>
                </div>

                <div className="relative w-full sm:w-72 md:w-80">
                    <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground sm:size-4" />
                    <Input
                        placeholder={
                            isAm
                                ? "መዳረሻ፣ ደንበኛ ወይም አስተናጋጅ ይፈልጉ..."
                                : "Search destination, customer, waiter..."
                        }
                        value={search}
                        onChange={e => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        className="h-9 pl-9 text-xs sm:h-10 sm:pl-10 sm:text-sm"
                    />
                </div>
            </div>

            {/* Orders Grid */}
            {isLoading ? (
                <div className="rounded-xl border bg-card px-4 py-10 text-center sm:p-16">
                    <RestorchSpinner className="size-6 mx-auto mb-3 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                        {isAm ? "ትዕዛዞች በመጫን ላይ..." : "Loading orders..."}
                    </p>
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-card px-4 py-10 text-center sm:p-16">
                    <Building2 className="mx-auto mb-3 size-9 text-muted-foreground/40 sm:mb-4 sm:size-12" />
                    <p className="text-sm font-medium text-foreground">
                        {isAm ? "ምንም ትዕዛዝ አልተገኘም" : "No orders found"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs">
                        {search
                            ? isAm
                                ? "ሌላ ፍለጋ ይሞክሩ"
                                : "Try a different search"
                            : isAm
                              ? "ለመጀመር የመጀመሪያውን የውጭ ትዕዛዝ ይፍጠሩ"
                              : "Create your first outside order to get started"}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {paginatedOrders.map(order => {
                        const Icon = destinationIcon(order.destinationType);
                        const isClosed = order.status === "CLOSED";
                        const matSummary = order.materialsSummary;

                        return (
                            <div
                                key={order.id}
                                onClick={() => setSelectedOrderId(order.id)}
                                className={cn(
                                    "group cursor-pointer rounded-xl border bg-card p-3.5 transition-all hover:border-primary-border hover:shadow-md sm:p-5",
                                    isClosed && "opacity-60",
                                )}
                            >
                                <div className="space-y-4">
                                    {/* Header */}
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 flex-1">
                                            <div className="size-11 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                                <Icon className="size-5 text-primary" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-semibold text-foreground truncate">
                                                    {order.destinationName}
                                                </h4>
                                                <p className="text-xs text-muted-foreground capitalize mt-0.5">
                                                    {getDestinationTypeLabel(
                                                        order.destinationType,
                                                        isAm,
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <span
                                            className={cn(
                                                "px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wide shrink-0",
                                                order.status === "OPEN"
                                                    ? "bg-sky-500/15 text-sky-700 dark:text-sky-400"
                                                    : order.status === "CLOSED"
                                                      ? "bg-muted text-muted-foreground"
                                                      : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                                            )}
                                        >
                                            {order.status === "OPEN"
                                                ? isAm
                                                    ? "ክፍት"
                                                    : "OPEN"
                                                : order.status === "CLOSED"
                                                  ? isAm
                                                      ? "ዝግ"
                                                      : "CLOSED"
                                                  : order.status}
                                        </span>
                                    </div>

                                    {/* Note */}
                                    {order.destinationNote && (
                                        <p className="text-xs text-muted-foreground line-clamp-2 italic">
                                            "{order.destinationNote}"
                                        </p>
                                    )}

                                    {/* Details */}
                                    <div className="space-y-2 text-xs">
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <User className="size-3.5 shrink-0" />
                                            <span className="truncate">
                                                {order.waiter.name}
                                            </span>
                                        </div>
                                        {order.customerName && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <MapPin className="size-3.5 shrink-0" />
                                                <span className="truncate">
                                                    {isAm ? "ለ፡ " : "For: "}{" "}
                                                    {order.customerName}
                                                </span>
                                            </div>
                                        )}
                                        {order.itemsCount > 0 && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Utensils className="size-3.5 shrink-0" />
                                                <span>
                                                    {order.itemsCount}{" "}
                                                    {order.itemsCount === 1
                                                        ? isAm
                                                            ? "ምግብ"
                                                            : "dish"
                                                        : isAm
                                                          ? "ምግቦች"
                                                          : "dishes"}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Materials & Bill Footer */}
                                    <div className="flex items-center justify-between pt-3 border-t">
                                        {order.requiresMaterialReturn ? (
                                            (Number(matSummary.totalIssued) ||
                                                0) === 0 ? (
                                                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                                                    <Boxes className="size-3.5" />
                                                    {isAm
                                                        ? "እቃ የለም"
                                                        : "No materials"}
                                                </span>
                                            ) : matSummary.allReturned ? (
                                                <span className="text-xs text-emerald-600 flex items-center gap-1.5 font-medium">
                                                    <CheckCircle2 className="size-3.5" />
                                                    {isAm
                                                        ? "ተመልሷል"
                                                        : "Returned"}
                                                </span>
                                            ) : matSummary.hasDispute ? (
                                                <span className="text-xs text-rose-500 flex items-center gap-1.5 font-medium">
                                                    <ShieldAlert className="size-3.5" />
                                                    {isAm
                                                        ? "አለመግባባት"
                                                        : "Dispute"}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-amber-600 flex items-center gap-1.5 font-medium">
                                                    <Boxes className="size-3.5" />
                                                    {Math.max(
                                                        0,
                                                        (Number(
                                                            matSummary.totalIssued,
                                                        ) || 0) -
                                                            (Number(
                                                                matSummary.totalReturned,
                                                            ) || 0),
                                                    )}{" "}
                                                    {isAm ? "የወጡ" : "out"}
                                                </span>
                                            )
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                {isAm
                                                    ? "ተጥሎ የሚቀር"
                                                    : "Disposable"}
                                            </span>
                                        )}

                                        {order.bill ? (
                                            <span className="text-sm font-semibold text-foreground">
                                                {formatEtb(
                                                    Number(
                                                        order.bill.totalAmount,
                                                    ),
                                                )}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                {isAm ? "ያልተከፈለ" : "Unbilled"}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex flex-col gap-2 border-t border-border/40 pt-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:pt-4">
                    <span className="text-muted-foreground">
                        {isAm
                            ? `ከ${filteredOrders.length} · ${(page - 1) * ORDERS_PER_PAGE + 1}–${Math.min(page * ORDERS_PER_PAGE, filteredOrders.length)}`
                            : `${(page - 1) * ORDERS_PER_PAGE + 1}–${Math.min(page * ORDERS_PER_PAGE, filteredOrders.length)} of ${filteredOrders.length}`}
                    </span>
                    <div className="flex items-center justify-between gap-1.5 sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            className="h-8 flex-1 gap-1 px-2.5 text-xs sm:flex-none"
                        >
                            <ChevronLeft className="size-3.5" />
                            {isAm ? "ቀዳሚ" : "Prev"}
                        </Button>
                        <span className="shrink-0 px-2 font-medium">
                            {page} / {totalPages}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages}
                            onClick={() =>
                                setPage(p => Math.min(totalPages, p + 1))
                            }
                            className="h-8 flex-1 gap-1 px-2.5 text-xs sm:flex-none"
                        >
                            {isAm ? "ቀጣይ" : "Next"}
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            )}

            {/* New Outside Order Modal */}
            {isCreateOpen && (
                <NewOutsideOrderModal
                    onClose={() => setIsCreateOpen(false)}
                    onSuccess={newId => {
                        setSelectedOrderId(newId);
                        void refetch();
                    }}
                />
            )}

            {/* Outside Order Detail Modal */}
            {selectedOrderId && (
                <OutsideOrderDetailModal
                    outsideOrderId={selectedOrderId}
                    onClose={() => {
                        setSelectedOrderId(null);
                        void refetch();
                    }}
                />
            )}
        </div>
    );
}
