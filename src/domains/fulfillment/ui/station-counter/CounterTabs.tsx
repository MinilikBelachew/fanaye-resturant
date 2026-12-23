import { ChevronLeft, ChevronRight, LayoutGrid, Table2 } from "lucide-react";
import DataTable from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import { type StationDirectOrderRow } from "@/context/services/stationsApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import CounterTabDetailCard from "./CounterTabDetailCard";
import { TABS_PAGE_SIZE, parseChairNumber } from "./counterCart";
import { type StationCounterState } from "./useStationCounter";

export default function CounterTabs({
    counter,
}: {
    counter: StationCounterState;
}) {
    const {
        t,
        refetch,
        requestingBill,
        assigningWaiter,
        setActiveTab,
        setTargetOutsideOrderId,
        setSelectedChair,
        selectedWaiterId,
        setSelectedWaiterId,
        setSelectedOrderId,
        mobileDetailOpen,
        setMobileDetailOpen,
        tabsView,
        setTabsView,
        tabsFilter,
        setTabsFilter,
        setTabsPage,
        waiters,
        filteredOrders,
        totalTabsPages,
        safeTabsPage,
        pagedCardOrders,
        selectedOrder,
        tabColumns,
        selectChair,
        handleAssignWaiterToTab,
        handleRequestBill,
    } = counter;
    return (
        <div className="space-y-4">
            {/* Filter pills + Cards / Table switch */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    {(
                        [
                            { key: "all", label: t("filterAll") },
                            { key: "open", label: t("filterOpen") },
                            { key: "paid", label: t("filterPaid") },
                        ] as const
                    ).map(f => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => {
                                setTabsFilter(f.key);
                                setTabsPage(1);
                            }}
                            className={cn(
                                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                                tabsFilter === f.key
                                    ? "border-primary bg-primary-soft text-primary"
                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <div className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-card p-1">
                    <button
                        type="button"
                        onClick={() => setTabsView("cards")}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                            tabsView === "cards"
                                ? "bg-foreground text-background"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <LayoutGrid className="size-3.5" />
                        {t("viewCards")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setTabsView("table")}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                            tabsView === "table"
                                ? "bg-foreground text-background"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <Table2 className="size-3.5" />
                        {t("viewTable")}
                    </button>
                </div>
            </div>

            <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
                {/* Left: Cards View OR Table View + Pagination */}
                <div className="min-w-0 space-y-3">
                    {tabsView === "table" ? (
                        <DataTable<StationDirectOrderRow>
                            columns={tabColumns}
                            data={filteredOrders}
                            rowKey={row => row.id}
                            showColumnToggle={false}
                            searchPlaceholder={t("searchTabsPlaceholder")}
                            searchText={row =>
                                `${row.destinationName} ${row.bill?.billNumber ?? ""} ${row.assignedOwner.displayName} ${row.items.map(i => i.itemName).join(" ")}`
                            }
                            rowClassName={row =>
                                selectedOrder?.id === row.id
                                    ? "bg-primary/5"
                                    : undefined
                            }
                            onRowClick={row => {
                                setSelectedOrderId(row.id);
                                setSelectedWaiterId("");
                                setMobileDetailOpen(true);
                            }}
                            pagination={{
                                page: safeTabsPage,
                                totalPages: totalTabsPages,
                                total: filteredOrders.length,
                                limit: TABS_PAGE_SIZE,
                                onPageChange: p => setTabsPage(p),
                            }}
                            empty={
                                <div className="py-10 text-center text-xs text-slate-gray">
                                    {t("noOrdersToday")}
                                </div>
                            }
                        />
                    ) : (
                        <>
                            <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                                {pagedCardOrders.map(order => {
                                    const isClosed = order.status === "CLOSED";
                                    const isPaid =
                                        isClosed ||
                                        order.bill?.status === "PAID";
                                    const isSelected =
                                        selectedOrder?.id === order.id;

                                    return (
                                        <button
                                            key={order.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedOrderId(order.id);
                                                setSelectedWaiterId("");
                                                setMobileDetailOpen(true);
                                            }}
                                            className={cn(
                                                "flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-left transition-all",
                                                isSelected
                                                    ? "border-primary bg-card ring-1 ring-primary/25 shadow-sm"
                                                    : "border-hairline bg-card hover:border-foreground/20",
                                            )}
                                        >
                                            <div className="flex w-full min-w-0 items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <h3 className="truncate text-[14px] font-semibold text-foreground">
                                                            {
                                                                order.destinationName
                                                            }
                                                        </h3>
                                                        <span
                                                            className={cn(
                                                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                                                                isPaid
                                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                                    : order.status ===
                                                                        "BILL_REQUESTED"
                                                                      ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                                                                      : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                                                            )}
                                                        >
                                                            {order.bill
                                                                ?.status ??
                                                                order.status}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 truncate text-xs text-slate-gray">
                                                        {order.isSelfOwned
                                                            ? t(
                                                                  "ownedByStation",
                                                              )
                                                            : t(
                                                                  "ownedByWaiter",
                                                                  {
                                                                      name: order
                                                                          .assignedOwner
                                                                          .displayName,
                                                                  },
                                                              )}
                                                    </p>
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <p className="text-[14px] font-bold text-foreground whitespace-nowrap">
                                                        {formatEtb(
                                                            Number(
                                                                order.bill
                                                                    ?.total ??
                                                                    order.estimatedTotal,
                                                            ),
                                                        )}
                                                    </p>
                                                    {order.bill ? (
                                                        <p className="text-[11px] text-slate-gray">
                                                            #
                                                            {
                                                                order.bill
                                                                    .billNumber
                                                            }
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5">
                                                {order.items
                                                    .slice(0, 4)
                                                    .map(it => (
                                                        <span
                                                            key={it.id}
                                                            className="rounded-lg border border-hairline bg-surface-ivory px-2 py-0.5 text-[11px] text-foreground"
                                                        >
                                                            {it.quantity}×{" "}
                                                            {it.itemName}
                                                        </span>
                                                    ))}
                                                {order.items.length > 4 ? (
                                                    <span className="rounded-lg bg-secondary px-2 py-0.5 text-[11px] text-slate-gray">
                                                        +
                                                        {order.items.length - 4}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {totalTabsPages > 1 ? (
                                <div className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-2.5 text-xs">
                                    <span className="text-slate-gray">
                                        {t("pageOf", {
                                            page: safeTabsPage,
                                            totalPages: totalTabsPages,
                                        })}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={safeTabsPage <= 1}
                                            onClick={() =>
                                                setTabsPage(
                                                    Math.max(
                                                        1,
                                                        safeTabsPage - 1,
                                                    ),
                                                )
                                            }
                                            className="h-8 rounded-xl px-2.5 text-xs"
                                        >
                                            <ChevronLeft className="mr-1 size-3.5" />
                                            {t("prevPage")}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                                safeTabsPage >= totalTabsPages
                                            }
                                            onClick={() =>
                                                setTabsPage(
                                                    Math.min(
                                                        totalTabsPages,
                                                        safeTabsPage + 1,
                                                    ),
                                                )
                                            }
                                            className="h-8 rounded-xl px-2.5 text-xs"
                                        >
                                            {t("nextPage")}
                                            <ChevronRight className="ml-1 size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            ) : null}
                        </>
                    )}
                </div>

                {/* Right (Desktop): Compact Payment & Waiter Handoff Workspace */}
                <div className="hidden min-w-0 lg:block lg:sticky lg:top-4">
                    {selectedOrder ? (
                        <CounterTabDetailCard
                            order={selectedOrder}
                            waiters={waiters}
                            selectedWaiterId={selectedWaiterId}
                            onSelectWaiter={setSelectedWaiterId}
                            requestingBill={requestingBill}
                            assigningWaiter={assigningWaiter}
                            onAddItems={order => {
                                const n = parseChairNumber(
                                    order.destinationName,
                                );
                                if (n != null) {
                                    selectChair(n);
                                } else {
                                    setSelectedChair(null);
                                    setTargetOutsideOrderId(order.id);
                                }
                                setActiveTab("order");
                            }}
                            onRequestBill={order =>
                                void handleRequestBill(order)
                            }
                            onAssignWaiter={order =>
                                void handleAssignWaiterToTab(order)
                            }
                            onPaymentSuccess={() => void refetch()}
                        />
                    ) : (
                        <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-xs text-slate-gray">
                            {t("selectTabHint")}
                        </div>
                    )}
                </div>

                {/* Mobile & Tablet (< lg): Compact Modal / Bottom Sheet */}
                {mobileDetailOpen && selectedOrder ? (
                    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 lg:hidden">
                        <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl sm:rounded-2xl">
                            <CounterTabDetailCard
                                order={selectedOrder}
                                waiters={waiters}
                                selectedWaiterId={selectedWaiterId}
                                onSelectWaiter={setSelectedWaiterId}
                                requestingBill={requestingBill}
                                assigningWaiter={assigningWaiter}
                                onAddItems={order => {
                                    setMobileDetailOpen(false);
                                    const n = parseChairNumber(
                                        order.destinationName,
                                    );
                                    if (n != null) {
                                        selectChair(n);
                                    } else {
                                        setSelectedChair(null);
                                        setTargetOutsideOrderId(order.id);
                                    }
                                    setActiveTab("order");
                                }}
                                onRequestBill={order =>
                                    void handleRequestBill(order)
                                }
                                onAssignWaiter={order =>
                                    void handleAssignWaiterToTab(order)
                                }
                                onPaymentSuccess={() => void refetch()}
                                onClose={() => setMobileDetailOpen(false)}
                            />
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
