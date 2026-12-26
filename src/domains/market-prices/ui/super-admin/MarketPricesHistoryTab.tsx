"use client";

import { Calendar } from "lucide-react";
import { formatCalendarDateTime } from "@/hooks/useCalendarMode";
import { formatEtb } from "../MarketPriceWidgets";
import { MarketPageControls } from "./marketPricesShared";
import type { SuperAdminMarketPricesState } from "./useSuperAdminMarketPrices";

export function MarketPricesHistoryTab({
    m,
}: {
    m: SuperAdminMarketPricesState;
}) {
    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mr-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {m.t("history.dateRange")}
                        </span>
                        {(
                            [
                                {
                                    id: "today",
                                    label: m.t("history.presets.today"),
                                },
                                {
                                    id: "yesterday",
                                    label: m.t("history.presets.yesterday"),
                                },
                                {
                                    id: "7d",
                                    label: m.t("history.presets.week"),
                                },
                                {
                                    id: "30d",
                                    label: m.t("history.presets.month"),
                                },
                                {
                                    id: "all",
                                    label: m.t("history.presets.all"),
                                },
                                {
                                    id: "custom",
                                    label: m.t("history.presets.custom"),
                                },
                            ] as const
                        ).map(p => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                    m.setHistoryPage(1);
                                    m.setDatePreset(p.id);
                                }}
                                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                    m.datePreset === p.id
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {m.datePreset === "custom" ? (
                        <>
                            <div>
                                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                                    {m.t("history.fromDate")}
                                </label>
                                <input
                                    type="date"
                                    value={m.customDateFrom}
                                    onChange={e => {
                                        m.setHistoryPage(1);
                                        m.setCustomDateFrom(e.target.value);
                                    }}
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                                    {m.t("history.toDate")}
                                </label>
                                <input
                                    type="date"
                                    value={m.customDateTo}
                                    onChange={e => {
                                        m.setHistoryPage(1);
                                        m.setCustomDateTo(e.target.value);
                                    }}
                                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                                />
                            </div>
                        </>
                    ) : null}

                    <div>
                        <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                            {m.t("history.filterByItem")}
                        </label>
                        <select
                            value={m.historyItemId}
                            onChange={e => {
                                m.setHistoryPage(1);
                                m.setHistoryItemId(e.target.value);
                            }}
                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                        >
                            <option value="ALL">
                                {m.t("history.allItems")}
                            </option>
                            {m.items.map(i => (
                                <option key={i.id} value={i.id}>
                                    {i.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                            {m.t("history.filterByMarket")}
                        </label>
                        <select
                            value={m.historyMarketplaceId}
                            onChange={e => {
                                m.setHistoryPage(1);
                                m.setHistoryMarketplaceId(e.target.value);
                            }}
                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                        >
                            <option value="ALL">
                                {m.t("history.allMarkets")}
                            </option>
                            {m.marketplaces.map(mp => (
                                <option key={mp.id} value={mp.id}>
                                    {mp.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <MarketPageControls
                page={m.historyPage}
                pages={m.historyData?.totalPages ?? 1}
                setPage={m.setHistoryPage}
                label={m.t("pagination.historyTitle")}
            />
            {m.historyData?.summary ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-border bg-card p-3.5">
                        <div className="text-[11px] uppercase text-muted-foreground">
                            {m.t("history.recordsLabel")}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-foreground">
                            {m.historyData.summary.count}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-3.5">
                        <div className="text-[11px] uppercase text-muted-foreground">
                            {m.t("history.periodAvg")}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-foreground">
                            {formatEtb(m.historyData.summary.avgPrice)}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-3.5">
                        <div className="text-[11px] uppercase text-muted-foreground">
                            {m.t("history.lowest")}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {formatEtb(m.historyData.summary.minPrice)}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-3.5">
                        <div className="text-[11px] uppercase text-muted-foreground">
                            {m.t("history.highest")}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-rose-600 dark:text-rose-400">
                            {formatEtb(m.historyData.summary.maxPrice)}
                        </div>
                    </div>
                </div>
            ) : null}

            <div className="overflow-hidden rounded-2xl border border-border bg-card">
                {m.isLoadingHistory ? (
                    <div className="h-48 animate-pulse bg-card" />
                ) : (m.historyData?.entries?.length ?? 0) === 0 ? (
                    <div className="p-10 text-center text-sm text-muted-foreground">
                        {m.t("history.empty")}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">
                                        {m.t("history.colDateTime")}
                                    </th>
                                    <th className="px-4 py-3">
                                        {m.t("history.colItem")}
                                    </th>
                                    <th className="px-4 py-3">
                                        {m.t("history.colMarket")}
                                    </th>
                                    <th className="px-4 py-3">
                                        {m.t("history.colPrice")}
                                    </th>
                                    <th className="px-4 py-3">
                                        {m.t("history.colRecordedBy")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {m.historyData?.entries.map(entry => (
                                    <tr
                                        key={entry.id}
                                        className="hover:bg-muted/20"
                                    >
                                        <td className="px-4 py-2.5 text-xs font-mono text-muted-foreground whitespace-nowrap">
                                            {formatCalendarDateTime(
                                                entry.recordedAt,
                                                m.locale,
                                                m.calendarMode,
                                                true,
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="font-semibold text-foreground text-xs sm:text-sm">
                                                {entry.itemName}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                {entry.categoryName}{" "}
                                                {m.t("history.unitSep", {
                                                    unit: entry.unitCode,
                                                })}
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-xs font-medium text-foreground">
                                            {entry.marketplaceName}
                                        </td>
                                        <td className="px-4 py-2.5 font-mono font-bold text-foreground">
                                            {formatEtb(entry.price)}
                                        </td>
                                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                                            {entry.recordedByName ??
                                                m.t("history.systemUser")}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
