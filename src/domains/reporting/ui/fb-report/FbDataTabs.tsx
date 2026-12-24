"use client";

import { Download } from "lucide-react";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import type {
    FbReportDailyVolume,
    FbReportHourlyPoint,
    FbReportItemOrderInstance,
    FbReportSoldItem,
    FbReportStockVarianceRow,
} from "@/context/services/managerReportsApi";
import { cn } from "@/lib/utils";
import { downloadCsv, FB_REPORT_PAGE_SIZE } from "./fbReportFormat";

export function SoldItemsTabPanel({
    from,
    to,
    soldItems,
    allCategoriesList,
    selectedCategory,
    onSelectCategory,
    filteredSoldItems,
    columns,
    page,
    onPageChange,
}: {
    from: string;
    to: string;
    soldItems: FbReportSoldItem[];
    allCategoriesList: string[];
    selectedCategory: string;
    onSelectCategory: (cat: string) => void;
    filteredSoldItems: FbReportSoldItem[];
    columns: DataTableColumn<FbReportSoldItem>[];
    page: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="space-y-4">
            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                    type="button"
                    onClick={() => onSelectCategory("all")}
                    className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-all cursor-pointer",
                        selectedCategory === "all"
                            ? "bg-foreground text-background shadow-2xs font-semibold"
                            : "bg-secondary/60 text-muted-foreground hover:text-foreground border border-hairline/60",
                    )}
                >
                    All Categories ({soldItems.length})
                </button>
                {allCategoriesList.map(cat => {
                    const count = soldItems.filter(
                        i => i.categoryName.toLowerCase() === cat.toLowerCase(),
                    ).length;
                    return (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => onSelectCategory(cat)}
                            className={cn(
                                "rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-all cursor-pointer",
                                selectedCategory.toLowerCase() ===
                                    cat.toLowerCase()
                                    ? "bg-foreground text-background shadow-2xs font-semibold"
                                    : "bg-secondary/60 text-muted-foreground hover:text-foreground border border-hairline/60",
                            )}
                        >
                            {cat} ({count})
                        </button>
                    );
                })}
            </div>

            {/* Data Table */}
            <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <div>
                        <h3 className="font-semibold text-sm text-foreground">
                            Sold Dishes & Drinks{" "}
                            {selectedCategory !== "all"
                                ? `· ${selectedCategory}`
                                : ""}
                        </h3>
                        <p className="text-[11.5px] text-muted-foreground">
                            Click any dish name or &quot;Inspect&quot; to open
                            its recipe ingredients and order receipts
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={filteredSoldItems.length === 0}
                        onClick={() =>
                            downloadCsv(
                                `fb-sold-items-${from}-to-${to}.csv`,
                                [
                                    "Item",
                                    "Category",
                                    "Station",
                                    "Qty",
                                    "Unit Price",
                                    "Revenue",
                                    "Recipe Cost",
                                    "Profit",
                                    "Margin %",
                                ],
                                filteredSoldItems.map(i => [
                                    i.name,
                                    i.categoryName,
                                    i.station,
                                    i.quantitySold,
                                    i.unitPrice,
                                    i.revenue,
                                    i.cost,
                                    i.profit,
                                    i.marginPct,
                                ]),
                            )
                        }
                        className="h-8 gap-1.5 text-xs"
                    >
                        <Download className="size-3.5" />
                        Export CSV
                    </Button>
                </div>

                <DataTable<FbReportSoldItem>
                    columns={columns}
                    data={filteredSoldItems}
                    rowKey={row => row.id || row.name}
                    searchPlaceholder="Search dishes by name or category..."
                    searchText={row =>
                        `${row.name} ${row.categoryName} ${row.station}`
                    }
                    pagination={{
                        page,
                        totalPages: Math.max(
                            1,
                            Math.ceil(
                                filteredSoldItems.length / FB_REPORT_PAGE_SIZE,
                            ),
                        ),
                        total: filteredSoldItems.length,
                        limit: FB_REPORT_PAGE_SIZE,
                        onPageChange,
                    }}
                    empty={
                        <div className="py-10 text-center text-xs text-muted-foreground">
                            No sold items recorded in this category for the
                            selected period.
                        </div>
                    }
                />
            </div>
        </div>
    );
}

