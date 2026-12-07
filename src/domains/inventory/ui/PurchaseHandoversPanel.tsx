"use client";

import { useState } from "react";
import {
    CheckCircle2,
    Clock,
    Image as ImageIcon,
    PackageCheck,
    Receipt,
    RefreshCw,
    Search,
    Store,
    User,
    X,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useAcceptPurchaseHandoverMutation,
    useListPurchaseHandoversQuery,
    useRejectPurchaseHandoverMutation,
    type PurchaseHandover,
} from "@/context/services/inventoryApi";
import { ItemThumbnail } from "@/domains/inventory/ui/ItemImagePicker";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { formatEtb, formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type StatusFilter = "PENDING" | "ACCEPTED" | "REJECTED" | "ALL";

export function PurchaseHandoversPanel({
    locationId,
    stockTargetName,
}: {
    locationId?: string;
    stockTargetName?: string;
}) {
    const t = useTranslations("purchaser");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
    const [searchQuery, setSearchQuery] = useState("");
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState("");
    const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(
        null,
    );

    const { data, isLoading, isFetching, refetch } =
        useListPurchaseHandoversQuery(
            {
                status: statusFilter,
                ...(locationId ? { locationId } : {}),
                ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
                limit: 50,
            },
            { pollingInterval: 15000 },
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

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-4">
                <div>
                    <div className="flex items-center gap-2">
                        <PackageCheck className="size-4 text-primary" />
                        <h3 className="text-[14px] font-semibold text-foreground">
                            {t("storeIncomingTitle")}
                        </h3>
                        {pendingCount > 0 ? (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                {t("storePendingBadge", {
                                    count: pendingCount,
                                })}
                            </span>
                        ) : null}
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {stockTargetName
                            ? t("storeSubtitleNamed", { name: stockTargetName })
                            : t("storeSubtitleDefault")}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-background px-3 text-[12px] font-medium text-foreground hover:bg-secondary transition-colors"
                >
                    <RefreshCw
                        className={cn("size-3.5", isFetching && "animate-spin")}
                    />
                    {t("refresh")}
                </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {(["PENDING", "ACCEPTED", "REJECTED", "ALL"] as const).map(
                        pillId => (
                            <button
                                key={pillId}
                                type="button"
                                onClick={() => setStatusFilter(pillId)}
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
                                            "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                                            statusFilter === "PENDING"
                                                ? "bg-background/20 text-background"
                                                : "bg-amber-500/20 text-amber-700 dark:text-amber-300",
                                        )}
                                    >
                                        {pendingCount}
                                    </span>
                                ) : null}
                            </button>
                        ),
                    )}
                </div>

                <div className="relative w-full max-w-xs">
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                    <input
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                    />
                </div>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                    <RestorchSpinner className="size-6" />
                </div>
            ) : handovers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                    <PackageCheck className="mx-auto size-8 text-slate-gray/60" />
                    <p className="mt-2 text-[14px] font-medium text-foreground">
                        {t("storeEmptyTitle", {
                            status: filterLabels[statusFilter],
                        })}
                    </p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("storeEmptyDesc")}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {handovers.map(h => {
                        const isPending = h.status === "PENDING";
                        const isAccepted = h.status === "ACCEPTED";
                        const isRejected = h.status === "REJECTED";
                        const publicReceipt = filePublicUrl(h.receiptUrl);

                        return (
                            <div
                                key={h.id}
                                className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs space-y-3"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={cn(
                                                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                                    isPending &&
                                                        "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                                    isAccepted &&
                                                        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                                                    isRejected &&
                                                        "bg-rose-500/15 text-rose-700 dark:text-rose-300",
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
                                                      : t(
                                                            "statusRejectedShort",
                                                        )}
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-foreground">
                                                <Store className="size-3.5 text-slate-gray" />
                                                {h.location.name}
                                            </span>
                                            <span className="text-[11px] text-slate-gray">
                                                {formatDate(h.createdAt)}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-gray">
                                            <span className="inline-flex items-center gap-1 text-foreground font-medium">
                                                <User className="size-3.5 text-slate-gray" />
                                                {t("boughtByLabel")}{" "}
                                                {h.purchasedBy?.name ||
                                                    t("defaultName")}
                                            </span>
                                            {h.vendor ? (
                                                <span>
                                                    {t("vendorLabel")}{" "}
                                                    <strong className="text-foreground">
                                                        {h.vendor.name}
                                                    </strong>
                                                    {h.vendor.phone
                                                        ? ` (${h.vendor.phone})`
                                                        : ""}
                                                </span>
                                            ) : null}
                                            {h.invoiceRef ? (
                                                <span className="inline-flex items-center gap-1">
                                                    <Receipt className="size-3.5" />
                                                    {t("invoiceShort", {
                                                        ref: h.invoiceRef,
                                                    })}
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {publicReceipt ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewReceiptUrl(
                                                        publicReceipt,
                                                    )
                                                }
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-secondary/50 px-2.5 py-1.5 text-[12px] font-medium text-foreground hover:bg-secondary"
                                            >
                                                <ImageIcon className="size-3.5 text-primary" />
                                                {t("receiptPhotoBtn")}
                                            </button>
                                        ) : null}
                                        {h.totalAmount > 0 ? (
                                            <span className="rounded-xl bg-secondary/70 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-foreground">
                                                {formatEtb(h.totalAmount)}
                                            </span>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                                    {h.lines.map(line => (
                                        <div
                                            key={line.id}
                                            className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <ItemThumbnail
                                                    src={
                                                        line.ingredientImageUrl
                                                    }
                                                    name={line.ingredientName}
                                                    className="size-8 rounded-lg"
                                                />
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium text-foreground">
                                                        {line.ingredientName}
                                                    </p>
                                                    {line.unitCost != null ? (
                                                        <p className="text-[11px] text-slate-gray">
                                                            {formatEtb(
                                                                line.unitCost,
                                                            )}{" "}
                                                            / {line.unit}
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="font-semibold tabular-nums text-foreground">
                                                    {formatQty(line.quantity)}{" "}
                                                    {line.unit}
                                                </p>
                                                {line.lineTotal != null ? (
                                                    <p className="text-[11px] tabular-nums text-slate-gray">
                                                        {formatEtb(
                                                            line.lineTotal,
                                                        )}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {h.note ? (
                                    <p className="text-[12px] text-slate-gray">
                                        {t("noteLabel", { note: h.note })}
                                    </p>
                                ) : null}

                                {isRejected && h.rejectionReason ? (
                                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-300">
                                        {t("rejectionReasonBanner", {
                                            reason: h.rejectionReason,
                                        })}
                                    </div>
                                ) : null}

                                {!isPending && h.decidedBy ? (
                                    <p className="text-[11px] text-slate-gray">
                                        {isAccepted
                                            ? t("acceptedByMeta", {
                                                  name: h.decidedBy.name,
                                                  date: formatDate(h.decidedAt),
                                              })
                                            : t("rejectedByMeta", {
                                                  name: h.decidedBy.name,
                                                  date: formatDate(h.decidedAt),
                                              })}
                                    </p>
                                ) : null}

                                {isPending ? (
                                    rejectingId === h.id ? (
                                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-2.5">
                                            <input
                                                value={rejectReason}
                                                onChange={e =>
                                                    setRejectReason(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={t(
                                                    "rejectReasonPlaceholder",
                                                )}
                                                className="h-9 flex-1 min-w-[200px] rounded-lg border border-hairline bg-background px-3 text-[13px]"
                                            />
                                            <button
                                                type="button"
                                                disabled={isRejecting}
                                                onClick={() =>
                                                    handleConfirmReject(h.id)
                                                }
                                                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-[12px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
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
                                                className="inline-flex h-9 items-center rounded-lg border border-hairline px-3 text-[12px] font-medium text-slate-gray hover:bg-secondary"
                                            >
                                                {t("cancel")}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRejectingId(h.id);
                                                    setRejectReason("");
                                                }}
                                                disabled={
                                                    isAccepting || isRejecting
                                                }
                                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 text-[12px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                                            >
                                                <XCircle className="size-3.5" />
                                                {t("rejectBtn")}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleAccept(h)}
                                                disabled={
                                                    isAccepting || isRejecting
                                                }
                                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-[12px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                            >
                                                {isAccepting ? (
                                                    <RestorchSpinner className="size-3.5" />
                                                ) : (
                                                    <CheckCircle2 className="size-3.5" />
                                                )}
                                                {t("acceptBtn")}
                                            </button>
                                        </div>
                                    )
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            )}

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
                            <span className="text-[13px] font-semibold">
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
