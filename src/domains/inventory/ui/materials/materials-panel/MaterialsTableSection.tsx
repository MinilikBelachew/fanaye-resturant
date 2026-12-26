"use client";

import {
    Boxes,
    Plus,
    RefreshCw,
    Search,
    SlidersHorizontal,
    Trash2,
    X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import type { InventoryMaterial } from "@/context/services/inventoryApi";
import { cn } from "@/lib/utils";
import { InventoryPager } from "../../board/InventoryPager";
import { MATERIAL_CATEGORIES } from "./materialPresets";

type StatsSummary = {
    totalItems: number;
    totalOnHand: number;
    totalIssued: number;
    totalLost: number;
};

type Props = {
    stats: StatsSummary;
    selectedCategory: string;
    onChangeCategory: (category: string) => void;
    searchQuery: string;
    onChangeSearchQuery: (query: string) => void;
    onRefresh: () => void;
    isFetching: boolean;
    canManageMaterials: boolean;
    onOpenAdd: () => void;
    isLoading: boolean;
    materials: InventoryMaterial[];
    page: number;
    totalCount: number;
    setPage: (page: number) => void;
    onAdjustStock: (item: InventoryMaterial) => void;
    onEditMaterial: (item: InventoryMaterial) => void;
    onArchiveMaterial: (item: InventoryMaterial) => void;
};

export function MaterialsTableSection({
    stats,
    selectedCategory,
    onChangeCategory,
    searchQuery,
    onChangeSearchQuery,
    onRefresh,
    isFetching,
    canManageMaterials,
    onOpenAdd,
    isLoading,
    materials,
    page,
    totalCount,
    setPage,
    onAdjustStock,
    onEditMaterial,
    onArchiveMaterial,
}: Props) {
    const t = useTranslations("inventory.materials");

    return (
        <>
            {/* Header KPI Strip (Clean & Minimal, 0 shadows) */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        {t("kpiCatalogItems")}
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-foreground">
                        {stats.totalItems}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {t("kpiRegisteredMaterials")}
                    </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        {t("kpiAvailableOnHand")}
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400">
                        {stats.totalOnHand}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {t("kpiReadyOutside")}
                    </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        {t("kpiCurrentlyOut")}
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-sky-600 dark:text-sky-400">
                        {stats.totalIssued}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {t("kpiIssuedWaiters")}
                    </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        {t("kpiRecordedLoss")}
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-rose-600 dark:text-rose-400">
                        {stats.totalLost}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {t("kpiShortfallsDamaged")}
                    </p>
                </div>
            </div>

            {/* Controls: category dropdown + search (categories are predefined) */}
            <div className="flex flex-wrap items-center gap-2">
                <label className="flex min-w-[10rem] flex-col gap-1">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                        {t("categoryLabel")}
                    </span>
                    <select
                        value={selectedCategory}
                        onChange={e => onChangeCategory(e.target.value)}
                        className="h-9 min-w-[11rem] rounded-md border border-hairline bg-background px-2 text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                    >
                        {MATERIAL_CATEGORIES.map(cat => (
                            <option key={cat.id || "ALL"} value={cat.id}>
                                {cat.id
                                    ? t(
                                          `categories.${cat.id}` as Parameters<
                                              typeof t
                                          >[0],
                                      )
                                    : t("categories.ALL")}
                            </option>
                        ))}
                    </select>
                </label>

                <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
                    <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                        {t("searchLabel")}
                    </span>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                        <input
                            type="text"
                            placeholder={t("searchPlaceholder")}
                            value={searchQuery}
                            onChange={e => onChangeSearchQuery(e.target.value)}
                            className="h-9 w-full rounded-md border border-hairline bg-background pl-8 pr-8 text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                        />
                        {searchQuery ? (
                            <button
                                type="button"
                                onClick={() => onChangeSearchQuery("")}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-gray hover:text-foreground"
                            >
                                <X className="size-3.5" />
                            </button>
                        ) : null}
                    </div>
                </div>

                <div className="ml-auto flex items-end gap-2 self-end">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onRefresh}
                        className="h-9 gap-1.5 border-hairline text-[13px] font-medium shadow-none"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                        />
                    </Button>

                    {canManageMaterials ? (
                        <Button
                            size="sm"
                            onClick={onOpenAdd}
                            className="h-9 gap-1.5 bg-brand px-3 text-[13px] font-medium text-white shadow-none hover:opacity-90"
                        >
                            <Plus className="size-3.5" />
                            <span>{t("addMaterial")}</span>
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* Materials Table / List */}
            {isLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/20 py-16 text-xs text-muted-foreground">
                    <RestorchSpinner className="size-4 " />
                    {t("loadingCatalog")}
                </div>
            ) : materials.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 bg-card/20 py-14 text-center">
                    <Boxes className="size-8 text-muted-foreground/40" />
                    <p className="text-xs font-medium text-foreground">
                        {t("noMaterialsFound")}
                    </p>
                    <p className="max-w-xs text-[11px] text-muted-foreground">
                        {searchQuery || selectedCategory
                            ? t("noMaterialsHint")
                            : t("noMaterialsEmptyHint")}
                    </p>
                    {canManageMaterials ? (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={onOpenAdd}
                            className="mt-2 h-7.5 gap-1.5 text-xs font-medium"
                        >
                            <Plus className="size-3.5" />
                            <span>{t("addFirstMaterial")}</span>
                        </Button>
                    ) : null}
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border/60 bg-card/20">
                    <table className="w-full min-w-[760px] text-xs">
                        <thead className="border-b border-border/50 bg-muted/20 text-[10px] text-muted-foreground">
                            <tr>
                                <th className="px-3.5 py-2.5 text-left font-medium">
                                    {t("colMaterial")}
                                </th>
                                <th className="px-3 py-2.5 text-left font-medium">
                                    {t("colCategory")}
                                </th>
                                <th className="px-3 py-2.5 text-center font-medium">
                                    {t("colType")}
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    {t("colAvailable")}
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    {t("colIssuedOut")}
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    {t("colLost")}
                                </th>
                                {canManageMaterials ? (
                                    <th className="px-3.5 py-2.5 text-right font-medium">
                                        {t("colActions")}
                                    </th>
                                ) : null}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                            {materials.map((item: InventoryMaterial) => (
                                <tr
                                    key={item.id}
                                    className="transition-colors hover:bg-muted/30"
                                >
                                    <td className="px-3.5 py-2.5">
                                        <div className="flex items-center gap-3">
                                            {item.imageUrl ? (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="size-9 shrink-0 rounded-lg border border-border/50 object-cover"
                                                />
                                            ) : (
                                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 text-muted-foreground">
                                                    <Boxes className="size-4" />
                                                </div>
                                            )}
                                            <div>
                                                <p className="font-medium text-foreground leading-snug">
                                                    {item.name}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    <span className="font-mono text-muted-foreground/80">
                                                        {item.code}
                                                    </span>
                                                    {item.amharicName && (
                                                        <span>
                                                            {" "}
                                                            · {item.amharicName}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <span className="inline-flex items-center rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 text-[10px] font-medium text-foreground">
                                            {item.category.replace(/_/g, " ")}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                        <span
                                            className={cn(
                                                "inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-medium",
                                                item.isReusable
                                                    ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                                                    : "border-border/60 bg-muted/30 text-muted-foreground",
                                            )}
                                        >
                                            {item.isReusable
                                                ? t("typeReturnable")
                                                : t("typeDisposable")}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span className="font-mono text-xs font-medium text-foreground">
                                            {item.onHandQty}
                                        </span>
                                        <span className="ml-1 text-[10px] text-muted-foreground">
                                            {item.unit}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span
                                            className={cn(
                                                "font-mono text-xs font-medium",
                                                Number(item.issuedQty) > 0
                                                    ? "text-sky-600 dark:text-sky-400"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {item.issuedQty}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span
                                            className={cn(
                                                "font-mono text-xs font-medium",
                                                Number(item.lostQty) > 0
                                                    ? "text-rose-600 dark:text-rose-400"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {item.lostQty}
                                        </span>
                                    </td>
                                    {canManageMaterials ? (
                                        <td className="px-3.5 py-2.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        onAdjustStock(item)
                                                    }
                                                    className="h-7 border-border/60 px-2 text-[11px] font-medium"
                                                    title={t(
                                                        "adjustStockTooltip",
                                                    )}
                                                >
                                                    <SlidersHorizontal className="size-3 mr-1" />
                                                    {t("stockBtn")}
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        onEditMaterial(item)
                                                    }
                                                    className="h-7 border-border/60 px-2 text-[11px] font-medium"
                                                >
                                                    {t("editBtn")}
                                                </Button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onArchiveMaterial(item)
                                                    }
                                                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600"
                                                    title={t("archiveTooltip")}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    ) : null}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <InventoryPager
                page={page}
                pages={Math.ceil(totalCount / 25)}
                setPage={setPage}
            />
        </>
    );
}
