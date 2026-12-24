"use client";

import { AlertTriangle, Send, X, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type {
    InventorySupplyRequest,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { cn } from "@/lib/utils";
import { formatQueueDate } from "./stationQueueTypes";

type Props = {
    request: InventorySupplyRequest | null;
    backStoreBalances: Record<string, number>;
    conversions: InventoryUnitConversion[];
    readOnly: boolean;
    rejectingReqId: string | null;
    rejectReqReason: string;
    onChangeRejectReason: (value: string) => void;
    onStartReject: (reqId: string) => void;
    onCancelReject: () => void;
    onConfirmReject: (reqId: string) => void;
    onSendRequest: (reqId: string) => void;
    isSendingReq: boolean;
    isRejectingReq: boolean;
    hasShortage: boolean;
    onClose: () => void;
};

export function StationRequestDrawer({
    request,
    backStoreBalances,
    conversions,
    readOnly,
    rejectingReqId,
    rejectReqReason,
    onChangeRejectReason,
    onStartReject,
    onCancelReject,
    onConfirmReject,
    onSendRequest,
    isSendingReq,
    isRejectingReq,
    hasShortage,
    onClose,
}: Props) {
    const t = useTranslations("stationInventory");

    if (!request) return null;

    return (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
            <button
                type="button"
                className="flex-1 cursor-default"
                aria-label={t("cancel")}
                onClick={onClose}
            />
            <aside className="relative flex h-full w-full max-w-full flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md md:max-w-lg">
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h4 className="truncate text-[16px] font-semibold text-foreground">
                            {request.fromLocation.name}
                        </h4>
                        <p className="text-[12px] text-slate-gray">
                            {formatQueueDate(request.createdAt)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-full p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                    {request.note ? (
                        <p className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2 text-[12px] text-slate-gray">
                            {t("notePrefix", { note: request.note })}
                        </p>
                    ) : null}

                    <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                        {request.lines.map(l => {
                            const baseUnit = l.ingredient?.unit ?? l.unit ?? "";
                            const have = backStoreBalances[l.ingredientId] ?? 0;
                            const lineShort = have + 1e-6 < l.quantityRequested;
                            return (
                                <div
                                    key={l.id}
                                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[13px]"
                                >
                                    <div className="min-w-0">
                                        <span className="font-medium text-foreground">
                                            {l.ingredient?.name}
                                        </span>
                                        <p
                                            className={cn(
                                                "text-[11px] font-medium",
                                                lineShort
                                                    ? "text-rose-600 dark:text-rose-400"
                                                    : "text-emerald-700 dark:text-emerald-400",
                                            )}
                                        >
                                            {t("inBackStore", {
                                                qty: formatStockWithConversion(
                                                    have,
                                                    baseUnit,
                                                    conversions,
                                                ),
                                                unit: "",
                                            }).trim()}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-semibold tabular-nums">
                                        {formatStockWithConversion(
                                            l.quantityRequested,
                                            baseUnit,
                                            conversions,
                                        )}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {hasShortage ? (
                        <p className="inline-flex items-start gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] font-medium text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                            {t("insufficientBackStoreBanner")}
                        </p>
                    ) : null}

                    {rejectingReqId === request.id ? (
                        <div className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
                            <input
                                value={rejectReqReason}
                                onChange={e =>
                                    onChangeRejectReason(e.target.value)
                                }
                                placeholder={t("rejectReqReasonPlaceholder")}
                                className="h-10 w-full rounded-lg border border-hairline bg-background px-3 text-[13px]"
                            />
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    disabled={isRejectingReq}
                                    onClick={() => onConfirmReject(request.id)}
                                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50 sm:flex-none"
                                >
                                    {isRejectingReq ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : null}
                                    {t("confirmReject")}
                                </button>
                                <button
                                    type="button"
                                    onClick={onCancelReject}
                                    className="inline-flex h-10 items-center rounded-xl border border-hairline px-3 text-[13px] font-medium text-slate-gray"
                                >
                                    {t("cancel")}
                                </button>
                            </div>
                        </div>
                    ) : null}
                </div>

                {!readOnly && rejectingReqId !== request.id ? (
                    <div className="flex flex-col-reverse gap-2 border-t border-hairline bg-background px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                        <button
                            type="button"
                            disabled={isSendingReq || isRejectingReq}
                            onClick={() => onStartReject(request.id)}
                            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-[13px] font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300 sm:w-auto"
                        >
                            <XCircle className="size-3.5" />
                            {t("rejectBtn")}
                        </button>
                        <button
                            type="button"
                            disabled={
                                isSendingReq || isRejectingReq || hasShortage
                            }
                            onClick={() => onSendRequest(request.id)}
                            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {isSendingReq ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : (
                                <Send className="size-3.5" />
                            )}
                            {t("sendFromBackStore")}
                        </button>
                    </div>
                ) : null}
            </aside>
        </div>
    );
}