export function DailyVolumeTabPanel({
    dailyVolumes,
    columns,
    page,
    onPageChange,
}: {
    dailyVolumes: FbReportDailyVolume[];
    columns: DataTableColumn<FbReportDailyVolume>[];
    page: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-hairline/80">
                <div>
                    <h3 className="font-semibold text-sm text-foreground">
                        Daily Volume & Velocity
                    </h3>
                    <p className="text-[11.5px] text-muted-foreground">
                        Day-by-day count of total items sold, food vs. drink
                        breakdown, and daily revenue
                    </p>
                </div>
            </div>

            <DataTable<FbReportDailyVolume>
                columns={columns}
                data={dailyVolumes}
                rowKey={row => row.date}
                searchPlaceholder="Filter by date..."
                searchText={row => `${row.date} ${row.displayDate}`}
                pagination={{
                    page,
                    totalPages: Math.max(
                        1,
                        Math.ceil(dailyVolumes.length / FB_REPORT_PAGE_SIZE),
                    ),
                    total: dailyVolumes.length,
                    limit: FB_REPORT_PAGE_SIZE,
                    onPageChange,
                }}
                empty={
                    <div className="py-10 text-center text-xs text-muted-foreground">
                        No daily volume recorded for this period.
                    </div>
                }
            />
        </div>
    );
}

export function OrderAuditTabPanel({
    from,
    to,
    selectedDateFilter,
    onClearDateFilter,
    filteredOrderInstances,
    columns,
    page,
    onPageChange,
}: {
    from: string;
    to: string;
    selectedDateFilter: string | null;
    onClearDateFilter: () => void;
    filteredOrderInstances: FbReportItemOrderInstance[];
    columns: DataTableColumn<FbReportItemOrderInstance>[];
    page: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="space-y-4">
            {selectedDateFilter && (
                <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-soft px-3 py-2 text-xs">
                    <span className="font-medium text-foreground">
                        Filtered by Date:
                    </span>
                    <span className="font-mono text-xs text-brand font-semibold">
                        {selectedDateFilter}
                    </span>
                    <button
                        type="button"
                        onClick={onClearDateFilter}
                        className="ml-auto text-xs font-medium text-brand hover:underline cursor-pointer"
                    >
                        Clear Filter ✕
                    </button>
                </div>
            )}

            <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline/80">
                    <div>
                        <h3 className="font-semibold text-sm text-foreground">
                            All Order Instances & Receipt Audit
                        </h3>
                        <p className="text-[11.5px] text-muted-foreground">
                            Chronological log of items ordered with table
                            location, waiter, order time, receipt number, and
                            payment status
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={filteredOrderInstances.length === 0}
                        onClick={() =>
                            downloadCsv(
                                `fb-order-audit-${from}-to-${to}.csv`,
                                [
                                    "Time",
                                    "Item",
                                    "Category",
                                    "Qty",
                                    "Total",
                                    "Location",
                                    "Server",
                                    "Bill #",
                                    "Payment",
                                ],
                                filteredOrderInstances.map(o => [
                                    o.confirmedAt,
                                    o.itemName,
                                    o.categoryName,
                                    o.quantity,
                                    o.totalPrice,
                                    o.tableLabel,
                                    o.waiterName,
                                    o.billNumber ?? "",
                                    o.paymentStatus ?? "",
                                ]),
                            )
                        }
                        className="h-8 gap-1.5 text-xs"
                    >
                        <Download className="size-3.5" />
                        Export CSV
                    </Button>
                </div>

                <DataTable<FbReportItemOrderInstance>
                    columns={columns}
                    data={filteredOrderInstances}
                    rowKey={row => row.id}
                    searchPlaceholder="Search by dish, waiter, table, or receipt #..."
                    searchText={row =>
                        `${row.itemName} ${row.tableLabel} ${row.waiterName} ${row.categoryName} ${row.billNumber ?? ""} ${row.paymentStatus ?? ""}`
                    }
                    pagination={{
                        page,
                        totalPages: Math.max(
                            1,
                            Math.ceil(
                                filteredOrderInstances.length /
                                    FB_REPORT_PAGE_SIZE,
                            ),
                        ),
                        total: filteredOrderInstances.length,
                        limit: FB_REPORT_PAGE_SIZE,
                        onPageChange,
                    }}
                    empty={
                        <div className="py-10 text-center text-xs text-muted-foreground">
                            No order items found matching the current criteria.
                        </div>
                    }
                />
            </div>
        </div>
    );
}

