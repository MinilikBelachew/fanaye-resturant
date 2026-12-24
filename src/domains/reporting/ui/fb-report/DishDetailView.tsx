"use client";

import { ArrowLeft, Package, Receipt, Utensils } from "lucide-react";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import type {
    FbReportItemIngredient,
    FbReportItemOrderInstance,
    FbReportSoldItem,
} from "@/context/services/managerReportsApi";
import { imageForDish } from "@/domains/catalog/application/menuImages";
import { formatEtb } from "@/lib/money";
import { FB_REPORT_PAGE_SIZE } from "./fbReportFormat";

type DishDetailViewProps = {
    from: string;
    to: string;
    selectedDish: FbReportSoldItem;
    dishOrders: FbReportItemOrderInstance[];
    dishDetailPage: number;
    onPageChange: (page: number) => void;
    onBack: () => void;
    orderInstanceColumns: DataTableColumn<FbReportItemOrderInstance>[];
};

export function DishDetailView({
    from,
    to,
    selectedDish,
    dishOrders,
    dishDetailPage,
    onPageChange,
    onBack,
    orderInstanceColumns,
}: DishDetailViewProps) {
    const dishImage = imageForDish(selectedDish.name);
    const ingredientsList: FbReportItemIngredient[] =
        selectedDish.ingredients ?? [];

    return (
        <div className="space-y-6 animate-in fade-in duration-150">
            {/* 1. Header with Breadcrumb & Back Button */}
            <div className="flex items-center justify-between border-b border-hairline/80 pb-3 flex-wrap gap-3">
                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onBack}
                        className="h-8 gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Back to F&B Report</span>
                    </Button>
                    <div className="h-4 w-px bg-hairline" />
                    <div className="flex items-center gap-2.5">
                        {dishImage ? (
                            <div className="size-9 rounded-full overflow-hidden border border-hairline shrink-0 bg-muted/40 shadow-2xs">
                                <img
                                    src={dishImage}
                                    alt={selectedDish.name}
                                    className="size-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand">
                                <Utensils className="size-4" />
                            </div>
                        )}
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base font-semibold text-foreground tracking-tight">
                                    {selectedDish.name}
                                </h2>
                                <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground">
                                    {selectedDish.categoryName}
                                </span>
                                <span className="rounded border border-hairline px-2 py-0.5 text-[11px] text-muted-foreground">
                                    {selectedDish.station}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-xs text-muted-foreground font-mono">
                    Period:{" "}
                    <span className="text-foreground font-medium">
                        {from} → {to}
                    </span>
                </div>
            </div>

            {/* 2. Executive KPI Summary Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-hairline bg-card p-4 shadow-2xs">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Units Sold
                    </span>
                    <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-mono text-[16px] font-normal text-foreground sm:text-2xl sm:font-bold">
                            {selectedDish.quantitySold}
                        </span>
                        <span className="text-xs text-muted-foreground">
                            servings
                        </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground font-mono">
                        Price: {formatEtb(Number(selectedDish.unitPrice))} ea
                    </p>
                </div>

                <div className="rounded-xl border border-hairline bg-card p-4 shadow-2xs">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Gross Revenue
                    </span>
                    <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-mono text-[16px] font-normal text-foreground sm:text-2xl sm:font-bold">
                            {formatEtb(Number(selectedDish.revenue))}
                        </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                        Total sales recorded
                    </p>
                </div>

                <div className="rounded-xl border border-hairline bg-card p-4 shadow-2xs">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Total Recipe Cost
                    </span>
                    <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-mono text-[16px] font-normal text-foreground sm:text-2xl sm:font-bold">
                            {formatEtb(Number(selectedDish.cost))}
                        </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground font-mono">
                        Cost share:{" "}
                        {selectedDish.marginPct
                            ? (100 - selectedDish.marginPct).toFixed(1)
                            : 0}
                        %
                    </p>
                </div>

                <div className="rounded-xl border border-hairline bg-card p-4 shadow-2xs">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Net Gross Margin
                    </span>
                    <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-mono text-[16px] font-normal text-emerald-600 dark:text-emerald-400 sm:text-2xl sm:font-bold">
                            +{formatEtb(Number(selectedDish.profit))}
                        </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400 font-mono">
                        {selectedDish.marginPct}% profit margin
                    </p>
                </div>
            </div>

            {/* 3. SECTION 1: INGREDIENTS & RECIPE BREAKDOWN */}
            <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-hairline/80 pb-2.5">
                    <div className="flex items-center gap-2">
                        <Package className="size-4 text-amber-600 dark:text-amber-400" />
                        <div>
                            <h3 className="font-semibold text-sm text-foreground">
                                Ingredients & Recipe Breakdown
                            </h3>
                            <p className="text-[11.5px] text-muted-foreground">
                                Materials used per plate and total consumption
                                across all orders
                            </p>
                        </div>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">
                        {ingredientsList.length} ingredients
                    </span>
                </div>

                {ingredientsList.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-hairline text-[11px] font-medium uppercase tracking-wider text-muted-foreground bg-secondary/20">
                                    <th className="py-2 px-3">Ingredient</th>
                                    <th className="py-2 px-3 text-right">
                                        Per Serving
                                    </th>
                                    <th className="py-2 px-3 text-right">
                                        Unit Cost
                                    </th>
                                    <th className="py-2 px-3 text-right">
                                        Plate Cost
                                    </th>
                                    <th className="py-2 px-3 text-right font-semibold text-foreground">
                                        Total Consumed
                                    </th>
                                    <th className="py-2 px-3 text-right font-semibold text-foreground">
                                        Total Material Cost
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-hairline/60">
                                {ingredientsList.map((ing, idx) => (
                                    <tr
                                        key={idx}
                                        className="hover:bg-muted/20 transition-colors"
                                    >
                                        <td className="py-2.5 px-3 font-medium text-foreground">
                                            {ing.name}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                                            {ing.quantityPerServing} {ing.unit}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                                            {formatEtb(Number(ing.unitCost))}/
                                            {ing.unit}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono font-medium text-foreground">
                                            {formatEtb(
                                                Number(ing.costPerServing),
                                            )}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono font-medium text-foreground">
                                            {ing.totalQuantityUsed} {ing.unit}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono font-medium text-amber-700 dark:text-amber-300">
                                            {formatEtb(
                                                Number(ing.totalCostUsed),
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="py-6 text-center text-xs text-muted-foreground">
                        No recipe ingredients linked for this item in catalog.
                    </div>
                )}
            </div>

            {/* 4. SECTION 2: ORDER HISTORY, TABLES, WAITERS & RECEIPT PAYMENT INFO */}
            <div className="rounded-xl border border-hairline bg-card p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-hairline/80 pb-2.5">
                    <div className="flex items-center gap-2">
                        <Receipt className="size-4 text-blue-600 dark:text-blue-400" />
                        <div>
                            <h3 className="font-semibold text-sm text-foreground">
                                Service Records, Tables, Waiters & Receipts
                            </h3>
                            <p className="text-[11.5px] text-muted-foreground">
                                Chronological order instances with table,
                                waiter, receipt number, and payment status
                            </p>
                        </div>
                    </div>
                </div>

                <DataTable<FbReportItemOrderInstance>
                    columns={orderInstanceColumns}
                    data={dishOrders}
                    rowKey={row => row.id}
                    searchPlaceholder="Search orders by table, waiter, or receipt #..."
                    searchText={row =>
                        `${row.tableLabel} ${row.waiterName} ${row.billNumber ?? ""} ${row.paymentStatus ?? ""}`
                    }
                    pagination={{
                        page: dishDetailPage,
                        totalPages: Math.max(
                            1,
                            Math.ceil(dishOrders.length / FB_REPORT_PAGE_SIZE),
                        ),
                        total: dishOrders.length,
                        limit: FB_REPORT_PAGE_SIZE,
                        onPageChange: onPageChange,
                    }}
                    empty={
                        <div className="py-8 text-center text-xs text-muted-foreground">
                            No order instances found for this dish in the
                            selected date range.
                        </div>
                    }
                />
            </div>
        </div>
    );
}
