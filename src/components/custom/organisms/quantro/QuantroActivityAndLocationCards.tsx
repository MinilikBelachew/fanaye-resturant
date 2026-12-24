"use client";

import { ArrowUpRight, Building2, MapPin, ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import type {
    BranchSalesItem,
    CityDistributionItem,
    PlatformAuditEvent,
    TenantFleetItem,
} from "@/context/services/superAdminApi";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { TOP_SALES_COLORS } from "./quantroHelpers";

export function QuantroTopRestaurants({
    tenants = [],
}: {
    tenants?: TenantFleetItem[];
}) {
    const t = useTranslations("superAdmin");
    const rows = [...tenants]
        .sort((a, b) => b.gmvTodayValue - a.gmvTodayValue)
        .slice(0, 5);

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <Building2 className="size-4" />
                    </span>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.topTenantsTitle")}
                    </h3>
                </div>
                <Link
                    href="/super-admin/tenants"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-500 hover:text-neutral-950"
                >
                    {t("charts.viewAll")}
                    <ArrowUpRight className="size-3.5" />
                </Link>
            </div>
            <div className="mt-4 overflow-x-auto">
                {rows.length === 0 ? (
                    <p className="py-10 text-center text-[13px] text-neutral-400">
                        {t("charts.topTenantsEmpty")}
                    </p>
                ) : (
                    <table className="w-full text-left text-[12px]">
                        <thead className="text-[11px] text-neutral-400">
                            <tr>
                                <th className="pb-2 font-medium">
                                    {t("dashboard.tableRestaurant")}
                                </th>
                                <th className="pb-2 font-medium">
                                    {t("charts.colBranches")}
                                </th>
                                <th className="pb-2 font-medium">
                                    {t("dashboard.tableTodayGmv")}
                                </th>
                                <th className="pb-2 text-right font-medium">
                                    {t("dashboard.tableActiveTables")}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(tenant => (
                                <tr
                                    key={tenant.id}
                                    className="border-t border-[#f3f3f3]"
                                >
                                    <td className="py-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="flex size-7 items-center justify-center rounded-full bg-[#f4f4f5] text-[10px] font-semibold text-neutral-600">
                                                {tenant.name
                                                    .slice(0, 2)
                                                    .toUpperCase()}
                                            </span>
                                            <span className="font-medium text-neutral-950">
                                                {tenant.name}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="py-2.5 tabular-nums text-neutral-600">
                                        {tenant.branchCount}
                                    </td>
                                    <td className="py-2.5 font-medium tabular-nums text-neutral-950">
                                        {tenant.gmvTodayFormatted}
                                    </td>
                                    <td className="py-2.5 text-right tabular-nums text-emerald-600">
                                        {tenant.activeTablesCount}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}

export function QuantroRecentActivity({
    events = [],
}: {
    events?: PlatformAuditEvent[];
}) {
    const t = useTranslations("superAdmin");

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <ShoppingBag className="size-4" />
                    </span>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.recentActivityTitle")}
                    </h3>
                </div>
                <Link
                    href="/super-admin/audit"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-neutral-500 hover:text-neutral-950"
                >
                    {t("charts.viewAll")}
                    <ArrowUpRight className="size-3.5" />
                </Link>
            </div>
            <div className="mt-4 space-y-3">
                {events.length === 0 ? (
                    <p className="py-10 text-center text-[13px] text-neutral-400">
                        {t("charts.auditStreamEmpty")}
                    </p>
                ) : (
                    events.slice(0, 5).map(event => (
                        <div
                            key={event.id}
                            className="flex items-center justify-between gap-3"
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f4f4f5] text-[10px] font-semibold text-neutral-600">
                                    {event.entityName.slice(0, 2).toUpperCase()}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-medium text-neutral-950">
                                        {event.entityName}
                                    </p>
                                    <p className="truncate text-[11px] text-neutral-400">
                                        {event.action}
                                    </p>
                                </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                {new Date(event.occurredAt).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" },
                                )}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </section>
    );
}

export function QuantroCityCard({
    cities = [],
}: {
    cities?: CityDistributionItem[];
}) {
    const t = useTranslations("superAdmin");
    const top = [...cities].sort((a, b) => b.branchCount - a.branchCount)[0];
    const total = cities.reduce((sum, city) => sum + city.branchCount, 0);

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-[#f6f6f6] text-neutral-700">
                        <MapPin className="size-4" />
                    </span>
                    <div>
                        <h3 className="text-[16px] font-semibold text-neutral-950">
                            {t("charts.cityTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-neutral-400">
                            {t("charts.citySubtitle")}
                        </p>
                    </div>
                </div>
            </div>
            <div className="relative mt-4 flex min-h-[180px] flex-1 items-center justify-center overflow-hidden rounded-[16px] bg-[#f7f7f8]">
                <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:14px_14px]" />
                {top ? (
                    <div className="relative rounded-xl bg-neutral-950 px-3 py-2 text-white shadow-lg">
                        <p className="text-[12px] font-semibold">{top.city}</p>
                        <p className="text-[11px] text-white/70">
                            {t("dashboard.branchCount", {
                                count: top.branchCount,
                            })}
                        </p>
                    </div>
                ) : (
                    <p className="relative text-[13px] text-neutral-400">
                        {t("charts.cityEmpty")}
                    </p>
                )}
            </div>
            <div className="mt-3 space-y-2">
                {cities.map(city => (
                    <div
                        key={city.city}
                        className="flex items-center justify-between text-[12px]"
                    >
                        <span className="text-neutral-600">{city.city}</span>
                        <span className="font-semibold tabular-nums text-neutral-950">
                            {city.branchCount} · {city.percentage}%
                        </span>
                    </div>
                ))}
                {cities.length > 0 ? (
                    <p className="pt-1 text-[11px] text-neutral-400">
                        {t("charts.totalBranches", { count: total })}
                    </p>
                ) : null}
            </div>
        </section>
    );
}

export function QuantroTopTenantSales({
    tenants = [],
    branchSales = [],
    badge,
}: {
    tenants?: TenantFleetItem[];
    branchSales?: BranchSalesItem[];
    badge?: string;
}) {
    const t = useTranslations("superAdmin");
    const useBranches = branchSales.length > 0;
    const source = useBranches
        ? branchSales.map(branch => ({
              id: branch.id,
              name:
                  branch.tenantName && branch.tenantName !== branch.name
                      ? `${branch.tenantName} · ${branch.name}`
                      : branch.name,
              amount: branch.gmvValue,
          }))
        : tenants.map(tenant => ({
              id: tenant.id,
              name: tenant.name,
              amount: tenant.gmvTodayValue,
          }));
    const ranked = [...source]
        .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))
        .slice(0, 7);
    const networkTotal = source.reduce((sum, item) => sum + item.amount, 0);
    const leader = ranked[0]?.amount ?? 0;
    const rows = ranked.map((item, index) => ({
        ...item,
        share:
            networkTotal > 0
                ? Math.round((item.amount / networkTotal) * 100)
                : 0,
        width: leader > 0 ? Math.max((item.amount / leader) * 100, 4) : 4,
        color: TOP_SALES_COLORS[index] ?? "#a3a3a3",
    }));

    return (
        <section className="flex h-full flex-col rounded-[18px] border border-[#ececec] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[16px] font-semibold text-neutral-950">
                        {t("charts.topTenantSalesTitle")}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-neutral-400">
                        {useBranches
                            ? t("charts.topBranchSalesSubtitle")
                            : t("charts.topTenantSalesSubtitle")}
                    </p>
                </div>
                {badge ? (
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#ececec] px-3 py-1 text-[11px] font-medium text-neutral-600">
                        {badge}
                    </span>
                ) : null}
            </div>
            <div className="mt-4 flex-1">
                {rows.length === 0 ? (
                    <div className="flex h-[240px] items-center justify-center text-[13px] text-neutral-400">
                        {t("charts.topTenantsEmpty")}
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {rows.map((item, index) => (
                            <div key={item.id}>
                                <div className="mb-1 flex items-center justify-between gap-3 text-[12px]">
                                    <span className="truncate text-neutral-600">
                                        {index + 1}. {item.name}
                                    </span>
                                    <span className="shrink-0 font-semibold tabular-nums text-neutral-950">
                                        {formatEtb(item.amount)} · {item.share}%
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-[#f4f4f5]">
                                    <div
                                        className="h-full rounded-full"
                                        style={{
                                            width: `${item.width}%`,
                                            backgroundColor: item.color,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
