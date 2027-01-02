"use client";

import { useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Check,
    ChevronRight,
    ClipboardList,
    RefreshCw,
    Replace,
    X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import DataTable, {
    type DataTableColumn,
    type DataTablePagination,
} from "@/components/custom/organisms/DataTable";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    type OrderAdjustmentDisposition,
    useApprovalHistoryQuery,
    useApproveCancellationRequestMutation,
    useApproveChangeRequestMutation,
    useOrderMutationApprovalsQuery,
    useRejectCancellationRequestMutation,
    useRejectChangeRequestMutation,
    type ApprovalPeriod,
    type ApprovalQueueItem,
    type ApprovalRequestType,
} from "@/context/services/ordersApi";
import { usePathname } from "@/i18n/navigation";
import ApprovalDetailSideSheet from "@/domains/orders/ui/ApprovalDetailSideSheet";
import CreditApprovalsPanel from "@/domains/payments/ui/CreditApprovalsPanel";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function formatChangeValue(value: unknown): string {
    if (value == null || value === "") return "";
    if (
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    ) {
        return String(value);
    }
    if (Array.isArray(value)) {
        return value
            .map(entry => formatChangeValue(entry))
            .filter(Boolean)
            .join(", ");
    }
    if (typeof value === "object") {
        return JSON.stringify(value);
    }
    return String(value);
}

function itemStateLabel(
    state: string,
    t: ReturnType<typeof useTranslations<"managerApprovals">>,
) {
    const key = `itemStates.${state}` as const;
    if (t.has(key)) return t(key);
    return state.replaceAll("_", " ");
}

function statusTone(
    status: string,
): "warning" | "success" | "danger" | "secondary" {
    switch (status) {
        case "PENDING":
            return "warning";
        case "APPROVED":
        case "APPLIED":
            return "success";
        case "REJECTED":
            return "danger";
        default:
            return "secondary";
    }
}

function _detailHref(row: ApprovalQueueItem, basePath: string) {
    const kind = row.type === "CANCELLATION" ? "cancellation" : "change";
    return `${basePath}/approvals/${kind}/${row.requestId}`;
}

