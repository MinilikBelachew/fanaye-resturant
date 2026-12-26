"use client";

import type { StationCounterPageProps } from "./station-counter/useStationCounter";
import { useTranslations } from "next-intl";
import {
    Armchair,
    Banknote,
    Coffee,
    RefreshCw,
    ShoppingBag,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import WaiterCashDropPanel from "@/domains/cash/ui/WaiterCashDropPanel";
import WaiterPaymentsPanel from "@/domains/payments/ui/WaiterPaymentsPanel";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useStationCounter } from "./station-counter/useStationCounter";
import ChairPicker from "./station-counter/ChairPicker";
import CounterOrder from "./station-counter/CounterOrder";
import CounterTabs from "./station-counter/CounterTabs";
import CounterModifiers from "./station-counter/CounterModifiers";

export default function StationCounterPage(props: StationCounterPageProps) {
    const tExtra = useTranslations("stationCounterExtra");
    const counter = useStationCounter(props);
    const {
        t,
        ctx,
        isLoading,
        isFetching,
        refetch,
        activeTab,
        setActiveTab,
        selectedChair,
        orders,
        openOrders,
        cartTotal,
        cartCount,
        undroppedCash,
    } = counter;
    if (isLoading || !ctx) {
        return (
            <DashboardFrame>
                <PageHeader compact title={t("title")} />
                <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-hairline bg-card">
                    <RestorchSpinner />
                </div>
            </DashboardFrame>
        );
    }

    if (!ctx.station.directOrderEnabled) {
        return (
            <DashboardFrame>
                <PageHeader
                    compact
                    eyebrow={ctx.station.name}
                    title={t("title")}
                />
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card px-6 py-14 text-center">
                    <ShoppingBag className="size-8 text-slate-gray" />
                    <h2 className="mt-3 text-[15px] font-semibold text-foreground">
                        {t("disabledTitle")}
                    </h2>
                    <p className="mt-1 max-w-md text-[13px] text-slate-gray">
                        {t("disabledDesc")}
                    </p>
                </div>
            </DashboardFrame>
        );
    }

    return (
        <DashboardFrame>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <PageHeader
                    compact
                    eyebrow={ctx.station.name}
                    title={t("title")}
                    description={t("subtitle")}
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="h-9 rounded-xl text-xs"
                >
                    <RefreshCw
                        className={cn(
                            "mr-1.5 size-3.5",
                            isFetching && "animate-spin",
                        )}
                    />
                    {t("refresh")}
                </Button>
            </div>

            {/* Top Pill Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {(
                    [
                        {
                            key: "order" as const,
                            label: t("tabOrder"),
                            icon: Coffee,
                            badge: cartCount > 0 ? cartCount : undefined,
                        },
                        {
                            key: "tabs" as const,
                            label: t("tabTabs"),
                            icon: Armchair,
                            badge:
                                openOrders.length > 0
                                    ? openOrders.length
                                    : undefined,
                        },
                        {
                            key: "cash" as const,
                            label: t("tabCash"),
                            icon: Banknote,
                            badge:
                                undroppedCash > 0
                                    ? formatEtb(undroppedCash)
                                    : undefined,
                        },
                    ] as const
                ).map(tab => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={cn(
                                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px]",
                                active
                                    ? "border-transparent bg-foreground text-background"
                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            <Icon className="size-4" />
                            <span>{tab.label}</span>
                            {tab.badge !== undefined ? (
                                <span
                                    className={cn(
                                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                        active
                                            ? "bg-background/20 text-background"
                                            : "bg-secondary text-foreground",
                                    )}
                                >
                                    {tab.badge}
                                </span>
                            ) : null}
                        </button>
                    );
                })}
            </div>

            {activeTab === "order" ? (
                selectedChair == null ? (
                    /* Step 1: chairs first — pick a chair before the menu */
                    <ChairPicker counter={counter} />
                ) : (
                    /* Step 2: chair chosen — menu + cart for that chair */
                    <CounterOrder counter={counter} />
                )
            ) : activeTab === "tabs" ? (
                orders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card py-14 text-center text-sm text-slate-gray">
                        {t("noOrdersToday")}
                    </div>
                ) : (
                    <CounterTabs counter={counter} />
                )
            ) : (
                <div className="mx-auto w-full max-w-5xl space-y-6">
                    <WaiterCashDropPanel />
                    <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
                        <div className="mb-1">
                            <h3 className="text-sm font-bold text-foreground">
                                {tExtra("dailyTransactionsTitle")}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                {tExtra("dailyTransactionsDesc")}
                            </p>
                        </div>
                        <WaiterPaymentsPanel forceEnabled hideDropLink />
                    </div>
                </div>
            )}

            {activeTab === "order" && cartCount > 0 ? (
                <div className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-foreground px-4 py-3 text-background shadow-xl lg:hidden">
                    <div className="min-w-0">
                        <p className="text-xs opacity-80">{t("cartTitle")}</p>
                        <p className="text-sm font-bold">
                            {cartCount} · {formatEtb(cartTotal)}
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                            document
                                .getElementById("counter-cart")
                                ?.scrollIntoView({ behavior: "smooth" })
                        }
                        className="h-9 shrink-0 rounded-xl px-4 text-xs font-semibold"
                    >
                        {t("cartTitle")}
                    </Button>
                </div>
            ) : null}

            {/* Modifier modal */}
            <CounterModifiers counter={counter} />
        </DashboardFrame>
    );
}
