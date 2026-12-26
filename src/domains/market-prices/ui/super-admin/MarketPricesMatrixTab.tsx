"use client";

import { Check, MapPin, ShoppingBasket } from "lucide-react";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import { formatCalendarDateTime } from "@/hooks/useCalendarMode";
import { TrendBadge, formatEtb } from "../MarketPriceWidgets";
import type { SuperAdminMarketPricesState } from "./useSuperAdminMarketPrices";

export function MarketPricesMatrixTab({
    m,
}: {
    m: SuperAdminMarketPricesState;
}) {
    if (!m.caps?.canUpdatePrices) {
        return (
            <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                {m.t("matrix.updatesDisabled")}
            </div>
        );
    }

    if (m.isLoadingItems) {
        return (
            <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
        );
    }

    if (m.activeItems.length === 0) {
        return (
            <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                {m.t("matrix.noActiveItems")}
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
                <span>
                    {m.t("matrix.instructions", {
                        saveBtn: m.t("actions.saveThisPage"),
                        enterKey: m.t("matrix.enterKey"),
                    })}
                </span>
                <span className="font-mono">
                    {m.t("matrix.itemsMarketsCount", {
                        items: m.activeItems.length,
                        markets: m.visibleMarketplaces.length,
                    })}
                </span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                        <tr>
                            <th className="sticky left-0 z-10 bg-muted/95 px-4 py-3 backdrop-blur-sm min-w-[210px]">
                                {m.t("matrix.colItem")}
                            </th>
                            <th className="px-4 py-3 whitespace-nowrap">
                                {m.t("matrix.colAvgTrend")}
                            </th>
                            {m.visibleMarketplaces.map(mp => (
                                <th
                                    key={mp.id}
                                    className="px-3 py-3 min-w-[155px] whitespace-nowrap"
                                >
                                    <span className="inline-flex items-center gap-1 text-foreground">
                                        <MapPin className="h-3 w-3 text-primary" />
                                        {mp.name}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {m.activeItems.map(item => {
                            const priceByMarket = new Map(
                                item.marketPrices.map(mp => [
                                    mp.marketplaceId,
                                    mp,
                                ]),
                            );
                            return (
                                <tr
                                    key={item.id}
                                    className="hover:bg-muted/20 transition-colors"
                                >
                                    <td className="sticky left-0 z-10 bg-card px-4 py-3">
                                        <div className="flex items-center gap-2.5">
                                            {item.photoUrl ? (
                                                <img
                                                    src={
                                                        filePublicUrl(
                                                            item.photoUrl,
                                                        ) ?? item.photoUrl
                                                    }
                                                    alt={item.name}
                                                    className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-primary-soft text-primary">
                                                    <ShoppingBasket className="h-4 w-4" />
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-foreground text-xs sm:text-sm">
                                                    {item.name}
                                                </p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {m.t("matrix.perUnit", {
                                                        unit: item.unit.code,
                                                    })}{" "}
                                                    · {item.category.name}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="flex flex-col items-start gap-1">
                                            <span className="font-mono font-bold text-foreground text-xs sm:text-sm">
                                                {formatEtb(item.averagePrice)}
                                            </span>
                                            <TrendBadge
                                                changePercent={
                                                    item.changePercent
                                                }
                                            />
                                        </div>
                                    </td>

                                    {m.visibleMarketplaces.map(mp => {
                                        const existing = priceByMarket.get(
                                            mp.id,
                                        );
                                        const key = `${item.id}:${mp.id}`;
                                        const draftVal =
                                            m.priceDrafts[key] ??
                                            (existing
                                                ? String(existing.price)
                                                : "");
                                        const isDirty =
                                            m.priceDrafts[key] !== undefined &&
                                            m.priceDrafts[key] !== "" &&
                                            Number(m.priceDrafts[key]) !==
                                                existing?.price;
                                        const isSavingThis =
                                            m.savingKey === key;

                                        return (
                                            <td
                                                key={mp.id}
                                                className="px-3 py-2.5"
                                            >
                                                <div className="flex items-center gap-1">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0.01"
                                                        value={draftVal}
                                                        onKeyDown={e => {
                                                            if (
                                                                e.key ===
                                                                "Enter"
                                                            ) {
                                                                e.preventDefault();
                                                                void m.handleSaveInlinePrice(
                                                                    item.id,
                                                                    mp.id,
                                                                    existing?.price,
                                                                );
                                                            }
                                                        }}
                                                        onChange={e =>
                                                            m.setPriceDrafts(
                                                                prev => ({
                                                                    ...prev,
                                                                    [key]: e
                                                                        .target
                                                                        .value,
                                                                }),
                                                            )
                                                        }
                                                        placeholder="ETB"
                                                        className={`w-24 rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm font-mono font-medium outline-none transition ${
                                                            isDirty
                                                                ? "border-orange-500 bg-orange-500/5 text-foreground ring-1 ring-orange-500/20"
                                                                : "border-border bg-background text-foreground focus:border-primary"
                                                        }`}
                                                    />
                                                    <button
                                                        type="button"
                                                        disabled={isSavingThis}
                                                        onClick={() =>
                                                            void m.handleSaveInlinePrice(
                                                                item.id,
                                                                mp.id,
                                                                existing?.price,
                                                            )
                                                        }
                                                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold transition ${
                                                            isDirty
                                                                ? "bg-primary text-primary-foreground hover:opacity-90"
                                                                : "border border-border bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
                                                        }`}
                                                        title={m.t(
                                                            "matrix.savePriceTitle",
                                                        )}
                                                    >
                                                        {isSavingThis ? (
                                                            "..."
                                                        ) : (
                                                            <Check className="h-3.5 w-3.5" />
                                                        )}
                                                    </button>
                                                </div>
                                                {existing ? (
                                                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                                        <span>
                                                            {formatCalendarDateTime(
                                                                existing.updatedAt,
                                                                m.locale,
                                                                m.calendarMode,
                                                                false,
                                                            )}
                                                        </span>
                                                        {existing.changePercent !==
                                                        null ? (
                                                            <span
                                                                className={
                                                                    existing.changePercent >
                                                                    0
                                                                        ? "text-rose-600 dark:text-rose-400"
                                                                        : existing.changePercent <
                                                                            0
                                                                          ? "text-emerald-600 dark:text-emerald-400"
                                                                          : ""
                                                                }
                                                            >
                                                                {existing.changePercent >
                                                                0
                                                                    ? "+"
                                                                    : ""}
                                                                {existing.changePercent.toFixed(
                                                                    1,
                                                                )}
                                                                %
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : null}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
