"use client";

import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventoryLocation,
    InventoryNetworkStatus,
} from "@/context/services/inventoryApi";
import { cn } from "@/lib/utils";

type LocationSwitcherBarProps = {
    network?: InventoryNetworkStatus;
    locations: InventoryLocation[];
    locationId: string;
    isBranchScoped: boolean;
    singleLocation: InventoryLocation | null;
    canManageLocations: boolean;
    canOperateCentral: boolean;
    isNetwork: boolean;
    enablingMainIsLoading: boolean;
    disablingMainIsLoading: boolean;
    onSelectLocation: (locationId: string) => void;
    onEditLocation: (loc: InventoryLocation) => void;
    onEnableMainWarehouse: () => void;
    onDisableMainWarehouse: () => void;
};

export function LocationSwitcherBar({
    network,
    locations,
    locationId,
    isBranchScoped,
    singleLocation,
    canManageLocations,
    canOperateCentral,
    isNetwork,
    enablingMainIsLoading,
    disablingMainIsLoading,
    onSelectLocation,
    onEditLocation,
    onEnableMainWarehouse,
    onDisableMainWarehouse,
}: LocationSwitcherBarProps) {
    const t = useTranslations("inventory");

    if (!network && locations.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-hairline bg-card/40 p-2">
            {isBranchScoped && singleLocation ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-1.5 text-[12px] shadow-2xs">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-foreground">
                        {singleLocation.type === "STATION_STORE"
                            ? (singleLocation.station?.name ??
                              singleLocation.name)
                            : (singleLocation.branch?.name ??
                              singleLocation.name)}
                    </span>
                    <span className="text-[11px] text-slate-gray">
                        {singleLocation.type === "STATION_STORE"
                            ? t("storeCardStationBadge")
                            : t("storeCardBranchBadge")}
                    </span>
                </div>
            ) : null}

            {!isBranchScoped ? (
                <div className="-mx-0.5 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-0.5 pb-0.5 [scrollbar-width:thin]">
                    {locations.map(loc => {
                        const active = locationId === loc.id;
                        const isMain = loc.type === "MAIN_WAREHOUSE";
                        const isStation = loc.type === "STATION_STORE";
                        const displayName = isStation
                            ? (loc.station?.name ?? loc.name)
                            : isMain
                              ? loc.name
                              : loc.branch?.name
                                ? `${loc.name} · ${loc.branch.name}`
                                : loc.name;
                        const badgeLabel = isMain
                            ? t("storeCardMainBadge")
                            : isStation
                              ? t("storeCardStationBadge")
                              : t("storeCardBranchBadge");

                        return (
                            <div
                                key={loc.id}
                                className={cn(
                                    "group inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] transition-all",
                                    active
                                        ? "border border-hairline bg-card text-foreground font-semibold shadow-xs ring-1 ring-black/5 dark:ring-white/10"
                                        : "text-slate-gray hover:bg-card/60 hover:text-foreground",
                                )}
                            >
                                <button
                                    type="button"
                                    className="inline-flex max-w-[11rem] items-center gap-1.5 sm:max-w-none"
                                    onClick={() => onSelectLocation(loc.id)}
                                >
                                    <span className="truncate">
                                        {displayName}
                                    </span>
                                    <span
                                        className={cn(
                                            "hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight sm:inline",
                                            active
                                                ? "bg-emerald-600/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                                                : "bg-secondary text-slate-gray",
                                        )}
                                    >
                                        {badgeLabel}
                                    </span>
                                </button>
                                {isMain && canManageLocations ? (
                                    <button
                                        type="button"
                                        aria-label={t("editStore")}
                                        className="hidden text-slate-gray opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground sm:inline-flex"
                                        onClick={() => onEditLocation(loc)}
                                    >
                                        <Pencil className="size-3" />
                                    </button>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            ) : null}

            {network && canOperateCentral ? (
                <div className="flex items-center gap-2 rounded-lg border border-hairline bg-card/60 px-2.5 py-1 text-[12px]">
                    <span className="text-[11px] font-medium text-slate-gray">
                        {t("mainInventoryLabel")}
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={isNetwork}
                        aria-label={t("mainInventoryLabel")}
                        disabled={
                            enablingMainIsLoading || disablingMainIsLoading
                        }
                        onClick={() => {
                            if (isNetwork) {
                                onDisableMainWarehouse();
                            } else {
                                onEnableMainWarehouse();
                            }
                        }}
                        className={cn(
                            "relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60 cursor-pointer",
                            isNetwork
                                ? "bg-emerald-600"
                                : "bg-slate-300 dark:bg-slate-700",
                        )}
                        title={
                            isNetwork
                                ? t("mainInventoryOnHint") ||
                                  "Click to turn off main warehouse"
                                : t("mainInventoryOffHint") ||
                                  "Click to turn on main warehouse"
                        }
                    >
                        {enablingMainIsLoading || disablingMainIsLoading ? (
                            <RestorchSpinner className="absolute inset-0 m-auto size-3 text-white" />
                        ) : (
                            <span
                                className={cn(
                                    "absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform",
                                    isNetwork ? "left-4.5" : "left-0.5",
                                )}
                            />
                        )}
                    </button>
                </div>
            ) : null}
        </div>
    );
}
