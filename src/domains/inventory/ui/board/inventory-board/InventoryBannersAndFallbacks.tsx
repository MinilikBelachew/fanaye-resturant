"use client";

import { ChefHat, Truck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type { InventoryCategory, Tab } from "./inventoryBoardTypes";

type BannerControls = {
    hidden: boolean;
    dismiss: () => void;
};

type InventoryBannersAndFallbacksProps = {
    routeCategory: InventoryCategory;
    isNetwork: boolean;
    inventoryBasePath: string;
    canEnableMain: boolean;
    enablingMainIsLoading: boolean;
    canReceiveStock: boolean;
    pendingHandoversCount: number;
    tab: Tab;
    pathname: string;
    handoverBanner: BannerControls;
    stationInventoryEnabled: boolean;
    pendingStationRequestsCount: number;
    stationBanner: BannerControls;
    onNavigate: (href: string) => void;
    onGoToTab: (next: Tab) => void;
    onEnableMainWarehouse: () => void;
};

export function InventoryBannersAndFallbacks({
    routeCategory,
    isNetwork,
    inventoryBasePath,
    canEnableMain,
    enablingMainIsLoading,
    canReceiveStock,
    pendingHandoversCount,
    tab,
    pathname,
    handoverBanner,
    stationInventoryEnabled,
    pendingStationRequestsCount,
    stationBanner,
    onNavigate,
    onGoToTab,
    onEnableMainWarehouse,
}: InventoryBannersAndFallbacksProps) {
    const t = useTranslations("inventory");

    return (
        <>
            {routeCategory === "branch_supply" && !isNetwork ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card/50 p-12 text-center">
                    <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Truck className="size-6" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground">
                        Branch Supply is Disabled
                    </h3>
                    <p className="mt-1.5 max-w-md text-sm text-slate-gray">
                        Inter-branch stock transfers and supply requests require
                        Main Warehouse to be enabled. When operating as a
                        single-branch restaurant, stock is managed locally under
                        Stock & Items.
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => onNavigate(inventoryBasePath)}
                            className="rounded-xl border border-hairline bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                        >
                            Back to Stock & Items
                        </button>
                        {canEnableMain ? (
                            <button
                                type="button"
                                disabled={enablingMainIsLoading}
                                onClick={onEnableMainWarehouse}
                                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
                            >
                                {enablingMainIsLoading ? (
                                    <RestorchSpinner className="size-4 " />
                                ) : null}
                                Enable Main Warehouse
                            </button>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {routeCategory === "central_prep" && !isNetwork ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card/50 p-12 text-center">
                    <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <ChefHat className="size-6" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground">
                        Central Prep Commissary is Disabled
                    </h3>
                    <p className="mt-1.5 max-w-md text-sm text-slate-gray">
                        Central prep and commissary batch production are
                        available when Main Warehouse is enabled for
                        multi-branch production.
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => onNavigate(inventoryBasePath)}
                            className="rounded-xl border border-hairline bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                        >
                            Back to Stock & Items
                        </button>
                        {canEnableMain ? (
                            <button
                                type="button"
                                disabled={enablingMainIsLoading}
                                onClick={onEnableMainWarehouse}
                                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
                            >
                                {enablingMainIsLoading ? (
                                    <RestorchSpinner className="size-4 " />
                                ) : null}
                                Enable Main Warehouse
                            </button>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {canReceiveStock &&
            routeCategory === "stock_items" &&
            pendingHandoversCount > 0 &&
            tab !== "handovers" &&
            !handoverBanner.hidden ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-amber-500/10 px-3 py-2.5 text-[13px]">
                    <p className="min-w-0 flex-1 text-foreground">
                        <span className="mr-1.5 font-medium tabular-nums text-amber-700">
                            {pendingHandoversCount}
                        </span>
                        {pendingHandoversCount === 1
                            ? t("handoversBannerOne")
                            : t("handoversBannerMany", {
                                  count: pendingHandoversCount,
                              })}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => {
                                const receivingPath = `${inventoryBasePath}/receiving`;
                                if (pathname !== receivingPath) {
                                    onNavigate(
                                        `${receivingPath}?tab=handovers`,
                                    );
                                } else {
                                    onGoToTab("handovers");
                                }
                            }}
                            className="inline-flex h-8 items-center rounded-md bg-brand px-3 text-[12px] font-medium text-white shadow-none hover:opacity-90"
                        >
                            {t("reviewAndAccept")}
                        </button>
                        <button
                            type="button"
                            aria-label={t("dismissBanner")}
                            title={t("dismissBanner")}
                            onClick={handoverBanner.dismiss}
                            className="inline-flex size-8 items-center justify-center rounded-md text-slate-gray hover:bg-white/50 hover:text-foreground dark:hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>
            ) : null}

            {canReceiveStock &&
            routeCategory === "stock_items" &&
            stationInventoryEnabled &&
            pendingStationRequestsCount > 0 &&
            tab !== "station-issue" &&
            !stationBanner.hidden ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-amber-500/10 px-3 py-2.5 text-[13px]">
                    <p className="min-w-0 flex-1 text-foreground">
                        <span className="mr-1.5 font-medium tabular-nums text-amber-700">
                            {pendingStationRequestsCount}
                        </span>
                        {pendingStationRequestsCount === 1
                            ? t("stationAsksBannerOne")
                            : t("stationAsksBannerMany", {
                                  count: pendingStationRequestsCount,
                              })}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => onGoToTab("station-issue")}
                            className="inline-flex h-8 items-center rounded-md bg-brand px-3 text-[12px] font-medium text-white shadow-none hover:opacity-90"
                        >
                            {t("reviewStationAsks")}
                        </button>
                        <button
                            type="button"
                            aria-label={t("dismissBanner")}
                            title={t("dismissBanner")}
                            onClick={stationBanner.dismiss}
                            className="inline-flex size-8 items-center justify-center rounded-md text-slate-gray hover:bg-white/50 hover:text-foreground dark:hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>
            ) : null}
        </>
    );
}
