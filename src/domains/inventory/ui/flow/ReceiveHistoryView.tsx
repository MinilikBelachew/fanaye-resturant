"use client";

import { useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import {
    ArrowDownToLine,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Image as ImageIcon,
    Inbox,
    Phone,
    Plus,
    Receipt,
    Search,
    Sprout,
    Store,
    X,
} from "lucide-react";
import UnderlineTabs from "@/components/custom/molecules/UnderlineTabs";
import {
    useListInventoryLedgerQuery,
    type InventoryLedgerRow,
} from "@/context/services/inventoryApi";
import { parseReceiveDetails } from "@/domains/inventory/ui/flow/ReceiveStockSheet";
import { formatEtb, formatQty } from "@/lib/money";

export interface ReceiveHistoryViewProps {
    locationId?: string;
    stockTargetName?: string;
    onOpenReceiveSheet: () => void;
    showMoney?: boolean;
}

export function ReceiveHistoryView({
    locationId,
    stockTargetName,
    onOpenReceiveSheet,
    showMoney = true,
}: ReceiveHistoryViewProps) {
    const tCommon = useTranslations("common");
    const t = useTranslations("inventory");
    const [page, setPage] = useState(1);
    const [searchQuery, setSearchQuery] = useState("");
    const [sourceFilter, setSourceFilter] = useState<"ALL" | "FARM" | "NEGADE">(
        "ALL",
    );
    const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(
        null,
    );

    const {
        data: ledgerRes,
        isLoading,
        isFetching,
        refetch,
    } = useListInventoryLedgerQuery(
        {
            page,
            limit: 15,
            type: "RECEIVE",
            ...(locationId ? { locationId } : {}),
            q: searchQuery.trim() || undefined,
        },
        { refetchOnMountOrArgChange: true },
    );

    const entries = useMemo(() => ledgerRes?.data ?? [], [ledgerRes?.data]);
    const meta = ledgerRes?.meta;

    // Filter by source type locally if needed
    const filteredEntries = useMemo(() => {
        if (sourceFilter === "ALL") return entries;
        return entries.filter(e => {
            const source =
                e.vendor?.type ??
                parseReceiveDetails(e.supplierNote, e.note).source;
            return source === sourceFilter;
        });
    }, [entries, sourceFilter]);

    // Calculate total value of deliveries in current view
    const pageTotalValue = useMemo(() => {
        return filteredEntries.reduce((sum, row) => {
            const cost = Number(row.unitCostSnapshot) || 0;
            const qty = Number(row.quantityDelta) || 0;
            const lineVal =
                row.lineValue != null ? Number(row.lineValue) : qty * cost;
            return sum + (lineVal > 0 ? lineVal : 0);
        }, 0);
    }, [filteredEntries]);

    function formatDateTime(dateStr?: string) {
        if (!dateStr) return "—";
        const d = new Date(dateStr);
        return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    return (
        <div className="space-y-4">
            {/* 1. TOP SUMMARY CARD & ACTION BUTTON */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-hairline bg-card p-5 shadow-sm">
                <div className="flex items-start gap-3.5">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
                        <ArrowDownToLine className="size-5" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[15px] font-semibold text-foreground">
                                {t("receiveSummaryTitle")}
                            </h3>
                            {stockTargetName ? (
                                <span className="rounded-full bg-secondary/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-gray">
                                    {stockTargetName}
                                </span>
                            ) : null}
                        </div>
                        <p className="mt-0.5 text-[12px] text-slate-gray">
                            {stockTargetName
                                ? t("receiveSummarySub", {
                                      name: stockTargetName,
                                  })
                                : t("receiveSheetSubtitle")}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onOpenReceiveSheet}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98]"
                    >
                        <Plus className="size-4" />
                        <span>{t("receiveStockButton")}</span>
                    </button>
                </div>
            </div>

            {/* 2. SOURCE TABS + SEARCH */}
            <UnderlineTabs
                ariaLabel={t("receiveSummaryTitle")}
                tabs={[
                    { id: "ALL", label: t("sourceAll") },
                    {
                        id: "FARM",
                        label: t("sourceFarm"),
                        icon: Sprout,
                        iconClassName: "text-brand",
                    },
                    {
                        id: "NEGADE",
                        label: t("sourceNegade"),
                        icon: Store,
                        iconClassName: "text-brand",
                    },
                ]}
                value={sourceFilter}
                onChange={id => {
                    setSourceFilter(id);
                    setPage(1);
                }}
                barClassName="mx-0 px-0 sm:mx-0 sm:px-0"
                endSlot={
                    <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                        <button
                            type="button"
                            className="text-sm font-medium text-brand disabled:opacity-50"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >
                            {tCommon("refresh")}
                        </button>
                        <div className="relative w-full min-w-0 sm:min-w-[220px] sm:w-auto">
                            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                            <input
                                type="text"
                                placeholder={t("searchPlaceholder")}
                                value={searchQuery}
                                onChange={e => {
                                    setSearchQuery(e.target.value);
                                    setPage(1);
                                }}
                                className="h-9 w-full rounded-lg border border-hairline bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-slate-gray focus:outline-none focus:ring-1 focus:ring-brand"
                            />
                            {searchQuery ? (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-gray hover:text-foreground"
                                >
                                    <X className="size-3.5" />
                                </button>
                            ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-3 whitespace-nowrap text-[12px] text-slate-gray">
                            <span>
                                {t("colLines")}:{" "}
                                <strong className="font-semibold text-foreground">
                                    {meta?.total ?? entries.length}
                                </strong>
                            </span>
                            {showMoney ? (
                                <>
                                    <span>•</span>
                                    <span>
                                        {t("colValue")}:{" "}
                                        <strong className="font-semibold text-foreground">
                                            {formatEtb(pageTotalValue)}
                                        </strong>
                                    </span>
                                </>
                            ) : null}
                        </div>
                    </div>
                }
            />

            {/* 3. RECEIVING HISTORY — mobile cards / desktop table */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-hairline bg-card py-12 text-slate-gray shadow-sm">
                    <RestorchSpinner className="size-6 text-brand" />
                    <span className="text-[12px]">{t("loadingSupply")}</span>
                </div>
            ) : filteredEntries.length === 0 ? (
                <div className="rounded-2xl border border-hairline bg-card px-4 py-14 shadow-sm">
                    <div className="mx-auto flex max-w-sm flex-col items-center justify-center text-center">
                        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-secondary text-slate-gray">
                            <Inbox className="size-6" />
                        </div>
                        <h4 className="text-[14px] font-semibold text-foreground">
                            {t("emptyReceiveHistory")}
                        </h4>
                        <p className="mt-1 text-[12px] text-slate-gray">
                            {t("emptyReceiveHistorySub")}
                        </p>
                        <button
                            type="button"
                            onClick={onOpenReceiveSheet}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-[12px] font-semibold text-white shadow-sm hover:opacity-90"
                        >
                            <Plus className="size-3.5" />
                            <span>{t("receiveStockNow")}</span>
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    {/* Mobile cards */}
                    <div className="space-y-2 md:hidden">
                        {filteredEntries.map((row: InventoryLedgerRow) => {
                            const {
                                source: legacySource,
                                cleanSupplier,
                                receiptUrl,
                                cleanNote,
                            } = parseReceiveDetails(row.supplierNote, row.note);
                            const vendorType = row.vendor?.type ?? legacySource;
                            const qty = Number(row.quantityDelta) || 0;
                            const unitCost = Number(row.unitCostSnapshot) || 0;
                            const lineVal =
                                row.lineValue != null
                                    ? Number(row.lineValue)
                                    : qty * unitCost;
                            const sourceName =
                                row.vendor?.name ??
                                (vendorType === "FARM"
                                    ? t("sourceFarmBadge")
                                    : vendorType === "NEGADE"
                                      ? t("sourceNegadeBadge")
                                      : cleanSupplier || t("sourceOther"));

                            return (
                                <article
                                    key={row.id}
                                    className="rounded-2xl border border-hairline bg-card p-3 shadow-xs"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[13px] font-semibold text-foreground">
                                                {row.ingredient?.name || "—"}
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-gray">
                                                {formatDateTime(row.createdAt)}
                                            </p>
                                        </div>
                                        <span className="shrink-0 font-mono text-[13px] font-semibold text-emerald-600 dark:text-emerald-400">
                                            +{formatQty(qty)}{" "}
                                            {row.ingredient?.unit}
                                        </span>
                                    </div>

                                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                        {vendorType === "FARM" ? (
                                            <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                <Sprout className="size-3 shrink-0" />
                                                <span className="truncate">
                                                    {sourceName}
                                                </span>
                                            </span>
                                        ) : vendorType === "NEGADE" ? (
                                            <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                                                <Store className="size-3 shrink-0" />
                                                <span className="truncate">
                                                    {sourceName}
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-hairline bg-secondary px-2 py-0.5 text-[11px] font-medium text-slate-gray">
                                                <Store className="size-3 shrink-0" />
                                                <span className="truncate">
                                                    {sourceName}
                                                </span>
                                            </span>
                                        )}
                                        {showMoney && lineVal > 0 ? (
                                            <span className="text-[12px] font-semibold tabular-nums text-foreground">
                                                {formatEtb(lineVal)}
                                            </span>
                                        ) : null}
                                        {receiptUrl ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewReceiptUrl(
                                                        receiptUrl,
                                                    )
                                                }
                                                className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-secondary/50 px-2 py-0.5 text-[11px] font-medium text-foreground"
                                            >
                                                <img
                                                    src={receiptUrl}
                                                    alt=""
                                                    className="size-3.5 rounded object-cover"
                                                />
                                                {t("colReceipt")}
                                            </button>
                                        ) : null}
                                    </div>

                                    {(row.createdByName ||
                                        row.invoiceRef ||
                                        cleanNote) && (
                                        <p className="mt-2 truncate text-[11px] text-slate-gray">
                                            {[
                                                row.createdByName,
                                                row.invoiceRef
                                                    ? `${t("fieldInvoiceRef")}: ${row.invoiceRef}`
                                                    : null,
                                                cleanNote,
                                            ]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </p>
                                    )}
                                </article>
                            );
                        })}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden overflow-hidden rounded-2xl border border-hairline bg-card shadow-sm md:block">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[880px] border-collapse text-left text-[12px]">
                                <thead>
                                    <tr className="border-b border-hairline bg-secondary/40 text-[11px] font-semibold text-slate-gray">
                                        <th className="px-4 py-3">
                                            {t("colWhen")}
                                        </th>
                                        <th className="px-4 py-3">
                                            {t("colIngredient")}
                                        </th>
                                        <th className="px-4 py-3">
                                            {t("colSource")}
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            {t("fieldQuantity")}
                                        </th>
                                        {showMoney ? (
                                            <>
                                                <th className="px-4 py-3 text-right">
                                                    {t("colCost")}
                                                </th>
                                                <th className="px-4 py-3 text-right">
                                                    {t("colValue")}
                                                </th>
                                            </>
                                        ) : null}
                                        <th className="px-4 py-3 text-center">
                                            {t("colReceipt")}
                                        </th>
                                        <th className="px-4 py-3">
                                            {t("fieldSupplierNote")}
                                        </th>
                                        <th className="px-4 py-3">
                                            {t("colRecordedBy")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {filteredEntries.map(
                                        (row: InventoryLedgerRow) => {
                                            const {
                                                source: legacySource,
                                                cleanSupplier,
                                                receiptUrl,
                                                cleanNote,
                                            } = parseReceiveDetails(
                                                row.supplierNote,
                                                row.note,
                                            );
                                            const vendorType =
                                                row.vendor?.type ??
                                                legacySource;
                                            const qty =
                                                Number(row.quantityDelta) || 0;
                                            const unitCost =
                                                Number(row.unitCostSnapshot) ||
                                                0;
                                            const lineVal =
                                                row.lineValue != null
                                                    ? Number(row.lineValue)
                                                    : qty * unitCost;

                                            return (
                                                <tr
                                                    key={row.id}
                                                    className="transition-colors hover:bg-secondary/20"
                                                >
                                                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-gray">
                                                        {formatDateTime(
                                                            row.createdAt,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-secondary text-slate-gray">
                                                                <ImageIcon className="size-3.5" />
                                                            </div>
                                                            <div>
                                                                <span className="font-semibold text-foreground">
                                                                    {row
                                                                        .ingredient
                                                                        ?.name ||
                                                                        "—"}
                                                                </span>
                                                                <span className="ml-1.5 text-[11px] text-slate-gray">
                                                                    (
                                                                    {row
                                                                        .ingredient
                                                                        ?.unit ||
                                                                        "unit"}
                                                                    )
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {vendorType ===
                                                        "FARM" ? (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                                <Sprout className="size-3 shrink-0" />
                                                                <span
                                                                    className="max-w-[140px] truncate"
                                                                    title={
                                                                        row
                                                                            .vendor
                                                                            ?.name
                                                                    }
                                                                >
                                                                    {row.vendor
                                                                        ?.name ??
                                                                        t(
                                                                            "sourceFarmBadge",
                                                                        )}
                                                                </span>
                                                            </span>
                                                        ) : vendorType ===
                                                          "NEGADE" ? (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                                                                <Store className="size-3 shrink-0" />
                                                                <span
                                                                    className="max-w-[140px] truncate"
                                                                    title={
                                                                        row
                                                                            .vendor
                                                                            ?.name
                                                                    }
                                                                >
                                                                    {row.vendor
                                                                        ?.name ??
                                                                        t(
                                                                            "sourceNegadeBadge",
                                                                        )}
                                                                </span>
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-slate-gray">
                                                                {row.vendor
                                                                    ?.type ===
                                                                "OTHER" ? (
                                                                    <>
                                                                        <Store className="size-3 shrink-0" />
                                                                        <span
                                                                            className="max-w-[140px] truncate"
                                                                            title={
                                                                                row
                                                                                    .vendor
                                                                                    .name
                                                                            }
                                                                        >
                                                                            {
                                                                                row
                                                                                    .vendor
                                                                                    .name
                                                                            }
                                                                        </span>
                                                                    </>
                                                                ) : (
                                                                    t(
                                                                        "sourceOther",
                                                                    )
                                                                )}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                                        +{formatQty(qty)}{" "}
                                                        {row.ingredient?.unit}
                                                    </td>
                                                    {showMoney ? (
                                                        <>
                                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-gray">
                                                                {unitCost > 0
                                                                    ? formatEtb(
                                                                          unitCost,
                                                                      )
                                                                    : "—"}
                                                            </td>
                                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-foreground">
                                                                {lineVal > 0
                                                                    ? formatEtb(
                                                                          lineVal,
                                                                      )
                                                                    : "—"}
                                                            </td>
                                                        </>
                                                    ) : null}
                                                    <td className="whitespace-nowrap px-4 py-3 text-center">
                                                        {receiptUrl ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPreviewReceiptUrl(
                                                                        receiptUrl,
                                                                    )
                                                                }
                                                                className="group inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-secondary/50 px-2 py-1 text-[11px] font-medium text-foreground transition-all hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-600"
                                                            >
                                                                <img
                                                                    src={
                                                                        receiptUrl
                                                                    }
                                                                    alt={t(
                                                                        "receiptAttachmentAlt",
                                                                    )}
                                                                    className="size-4 rounded object-cover"
                                                                />
                                                                <span>
                                                                    {t(
                                                                        "colReceipt",
                                                                    )}
                                                                </span>
                                                                <ExternalLink className="size-2.5 opacity-60 group-hover:opacity-100" />
                                                            </button>
                                                        ) : (
                                                            <span className="text-[11px] text-slate-gray/50">
                                                                —
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="max-w-[200px]">
                                                            {row.vendor ? (
                                                                <>
                                                                    <p
                                                                        className="truncate font-medium text-foreground"
                                                                        title={
                                                                            row
                                                                                .vendor
                                                                                .name
                                                                        }
                                                                    >
                                                                        {
                                                                            row
                                                                                .vendor
                                                                                .name
                                                                        }
                                                                    </p>
                                                                    {row.vendor
                                                                        .phone ? (
                                                                        <p
                                                                            className="flex items-center gap-1 truncate text-[11px] text-slate-gray"
                                                                            title={
                                                                                row
                                                                                    .vendor
                                                                                    .phone
                                                                            }
                                                                        >
                                                                            <Phone className="size-3 shrink-0" />
                                                                            <span>
                                                                                {
                                                                                    row
                                                                                        .vendor
                                                                                        .phone
                                                                                }
                                                                            </span>
                                                                        </p>
                                                                    ) : null}
                                                                </>
                                                            ) : cleanSupplier ? (
                                                                <p
                                                                    className="truncate font-medium text-foreground"
                                                                    title={
                                                                        cleanSupplier
                                                                    }
                                                                >
                                                                    {
                                                                        cleanSupplier
                                                                    }
                                                                </p>
                                                            ) : null}
                                                            {row.invoiceRef ? (
                                                                <span className="rounded bg-secondary/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-gray">
                                                                    {t(
                                                                        "fieldInvoiceRef",
                                                                    )}
                                                                    :{" "}
                                                                    {
                                                                        row.invoiceRef
                                                                    }
                                                                </span>
                                                            ) : null}
                                                            {!row.vendor &&
                                                            cleanNote &&
                                                            !cleanSupplier ? (
                                                                <p
                                                                    className="truncate text-[11px] text-slate-gray"
                                                                    title={
                                                                        cleanNote
                                                                    }
                                                                >
                                                                    {cleanNote}
                                                                </p>
                                                            ) : null}
                                                            {!row.vendor &&
                                                            !cleanSupplier &&
                                                            !row.invoiceRef &&
                                                            !cleanNote ? (
                                                                <span className="text-[11px] text-slate-gray/50">
                                                                    —
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-gray">
                                                        {row.createdByName ||
                                                            "—"}
                                                    </td>
                                                </tr>
                                            );
                                        },
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {meta && meta.totalPages > 1 ? (
                        <div className="flex items-center justify-between px-1 py-1 text-[12px] text-slate-gray md:rounded-b-2xl md:border md:border-t-0 md:border-hairline md:bg-card md:px-4 md:py-3">
                            <span>
                                {t("pageMeta", {
                                    page: meta.page,
                                    totalPages: meta.totalPages,
                                    total: meta.total,
                                })}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={meta.page <= 1 || isFetching}
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                    className="flex size-8 items-center justify-center rounded-lg border border-hairline bg-background text-foreground hover:bg-secondary disabled:opacity-40"
                                >
                                    <ChevronLeft className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    disabled={
                                        meta.page >= meta.totalPages ||
                                        isFetching
                                    }
                                    onClick={() => setPage(p => p + 1)}
                                    className="flex size-8 items-center justify-center rounded-lg border border-hairline bg-background text-foreground hover:bg-secondary disabled:opacity-40"
                                >
                                    <ChevronRight className="size-4" />
                                </button>
                            </div>
                        </div>
                    ) : null}
                </>
            )}

            {/* Full-screen Receipt Image Preview Modal */}
            {previewReceiptUrl ? (
                <div
                    className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in"
                    onClick={() => setPreviewReceiptUrl(null)}
                >
                    <div
                        className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-background p-3 shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-hairline pb-2 mb-2">
                            <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                                <Receipt className="size-4 text-brand" />
                                <span>{t("receiptPhotoModalTitle")}</span>
                            </div>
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
                            alt={t("receiptPreviewAlt")}
                            className="max-h-[80vh] w-full rounded-xl object-contain"
                        />
                    </div>
                </div>
            ) : null}
        </div>
    );
}