export default function ManagerApprovalsPage() {
    const t = useTranslations("managerApprovals");
    const tCommon = useTranslations("common");
    const pathname = usePathname();
    const isCashier = pathname.startsWith("/cashier");
    const _basePath = pathname.startsWith("/owner/")
        ? "/owner"
        : isCashier
          ? "/cashier"
          : "/manager";
    const [tab, setTab] = useState<"pending" | "history">("pending");
    const [period, setPeriod] = useState<ApprovalPeriod>("day");
    const [typeFilter, setTypeFilter] = useState<ApprovalRequestType | "ALL">(
        "ALL",
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [page, setPage] = useState(1);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [selectedSheetItem, setSelectedSheetItem] =
        useState<ApprovalQueueItem | null>(null);
    const [dispositionByKey, setDispositionByKey] = useState<
        Record<string, OrderAdjustmentDisposition>
    >({});
    const limit = 20;

    const pollMs = useRealtimePollMs(10_000);

    const { data, isLoading, isError, isFetching, refetch } =
        useOrderMutationApprovalsQuery(undefined, {
            pollingInterval: tab === "pending" ? pollMs : 0,
            refetchOnFocus: true,
            refetchOnReconnect: true,
        });

    const {
        data: history,
        isLoading: historyLoading,
        isError: historyError,
        refetch: refetchHistory,
    } = useApprovalHistoryQuery(
        {
            period,
            type: typeFilter,
            q: searchQuery.trim() || undefined,
            page,
            limit,
        },
        { skip: tab !== "history", pollingInterval: 0 },
    );

    const [approveCancel] = useApproveCancellationRequestMutation();
    const [rejectCancel] = useRejectCancellationRequestMutation();
    const [approveChange] = useApproveChangeRequestMutation();
    const [rejectChange] = useRejectChangeRequestMutation();

    const rows = useMemo(() => data?.data ?? [], [data?.data]);
    const summary = data?.summary ?? {
        pendingCount: rows.length,
        cancellationCount: rows.filter(r => r.type === "CANCELLATION").length,
        changeCount: rows.filter(r => r.type === "CHANGE").length,
    };

    const pendingFiltered = useMemo(() => {
        if (typeFilter === "ALL") return rows;
        return rows.filter(r => r.type === typeFilter);
    }, [rows, typeFilter]);

    const periods: Array<{ id: ApprovalPeriod; label: string }> = [
        { id: "day", label: t("periodDay") },
        { id: "week", label: t("periodWeek") },
        { id: "month", label: t("periodMonth") },
    ];

    async function decide(
        row: ApprovalQueueItem,
        decision: "approve" | "reject",
    ) {
        const key = `${row.type}-${row.requestId}`;
        const isQtyChange = Boolean(
            row.requestedChange && "newQuantity" in row.requestedChange,
        );
        const rowDisposition: OrderAdjustmentDisposition =
            dispositionByKey[key] ?? "NOT_COOKED";
        setBusyId(`${key}-${decision}`);
        try {
            if (row.type === "CANCELLATION") {
                if (decision === "approve") {
                    await approveCancel({
                        requestId: row.requestId,
                        expectedOrderItemVersion: row.itemVersion,
                        disposition: rowDisposition,
                    }).unwrap();
                } else {
                    await rejectCancel({
                        requestId: row.requestId,
                        expectedOrderItemVersion: row.itemVersion,
                        decisionReason: "Rejected",
                    }).unwrap();
                }
            } else if (decision === "approve") {
                await approveChange({
                    requestId: row.requestId,
                    expectedOrderItemVersion: row.itemVersion,
                    ...(isQtyChange ? { disposition: rowDisposition } : {}),
                }).unwrap();
            } else {
                await rejectChange({
                    requestId: row.requestId,
                    expectedOrderItemVersion: row.itemVersion,
                    decisionReason: "Rejected",
                }).unwrap();
            }
            toast.success(
                decision === "approve"
                    ? t("toastApproved")
                    : t("toastRejected"),
                row.itemName,
            );
        } catch (err) {
            toast.fromUnknown(
                err,
                decision === "approve"
                    ? t("toastApproveError")
                    : t("toastRejectError"),
            );
        } finally {
            setBusyId(null);
        }
    }

    const historyColumns: DataTableColumn<ApprovalQueueItem>[] = useMemo(
        () => [
            {
                id: "when",
                header: t("colWhen"),
                cell: row => (
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[13px] font-medium">
                            {new Date(row.requestedAt).toLocaleString(
                                undefined,
                                {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                },
                            )}
                        </span>
                        <span className="text-[11px] text-slate-gray">
                            {row.requestedByName}
                        </span>
                    </div>
                ),
            },
            {
                id: "type",
                header: t("colType"),
                cell: row => (
                    <Badge
                        variant={
                            row.type === "CANCELLATION" ? "danger" : "warning"
                        }
                        className="rounded-full"
                    >
                        {row.type === "CANCELLATION"
                            ? t("typeCancellation")
                            : t("typeChange")}
                    </Badge>
                ),
            },
            {
                id: "item",
                header: t("colItem"),
                cell: row => (
                    <div>
                        <p className="font-medium text-foreground">
                            {row.itemName}
                        </p>
                        <p className="text-[12px] text-slate-gray">
                            {row.tableDisplayNumber
                                ? `#${row.tableDisplayNumber}`
                                : row.tableDisplayName}{" "}
                            · {row.stationName}
                        </p>
                    </div>
                ),
            },
            {
                id: "status",
                header: t("colStatus"),
                cell: row => (
                    <Badge
                        variant={statusTone(row.status)}
                        className="rounded-full"
                    >
                        {t.has(`status.${row.status}` as "status.PENDING")
                            ? t(`status.${row.status}` as "status.PENDING")
                            : row.status}
                    </Badge>
                ),
            },
            {
                id: "actions",
                header: "",
                cell: row => (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-full text-[12px]"
                        onClick={e => {
                            e.stopPropagation();
                            setSelectedSheetItem(row);
                        }}
                    >
                        {t("viewDetail")}
                        <ChevronRight className="size-3.5" />
                    </Button>
                ),
            },
        ],
        [t],
    );

    const historyPagination: DataTablePagination | undefined = history
        ? {
              page: history.pagination.page,
              totalPages: Math.max(history.pagination.totalPages, 1),
              total: history.pagination.total,
              limit: history.pagination.limit,
              onPageChange: setPage,
          }
        : undefined;

    return (
        <DashboardFrame>
            <CreditApprovalsPanel />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={isCashier ? t("cashierEyebrow") : t("eyebrow")}
                    title={isCashier ? t("cashierTitle") : t("title")}
                    description={
                        isCashier ? t("cashierDescription") : t("description")
                    }
                />
                <div className="flex flex-wrap items-center gap-2 self-start">
                    <div className="flex rounded-[12px] border border-hairline bg-card p-1">
                        {(
                            [
                                { id: "pending", label: t("tabPending") },
                                { id: "history", label: t("tabHistory") },
                            ] as const
                        ).map(entry => (
                            <button
                                key={entry.id}
                                type="button"
                                onClick={() => {
                                    setTab(entry.id);
                                    setPage(1);
                                }}
                                className={cn(
                                    "rounded-[10px] px-2.5 py-1 text-[11px] font-normal transition-colors sm:px-3 sm:py-1.5 sm:text-[13px] sm:font-medium",
                                    tab === entry.id
                                        ? "bg-brand text-white"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {entry.label}
                            </button>
                        ))}
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        className="h-7 gap-1 px-2 text-[11px] font-normal sm:h-8 sm:text-xs sm:font-medium"
                        onClick={() => {
                            void refetch();
                            if (tab === "history") void refetchHistory();
                        }}
                    >
                        <RefreshCw
                            className={cn(
                                "size-3",
                                isFetching && "animate-spin",
                            )}
                        />
                        {tCommon("refresh")}
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline sm:rounded-2xl">
                {[
                    {
                        label: t("cardPending"),
                        value: summary.pendingCount,
                        icon: ClipboardList,
                    },
                    {
                        label: t("cardCancellations"),
                        value: summary.cancellationCount,
                        icon: X,
                    },
                    {
                        label: t("cardChanges"),
                        value: summary.changeCount,
                        icon: Replace,
                    },
                ].map(card => (
                    <div
                        key={card.label}
                        className="flex items-center gap-2 bg-card px-2.5 py-2.5 sm:gap-3 sm:px-4 sm:py-3.5"
                    >
                        <span className="flex size-7 items-center justify-center rounded-lg bg-secondary/60 text-slate-gray sm:size-9 sm:rounded-xl">
                            <card.icon className="size-3.5 sm:size-4" />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-[9px] font-normal uppercase tracking-[0.06em] text-slate-gray sm:text-[11px]">
                                {card.label}
                            </p>
                            <p className="text-[15px] font-normal tabular-nums text-foreground sm:text-[20px] sm:font-semibold">
                                {card.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {(
                    [
                        { id: "ALL", label: t("filterAll") },
                        {
                            id: "CANCELLATION",
                            label: t("typeCancellation"),
                        },
                        { id: "CHANGE", label: t("typeChange") },
                    ] as const
                ).map(entry => (
                    <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                            setTypeFilter(entry.id);
                            setPage(1);
                        }}
                        className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[11px] font-normal transition-colors sm:px-3 sm:py-1 sm:text-[12px]",
                            typeFilter === entry.id
                                ? "border-brand bg-brand-soft text-brand"
                                : "border-hairline text-slate-gray hover:text-foreground",
                        )}
                    >
                        {entry.label}
                    </button>
                ))}
            </div>

            {tab === "pending" ? (
                <>
                    {isLoading ? (
                        <div className="flex items-center gap-2 text-slate-gray">
                            <RestorchSpinner className="size-4 " />
                            {t("loading")}
                        </div>
                    ) : null}
                    {isError ? (
                        <p className="text-sm text-destructive">
                            {t("loadError")}
                        </p>
                    ) : null}
                    {!isLoading && !isError && pendingFiltered.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-hairline bg-card/60 px-4 py-10 text-center sm:rounded-2xl sm:px-6 sm:py-16">
                            <ClipboardList className="mx-auto size-6 text-slate-gray/50 sm:size-8" />
                            <p className="mt-2 text-[13px] font-normal text-foreground sm:mt-3 sm:text-[15px] sm:font-medium">
                                {t("emptyTitle")}
                            </p>
                            <p className="mt-1 text-[11px] font-normal text-slate-gray sm:text-[13px]">
                                {t("empty")}
                            </p>
                        </div>
                    ) : null}

                    <div className="space-y-3">
                        {pendingFiltered.map(row => {
                            const rowKey = `${row.type}-${row.requestId}`;
                            const isQtyChange = Boolean(
                                row.requestedChange &&
                                    "newQuantity" in row.requestedChange,
                            );
                            const needsDisposition =
                                row.type === "CANCELLATION" || isQtyChange;
                            const rowDisposition =
                                dispositionByKey[rowKey] ?? "NOT_COOKED";
                            const changeSummary = row.requestedChange
                                ? isQtyChange
                                    ? `Reduce quantity: ${row.quantity}× → ${String(row.requestedChange.newQuantity)}×`
                                    : Object.entries(row.requestedChange)
                                          .filter(
                                              ([, value]) =>
                                                  value != null && value !== "",
                                          )
                                          .map(
                                              ([key, value]) =>
                                                  `${key}: ${formatChangeValue(value)}`,
                                          )
                                          .join(" · ")
                                : null;
                            const approveBusy = busyId === `${rowKey}-approve`;
                            const rejectBusy = busyId === `${rowKey}-reject`;

                            return (
                                <article
                                    key={`${row.type}-${row.requestId}`}
                                    className="rounded-2xl border border-hairline bg-card p-4 transition-colors hover:bg-secondary/20 sm:p-5"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant={
                                                        row.type ===
                                                        "CANCELLATION"
                                                            ? "danger"
                                                            : "warning"
                                                    }
                                                    className="rounded-full"
                                                >
                                                    {row.type === "CANCELLATION"
                                                        ? t("typeCancellation")
                                                        : t("typeChange")}
                                                </Badge>
                                                <span className="text-[12px] text-slate-gray">
                                                    {new Date(
                                                        row.requestedAt,
                                                    ).toLocaleString(
                                                        undefined,
                                                        {
                                                            month: "short",
                                                            day: "numeric",
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        },
                                                    )}
                                                </span>
                                            </div>
                                            <h2 className="mt-2 text-[17px] font-semibold tracking-tight text-foreground">
                                                {row.type === "CANCELLATION"
                                                    ? t("prefixCancel")
                                                    : t("prefixChange")}{" "}
                                                {row.itemName}
                                            </h2>
                                            <p className="mt-1 text-[13px] text-slate-gray">
                                                {row.tableDisplayNumber
                                                    ? `#${row.tableDisplayNumber}`
                                                    : row.tableDisplayName}{" "}
                                                · {row.stationName} ·{" "}
                                                {itemStateLabel(
                                                    row.itemState,
                                                    t,
                                                )}
                                            </p>
                                            <p className="mt-0.5 text-[13px] text-slate-gray">
                                                {t("requestedBy", {
                                                    name: row.requestedByName,
                                                })}{" "}
                                                · {row.quantity}× ·{" "}
                                                {formatEtb(
                                                    Number(row.lineTotal),
                                                )}
                                            </p>
                                            {row.reason ? (
                                                <p className="mt-2 text-[13px] text-foreground">
                                                    {row.reason}
                                                </p>
                                            ) : null}
                                            {changeSummary ? (
                                                <p className="mt-1 text-[12px] font-medium text-primary">
                                                    {changeSummary}
                                                </p>
                                            ) : null}
                                        </div>
                                    </div>
                                    {needsDisposition ? (
                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDispositionByKey(p => ({
                                                        ...p,
                                                        [rowKey]: "NOT_COOKED",
                                                    }))
                                                }
                                                className={cn(
                                                    "rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                                                    rowDisposition ===
                                                        "NOT_COOKED"
                                                        ? "border-primary bg-primary/10 text-primary"
                                                        : "border-hairline text-slate-gray hover:text-foreground",
                                                )}
                                            >
                                                Human Error (Not Cooked ·
                                                Restock)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDispositionByKey(p => ({
                                                        ...p,
                                                        [rowKey]:
                                                            "COOKED_WASTE",
                                                    }))
                                                }
                                                className={cn(
                                                    "rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                                                    rowDisposition ===
                                                        "COOKED_WASTE"
                                                        ? "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                                        : "border-hairline text-slate-gray hover:text-foreground",
                                                )}
                                            >
                                                Cooked by Mistake (Keep Stock −
                                                Waste)
                                            </button>
                                        </div>
                                    ) : null}
                                    <div className="mt-4 flex flex-wrap items-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-8 gap-1.5 rounded-full"
                                            disabled={!!busyId}
                                            onClick={() =>
                                                void decide(row, "approve")
                                            }
                                        >
                                            {approveBusy ? (
                                                <RestorchSpinner className="size-3.5 " />
                                            ) : (
                                                <Check className="size-3.5" />
                                            )}
                                            {t("approve")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1.5 rounded-full"
                                            disabled={!!busyId}
                                            onClick={() =>
                                                void decide(row, "reject")
                                            }
                                        >
                                            {rejectBusy ? (
                                                <RestorchSpinner className="size-3.5 " />
                                            ) : (
                                                <X className="size-3.5" />
                                            )}
                                            {t("reject")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 rounded-full text-[12px]"
                                            onClick={() =>
                                                setSelectedSheetItem(row)
                                            }
                                        >
                                            {t("viewDetail")}
                                            <ChevronRight className="size-3.5" />
                                        </Button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </>
            ) : (
                <>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-[12px] border border-hairline bg-card p-1">
                            {periods.map(entry => (
                                <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => {
                                        setPeriod(entry.id);
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors",
                                        period === entry.id
                                            ? "bg-brand text-white"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    {entry.label}
                                </button>
                            ))}
                        </div>
                        {history ? (
                            <p className="text-[12px] text-slate-gray">
                                {t("historyRange", {
                                    from: history.from,
                                    to: history.to,
                                })}
                            </p>
                        ) : null}
                    </div>

                    {historyError ? (
                        <p className="text-sm text-destructive">
                            {t("historyError")}
                        </p>
                    ) : (
                        <DataTable
                            columns={historyColumns}
                            data={history?.data ?? []}
                            rowKey={row => `${row.type}-${row.requestId}`}
                            onRowClick={row => setSelectedSheetItem(row)}
                            empty={
                                historyLoading
                                    ? t("loadingHistory")
                                    : t("historyEmpty")
                            }
                            searchPlaceholder={t("historySearch")}
                            searchQuery={searchQuery}
                            onSearchChange={q => {
                                setSearchQuery(q);
                                setPage(1);
                            }}
                            serverSide
                            pagination={historyPagination}
                        />
                    )}
                </>
            )}

            <ApprovalDetailSideSheet
                item={selectedSheetItem}
                onClose={() => setSelectedSheetItem(null)}
                onDecided={() => {
                    void refetch();
                    void refetchHistory();
                }}
            />
        </DashboardFrame>
    );
}
