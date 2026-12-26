"use client";

import { Layers, Pencil, ShoppingBasket, Store, Tag } from "lucide-react";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import { formatEtb } from "../MarketPriceWidgets";
import type { SuperAdminMarketPricesState } from "./useSuperAdminMarketPrices";

export function MarketItemsTab({ m }: { m: SuperAdminMarketPricesState }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                        <tr>
                            <th className="px-4 py-3">
                                {m.t("itemsTab.colItem")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("itemsTab.colCategoryUnit")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("itemsTab.colAvgPrice")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("itemsTab.colLanding")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("itemsTab.colStatus")}
                            </th>
                            <th className="px-4 py-3 text-right">
                                {m.t("itemsTab.colAction")}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {m.items.map(item => (
                            <tr key={item.id} className="hover:bg-muted/20">
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        {item.photoUrl ? (
                                            <img
                                                src={
                                                    filePublicUrl(
                                                        item.photoUrl,
                                                    ) ?? item.photoUrl
                                                }
                                                alt={item.name}
                                                className="h-10 w-10 rounded-xl border border-border object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-primary-soft text-primary">
                                                <ShoppingBasket className="h-4 w-4" />
                                            </div>
                                        )}
                                        <div className="font-medium text-foreground">
                                            {item.name}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                    <div>{item.category.name}</div>
                                    <div>
                                        {m.t("itemsTab.perUnit", {
                                            unit: item.unit.label,
                                        })}
                                    </div>
                                </td>
                                <td className="px-4 py-3 font-semibold text-foreground">
                                    {formatEtb(item.averagePrice)}
                                </td>
                                <td className="px-4 py-3 text-xs">
                                    {item.isFeaturedOnLanding ? (
                                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-600">
                                            {m.t("itemsTab.featured")}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            {m.t("itemsTab.standard")}
                                        </span>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-xs">
                                    {item.isActive ? (
                                        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-medium text-primary">
                                            {m.t("itemsTab.active")}
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground">
                                            {m.t("itemsTab.inactive")}
                                        </span>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <button
                                        type="button"
                                        onClick={() => m.openEditItem(item)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                                    >
                                        <Pencil className="h-3 w-3" />
                                        {m.t("itemsTab.edit")}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export function MarketTaxonomyTab({ m }: { m: SuperAdminMarketPricesState }) {
    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Store className="h-4 w-4 text-primary" />
                    {m.t("taxonomyTab.marketplacesTitle")}
                </h3>
                <form
                    onSubmit={e => void m.handleAddMarketplace(e)}
                    className="mt-3 space-y-2"
                >
                    <input
                        type="text"
                        required
                        value={m.newMarketName}
                        onChange={e => m.setNewMarketName(e.target.value)}
                        placeholder={m.t("taxonomyTab.marketPlaceholder")}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={m.newMarketArea}
                            onChange={e => m.setNewMarketArea(e.target.value)}
                            placeholder={m.t("taxonomyTab.areaPlaceholder")}
                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                        />
                        <button
                            type="submit"
                            className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                        >
                            {m.t("taxonomyTab.add")}
                        </button>
                    </div>
                </form>
                <div className="mt-4 space-y-2">
                    {m.marketplaces.map(mp => (
                        <div
                            key={mp.id}
                            className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs"
                        >
                            <div>
                                <div className="font-semibold text-foreground">
                                    {mp.name}
                                </div>
                                {mp.area ? (
                                    <div className="text-muted-foreground">
                                        {mp.area}
                                    </div>
                                ) : null}
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    void m.updateMarketplace({
                                        id: mp.id,
                                        isActive: !mp.isActive,
                                    })
                                }
                                className={`rounded-full px-2.5 py-0.5 font-medium ${
                                    mp.isActive
                                        ? "bg-emerald-500/10 text-emerald-600"
                                        : "bg-muted text-muted-foreground"
                                }`}
                            >
                                {mp.isActive
                                    ? m.t("taxonomyTab.active")
                                    : m.t("taxonomyTab.hidden")}
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Tag className="h-4 w-4 text-primary" />
                    {m.t("taxonomyTab.categoriesTitle")}
                </h3>
                <form
                    onSubmit={e => void m.handleAddCategory(e)}
                    className="mt-3 flex gap-2"
                >
                    <input
                        type="text"
                        required
                        value={m.newCatName}
                        onChange={e => m.setNewCatName(e.target.value)}
                        placeholder={m.t("taxonomyTab.categoryPlaceholder")}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                    <button
                        type="submit"
                        className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                    >
                        {m.t("taxonomyTab.add")}
                    </button>
                </form>
                <div className="mt-4 space-y-2">
                    {m.categories.map(cat => (
                        <div
                            key={cat.id}
                            className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs"
                        >
                            <span className="font-semibold text-foreground">
                                {cat.name}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    void m.updateCategory({
                                        id: cat.id,
                                        isActive: !cat.isActive,
                                    })
                                }
                                className={`rounded-full px-2.5 py-0.5 font-medium ${
                                    cat.isActive
                                        ? "bg-emerald-500/10 text-emerald-600"
                                        : "bg-muted text-muted-foreground"
                                }`}
                            >
                                {cat.isActive
                                    ? m.t("taxonomyTab.active")
                                    : m.t("taxonomyTab.hidden")}
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
                <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Layers className="h-4 w-4 text-primary" />
                    {m.t("taxonomyTab.unitsTitle")}
                </h3>
                <form
                    onSubmit={e => void m.handleAddUnit(e)}
                    className="mt-3 space-y-2"
                >
                    <input
                        type="text"
                        required
                        value={m.newUnitCode}
                        onChange={e => m.setNewUnitCode(e.target.value)}
                        placeholder={m.t("taxonomyTab.unitCodePlaceholder")}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                    <div className="flex gap-2">
                        <input
                            type="text"
                            required
                            value={m.newUnitLabel}
                            onChange={e => m.setNewUnitLabel(e.target.value)}
                            placeholder={m.t(
                                "taxonomyTab.unitLabelPlaceholder",
                            )}
                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                        />
                        <button
                            type="submit"
                            className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                        >
                            {m.t("taxonomyTab.add")}
                        </button>
                    </div>
                </form>
                <div className="mt-4 space-y-2">
                    {m.units.map(u => (
                        <div
                            key={u.id}
                            className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs"
                        >
                            <div>
                                <span className="font-semibold text-foreground">
                                    {u.code}
                                </span>{" "}
                                <span className="text-muted-foreground">
                                    — {u.label}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    void m.updateUnit({
                                        id: u.id,
                                        isActive: !u.isActive,
                                    })
                                }
                                className={`rounded-full px-2.5 py-0.5 font-medium ${
                                    u.isActive
                                        ? "bg-emerald-500/10 text-emerald-600"
                                        : "bg-muted text-muted-foreground"
                                }`}
                            >
                                {u.isActive
                                    ? m.t("taxonomyTab.active")
                                    : m.t("taxonomyTab.hidden")}
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function MarketReportersTab({ m }: { m: SuperAdminMarketPricesState }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase text-muted-foreground">
                        <tr>
                            <th className="px-4 py-3">
                                {m.t("reportersTab.colReporter")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("reportersTab.colPhone")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("reportersTab.colEmail")}
                            </th>
                            <th className="px-4 py-3">
                                {m.t("reportersTab.colStatus")}
                            </th>
                            <th className="px-4 py-3 text-right">
                                {m.t("reportersTab.colAccess")}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {!m.reporters || m.reporters.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-4 py-10 text-center text-muted-foreground"
                                >
                                    {m.t("reportersTab.empty")}
                                </td>
                            </tr>
                        ) : (
                            m.reporters.map(rep => (
                                <tr key={rep.id} className="hover:bg-muted/20">
                                    <td className="px-4 py-3 font-medium text-foreground">
                                        {rep.displayName}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-foreground">
                                        {rep.phone ?? "—"}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-muted-foreground">
                                        {rep.email ?? "—"}
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 font-medium ${
                                                rep.status === "ACTIVE"
                                                    ? "bg-emerald-500/10 text-emerald-600"
                                                    : "bg-muted text-muted-foreground"
                                            }`}
                                        >
                                            {rep.status === "ACTIVE"
                                                ? m.t("itemsTab.active")
                                                : m.t(
                                                      "reportersTab.disabledStatus",
                                                  )}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void m.updateReporterStatus({
                                                    id: rep.id,
                                                    status:
                                                        rep.status === "ACTIVE"
                                                            ? "DISABLED"
                                                            : "ACTIVE",
                                                })
                                            }
                                            className="rounded-lg border border-border px-3 py-1 text-xs font-medium text-foreground hover:bg-muted"
                                        >
                                            {rep.status === "ACTIVE"
                                                ? m.t("reportersTab.disable")
                                                : m.t("reportersTab.enable")}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
