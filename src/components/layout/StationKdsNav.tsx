"use client";

import {
    AlertTriangle,
    CheckCircle2,
    Flame,
    Inbox,
    LayoutGrid,
    UtensilsCrossed,
    CalendarDays,
    Boxes,
    History,
    ShoppingBag,
    Warehouse,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useGetTenantSiteQuery } from "@/context/services/siteApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { Suspense } from "react";
import {
    parseQueueFilter,
    parseQueueView,
    stationQueueHref,
    type QueueFilter,
} from "@/domains/fulfillment/application/queueFilter";
import { Link, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { StationRole } from "@/domains/identity/domain/role";
import { homePathForRole } from "@/domains/identity/application/homePath";
import { useCurrentStationQueue } from "@/domains/fulfillment/application/useCurrentStationQueue";

const TABS: {
    key: QueueFilter;
    navKey: string;
    fallback: string;
    icon: typeof Inbox;
}[] = [
    { key: "all", navKey: "all", fallback: "All", icon: LayoutGrid },
    { key: "new", navKey: "new", fallback: "New", icon: Inbox },
    {
        key: "preparing",
        navKey: "preparing",
        fallback: "In progress",
        icon: Flame,
    },
    { key: "ready", navKey: "ready", fallback: "Ready", icon: CheckCircle2 },
    {
        key: "exceptions",
        navKey: "exceptions",
        fallback: "Exceptions",
        icon: AlertTriangle,
    },
];

export default function StationKdsNav({
    role,
    className,
}: {
    role: StationRole;
    className?: string;
}) {
    return (
        <Suspense fallback={<nav className={cn("h-[72px]", className)} />}>
            <StationKdsNavInner role={role} className={className} />
        </Suspense>
    );
}

function StationKdsNavInner({
    role,
    className,
}: {
    role: StationRole;
    className?: string;
}) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const home = homePathForRole(role);
    const status = parseQueueFilter(searchParams.get("status"));
    const view = parseQueueView(searchParams.get("view"));
    const q = searchParams.get("q") ?? "";
    const onHome = pathname === home;
    const { counts, directOrderEnabled } = useCurrentStationQueue(role);
    const { data: siteRes } = useGetTenantSiteQuery();
    const site = siteRes?.data;
    const { data: chefSettings } = useGetChefSettingsQuery();
    const tNav = useTranslations("appNav");
    const tCommon = useTranslations("common");
    const tabCount: Record<QueueFilter, number | null> = {
        all: null,
        new: counts.new,
        preparing: counts.preparing,
        ready: counts.ready,
        exceptions: counts.exceptions,
    };

    return (
        <nav
            className={cn(
                "-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:gap-2",
                className,
            )}
        >
            {/* Queue filter tabs */}
            {TABS.map(tab => {
                const href = stationQueueHref(home, {
                    status: tab.key,
                    q,
                    view,
                });
                const Icon = tab.icon;
                const active = onHome && status === tab.key;
                return (
                    <Link
                        key={tab.key}
                        href={href}
                        className={cn(
                            "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                            active
                                ? "border-transparent bg-accent text-accent-foreground"
                                : "border-hairline bg-card text-slate-gray",
                        )}
                    >
                        <Icon className="size-3.5 sm:size-4" />
                        <span className="whitespace-nowrap">
                            {tab.key === "all"
                                ? typeof tCommon.has === "function" &&
                                  tCommon.has("all")
                                    ? tCommon("all")
                                    : tab.fallback
                                : typeof tNav.has === "function" &&
                                    tNav.has(tab.navKey)
                                  ? tNav(tab.navKey)
                                  : tab.fallback}
                        </span>
                        {tabCount[tab.key] ? (
                            <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] font-medium sm:text-[11px] dark:bg-white/10">
                                {tabCount[tab.key]}
                            </span>
                        ) : null}
                    </Link>
                );
            })}

            {/* Divider between Queue tabs and Station tools */}
            <div className="h-6 w-px bg-border my-auto shrink-0 mx-0.5" />

            {/* Order History link */}
            <Link
                href={`${home}/history`}
                className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                    pathname === `${home}/history`
                        ? "border-transparent bg-accent text-accent-foreground"
                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                )}
            >
                <History className="size-3.5 sm:size-4" />
                <span className="whitespace-nowrap">
                    {typeof tNav.has === "function" && tNav.has("orderHistory")
                        ? tNav("orderHistory")
                        : "History"}
                </span>
            </Link>

            {/* Station Menu link */}
            <Link
                href={`${home}/menu`}
                className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                    pathname === `${home}/menu`
                        ? "border-transparent bg-accent text-accent-foreground"
                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                )}
            >
                <UtensilsCrossed className="size-3.5 sm:size-4" />
                <span className="whitespace-nowrap">
                    {typeof tNav.has === "function" && tNav.has("menu")
                        ? tNav("menu")
                        : "Menu"}
                </span>
            </Link>

            {/* Station Direct Counter POS link (only when station directOrderEnabled is ON) */}
            {directOrderEnabled && (
                <Link
                    href={`${home}/counter`}
                    className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                        pathname === `${home}/counter`
                            ? "border-transparent bg-accent text-accent-foreground"
                            : "border-hairline bg-card text-slate-gray hover:text-foreground",
                    )}
                >
                    <ShoppingBag className="size-3.5 sm:size-4 text-primary" />
                    <span className="whitespace-nowrap">
                        {tNav("counterPos")}
                    </span>
                </Link>
            )}

            {chefSettings?.stationInventoryEnabled === true && (
                <Link
                    href={`${home}/inventory`}
                    className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                        pathname === `${home}/inventory`
                            ? "border-transparent bg-accent text-accent-foreground"
                            : "border-hairline bg-card text-slate-gray hover:text-foreground",
                    )}
                >
                    <Warehouse className="size-3.5 sm:size-4 text-emerald-600" />
                    <span className="whitespace-nowrap">
                        {tNav("stationStock")}
                    </span>
                </Link>
            )}

            {/* Returnable Materials link (if feature enabled) */}
            {site?.featureOutsideOrders !== false && (
                <Link
                    href={`${home}/materials`}
                    className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                        pathname === `${home}/materials`
                            ? "border-transparent bg-accent text-accent-foreground"
                            : "border-hairline bg-card text-slate-gray hover:text-foreground",
                    )}
                >
                    <Boxes className="size-3.5 sm:size-4 text-amber-500" />
                    <span className="whitespace-nowrap">
                        {typeof tNav.has === "function" && tNav.has("materials")
                            ? tNav("materials")
                            : "Tableware"}
                    </span>
                </Link>
            )}

            {/* My Leave link */}
            <Link
                href={`${home}/leave`}
                className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium sm:gap-2 sm:rounded-[16px] sm:px-3 sm:py-2 sm:text-[13px]",
                    pathname === `${home}/leave`
                        ? "border-transparent bg-accent text-accent-foreground"
                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                )}
            >
                <CalendarDays className="size-3.5 sm:size-4" />
                <span className="whitespace-nowrap">
                    {typeof tNav.has === "function" && tNav.has("leave")
                        ? tNav("leave")
                        : "Leave"}
                </span>
            </Link>
        </nav>
    );
}
