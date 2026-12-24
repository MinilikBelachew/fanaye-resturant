"use client";

import {
    CheckCircle2,
    Clock,
    Image as ImageIcon,
    Receipt,
    Search,
    ShoppingBag,
    Store,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type { PurchaseHandover } from "@/context/services/inventoryApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import { formatEtb, formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";
import { formatPurchaseDate, type StatusFilter } from "./purchaserTypes";

type Props = {
    pendingCount: number;
    acceptedCount: number;
    rejectedCount: number;
    filterPills: Array<{ id: StatusFilter; label: string }>;
    statusFilter: StatusFilter;
    onChangeStatusFilter: (id: StatusFilter) => void;
    searchQuery: string;
    onChangeSearchQuery: (value: string) => void;
    isLoading: boolean;
    handovers: PurchaseHandover[];
    isCancelling: boolean;
    onCancelPurchase: (id: string) => void;
    onPreviewReceipt: (url: string) => void;
};

export function PurchaserHandoversTab({
    pendingCount,
    acceptedCount,
    rejectedCount,
    filterPills,
    statusFilter,
    onChangeStatusFilter,
    searchQuery,
    onChangeSearchQuery,
    isLoading,
    handovers,
    isCancelling,
    onCancelPurchase,
    onPreviewReceipt,
}: Props) {
    const t = useTranslations("purchaser");

    return (
        <>
            {/* Summary Strip */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                <div className="rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                        {t("statWaiting")}
                    </p>
                    <p className="mt-1 text-[18px] font-bold tabular-nums text-amber-600 sm:text-[22px] dark:text-amber-400">
                        {pendingCount}
                    </p>
                </div>
                <div className="rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                        {t("statAccepted")}
                    </p>
                    <p className="mt-1 text-[18px] font-bold tabular-nums text-emerald-600 sm:text-[22px] dark:text-emerald-400">
                        {acceptedCount}
                    </p>
                </div>
                <div className="rounded-xl border border-hairline bg-card p-2.5 sm:rounded-2xl sm:p-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                        {t("statRejected")}
                    </p>
                    <p className="mt-1 text-[18px] font-bold tabular-nums text-rose-600 sm:text-[22px] dark:text-rose-400">
                        {rejectedCount}
                    </p>
                </div>
            </div>

            {/* Filters + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {filterPills.map(pill => (
                        <button
                            key={pill.id}
                            type="button"
                            onClick={() => onChangeStatusFilter(pill.id)}
                            className={cn(
                                "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors sm:px-4 sm:text-[12px]",
                                statusFilter === pill.id
                                    ? "border-foreground bg-foreground text-background font-semibold"
                                    : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                            )}
                        >
                            {pill.label}
                        </button>
                    ))}
                </div>

                <div className="relative w-full max-w-xs">
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                    <input
                        value={searchQuery}
                        onChange={e => onChangeSearchQuery(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                    />
                </div>
            </div>

            {/* Handovers List */}
            {isLoading ? (
                <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-16">
                    <RestorchSpinner className="size-6" />
                </div>
            ) : handovers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card p-12 text-center">
                    <ShoppingBag className="mx-auto size-9 text-slate-gray/60" />
                    <p className="mt-2.5 text-[15px] font-semibold text-foreground">
                        {t("emptyTitle")}
                    </p>
                    <p className="mt-1 text-[13px] text-slate-gray">
                        {t("emptyDesc")}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {handovers.map(h => {
                        const isPending = h.status === "PENDING";
                        const isAccepted = h.status === "ACCEPTED";
                        const isRejected = h.status === "REJECTED";
                        const isCancelled = h.status === "CANCELLED";
                        const publicReceipt = filePublicUrl(h.receiptUrl);

                        return (
                            <div
                                key={h.id}
                                className={cn(
                                    "space-y-3 rounded-2xl border bg-card p-3 shadow-2xs sm:p-4",
                                    isRejected
                                        ? "border-rose-500/40"
                                        : "border-hairline",
                                )}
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
                                                      ? t("statusAccepted")
                                                      : isCancelled
                                                        ? t("statusCancelled")
                                                        : t("statusRejected")}
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-foreground">
                                                <Store className="size-3.5 text-slate-gray" />
                                                {h.location.name}
                                            </span>
                                            <span className="text-[11px] text-slate-gray">
                                                {formatPurchaseDate(
                                                    h.createdAt,
                                                )}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-gray">
                                            {h.vendor ? (
                                                <span>
                                                    {t("vendorLabel")}{" "}
                                                    <strong className="text-foreground">
                                                        {h.vendor.name}
                                                    </strong>
                                                </span>
                                            ) : (
                                                <span>{t("noVendor")}</span>
                                            )}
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

                                    <div className="flex flex-wrap items-center gap-2">
                                        {publicReceipt ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onPreviewReceipt(
                                                        publicReceipt,
                                                    )
                                                }
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-secondary/50 px-2.5 py-1.5 text-[12px] font-medium text-foreground hover:bg-secondary"
                                            >
                                                <ImageIcon className="size-3.5 text-primary" />
                                                {t("receiptBtn")}
                                            </button>
                                        ) : null}
                                        {h.totalAmount > 0 ? (
                                            <span className="rounded-xl bg-secondary/70 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-foreground">
                                                {formatEtb(h.totalAmount)}
                                            </span>
                                        ) : null}
                                        {isPending ? (
                                            <button
                                                type="button"
                                                disabled={isCancelling}
                                                onClick={() =>
                                                    onCancelPurchase(h.id)
                                                }
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/35 bg-destructive/10 px-2.5 py-1.5 text-[12px] font-semibold text-destructive hover:bg-destructive/15 disabled:opacity-50"
                                            >
                                                {t("cancelPurchase")}
                                            </button>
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
                                        {t("noteLabel", {
                                            note: h.note,
                                        })}
                                    </p>
                                ) : null}

                                {isRejected ? (
                                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-300">
                                        <strong>
                                            {t("rejectedBannerLabel")}
                                        </strong>{" "}
                                        {h.rejectionReason ||
                                            t("rejectedDefaultReason")}
                                    </div>
                                ) : null}

                                {isAccepted && h.decidedBy ? (
                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                                        {t("acceptedByMeta", {
                                            name: h.decidedBy.name,
                                            date: formatPurchaseDate(
                                                h.decidedAt,
                                            ),
                                        })}
                                    </p>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}
