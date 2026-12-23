"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useCallback, useMemo, useState } from "react";
import {
    CheckCircle2,
    Clock,
    Image as ImageIcon,
    PackageCheck,
    Receipt,
    Search,
    X,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import EmptyState from "@/components/custom/molecules/EmptyState";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import {
    useAcceptPurchaseHandoverMutation,
    useListPurchaseHandoversQuery,
    useRejectPurchaseHandoverMutation,
    type PurchaseHandover,
} from "@/context/services/inventoryApi";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { useCanSeeInventoryMoney } from "@/domains/inventory/application/inventoryMoneyVisibility";
import { formatEtb, formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type StatusFilter = "PENDING" | "ACCEPTED" | "REJECTED" | "ALL";

const STATUS_VALUES: StatusFilter[] = [
    "ALL",
    "PENDING",
    "ACCEPTED",
    "REJECTED",
];

function readStatusParam(): StatusFilter {
    if (typeof window === "undefined") return "ALL";
    const raw = new URLSearchParams(window.location.search)
        .get("status")
        ?.toUpperCase();
    return STATUS_VALUES.includes(raw as StatusFilter)
        ? (raw as StatusFilter)
        : "ALL";
}

function readSearchParam(): string {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("hq") ?? "";
}

export function PurchaseHandoversPanel({
    locationId,
    stockTargetName,
}: {
    locationId?: string;
    stockTargetName?: string;
}) {
    const t = useTranslations("purchaser");
    const showMoney = useCanSeeInventoryMoney();
    const router = useRouter();
    const pathname = usePathname();

    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>(readStatusParam);
    const [searchQuery, setSearchQuery] = useState(readSearchParam);
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(
        null,
    );
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const syncParams = useCallback(
        (next: { status?: StatusFilter; hq?: string }) => {
            const params = new URLSearchParams(
                typeof window !== "undefined" ? window.location.search : "",
            );
            params.set("tab", "handovers");
            const status = next.status ?? statusFilter;
            const hq = next.hq !== undefined ? next.hq : searchQuery;
            if (status && status !== "ALL") params.set("status", status);
            else params.delete("status");
            const trimmed = hq.trim();
            if (trimmed) params.set("hq", trimmed);
            else params.delete("hq");
            const qs = params.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, {
                scroll: false,
            });
        },
        [pathname, router, searchQuery, statusFilter],
    );

    function onStatusChange(next: StatusFilter) {
        setStatusFilter(next);
        setRejectingId(null);
        setRejectReason("");
        syncParams({ status: next });
    }

    function onSearchChange(next: string) {
        setSearchQuery(next);
        syncParams({ hq: next });
    }

    const polling = usePollingOptions("live");
    const { data, isLoading } = useListPurchaseHandoversQuery(
        {
            status: statusFilter,
            ...(locationId ? { locationId } : {}),
            ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
            limit: 50,
        },
        polling,
    );

    const [acceptHandover, { isLoading: isAccepting }] =
        useAcceptPurchaseHandoverMutation();
    const [rejectHandover, { isLoading: isRejecting }] =
        useRejectPurchaseHandoverMutation();

    const handovers = data?.data ?? [];
    const pendingCount = data?.meta?.pendingCount ?? 0;

    async function handleAccept(item: PurchaseHandover) {
        try {
            await acceptHandover(item.id).unwrap();
            toast.success(
                t("toastHandoverAccepted"),
                t("toastHandoverAcceptedDesc", {
                    count: item.lines.length,
                    store: item.location.name,
                }),
            );
            setRejectingId(null);
            setExpandedId(null);
        } catch (err) {
            toast.fromUnknown(err, t("errAcceptHandover"));
        }
    }

    async function handleConfirmReject(handoverId: string) {
        try {
            await rejectHandover({
                id: handoverId,
                reason: rejectReason.trim() || undefined,
            }).unwrap();
            setRejectingId(null);
            setRejectReason("");
            setExpandedId(null);
            toast.success(
                t("toastHandoverRejected"),
                t("toastHandoverRejectedDesc"),
            );
        } catch (err) {
            toast.fromUnknown(err, t("errRejectHandover"));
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

    const filterLabels: Record<StatusFilter, string> = {
        PENDING: t("filterPending"),
        ACCEPTED: t("filterAccepted"),
        REJECTED: t("filterRejected"),
        ALL: t("filterAll"),
    };

    const columns = useMemo<DataTableColumn<PurchaseHandover>[]>(() => {
        const cols: DataTableColumn<PurchaseHandover>[] = [
            {
                id: "when",
                header: t("colWhen") || "When",
                sortValue: row => new Date(row.createdAt).getTime(),
                cell: row => (
                    <span className="font-mono text-[11px] text-slate-gray">
                        {formatDate(row.createdAt)}
                    </span>
                ),
            },
            {
                id: "vendor",
                header: t("colVendor") || "Vendor",
                cardPrimary: true,
                sortValue: row => row.vendor?.name ?? "",
                cell: row => (
                    <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground">
                            {row.vendor?.name || t("noVendor")}
                        </p>
                        <p className="truncate text-[11px] text-slate-gray">
                            {t("boughtByLabel")}{" "}
                            {row.purchasedBy?.name || t("defaultName")}
                            {row.invoiceRef
                                ? ` · ${t("invoiceShort", { ref: row.invoiceRef })}`
                                : ""}
                        </p>
                    </div>
                ),
            },
            {
                id: "items",
                header: t("colItems") || "Items",
                cell: row => (
                    <div className="min-w-0 space-y-1">
                        <p className="text-[12px] font-medium text-foreground">
                            {t("itemCount", { count: row.lines.length })}
                        </p>
                        <p className="line-clamp-2 text-[11px] text-slate-gray">
                            {row.lines
                                .map(
                                    l =>
                                        `${l.ingredientName} (${formatQty(l.quantity)} ${l.unit})`,
                                )
                                .join(", ")}
                        </p>
                    </div>
                ),
            },
        ];

        if (showMoney) {
            cols.push({
                id: "total",
                header: t("colTotal") || "Total",
                headerClassName: "text-right",
                className: "text-right",
                sortValue: row => row.totalAmount,
                cell: row => (
                    <span className="font-mono text-[13px] font-semibold tabular-nums text-foreground">
                        {row.totalAmount > 0 ? formatEtb(row.totalAmount) : "—"}
                    </span>
                ),
            });
        }

        cols.push(
            {
                id: "status",
                header: t("colStatus") || "Status",
                sortValue: row => row.status,
                cell: row => {
                    const isPending = row.status === "PENDING";
                    const isAccepted = row.status === "ACCEPTED";
                    const isCancelled = row.status === "CANCELLED";
                    return (
                        <span
                            className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                isPending &&
                                    "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                isAccepted &&
                                    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                                row.status === "REJECTED" &&
                                    "bg-rose-500/15 text-rose-700 dark:text-rose-300",
                                isCancelled &&
                                    "bg-slate-500/15 text-slate-600 dark:text-slate-300",
                            )}
                        >
                            {isPending ? (
                                <Clock className="size-3" />
                            ) : isAccepted ? (
                                <CheckCircle2 className="size-3" />
                            ) : (
                                <XCircle className="size-3" />
                            )}
                            {isPending
                                ? t("statusWaiting")
                                : isAccepted
                                  ? t("statusAcceptedShort")
                                  : isCancelled
                                    ? t("statusCancelledShort")
                                    : t("statusRejectedShort")}
                        </span>
                    );
                },
            },
            {
                id: "actions",
                header: t("colActions"),
                hideOnMobileCard: false,
                cell: row => {
                    const publicReceipt = filePublicUrl(row.receiptUrl);
                    const isPending = row.status === "PENDING";
                    return (
                        <div
                            className="flex flex-wrap items-center justify-end gap-1.5"
                            onClick={e => e.stopPropagation()}
                        >
                            {publicReceipt ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPreviewReceiptUrl(publicReceipt)
                                    }
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-hairline text-slate-gray hover:bg-secondary hover:text-foreground"
                                    title={t("receiptPhotoBtn")}
                                >
                                    <ImageIcon className="size-3.5" />
                                </button>
                            ) : null}
                            <button
                                type="button"
                                onClick={() => {
                                    setExpandedId(row.id);
                                    setRejectingId(null);
                                    setRejectReason("");
                                }}
                                className="inline-flex h-8 items-center rounded-lg border border-hairline px-2.5 text-[11px] font-medium text-foreground hover:bg-secondary"
                            >
                                {t("viewDetails")}
                            </button>
                            {isPending ? (
                                <button
                                    type="button"
                                    disabled={isAccepting || isRejecting}
                                    onClick={() => void handleAccept(row)}
                                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-2.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
                                >
                                    {isAccepting ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : (
                                        <CheckCircle2 className="size-3.5" />
                                    )}
                                    <span className="hidden sm:inline">
                                        {t("acceptBtn")}
                                    </span>
                                </button>
                            ) : null}
                        </div>
                    );
                },
            },
        );

        return cols;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAccepting, isRejecting, showMoney, t]);

    const expanded = handovers.find(h => h.id === expandedId) ?? null;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="tablist"
                    aria-label={t("storeIncomingTitle")}
                >
                    {STATUS_VALUES.map(pillId => (
                        <button
                            key={pillId}
                            type="button"
                            role="tab"
                            aria-selected={statusFilter === pillId}
                            onClick={() => onStatusChange(pillId)}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                                statusFilter === pillId
                                    ? "border-foreground bg-foreground text-background font-semibold"
                                    : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                            )}
                        >
                            {filterLabels[pillId]}
                            {pillId === "PENDING" && pendingCount > 0 ? (
                                <span
                                    className={cn(
                                        "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                                        statusFilter === "PENDING"
                                            ? "bg-background/20 text-background"
                                            : "bg-amber-500/20 text-amber-700 dark:text-amber-300",
                                    )}
                                >
                                    {pendingCount}
                                </span>
                            ) : null}
                        </button>
                    ))}
                </div>

                <div className="relative w-full max-w-xs">
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                    <input
                        value={searchQuery}
                        onChange={e => onSearchChange(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                    />
                </div>
            </div>

            <DataTable
                columns={columns}
                data={handovers}
                rowKey={row => row.id}
                loading={isLoading}
                serverSide
                searchPlaceholder={null}
                showColumnToggle={false}
                empty={
                    <EmptyState
                        compact
                        icon={PackageCheck}
                        title={t("storeEmptyTitle", {
                            status: filterLabels[statusFilter],
                        })}
                        description={
                            stockTargetName
                                ? t("storeSubtitleNamed", {
                                      name: stockTargetName,
                                  })
                                : t("storeEmptyDesc")
                        }
                    />
                }
                onRowClick={row => {
                    setExpandedId(row.id);
                    setRejectingId(null);
                    setRejectReason("");
                }}
            />

            {expanded ? (
                <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <button
                        type="button"
                        className="flex-1 cursor-default"
                        aria-label={t("cancel")}
                        onClick={() => {
                            setExpandedId(null);
                            setRejectingId(null);
                            setRejectReason("");
                        }}
                    />
                    <aside className="relative flex h-full w-full max-w-full flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300 sm:max-w-md md:max-w-lg">
                        <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-4 sm:px-6">
                            <div className="min-w-0">
                                <h4 className="truncate text-[16px] font-semibold text-foreground">
                                    {expanded.vendor?.name || t("noVendor")}
                                </h4>
                                <p className="text-[12px] text-slate-gray">
                                    {expanded.location.name} ·{" "}
                                    {formatDate(expanded.createdAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setExpandedId(null);
                                    setRejectingId(null);
                                    setRejectReason("");
                                }}
                                className="shrink-0 rounded-full p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-gray">
                                <span>
                                    {t("boughtByLabel")}{" "}
                                    <strong className="font-medium text-foreground">
                                        {expanded.purchasedBy?.name ||
                                            t("defaultName")}
                                    </strong>
                                </span>
                                {expanded.invoiceRef ? (
                                    <span className="inline-flex items-center gap-1">
                                        <Receipt className="size-3.5" />
                                        {t("invoiceShort", {
                                            ref: expanded.invoiceRef,
                                        })}
                                    </span>
                                ) : null}
                                {showMoney && expanded.totalAmount > 0 ? (
                                    <span className="rounded-lg bg-secondary/70 px-2 py-0.5 font-semibold tabular-nums text-foreground">
                                        {formatEtb(expanded.totalAmount)}
                                    </span>
                                ) : null}
                            </div>

                            <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                                {expanded.lines.map(line => (
                                    <div
                                        key={line.id}
                                        className="flex items-center justify-between gap-3 px-3 py-2.5 text-[13px]"
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <ItemThumbnail
                                                src={line.ingredientImageUrl}
                                                name={line.ingredientName}
                                                className="size-8 rounded-lg"
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate font-medium text-foreground">
                                                    {line.ingredientName}
                                                </p>
                                                {showMoney &&
                                                line.unitCost != null ? (
                                                    <p className="text-[11px] text-slate-gray">
                                                        {formatEtb(
                                                            line.unitCost,
                                                        )}{" "}
                                                        / {line.unit}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="font-semibold tabular-nums text-foreground">
                                                {formatQty(line.quantity)}{" "}
                                                {line.unit}
                                            </p>
                                            {showMoney &&
                                            line.lineTotal != null ? (
                                                <p className="text-[11px] tabular-nums text-slate-gray">
                                                    {formatEtb(line.lineTotal)}
                                                </p>
                                            ) : null}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {expanded.note ? (
                                <p className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2 text-[12px] text-slate-gray">
                                    {t("noteLabel", { note: expanded.note })}
                                </p>
                            ) : null}

                            {expanded.status === "REJECTED" &&
                            expanded.rejectionReason ? (
                                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-300">
                                    {t("rejectionReasonBanner", {
                                        reason: expanded.rejectionReason,
                                    })}
                                </div>
                            ) : null}

                            {expanded.status !== "PENDING" &&
                            expanded.decidedBy ? (
                                <p className="text-[11px] text-slate-gray">
                                    {expanded.status === "ACCEPTED"
                                        ? t("acceptedByMeta", {
                                              name: expanded.decidedBy.name,
                                              date: formatDate(
                                                  expanded.decidedAt,
                                              ),
                                          })
                                        : expanded.status === "CANCELLED"
                                          ? t("cancelledByMeta", {
                                                name: expanded.decidedBy.name,
                                                date: formatDate(
                                                    expanded.decidedAt,
                                                ),
                                            })
                                          : t("rejectedByMeta", {
                                                name: expanded.decidedBy.name,
                                                date: formatDate(
                                                    expanded.decidedAt,
                                                ),
                                            })}
                                </p>
                            ) : null}

                            {expanded.status === "PENDING" &&
                            rejectingId === expanded.id ? (
                                <div className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
                                    <input
                                        value={rejectReason}
                                        onChange={e =>
                                            setRejectReason(e.target.value)
                                        }
                                        placeholder={t(
                                            "rejectReasonPlaceholder",
                                        )}
                                        className="h-10 w-full rounded-lg border border-hairline bg-background px-3 text-[13px]"
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            disabled={isRejecting}
                                            onClick={() =>
                                                void handleConfirmReject(
                                                    expanded.id,
                                                )
                                            }
                                            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50 sm:flex-none"
                                        >
                                            {isRejecting ? (
                                                <RestorchSpinner className="size-3.5" />
                                            ) : null}
                                            {t("confirmRejectBtn")}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRejectingId(null);
                                                setRejectReason("");
                                            }}
                                            className="inline-flex h-10 items-center rounded-xl border border-hairline px-3 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                                        >
                                            {t("cancel")}
                                        </button>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        {expanded.status === "PENDING" &&
                        rejectingId !== expanded.id ? (
                            <div className="flex flex-col-reverse gap-2 border-t border-hairline bg-background px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    disabled={isAccepting || isRejecting}
                                    onClick={() => {
                                        setRejectingId(expanded.id);
                                        setRejectReason("");
                                    }}
                                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-[13px] font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300 sm:w-auto"
                                >
                                    <XCircle className="size-3.5" />
                                    {t("rejectBtn")}
                                </button>
                                <button
                                    type="button"
                                    disabled={isAccepting || isRejecting}
                                    onClick={() => void handleAccept(expanded)}
                                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:w-auto"
                                >
                                    {isAccepting ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : (
                                        <CheckCircle2 className="size-3.5" />
                                    )}
                                    {t("acceptBtn")}
                                </button>
                            </div>
                        ) : null}
                    </aside>
                </div>
            ) : null}

            {previewReceiptUrl ? (
                <div
                    className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                    onClick={() => setPreviewReceiptUrl(null)}
                >
                    <div
                        className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-background p-3 shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="mb-2 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                                <Receipt className="size-4 text-brand" />
                                {t("receiptPreviewTitle")}
                            </span>
                            <button
                                type="button"
                                onClick={() => setPreviewReceiptUrl(null)}
                                className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                        <img
                            src={previewReceiptUrl}
                            alt={t("receiptPreviewTitle")}
                            className="max-h-[80vh] w-full rounded-xl object-contain"
                        />
                    </div>
                </div>
            ) : null}
        </div>
    );
}
