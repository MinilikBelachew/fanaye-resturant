"use client";

import {
    Boxes,
    ChefHat,
    PackageCheck,
    Truck,
    UtensilsCrossed,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type {
    InventoryBalanceRow,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { Link } from "@/i18n/navigation";
import { formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ActionRow, statusTone, type ActivityRow } from "./storeKeeperTypes";

export function StoreKeeperBottomGrid({
    isMainWarehouseStorekeeper,
    isNetwork,
    activityRows,
    lowStockItems,
    conversions,
}: {
    isMainWarehouseStorekeeper: boolean;
    isNetwork: boolean;
    activityRows: ActivityRow[];
    lowStockItems: InventoryBalanceRow[];
    conversions: InventoryUnitConversion[];
}) {
    const t = useTranslations("inventory");

    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
                <h2 className="text-[14px] font-semibold text-foreground">
                    {t("storeDashQuickActions")}
                </h2>
                <div className="space-y-2">
                    <ActionRow
                        href="/store/inventory"
                        icon={<Boxes className="size-5 text-primary" />}
                        title={t("categories.stockItems")}
                        hint={t("categoryHints.stockItems")}
                    />
                    <ActionRow
                        href="/store/inventory/receiving"
                        icon={
                            <PackageCheck className="size-5 text-emerald-600" />
                        }
                        title={t("categories.receivingAudit")}
                        hint={t("storeDashReceiveCard")}
                    />
                    <ActionRow
                        href="/store/inventory/materials"
                        icon={
                            <UtensilsCrossed className="size-5 text-amber-600" />
                        }
                        title={t("storeDashMaterialsCard")}
                        hint={t("storeCardBranchHint")}
                    />
                    {isMainWarehouseStorekeeper ? (
                        <ActionRow
                            href="/store/inventory/prep"
                            icon={
                                <ChefHat className="size-5 text-emerald-600" />
                            }
                            title={t("categories.centralPrep")}
                            hint={t("storeDashCentralPrepCard")}
                        />
                    ) : isNetwork ? (
                        <ActionRow
                            href="/store/inventory/transfers"
                            icon={<Truck className="size-5 text-sky-600" />}
                            title={t("categories.branchSupply")}
                            hint={t("requestSupplyHint")}
                        />
                    ) : null}
                </div>
            </div>

            <div className="space-y-3 lg:col-span-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-foreground">
                        {t("storeDashActivityTitle")}
                    </h2>
                    <Link
                        href={
                            isMainWarehouseStorekeeper
                                ? "/store/inventory/transfers"
                                : "/store/inventory/receiving"
                        }
                        className="text-[12px] font-medium text-primary hover:underline"
                    >
                        {t("storeDashViewAll")}
                    </Link>
                </div>
                {activityRows.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-[13px] text-slate-gray">
                        {t("storeDashActivityEmpty")}
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-hairline bg-card">
                        <div className="hidden grid-cols-[1.4fr_0.8fr_0.7fr_0.9fr] gap-2 border-b border-hairline px-4 py-2 text-[11px] font-medium uppercase tracking-wide text-slate-gray sm:grid">
                            <span>{t("colName")}</span>
                            <span>{t("colType")}</span>
                            <span>{t("colStatus")}</span>
                            <span>{t("colWhen")}</span>
                        </div>
                        <ul className="divide-y divide-hairline">
                            {activityRows.map(row => (
                                <li key={row.id}>
                                    <Link
                                        href={row.href}
                                        className="grid grid-cols-1 gap-1 px-4 py-3 transition-colors hover:bg-surface-ivory sm:grid-cols-[1.4fr_0.8fr_0.7fr_0.9fr] sm:items-center sm:gap-2"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-[13px] font-medium text-foreground">
                                                {row.title}
                                            </p>
                                            <p className="text-[11px] text-slate-gray">
                                                {row.meta}
                                            </p>
                                        </div>
                                        <span className="text-[12px] text-slate-gray">
                                            {row.kind === "handover"
                                                ? t("tabs.handovers")
                                                : row.kind === "station"
                                                  ? t("tabs.stationIssue")
                                                  : t(
                                                        "categories.branchSupply",
                                                    )}
                                        </span>
                                        <span
                                            className={cn(
                                                "inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                                statusTone(row.status),
                                            )}
                                        >
                                            {row.status}
                                        </span>
                                        <span className="text-[12px] tabular-nums text-slate-gray">
                                            {new Date(
                                                row.when,
                                            ).toLocaleDateString(undefined, {
                                                month: "short",
                                                day: "numeric",
                                            })}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            <div className="space-y-3 lg:col-span-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-foreground">
                        {t("storeDashLowStockList")}
                    </h2>
                    <Link
                        href="/store/inventory?lowStock=1"
                        className="text-[12px] font-medium text-primary hover:underline"
                    >
                        {t("tabs.stock")}
                    </Link>
                </div>
                {lowStockItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-[13px] text-slate-gray">
                        {t("storeDashNoLowStock")}
                    </div>
                ) : (
                    <div className="divide-y divide-hairline rounded-2xl border border-hairline bg-card">
                        {lowStockItems.map(item => (
                            <div
                                key={item.ingredientId}
                                className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                            >
                                <div className="min-w-0">
                                    <p className="truncate font-medium text-foreground">
                                        {item.name}
                                    </p>
                                    <p className="text-[11px] text-slate-gray">
                                        {t("colPar")}:{" "}
                                        {formatQty(item.parLevel)} {item.unit}
                                    </p>
                                </div>
                                <span className="shrink-0 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[12px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                                    {formatStockWithConversion(
                                        item.onHandQty,
                                        item.unit,
                                        conversions,
                                    )}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