export function HourlyTabPanel({
    from,
    to,
    hourlyBreakdown,
    columns,
    page,
    onPageChange,
}: {
    from: string;
    to: string;
    hourlyBreakdown: FbReportHourlyPoint[];
    columns: DataTableColumn<FbReportHourlyPoint>[];
    page: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline/80">
                <div>
                    <h3 className="font-semibold text-sm text-foreground">
                        Peak Hours & Station Prep SLA
                    </h3>
                    <p className="text-[11.5px] text-muted-foreground">
                        Hour-by-hour demand volume, revenue, average prep speed,
                        and delayed items
                    </p>
                </div>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={hourlyBreakdown.length === 0}
                    onClick={() =>
                        downloadCsv(
                            `fb-peak-hours-${from}-to-${to}.csv`,
                            [
                                "Hour",
                                "Items",
                                "Revenue",
                                "Avg Prep (min)",
                                "Delayed",
                            ],
                            hourlyBreakdown.map(h => [
                                h.hourLabel,
                                h.itemCount,
                                h.revenue,
                                h.avgPrepMinutes ?? "",
                                h.delayedCount,
                            ]),
                        )
                    }
                    className="h-8 gap-1.5 text-xs"
                >
                    <Download className="size-3.5" />
                    Export CSV
                </Button>
            </div>

            <DataTable<FbReportHourlyPoint>
                columns={columns}
                data={hourlyBreakdown}
                rowKey={row => row.hourLabel}
                searchPlaceholder="Filter hour (e.g. 12:00)..."
                searchText={row => row.hourLabel}
                pagination={{
                    page,
                    totalPages: Math.max(
                        1,
                        Math.ceil(hourlyBreakdown.length / FB_REPORT_PAGE_SIZE),
                    ),
                    total: hourlyBreakdown.length,
                    limit: FB_REPORT_PAGE_SIZE,
                    onPageChange,
                }}
                empty={
                    <div className="py-10 text-center text-xs text-muted-foreground">
                        No hourly order data recorded for this period.
                    </div>
                }
            />
        </div>
    );
}

export function VarianceTabPanel({
    from,
    to,
    stockVariance,
    columns,
    page,
    onPageChange,
}: {
    from: string;
    to: string;
    stockVariance: FbReportStockVarianceRow[];
    columns: DataTableColumn<FbReportStockVarianceRow>[];
    page: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline/80">
                <div>
                    <h3 className="font-semibold text-sm text-foreground">
                        Theoretical vs. Actual Ingredient Usage (Variance)
                    </h3>
                    <p className="text-[11.5px] text-muted-foreground">
                        Compares expected recipe consumption against physical
                        count adjustments and logged wastage
                    </p>
                </div>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={stockVariance.length === 0}
                    onClick={() =>
                        downloadCsv(
                            `fb-stock-variance-${from}-to-${to}.csv`,
                            [
                                "Ingredient",
                                "Unit",
                                "Expected Usage",
                                "Logged Waste",
                                "Count Adjust",
                                "Actual Usage",
                                "Variance Qty",
                                "Variance Cost",
                            ],
                            stockVariance.map(v => [
                                v.name,
                                v.unit,
                                v.theoreticalQty,
                                v.wasteQty,
                                v.countAdjustQty,
                                v.actualQty,
                                v.varianceQty,
                                v.varianceCost,
                            ]),
                        )
                    }
                    className="h-8 gap-1.5 text-xs"
                >
                    <Download className="size-3.5" />
                    Export CSV
                </Button>
            </div>

            <DataTable<FbReportStockVarianceRow>
                columns={columns}
                data={stockVariance}
                rowKey={row => row.ingredientId}
                searchPlaceholder="Search ingredient..."
                searchText={row => `${row.name} ${row.unit}`}
                pagination={{
                    page,
                    totalPages: Math.max(
                        1,
                        Math.ceil(stockVariance.length / FB_REPORT_PAGE_SIZE),
                    ),
                    total: stockVariance.length,
                    limit: FB_REPORT_PAGE_SIZE,
                    onPageChange,
                }}
                empty={
                    <div className="py-10 text-center text-xs text-muted-foreground">
                        No ingredient consumption, waste, or count adjustments
                        logged in this period.
                    </div>
                }
            />
        </div>
    );
}
