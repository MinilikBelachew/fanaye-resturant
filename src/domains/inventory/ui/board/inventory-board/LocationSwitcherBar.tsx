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

const ACTIVE_PILL_CLASS =
    "bg-zinc-200/80 text-foreground font-semibold shadow-2xs dark:bg-zinc-700/80";
const INACTIVE_PILL_CLASS =
    "font-medium text-foreground/75 hover:bg-secondary/70 hover:text-foreground";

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

    const primaries = locations.filter(loc => loc.type !== "STATION_STORE");
    const stations = locations.filter(loc => loc.type === "STATION_STORE");

    return (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
            {isBranchScoped && singleLocation ? (
                <div className="inline-flex items-center rounded-full border border-hairline bg-card p-1 shadow-subtle">
                    <div
                        className={cn(
                            "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs",
                            ACTIVE_PILL_CLASS,
                        )}
                    >
                        <span>
                            {singleLocation.type === "STATION_STORE"
                                ? (singleLocation.station?.name ??
                                  singleLocation.name)
                                : (singleLocation.branch?.name ??
                                  singleLocation.name)}
                        </span>
                        <span className="rounded-full bg-zinc-300/60 px-2 py-0.5 text-[10.5px] font-semibold dark:bg-zinc-600/70">
                            {singleLocation.type === "STATION_STORE"
                                ? t("storeCardStationBadge")
                                : t("storeCardBranchBadge")}
                        </span>
                    </div>
                </div>
            ) : null}

            {!isBranchScoped ? (
                <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-hairline bg-card p-1.5 shadow-subtle">
                    {primaries.map(loc => {
                        const active = locationId === loc.id;
                        const isMain = loc.type === "MAIN_WAREHOUSE";
                        const displayName = isMain
                            ? loc.name
                            : loc.branch?.name
                              ? `${loc.name} · ${loc.branch.name}`
                              : loc.name;

                        return (
                            <div
                                key={loc.id}
                                className={cn(
                                    "group inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs transition-colors",
                                    active
                                        ? ACTIVE_PILL_CLASS
                                        : INACTIVE_PILL_CLASS,
                                )}
                            >
                                <button
                                    type="button"
                                    aria-pressed={active}
                                    className="inline-flex max-w-[13rem] cursor-pointer items-center truncate sm:max-w-none"
                                    onClick={() => onSelectLocation(loc.id)}
                                >
                                    <span className="truncate">
                                        {displayName}
                                    </span>
                                </button>
                                {isMain && canManageLocations ? (
                                    <button
                                        type="button"
                                        aria-label={t("editStore")}
                                        className="hidden cursor-pointer text-current opacity-65 transition-opacity group-hover:opacity-100 hover:opacity-100 sm:inline-flex"
                                        onClick={() => onEditLocation(loc)}
                                    >
                                        <Pencil className="size-3" />
                                    </button>
                                ) : null}
                            </div>
                        );
                    })}

                    {primaries.length > 0 && stations.length > 0 ? (
                        <span
                            aria-hidden="true"
                            className="mx-1 hidden h-4 w-px bg-hairline sm:inline-block"
                        />
                    ) : null}

                    {stations.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1">
                            <span className="pl-1.5 pr-0.5 text-[11px] font-medium text-muted-foreground">
                                {t("stationsGroupLabel")}
                            </span>
                            {stations.map(loc => {
                                const active = locationId === loc.id;
                                const displayName =
                                    loc.station?.name ?? loc.name;

                                return (
                                    <button
                                        key={loc.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => onSelectLocation(loc.id)}
                                        className={cn(
                                            "inline-flex shrink-0 cursor-pointer items-center rounded-full px-3.5 py-1.5 text-xs transition-colors",
                                            active
                                                ? ACTIVE_PILL_CLASS
                                                : INACTIVE_PILL_CLASS,
                                        )}
                                    >
                                        <span className="truncate">
                                            {displayName}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ) : null}
                </div>
            ) : null}

            {network && canOperateCentral ? (
                <div className="flex shrink-0 items-center gap-2 rounded-full border border-hairline bg-card px-3 py-1.5 text-xs shadow-subtle">
                    <span className="text-[11px] font-medium text-muted-foreground">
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
                            "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-60",
                            isNetwork
                                ? "bg-brand"
                                : "bg-slate-300 dark:bg-slate-700",
                        )}
                        title={
                            isNetwork
                                ? t("mainInventoryOnHintDefault")
                                : t("mainInventoryOffHintDefault")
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
