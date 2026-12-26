"use client";

import { useMemo, useState, type FormEvent } from "react";
import { RotateCcw, Truck } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useDispatchTransferMutation,
    useListInventoryTransfersQuery,
    useRejectInventoryTransferMutation,
    type InventoryTransfer,
} from "@/context/services/inventoryApi";
import { DriverManagementModal } from "@/domains/inventory/ui/materials/DriverManagementModal";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import { InventoryPager } from "../../board/InventoryPager";
import { useDriverLookup } from "../../board/useInventoryLookup";
import { AssignDriverModal, CancelTransferModal } from "./TransferActionModals";

export function OutgoingTransfersPanel() {
    const t = useTranslations("inventory");
    const tt = useTranslations("inventory.transfers");
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<string>("ALL");
    const polling = usePollingOptions("live");
    const { data, isLoading } = useListInventoryTransfersQuery(
        {
            page,
            limit: 25,
            status:
                statusFilter === "ALL"
                    ? undefined
                    : statusFilter === "REJECTED"
                      ? "DECLINED"
                      : statusFilter,
            direction: "outgoing",
        },
        polling,
    );
    const transfers = useMemo(() => data?.data ?? [], [data]);

    const driverLookup = useDriverLookup();
    const activeDrivers = driverLookup.rows;

    const [dispatchTransfer, { isLoading: isDispatching }] =
        useDispatchTransferMutation();
    const [rejectTransfer, { isLoading: isCancelling }] =
        useRejectInventoryTransferMutation();
    const [dispatchModalTransfer, setDispatchModalTransfer] =
        useState<InventoryTransfer | null>(null);
    const [cancelModalTransfer, setCancelModalTransfer] =
        useState<InventoryTransfer | null>(null);
    const [cancelReason, setCancelReason] = useState("");
    const [modalDriverId, setModalDriverId] = useState("");
    const [modalDriverNote, setModalDriverNote] = useState("");

    const [outgoingDriverModalOpen, setOutgoingDriverModalOpen] =
        useState(false);

    const filteredTransfers = transfers;

    async function handleCancelTransfer(e: FormEvent) {
        e.preventDefault();
        if (!cancelModalTransfer) return;
        try {
            await rejectTransfer({
                id: cancelModalTransfer.id,
                note: cancelReason.trim() || tt("cancelledBySenderDefault"),
            }).unwrap();
            toast.success(tt("toastCancelled"));
            setCancelModalTransfer(null);
            setCancelReason("");
        } catch (err) {
            toast.fromUnknown(err, tt("errCancel"));
        }
    }

    async function handleDispatch(e: FormEvent) {
        e.preventDefault();
        if (!dispatchModalTransfer || !modalDriverId) {
            toast.error(tt("selectDriverErr"));
            return;
        }

        try {
            await dispatchTransfer({
                id: dispatchModalTransfer.id,
                body: {
                    driverId: modalDriverId,
                    note: modalDriverNote.trim() || undefined,
                },
            }).unwrap();

            toast.success(tt("toastDriverAssigned"));
            setDispatchModalTransfer(null);
            setModalDriverId("");
            setModalDriverNote("");
        } catch (err) {
            toast.fromUnknown(err, tt("errAssignDriver"));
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

    if (transfers.length === 0 && page === 1 && statusFilter === "ALL") {
        return (
            <p className="rounded-2xl border border-hairline px-4 py-8 text-center text-[13px] text-slate-gray">
                {t("emptyOutgoing")}
            </p>
        );
    }

    return (
        <div className="space-y-4">
            {cancelModalTransfer ? (
                <CancelTransferModal
                    transfer={cancelModalTransfer}
                    cancelReason={cancelReason}
                    onChangeReason={setCancelReason}
                    isCancelling={isCancelling}
                    onClose={() => setCancelModalTransfer(null)}
                    onSubmit={handleCancelTransfer}
                />
            ) : null}

            {dispatchModalTransfer ? (
                <AssignDriverModal
                    transfer={dispatchModalTransfer}
                    driverControls={driverLookup.controls}
                    activeDrivers={activeDrivers}
                    driverId={modalDriverId}
                    onChangeDriverId={id => {
                        driverLookup.choose(id);
                        setModalDriverId(id);
                    }}
                    driverNote={modalDriverNote}
                    onChangeDriverNote={setModalDriverNote}
                    isDispatching={isDispatching}
                    onClose={() => setDispatchModalTransfer(null)}
                    onSubmit={handleDispatch}
                />
            ) : null}

            <InventoryPager
                page={page}
                pages={data?.meta.totalPages ?? 1}
                setPage={setPage}
            />
            {!transfers.length && <p>{t("emptyOutgoing")}</p>}
            {/* Filter Badges and Fleet Manager trigger */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    {[
                        { key: "ALL", label: tt("filterAll") },
                        { key: "IN_TRANSIT", label: tt("filterInTransit") },
                        { key: "SENT", label: tt("filterSent") },
                        { key: "RECEIVED", label: tt("filterReceived") },
                        { key: "REJECTED", label: tt("filterRejected") },
                    ].map(f => (
                        <button
                            key={f.key}
                            onClick={() => {
                                setPage(1);
                                setStatusFilter(f.key);
                            }}
                            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                                statusFilter === f.key
                                    ? "bg-amber-600 text-white shadow-sm"
                                    : "border border-hairline bg-surface-card text-slate-gray hover:text-foreground"
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => setOutgoingDriverModalOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-hairline bg-surface-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-amber-500/40 hover:bg-surface-ivory transition-colors"
                >
                    <Truck className="size-3.5 text-amber-600" />
                    {tt("fleetDriversCount", { count: driverLookup.total })}
                </button>
            </div>

            <DriverManagementModal
                open={outgoingDriverModalOpen}
                onClose={() => setOutgoingDriverModalOpen(false)}
                onSelectDriver={d => {
                    driverLookup.pin(d);
                    setModalDriverId(d.id);
                }}
            />

            {/* Transfers Table / Cards */}
            <div className="overflow-hidden rounded-2xl border border-hairline bg-surface-card">
                <table className="w-full text-left text-[13px]">
                    <thead className="bg-surface-ivory text-slate-gray border-b border-hairline">
                        <tr>
                            <th className="px-4 py-3 font-medium">
                                {tt("colDestination")}
                            </th>
                            <th className="px-4 py-3 font-medium">
                                {tt("colStatusDriver")}
                            </th>
                            <th className="px-4 py-3 font-medium">
                                {tt("colItemsTransferred")}
                            </th>
                            <th className="px-4 py-3 font-medium">
                                {tt("colTimeline")}
                            </th>
                            <th className="px-4 py-3 font-medium text-right">
                                {tt("colActions")}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                        {filteredTransfers.map(transfer => {
                            const isInTransit =
                                transfer.status === "IN_TRANSIT";
                            const isSent = transfer.status === "SENT";
                            const isReceived = transfer.status === "RECEIVED";

                            return (
                                <tr
                                    key={transfer.id}
                                    className="hover:bg-surface-ivory/20 transition-colors"
                                >
                                    <td className="px-4 py-3.5">
                                        <p className="font-semibold text-foreground">
                                            {transfer.toLocation.name}
                                        </p>
                                        <p className="text-[11px] text-slate-gray">
                                            {tt("fromLocationLine", {
                                                name: transfer.fromLocation
                                                    .name,
                                            })}
                                        </p>
                                    </td>

                                    <td className="px-4 py-3.5">
                                        <div className="space-y-1">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                    isInTransit
                                                        ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                                        : isSent
                                                          ? "bg-blue-500/10 text-blue-600"
                                                          : isReceived
                                                            ? "bg-emerald-500/10 text-emerald-600"
                                                            : "bg-rose-500/10 text-rose-600"
                                                }`}
                                            >
                                                {isInTransit && (
                                                    <Truck className="size-3 animate-pulse" />
                                                )}
                                                {transfer.status === "SENT" ||
                                                transfer.status ===
                                                    "IN_TRANSIT" ||
                                                transfer.status === "ARRIVED" ||
                                                transfer.status === "RECEIVED"
                                                    ? tt(
                                                          `statusLabels.${transfer.status}`,
                                                      )
                                                    : transfer.status}
                                            </span>

                                            {isSent && transfer.driverId && (
                                                <div className="text-[11px] font-medium text-amber-600">
                                                    {tt(
                                                        "awaitingDriverAcceptance",
                                                    )}
                                                </div>
                                            )}

                                            {transfer.driver && (
                                                <div className="flex items-center gap-1.5 text-[11px] text-slate-gray">
                                                    <span className="font-medium text-foreground">
                                                        {
                                                            transfer.driver
                                                                .displayName
                                                        }
                                                    </span>
                                                    {transfer.driver
                                                        .licencePlate && (
                                                        <span className="font-mono text-[10px] bg-surface-ivory px-1 rounded">
                                                            {
                                                                transfer.driver
                                                                    .licencePlate
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3.5">
                                        <div className="text-xs text-foreground max-w-xs">
                                            {transfer.lines
                                                .map(
                                                    l =>
                                                        `${l.ingredient.name} (${formatQty(l.quantitySent)} ${l.unitSent ?? l.ingredient.unit})`,
                                                )
                                                .join(", ")}
                                        </div>
                                        {transfer.note && (
                                            <p className="mt-0.5 text-[11px] text-slate-gray italic">
                                                &ldquo;{transfer.note}&rdquo;
                                            </p>
                                        )}
                                    </td>

                                    <td className="px-4 py-3.5 text-slate-gray text-xs">
                                        <div>
                                            {tt("sentAtTime", {
                                                time: transfer.sentAt
                                                    ? new Date(
                                                          transfer.sentAt,
                                                      ).toLocaleTimeString([], {
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      })
                                                    : "—",
                                            })}
                                        </div>
                                        {transfer.dispatchedAt && (
                                            <div className="text-[11px] text-amber-600">
                                                {tt("dispatchedAtTime", {
                                                    time: new Date(
                                                        transfer.dispatchedAt,
                                                    ).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    }),
                                                })}
                                            </div>
                                        )}
                                    </td>

                                    <td className="px-4 py-3.5 text-right">
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                            {isSent && !transfer.driverId && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDispatchModalTransfer(
                                                            transfer,
                                                        );
                                                        setModalDriverId("");
                                                        setModalDriverNote("");
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 hover:bg-amber-500/20"
                                                >
                                                    <Truck className="size-3.5" />
                                                    {tt("assignDriverBtn")}
                                                </button>
                                            )}
                                            {(isSent || isInTransit) && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCancelModalTransfer(
                                                            transfer,
                                                        );
                                                        setCancelReason("");
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20"
                                                >
                                                    <RotateCcw className="size-3.5" />
                                                    {tt("cancelBtn")}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
