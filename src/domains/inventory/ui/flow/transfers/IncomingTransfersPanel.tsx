"use client";

import { CheckCircle2, MapPin, Phone, Truck } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useAcceptInventoryTransferMutation,
    useListInventoryTransfersQuery,
    useMarkDriverArrivedMutation,
    useRejectInventoryTransferMutation,
    type InventoryTransfer,
} from "@/context/services/inventoryApi";
import { PrimaryActionButton } from "@/domains/inventory/ui/board/InventoryFormControls";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";

export function IncomingTransfersPanel() {
    const t = useTranslations("inventory");
    const tt = useTranslations("inventory.transfers");
    const polling = usePollingOptions("live");
    const { data, isLoading } = useListInventoryTransfersQuery(
        {
            page: 1,
            limit: 50,
            direction: "incoming",
        },
        polling,
    );
    const [acceptTransfer, accepting] = useAcceptInventoryTransferMutation();
    const [rejectTransfer, rejecting] = useRejectInventoryTransferMutation();
    const [markDriverArrived, markingArrived] = useMarkDriverArrivedMutation();
    const transfers = data?.data ?? [];

    const busy =
        accepting.isLoading || rejecting.isLoading || markingArrived.isLoading;

    async function onAccept(transfer: InventoryTransfer) {
        try {
            await acceptTransfer({ id: transfer.id }).unwrap();
            toast.success(t("toastTransferAccepted"));
        } catch (err) {
            toast.fromUnknown(err, t("errTransferAccept"));
        }
    }

    async function onMarkArrived(transfer: InventoryTransfer) {
        try {
            await markDriverArrived({ id: transfer.id }).unwrap();
            toast.success(tt("toastDriverArrived"));
        } catch (err) {
            toast.fromUnknown(err, tt("errDriverArrived"));
        }
    }

    async function onReject(transfer: InventoryTransfer) {
        try {
            await rejectTransfer({
                id: transfer.id,
                note: t("rejectDefaultNote"),
            }).unwrap();
            toast.success(t("toastTransferRejected"));
        } catch (err) {
            toast.fromUnknown(err, t("errTransferReject"));
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center gap-2 text-[13px] text-slate-gray">
                <RestorchSpinner className="size-4 " />
                {t("loadingTransfers")}
            </div>
        );
    }

    if (transfers.length === 0) {
        return (
            <p className="rounded-2xl border border-hairline px-4 py-8 text-center text-[13px] text-slate-gray">
                {t("emptyIncoming")}
            </p>
        );
    }

    return (
        <div className="space-y-3">
            {transfers.map(transfer => {
                const hasDriver = Boolean(transfer.driverId || transfer.driver);
                const isArrived = transfer.status === "ARRIVED";
                const isInTransit = transfer.status === "IN_TRANSIT";
                const isAwaitingArrival = hasDriver && !isArrived;

                return (
                    <div
                        key={transfer.id}
                        className={`rounded-2xl border p-4 bg-surface-card transition-all ${
                            isArrived
                                ? "border-emerald-500/50 shadow-md ring-1 ring-emerald-500/20"
                                : isInTransit
                                  ? "border-amber-500/50 shadow-md ring-1 ring-amber-500/20"
                                  : "border-hairline"
                        }`}
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="text-[14px] font-semibold text-foreground">
                                        {transfer.fromLocation.name} →{" "}
                                        {transfer.toLocation.name}
                                    </p>
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                            isArrived
                                                ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                                : isInTransit
                                                  ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                                  : hasDriver
                                                    ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                                                    : "bg-surface-ivory text-slate-gray border border-hairline"
                                        }`}
                                    >
                                        {isArrived && (
                                            <CheckCircle2 className="size-3 text-emerald-600" />
                                        )}
                                        {isInTransit && (
                                            <Truck className="size-3 animate-pulse text-amber-600" />
                                        )}
                                        {isArrived
                                            ? tt("badgeDriverArrived")
                                            : isInTransit
                                              ? tt("badgeInTransitEnRoute")
                                              : hasDriver
                                                ? tt("badgeReadyPickup")
                                                : tt("badgeDirectPickup")}
                                    </span>
                                </div>

                                {/* Driver details banner for branch recipient */}
                                {transfer.driver && (
                                    <div
                                        className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-3 py-2 text-xs border ${
                                            isArrived
                                                ? "bg-emerald-500/5 text-emerald-800 border-emerald-500/20"
                                                : "bg-amber-500/5 text-amber-800 border-amber-500/15"
                                        }`}
                                    >
                                        <div className="flex items-center gap-1.5 font-semibold">
                                            {isArrived ? (
                                                <CheckCircle2 className="size-3.5 text-emerald-600" />
                                            ) : (
                                                <Truck className="size-3.5 text-amber-600" />
                                            )}
                                            <span>
                                                {isArrived
                                                    ? tt("arrivedWithDriver")
                                                    : tt(
                                                          "fleetDriverPrefix",
                                                      )}{" "}
                                                {transfer.driver.displayName}
                                            </span>
                                        </div>
                                        {transfer.driver.phone && (
                                            <a
                                                href={`tel:${transfer.driver.phone}`}
                                                className="flex items-center gap-1 font-medium hover:underline text-foreground"
                                            >
                                                <Phone className="size-3" />
                                                {transfer.driver.phone}
                                            </a>
                                        )}
                                        {transfer.driver.licencePlate && (
                                            <span className="font-mono bg-white/80 dark:bg-black/30 px-1.5 py-0.5 rounded text-[10px] font-semibold text-foreground border border-hairline">
                                                {transfer.driver.licencePlate}
                                            </span>
                                        )}
                                        {transfer.driver.vehicleDesc && (
                                            <span className="text-[11px] text-slate-gray">
                                                ({transfer.driver.vehicleDesc})
                                            </span>
                                        )}
                                        {isArrived && (
                                            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                                                {tt("packageArrivedBadge")}
                                            </span>
                                        )}
                                    </div>
                                )}

                                <p className="mt-1 text-[12px] text-slate-gray">
                                    {transfer.sentAt
                                        ? tt("sentAtDateTime", {
                                              date: new Date(
                                                  transfer.sentAt,
                                              ).toLocaleString(),
                                          })
                                        : ""}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {isAwaitingArrival ? (
                                    <>
                                        <button
                                            type="button"
                                            disabled
                                            title={tt(
                                                "awaitingDriverArrivalTitle",
                                            )}
                                            className="h-9 px-3.5 text-xs font-semibold rounded-xl bg-surface-ivory border border-amber-500/30 text-amber-700/80 cursor-not-allowed flex items-center gap-1.5"
                                        >
                                            <Truck className="size-3.5 animate-pulse text-amber-600" />
                                            {tt("awaitingDriverArrivalBtn")}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() =>
                                                void onMarkArrived(transfer)
                                            }
                                            title={tt("driverArrivedTitle")}
                                            className="h-9 px-3 text-xs font-medium rounded-xl border border-hairline bg-surface-card hover:bg-emerald-500/10 text-emerald-700 hover:border-emerald-500/30 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                                        >
                                            <MapPin className="size-3 text-emerald-600" />
                                            {tt("driverArrivedBtn")}
                                        </button>
                                    </>
                                ) : (
                                    <PrimaryActionButton
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void onAccept(transfer)}
                                        className="h-9 px-4 text-xs font-semibold"
                                    >
                                        <CheckCircle2 className="size-3.5" />
                                        {t("acceptFull")}
                                    </PrimaryActionButton>
                                )}
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void onReject(transfer)}
                                    className="h-9 rounded-xl border border-hairline px-3 text-xs font-medium text-rose-600 hover:bg-rose-500/10 disabled:opacity-60 transition-colors"
                                >
                                    {t("rejectTransfer")}
                                </button>
                            </div>
                        </div>

                        <ul className="mt-3 space-y-1 text-xs border-t border-hairline pt-3">
                            {transfer.lines.map(line => (
                                <li
                                    key={line.id}
                                    className="tabular-nums flex items-center justify-between text-slate-gray"
                                >
                                    <span className="font-medium text-foreground">
                                        {line.ingredient.name}
                                    </span>
                                    <span>
                                        {formatQty(line.quantitySent)}{" "}
                                        {line.unitSent ?? line.ingredient.unit}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        {transfer.note && (
                            <p className="mt-2 text-xs text-slate-gray italic bg-surface-ivory/50 rounded-xl p-2">
                                {tt("notePrefix", { note: transfer.note })}
                            </p>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
