"use client";

import { useMemo } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Send,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type { DataTableColumn } from "@/components/custom/organisms/DataTable";
import type {
    InventorySupplyRequest,
    InventoryTransfer,
    InventoryUnitConversion,
} from "@/context/services/inventoryApi";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { cn } from "@/lib/utils";
import { formatQueueDate } from "./stationQueueTypes";

export function useStationQueueColumns({
    conversions,
    readOnly,
    isSendingReq,
    isRejectingReq,
    requestHasShortage,
    onOpenDetails,
    onSendRequest,
}: {
    conversions: InventoryUnitConversion[];
    readOnly: boolean;
    isSendingReq: boolean;
    isRejectingReq: boolean;
    requestHasShortage: (req: InventorySupplyRequest) => boolean;
    onOpenDetails: (id: string) => void;
    onSendRequest: (id: string) => void;
}) {
    const t = useTranslations("stationInventory");

    const requestColumns = useMemo<DataTableColumn<InventorySupplyRequest>[]>(
        () => [
            {
                id: "when",
                header: t("colWhen"),
                sortValue: row => new Date(row.createdAt).getTime(),
                cell: row => (
                    <span className="font-mono text-[11px] text-slate-gray">
                        {formatQueueDate(row.createdAt)}
                    </span>
                ),
            },
            {
                id: "station",
                header: t("colStation"),
                cardPrimary: true,
                sortValue: row => row.fromLocation.name,
                cell: row => (
                    <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground">
                            {row.fromLocation.name}
                        </p>
                        {row.note ? (
                            <p className="truncate text-[11px] text-slate-gray">
                                {t("notePrefix", { note: row.note })}
                            </p>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "items",
                header: t("colItems"),
                cell: row => {
                    const short = requestHasShortage(row);
                    return (
                        <div className="min-w-0 space-y-0.5">
                            <p className="text-[12px] font-medium text-foreground">
                                {t("itemCount", { count: row.lines.length })}
                            </p>
                            <p className="line-clamp-2 text-[11px] text-slate-gray">
                                {row.lines
                                    .map(l => {
                                        const unit =
                                            l.ingredient?.unit || l.unit || "";
                                        return `${l.ingredient?.name} (${formatStockWithConversion(l.quantityRequested, unit, conversions)})`;
                                    })
                                    .join(", ")}
                            </p>
                            {short ? (
                                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                                    <AlertTriangle className="size-3" />
                                    {t("insufficientBackStoreBanner")}
                                </p>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                id: "actions",
                header: t("colActions"),
                cell: row => (
                    <div
                        className="flex flex-wrap items-center justify-end gap-1.5"
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => onOpenDetails(row.id)}
                            className="inline-flex h-8 items-center rounded-lg border border-hairline px-2.5 text-[11px] font-medium text-foreground hover:bg-secondary"
                        >
                            {t("viewDetails")}
                        </button>
                        {!readOnly ? (
                            <button
                                type="button"
                                disabled={
                                    isSendingReq ||
                                    isRejectingReq ||
                                    requestHasShortage(row)
                                }
                                onClick={() => onSendRequest(row.id)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-2.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSendingReq ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : (
                                    <Send className="size-3.5" />
                                )}
                                <span className="hidden sm:inline">
                                    {t("sendFromBackStore")}
                                </span>
                                <span className="sm:hidden">
                                    {t("sendBtn")}
                                </span>
                            </button>
                        ) : null}
                    </div>
                ),
            },
        ],
        [
            conversions,
            isRejectingReq,
            isSendingReq,
            onOpenDetails,
            onSendRequest,
            readOnly,
            requestHasShortage,
            t,
        ],
    );

    const issueColumns = useMemo<DataTableColumn<InventoryTransfer>[]>(
        () => [
            {
                id: "when",
                header: t("colWhen"),
                sortValue: row =>
                    new Date(
                        row.receivedAt || row.sentAt || row.createdAt,
                    ).getTime(),
                cell: row => (
                    <span className="font-mono text-[11px] text-slate-gray">
                        {formatQueueDate(row.receivedAt || row.sentAt)}
                    </span>
                ),
            },
            {
                id: "station",
                header: t("colStation"),
                cardPrimary: true,
                sortValue: row => row.toLocation.name,
                cell: row => (
                    <span className="text-[13px] font-medium text-foreground">
                        → {row.toLocation.name}
                    </span>
                ),
            },
            {
                id: "items",
                header: t("colItems"),
                cell: row => (
                    <p className="line-clamp-2 text-[12px] text-slate-gray">
                        {row.lines
                            .map(l => {
                                const unit =
                                    l.ingredient?.unit || l.unitSent || "";
                                return `${l.ingredient?.name} (${formatStockWithConversion(l.quantitySent, unit, conversions)})`;
                            })
                            .join(", ")}
                        {row.status === "REJECTED" && row.rejectionReason
                            ? ` — ${row.rejectionReason}`
                            : ""}
                    </p>
                ),
            },
            {
                id: "status",
                header: t("colStatus"),
                sortValue: row => row.status,
                cell: row => (
                    <span
                        className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            row.status === "RECEIVED"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : row.status === "REJECTED"
                                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                        )}
                    >
                        {row.status === "RECEIVED" ? (
                            <CheckCircle2 className="size-3" />
                        ) : row.status === "REJECTED" ? (
                            <XCircle className="size-3" />
                        ) : (
                            <Clock className="size-3" />
                        )}
                        {row.status === "RECEIVED"
                            ? t("acceptedBadge")
                            : row.status === "REJECTED"
                              ? t("rejectedBadge")
                              : t("waitingAcceptBadge")}
                    </span>
                ),
            },
        ],
        [conversions, t],
    );

    const rejectedColumns = useMemo<DataTableColumn<InventorySupplyRequest>[]>(
        () => [
            {
                id: "when",
                header: t("colWhen"),
                sortValue: row =>
                    new Date(row.decidedAt || row.createdAt).getTime(),
                cell: row => (
                    <span className="font-mono text-[11px] text-slate-gray">
                        {formatQueueDate(row.decidedAt || row.createdAt)}
                    </span>
                ),
            },
            {
                id: "station",
                header: t("colStation"),
                cardPrimary: true,
                sortValue: row => row.fromLocation.name,
                cell: row => (
                    <span className="text-[13px] font-medium text-foreground">
                        {row.fromLocation.name}
                    </span>
                ),
            },
            {
                id: "items",
                header: t("colItems"),
                cell: row => (
                    <p className="line-clamp-2 text-[12px] text-slate-gray">
                        {row.lines
                            .map(l => {
                                const unit = l.ingredient?.unit || l.unit || "";
                                return `${l.ingredient?.name} (${formatStockWithConversion(l.quantityRequested, unit, conversions)})`;
                            })
                            .join(", ")}
                        {row.decisionNote ? ` — ${row.decisionNote}` : ""}
                    </p>
                ),
            },
            {
                id: "status",
                header: t("colStatus"),
                cell: () => (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        <XCircle className="size-3" />
                        {t("rejectedBadge")}
                    </span>
                ),
            },
        ],
        [conversions, t],
    );

    return { requestColumns, issueColumns, rejectedColumns };
}
