"use client";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useIngredientLookup } from "../board/useInventoryLookup";

import { useCallback, useMemo, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Plus,
    Send,
    Trash2,
    Warehouse,
    X,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import EmptyState from "@/components/custom/molecules/EmptyState";
import UnderlineTabs from "@/components/custom/molecules/UnderlineTabs";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import {
    useGetStoreStationQueueQuery,
    useListInventoryUnitConversionsQuery,
    useRejectStationRequestMutation,
    useSendStationRequestMutation,
    useSendToStationStoreMutation,
    type InventorySupplyRequest,
    type InventoryTransfer,
} from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import {
    convertToBasePreview,
    formatStockWithConversion,
} from "@/domains/inventory/application/unitFormat";
import { formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type DirectLine = {
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
};

type StationView = "requests" | "issues" | "rejected";

function makeDirectLine(): DirectLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: "",
        quantity: "",
        unit: "",
    };
}

function readStationView(): StationView {
    if (typeof window === "undefined") return "requests";
    const raw = new URLSearchParams(window.location.search).get("stationView");
    if (raw === "issues" || raw === "rejected" || raw === "requests")
        return raw;
    return "requests";
}

export function StoreStationQueuePanel({
    locationId,
    readOnly = false,
}: {
    locationId?: string;
    /** View history/queue without send/reject/issue actions (e.g. F&B). */
    readOnly?: boolean;
}) {
    const t = useTranslations("stationInventory");
    const router = useRouter();
    const pathname = usePathname();
    const [directOpen, setDirectOpen] = useState(false);
    const [targetLocationId, setTargetLocationId] = useState("");
    const [directLines, setDirectLines] = useState<DirectLine[]>([
        makeDirectLine(),
    ]);
    const [directNote, setDirectNote] = useState("");
    const [rejectingReqId, setRejectingReqId] = useState<string | null>(null);
    const [rejectReqReason, setRejectReqReason] = useState("");
    const [expandedReqId, setExpandedReqId] = useState<string | null>(null);
    const [view, setView] = useState<StationView>(readStationView);

    const polling = usePollingOptions("live");
    const { data, isLoading } = useGetStoreStationQueueQuery(
        locationId ? { locationId } : undefined,
        polling,
    );
    const queue = data?.data;
    const backStoreId = queue?.backStore?.id || locationId;

    const {
        rows: ingredients,
        remember,
        controls,
    } = useIngredientLookup(backStoreId, !directOpen);
    const { data: convRes } = useListInventoryUnitConversionsQuery();

    const [sendRequest, { isLoading: isSendingReq }] =
        useSendStationRequestMutation();
    const [rejectRequest, { isLoading: isRejectingReq }] =
        useRejectStationRequestMutation();
    const [sendDirect, { isLoading: isSendingDirect }] =
        useSendToStationStoreMutation();

    const stationStores = queue?.stationStores ?? [];
    const pendingRequests = queue?.pendingRequests ?? [];
    const rejectedRequests = queue?.rejectedRequests ?? [];
    const sentTransfers = queue?.sentTransfers ?? [];

    const conversions = useMemo(() => convRes?.data ?? [], [convRes?.data]);
    const backStoreBalances = useMemo(() => {
        const map: Record<string, number> = {
            ...(queue?.backStoreBalances ?? {}),
        };
        for (const ing of ingredients) {
            if (map[ing.id] === undefined) {
                map[ing.id] = ing.onHandQty ?? 0;
            }
        }
        return map;
    }, [queue?.backStoreBalances, ingredients]);

    const syncView = useCallback(
        (next: StationView) => {
            setView(next);
            const params = new URLSearchParams(
                typeof window !== "undefined" ? window.location.search : "",
            );
            params.set("tab", "station-issue");
            if (next === "requests") params.delete("stationView");
            else params.set("stationView", next);
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, {
                scroll: false,
            });
        },
        [pathname, router],
    );

    const directRequestedByIng = useMemo(() => {
        const totals = new Map<string, number>();
        for (const line of directLines) {
            const qty = parseFloat(line.quantity);
            if (!line.ingredientId || !(qty > 0)) continue;
            const ing = ingredients.find(i => i.id === line.ingredientId);
            if (!ing) continue;
            const baseQty = convertToBasePreview(
                qty,
                line.unit,
                ing.unit,
                conversions,
            );
            if (baseQty != null) {
                totals.set(
                    line.ingredientId,
                    (totals.get(line.ingredientId) ?? 0) + baseQty,
                );
            }
        }
        return totals;
    }, [directLines, ingredients, conversions]);

    const hasDirectStockShortage = useMemo(() => {
        for (const [ingId, needed] of directRequestedByIng.entries()) {
            const have = backStoreBalances[ingId] ?? 0;
            if (have + 1e-6 < needed) return true;
        }
        return false;
    }, [directRequestedByIng, backStoreBalances]);

    async function handleSendRequest(requestId: string) {
        try {
            await sendRequest({ id: requestId }).unwrap();
            toast.success(t("toastSentToStation"), t("toastSentToStationDesc"));
            setExpandedReqId(null);
            setRejectingReqId(null);
        } catch (err) {
            toast.fromUnknown(err, t("errSendStation"));
        }
    }

    async function handleRejectRequest(requestId: string) {
        try {
            await rejectRequest({
                id: requestId,
                reason: rejectReqReason.trim() || undefined,
            }).unwrap();
            setRejectingReqId(null);
            setRejectReqReason("");
            setExpandedReqId(null);
            toast.success(t("toastReqRejected"), t("toastReqRejectedDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errRejectReq"));
        }
    }

    function handleDirectIngChange(lineId: string, ingId: string) {
        remember(ingId);
        const found = ingredients.find(i => i.id === ingId);
        setDirectLines(prev =>
            prev.map(l =>
                l.id === lineId
                    ? { ...l, ingredientId: ingId, unit: found?.unit ?? "" }
                    : l,
            ),
        );
    }

    async function handleSendDirect(e: React.FormEvent) {
        e.preventDefault();
        const destId = targetLocationId || stationStores[0]?.id;
        const valid = directLines.filter(
            l => l.ingredientId && parseFloat(l.quantity) > 0,
        );
        if (!destId || valid.length === 0) {
            toast.error(t("errAtLeastOne"));
            return;
        }
        try {
            await sendDirect({
                toLocationId: destId,
                note: directNote.trim() || undefined,
                lines: valid.map(l => ({
                    ingredientId: l.ingredientId,
                    quantity: parseFloat(l.quantity),
                    unit: l.unit || undefined,
                })),
            }).unwrap();
            setDirectOpen(false);
            setDirectLines([makeDirectLine()]);
            setDirectNote("");
            toast.success(t("toastSentToStation"), t("toastSentToStationDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errSendStation"));
        }
    }

    function formatDate(iso?: string | null) {
        if (!iso) return "—";
        return new Date(iso).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    function requestHasShortage(req: InventorySupplyRequest) {
        return req.lines.some(l => {
            const have = backStoreBalances[l.ingredientId] ?? 0;
            return have + 1e-6 < l.quantityRequested;
        });
    }

    const viewTabs = useMemo(
        () => [
            {
                id: "requests" as const,
                label: t("stationAsksTitle"),
                count:
                    pendingRequests.length > 0
                        ? pendingRequests.length
                        : undefined,
            },
            {
                id: "issues" as const,
                label: t("recentStationIssuesTitle"),
                count:
                    sentTransfers.length > 0 ? sentTransfers.length : undefined,
            },
            ...(readOnly || rejectedRequests.length > 0
                ? [
                      {
                          id: "rejected" as const,
                          label: t("rejectedRequestsTitle"),
                          count:
                              rejectedRequests.length > 0
                                  ? rejectedRequests.length
                                  : undefined,
                      },
                  ]
                : []),
        ],
        [
            pendingRequests.length,
            readOnly,
            rejectedRequests.length,
            sentTransfers.length,
            t,
        ],
    );

    const requestColumns = useMemo<DataTableColumn<InventorySupplyRequest>[]>(
        () => [
            {
                id: "when",
                header: t("colWhen"),
                sortValue: row => new Date(row.createdAt).getTime(),
                cell: row => (
                    <span className="font-mono text-[11px] text-slate-gray">
                        {formatDate(row.createdAt)}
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
                            onClick={() => {
                                setExpandedReqId(row.id);
                                setRejectingReqId(null);
                                setRejectReqReason("");
                            }}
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
                                onClick={() => void handleSendRequest(row.id)}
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [
            backStoreBalances,
            conversions,
            isRejectingReq,
            isSendingReq,
            readOnly,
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
                        {formatDate(row.receivedAt || row.sentAt)}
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
                        {formatDate(row.decidedAt || row.createdAt)}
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

    const expandedReq =
        pendingRequests.find(r => r.id === expandedReqId) ?? null;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                <RestorchSpinner className="size-6" />
            </div>
        );
    }

    if (!queue?.stationInventoryEnabled) {
        return (
            <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                <Warehouse className="mx-auto size-8 text-slate-gray/60" />
                <p className="mt-2 text-[14px] font-semibold text-foreground">
                    {t("disabledTitle")}
                </p>
                <p className="mt-1 text-[12px] text-slate-gray">
                    {t("disabledDesc")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12px] text-slate-gray">
                    {readOnly
                        ? t("storeQueueViewOnlySubtitle")
                        : t("storeQueueSubtitle")}
                </p>
                {!readOnly ? (
                    <button
                        type="button"
                        onClick={() => setDirectOpen(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[12px] font-semibold text-white hover:opacity-90"
                    >
                        <Send className="size-3.5" />
                        {t("sendDirectBtn")}
                    </button>
                ) : null}
            </div>

            <UnderlineTabs
                ariaLabel={t("storeQueueTitle")}
                tabs={viewTabs}
                value={view}
                onChange={syncView}
                barClassName="mx-0 px-0 sm:mx-0 sm:px-0"
            />

            {view === "requests" ? (
                <>
                    <DataTable
                        columns={requestColumns}
                        data={pendingRequests}
                        rowKey={row => row.id}
                        serverSide
                        showColumnToggle={false}
                        searchPlaceholder={null}
                        empty={
                            <EmptyState
                                compact
                                icon={Clock}
                                title={t("noStationAsks")}
                                description={t("storeQueueSubtitle")}
                            />
                        }
                        onRowClick={row => {
                            setExpandedReqId(row.id);
                            setRejectingReqId(null);
                            setRejectReqReason("");
                        }}
                        rowClassName={row =>
                            requestHasShortage(row)
                                ? "bg-rose-500/[0.03]"
                                : undefined
                        }
                    />
                </>
            ) : null}

            {expandedReq ? (
                <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <button
                        type="button"
                        className="flex-1 cursor-default"
                        aria-label={t("cancel")}
                        onClick={() => {
                            setExpandedReqId(null);
                            setRejectingReqId(null);
                            setRejectReqReason("");
                        }}
                    />
                    <aside className="relative flex h-full w-full max-w-full flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md md:max-w-lg">
                        <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
                            <div className="min-w-0">
                                <h4 className="truncate text-[16px] font-semibold text-foreground">
                                    {expandedReq.fromLocation.name}
                                </h4>
                                <p className="text-[12px] text-slate-gray">
                                    {formatDate(expandedReq.createdAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setExpandedReqId(null);
                                    setRejectingReqId(null);
                                    setRejectReqReason("");
                                }}
                                className="shrink-0 rounded-full p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                            {expandedReq.note ? (
                                <p className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2 text-[12px] text-slate-gray">
                                    {t("notePrefix", {
                                        note: expandedReq.note,
                                    })}
                                </p>
                            ) : null}

                            <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                                {expandedReq.lines.map(l => {
                                    const baseUnit =
                                        l.ingredient?.unit ?? l.unit ?? "";
                                    const have =
                                        backStoreBalances[l.ingredientId] ?? 0;
                                    const lineShort =
                                        have + 1e-6 < l.quantityRequested;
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

                            {requestHasShortage(expandedReq) ? (
                                <p className="inline-flex items-start gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] font-medium text-rose-600 dark:text-rose-400">
                                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                    {t("insufficientBackStoreBanner")}
                                </p>
                            ) : null}

                            {rejectingReqId === expandedReq.id ? (
                                <div className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
                                    <input
                                        value={rejectReqReason}
                                        onChange={e =>
                                            setRejectReqReason(e.target.value)
                                        }
                                        placeholder={t(
                                            "rejectReqReasonPlaceholder",
                                        )}
                                        className="h-10 w-full rounded-lg border border-hairline bg-background px-3 text-[13px]"
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            disabled={isRejectingReq}
                                            onClick={() =>
                                                void handleRejectRequest(
                                                    expandedReq.id,
                                                )
                                            }
                                            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50 sm:flex-none"
                                        >
                                            {isRejectingReq ? (
                                                <RestorchSpinner className="size-3.5" />
                                            ) : null}
                                            {t("confirmReject")}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRejectingReqId(null);
                                                setRejectReqReason("");
                                            }}
                                            className="inline-flex h-10 items-center rounded-xl border border-hairline px-3 text-[13px] font-medium text-slate-gray"
                                        >
                                            {t("cancel")}
                                        </button>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        {!readOnly && rejectingReqId !== expandedReq.id ? (
                            <div className="flex flex-col-reverse gap-2 border-t border-hairline bg-background px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    disabled={isSendingReq || isRejectingReq}
                                    onClick={() => {
                                        setRejectingReqId(expandedReq.id);
                                        setRejectReqReason("");
                                    }}
                                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-[13px] font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300 sm:w-auto"
                                >
                                    <XCircle className="size-3.5" />
                                    {t("rejectBtn")}
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        isSendingReq ||
                                        isRejectingReq ||
                                        requestHasShortage(expandedReq)
                                    }
                                    onClick={() =>
                                        void handleSendRequest(expandedReq.id)
                                    }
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
            ) : null}

            {view === "issues" ? (
                <DataTable
                    columns={issueColumns}
                    data={sentTransfers}
                    rowKey={row => row.id}
                    serverSide
                    showColumnToggle={false}
                    searchPlaceholder={null}
                    empty={
                        <EmptyState
                            compact
                            icon={Send}
                            title={t("noHistory")}
                            description={t("storeQueueSubtitle")}
                        />
                    }
                />
            ) : null}

            {view === "rejected" ? (
                <DataTable
                    columns={rejectedColumns}
                    data={rejectedRequests}
                    rowKey={row => row.id}
                    serverSide
                    showColumnToggle={false}
                    searchPlaceholder={null}
                    empty={
                        <EmptyState
                            compact
                            icon={XCircle}
                            title={t("rejectedRequestsTitle")}
                            description={t("noPendingRequests")}
                        />
                    }
                />
            ) : null}

            {directOpen ? (
                <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <div
                        className="flex-1"
                        onClick={() => setDirectOpen(false)}
                    />
                    <aside className="relative flex h-full w-full max-w-full flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md md:max-w-xl">
                        <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
                            <div className="min-w-0">
                                <h4 className="text-[16px] font-semibold text-foreground">
                                    {t("sendDirectTitle")}
                                </h4>
                                <p className="text-[12px] text-slate-gray">
                                    {t("storeQueueSubtitle")}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDirectOpen(false)}
                                className="shrink-0 rounded-full p-2 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSendDirect}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:p-6">
                                <div className="space-y-1.5">
                                    <label className="block text-[12px] font-semibold text-foreground">
                                        {t("selectStationStore")}
                                    </label>
                                    <InventoryNiceSelect
                                        value={
                                            targetLocationId ||
                                            stationStores[0]?.id ||
                                            ""
                                        }
                                        placeholder={t("selectStationStore")}
                                        options={stationStores.map(s => ({
                                            value: s.id,
                                            label: s.name,
                                        }))}
                                        onChange={setTargetLocationId}
                                    />
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-[12px] font-semibold text-foreground">
                                        {t("itemsToAsk")}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDirectLines(prev => [
                                                ...prev,
                                                makeDirectLine(),
                                            ])
                                        }
                                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                                    >
                                        <Plus className="size-3.5" />
                                        {t("addLine")}
                                    </button>
                                </div>

                                <div className="space-y-2.5">
                                    {controls}
                                    {directLines.map(line => {
                                        const selected = ingredients.find(
                                            i => i.id === line.ingredientId,
                                        );
                                        const haveQty = selected
                                            ? (backStoreBalances[selected.id] ??
                                              selected.onHandQty ??
                                              0)
                                            : 0;
                                        const totalNeedForIng = selected
                                            ? (directRequestedByIng.get(
                                                  selected.id,
                                              ) ?? 0)
                                            : 0;
                                        const isLineShort =
                                            Boolean(selected) &&
                                            totalNeedForIng > haveQty + 1e-6;
                                        return (
                                            <div
                                                key={line.id}
                                                className={cn(
                                                    "space-y-2 rounded-xl border p-3",
                                                    isLineShort
                                                        ? "border-rose-500/40 bg-rose-500/5"
                                                        : "border-hairline bg-secondary/20",
                                                )}
                                            >
                                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                                                    <div className="sm:col-span-6">
                                                        <InventoryNiceSelect
                                                            value={
                                                                line.ingredientId
                                                            }
                                                            placeholder={t(
                                                                "selectItem",
                                                            )}
                                                            options={ingredients.map(
                                                                i => ({
                                                                    value: i.id,
                                                                    label: `${i.name} (${formatStockWithConversion(backStoreBalances[i.id] ?? i.onHandQty ?? 0, i.unit, conversions)})`,
                                                                }),
                                                            )}
                                                            onChange={v =>
                                                                handleDirectIngChange(
                                                                    line.id,
                                                                    v,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-3">
                                                        <input
                                                            type="number"
                                                            min="0.0001"
                                                            step="any"
                                                            value={
                                                                line.quantity
                                                            }
                                                            onChange={e =>
                                                                setDirectLines(
                                                                    prev =>
                                                                        prev.map(
                                                                            l =>
                                                                                l.id ===
                                                                                line.id
                                                                                    ? {
                                                                                          ...l,
                                                                                          quantity:
                                                                                              e
                                                                                                  .target
                                                                                                  .value,
                                                                                      }
                                                                                    : l,
                                                                        ),
                                                                )
                                                            }
                                                            placeholder={t(
                                                                "qty",
                                                            )}
                                                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                                        />
                                                    </div>
                                                    <div className="flex items-center gap-1.5 sm:col-span-3">
                                                        <UnitPicker
                                                            baseUnit={
                                                                selected?.unit ||
                                                                line.unit ||
                                                                "kg"
                                                            }
                                                            value={
                                                                line.unit ||
                                                                selected?.unit ||
                                                                ""
                                                            }
                                                            onChange={u =>
                                                                setDirectLines(
                                                                    prev =>
                                                                        prev.map(
                                                                            l =>
                                                                                l.id ===
                                                                                line.id
                                                                                    ? {
                                                                                          ...l,
                                                                                          unit: u,
                                                                                      }
                                                                                    : l,
                                                                        ),
                                                                )
                                                            }
                                                            disabled={!selected}
                                                        />
                                                        {directLines.length >
                                                        1 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setDirectLines(
                                                                        prev =>
                                                                            prev.filter(
                                                                                l =>
                                                                                    l.id !==
                                                                                    line.id,
                                                                            ),
                                                                    )
                                                                }
                                                                className="rounded-lg p-1.5 text-slate-gray hover:bg-rose-500/10 hover:text-rose-600"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                </div>
                                                {selected ? (
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                        <span
                                                            className={cn(
                                                                "font-medium",
                                                                haveQty > 0
                                                                    ? "text-emerald-700 dark:text-emerald-400"
                                                                    : "text-rose-600 dark:text-rose-400",
                                                            )}
                                                        >
                                                            {t("inBackStore", {
                                                                qty: formatStockWithConversion(
                                                                    haveQty,
                                                                    selected.unit,
                                                                    conversions,
                                                                ),
                                                                unit: "",
                                                            }).trim()}
                                                        </span>
                                                        {isLineShort ? (
                                                            <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                                                                <AlertTriangle className="size-3" />
                                                                {t(
                                                                    "insufficientStockLine",
                                                                    {
                                                                        need: formatQty(
                                                                            totalNeedForIng,
                                                                        ),
                                                                        have: formatQty(
                                                                            haveQty,
                                                                        ),
                                                                        unit: selected.unit,
                                                                    },
                                                                )}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : null}
                                            </div>
                                        );
                                    })}
                                </div>

                                <div>
                                    <label className="mb-1 block text-[12px] font-semibold text-foreground">
                                        {t("noteOptional")}
                                    </label>
                                    <input
                                        value={directNote}
                                        onChange={e =>
                                            setDirectNote(e.target.value)
                                        }
                                        placeholder={t("noteOptional")}
                                        className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 border-t border-hairline bg-background px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    onClick={() => setDirectOpen(false)}
                                    className="h-10 w-full rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary sm:w-auto"
                                >
                                    {t("cancel")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={
                                        isSendingDirect ||
                                        hasDirectStockShortage
                                    }
                                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:w-auto"
                                >
                                    {isSendingDirect ? (
                                        <RestorchSpinner className="size-4" />
                                    ) : (
                                        <Send className="size-4" />
                                    )}
                                    {t("sendBtn")}
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            ) : null}
        </div>
    );
}
