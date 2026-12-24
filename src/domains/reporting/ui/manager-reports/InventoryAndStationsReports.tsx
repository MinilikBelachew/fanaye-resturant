"use client";

import { ChevronRight, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
    ManagerReportsData,
    ReportsPeriod,
} from "@/context/services/managerReportsApi";
import IngredientStockPanel from "@/domains/finance/ui/IngredientStockPanel";
import {
    InventoryMixDonut,
    InventoryWasteBarChart,
    StationPrepBarChart,
} from "@/domains/reporting/ui/ManagerReportCharts";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { ReportStatGrid, type TReports } from "./ReportStatGrid";

export function InventoryReport({
    data,
    t,
    period,
    from,
    to,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["inventory"]>;
    t: TReports;
    period?: ReportsPeriod;
    from?: string;
    to?: string;
    basePath: string;
}) {
    return (
        <>
            <ReportStatGrid
                items={[
                    {
                        label: t("inventory.cardStock"),
                        value: formatEtb(Number(data.totalStockValue)),
                        hint: t("inventory.skus", { count: data.skuCount }),
                        accent: true,
                    },
                    {
                        label: t("inventory.cardWaste"),
                        value: formatEtb(Number(data.wasteValue)),
                        hint: t("inventory.wasteQty", { qty: data.wasteQty }),
                    },
                    {
                        label: t("inventory.cardReceive"),
                        value: formatEtb(Number(data.receiveValue)),
                    },
                    {
                        label: t("inventory.cardLow"),
                        value: String(data.lowStockCount),
                    },
                ]}
            />
            <div className="grid gap-3 lg:grid-cols-2">
                <InventoryMixDonut
                    stockValue={Number(data.totalStockValue)}
                    wasteValue={Number(data.wasteValue)}
                    receiveValue={Number(data.receiveValue)}
                    title={t("charts.inventoryMix")}
                    subtitle={t("charts.inventoryMixDesc")}
                    empty={t("empty")}
                    labels={{
                        stock: t("inventory.cardStock"),
                        waste: t("inventory.cardWaste"),
                        receive: t("inventory.cardReceive"),
                    }}
                />
                <InventoryWasteBarChart
                    items={data.topWaste}
                    title={t("charts.wasteValue")}
                    subtitle={t("charts.wasteValueDesc")}
                    empty={t("inventory.noWaste")}
                    valueLabel={t("inventory.cardWaste")}
                />
            </div>
            <section className="rounded-2xl border border-hairline bg-card p-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-medium">
                        {t("inventory.topWaste")}
                    </h3>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-full text-[12px]"
                        asChild
                    >
                        <Link href={`${basePath}/inventory`}>
                            {t("openInventory")}
                            <ChevronRight className="size-3.5" />
                        </Link>
                    </Button>
                </div>
                {data.topWaste.length === 0 ? (
                    <p className="mt-8 text-center text-[13px] text-slate-gray">
                        {t("inventory.noWaste")}
                    </p>
                ) : (
                    <ul className="mt-3 divide-y divide-hairline">
                        {data.topWaste.map(item => (
                            <li
                                key={item.ingredientId}
                                className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                            >
                                <div>
                                    <p className="font-medium">{item.name}</p>
                                    <p className="text-[11px] text-slate-gray">
                                        {item.qty} {item.unit}
                                    </p>
                                </div>
                                <p className="font-semibold tabular-nums">
                                    {formatEtb(Number(item.value))}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* Ingredient stock drill-down table */}
            <section className="rounded-2xl border border-hairline bg-card p-4">
                <IngredientStockPanel
                    audience="manager"
                    period={
                        period === "day" ||
                        period === "week" ||
                        period === "month"
                            ? period
                            : undefined
                    }
                    {...(from && to ? { from, to } : {})}
                    detailBasePath={`${basePath}/reports/inventory`}
                />
            </section>
        </>
    );
}

export function StationsReport({
    data,
    t,
    basePath,
}: {
    data: NonNullable<ManagerReportsData["stations"]>;
    t: TReports;
    basePath: string;
}) {
    return (
        <>
            <ReportStatGrid
                items={[
                    {
                        label: t("stations.cardAvgPrep"),
                        value: `${data.avgPrepMinutes}m`,
                        accent: true,
                    },
                    {
                        label: t("stations.cardTickets"),
                        value: String(data.ticketsCompleted),
                    },
                    {
                        label: t("stations.cardDelayed"),
                        value: String(data.delayedCount),
                        hint: `${data.delayedRate}%`,
                    },
                    {
                        label: t("stations.cardCannot"),
                        value: String(data.cannotPrepareCount),
                    },
                ]}
            />
            <StationPrepBarChart
                rows={data.rows}
                title={t("charts.stationPrep")}
                subtitle={t("charts.stationPrepDesc")}
                empty={t("empty")}
                labels={{
                    prep: t("stations.cardAvgPrep"),
                    delayed: t("charts.delayedPct"),
                }}
            />
            <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                    <p className="text-[13px] font-medium">
                        {t("stations.tableTitle")}
                    </p>
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-full text-[12px]"
                        asChild
                    >
                        <Link href={`${basePath}/stations`}>
                            {t("openStations")}
                            <ChevronRight className="size-3.5" />
                        </Link>
                    </Button>
                </div>
                {data.rows.length === 0 ? (
                    <p className="px-4 py-10 text-center text-[13px] text-slate-gray">
                        {t("empty")}
                    </p>
                ) : (
                    <div className="divide-y divide-hairline">
                        {data.rows.map(row => (
                            <Link
                                key={row.stationId}
                                href={`${basePath}/stations/${row.stationId}`}
                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/30"
                            >
                                <div className="min-w-0">
                                    <p className="font-medium text-foreground">
                                        {row.stationName}
                                    </p>
                                    <p className="text-[12px] text-slate-gray">
                                        {row.ticketsCompleted}{" "}
                                        {t("stations.tickets")} ·{" "}
                                        {row.avgPrepMinutes}m{" "}
                                        {t("stations.avg")}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    {row.delayedCount > 0 ? (
                                        <Badge
                                            variant="warning"
                                            className="rounded-full"
                                        >
                                            <Clock3 className="mr-1 size-3" />
                                            {row.delayedRate}%
                                        </Badge>
                                    ) : (
                                        <Badge
                                            variant="success"
                                            className="rounded-full"
                                        >
                                            {t("stations.onTime")}
                                        </Badge>
                                    )}
                                    <ChevronRight className="size-3.5 text-slate-gray" />
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
