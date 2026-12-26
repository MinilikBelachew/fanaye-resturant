"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useCashierPaymentsQuery,
    useLazyGetBillQuery,
    useSetPaymentVerifiedAmountMutation,
} from "@/context/services/billingApi";
import type { Bill } from "@/domains/billing/domain/billingApi";
import DataTable, {
    type DataTableColumn,
    type SortState,
} from "@/components/custom/organisms/DataTable";
import { CashierReceiptModal } from "@/domains/payments/ui/CashierReceiptModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { exportElementToPdf } from "@/lib/pdfExport";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useRouter } from "@/i18n/navigation";
import { FileDown, LayoutGrid, Receipt, Table2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { CashierPaymentsSkeleton } from "@/components/custom/molecules/Skeletons";
import { useAppSelector } from "@/context/hooks";

type ViewMode = "table" | "cards";
type DatePreset = "today" | "yesterday" | "7d" | "custom";

function localYmd(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

export default function CashierPaymentsLog() {
    const tCashier = useTranslations("cashier");
    const tExtra = useTranslations("cashierExtra");
    const tBanks = useTranslations("paymentBanks");
    const tCommon = useTranslations("common");
    const router = useRouter();
    const isBakery =
        useAppSelector(state => state.identity.session?.serviceMode) ===
        "BAKERY";
    const logRef = useRef<HTMLDivElement>(null);
    const [view, setView] = useState<ViewMode>("table");
    const [isExportingPdf, setIsExportingPdf] = useState(false);
    const [preset, setPreset] = useState<DatePreset>("today");
    const [customFrom, setCustomFrom] = useState(() => localYmd(-7));
    const [customTo, setCustomTo] = useState(() => localYmd(0));
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 25;
    const [sort, setSort] = useState<SortState>(null);
    const [method, setMethod] = useState("");
    const [search, setSearch] = useState("");
    const [q, setQuery] = useState("");
    useEffect(() => {
        const timer = setTimeout(() => {
            setQuery(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const { from, to } = useMemo(() => {
        if (preset === "today") {
            const d = localYmd(0);
            return { from: d, to: d };
        }
        if (preset === "yesterday") {
            const d = localYmd(-1);
            return { from: d, to: d };
        }
        if (preset === "7d") {
            return { from: localYmd(-6), to: localYmd(0) };
        }
        return {
            from: customFrom || localYmd(0),
            to: customTo || customFrom || localYmd(0),
        };
    }, [preset, customFrom, customTo]);

    const [anchor, setAnchor] = useState<{
        page: number;
        scope: string;
        id: string;
    }>();
    const scope = JSON.stringify([from, to, q, method]);
    const after =
        !sort && anchor?.page === page && anchor.scope === scope
            ? anchor.id
            : undefined;
    const polling = usePollingOptions("live");
    const { data, currentData, isLoading, isError, isFetching, refetch } =
        useCashierPaymentsQuery(
            {
                from,
                to,
                page,
                limit: PAGE_SIZE,
                q,
                after,
                method,
                sort: sort?.id,
                dir: sort?.dir,
            },
            {
                ...polling,
                pollingInterval:
                    from <= localYmd(0) && to >= localYmd(0)
                        ? polling.pollingInterval
                        : 0,
            },
        );
    const [triggerGetBill] = useLazyGetBillQuery();
    const [setVerifiedAmount, { isLoading: savingVerified }] =
        useSetPaymentVerifiedAmountMutation();
    const [editingPayment, setEditingPayment] = useState<
        (typeof payments)[number] | null
    >(null);
    const [editingAmount, setEditingAmount] = useState<string>("");
    const [loadingBillId, setLoadingBillId] = useState<string | null>(null);
    const [activeReceipt, setActiveReceipt] = useState<{
        bill: Bill;
        tableDisplayName: string;
        waiterName: string;
    } | null>(null);

    const payments = data?.data ?? [];
    const pagination = data?.pagination;
    const totalCollected =
        data?.totalCollected != null
            ? Number(data.totalCollected)
            : payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalExtraGap =
        data?.totalExtraGap != null
            ? Number(data.totalExtraGap)
            : payments.reduce((sum, p) => sum + Number(p.extraGap || 0), 0);
    const totalPages = pagination?.totalPages ?? 1;
    const totalCount = pagination?.total ?? payments.length;
    const pagePayments = payments;

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const methodLabel = useCallback(
        (
            method: string,
            channel: string | null,
            bankProvider?: string | null,
        ) => {
            if (method === "CASH") return tCashier("cash");
            const key = (bankProvider || "").toLowerCase();
            if (key) return paymentBankLabel(key, undefined, tBanks);
            if (channel === "TELEBIRR")
                return paymentBankLabel("telebirr", undefined, tBanks);
            return tCashier("transfer");
        },
        [tBanks, tCashier],
    );

    function openDetail(paymentId: string) {
        router.push(`/cashier/payments/${paymentId}`);
    }

    const openBillReceipt = useCallback(
        async (
            payment: (typeof payments)[number],
            event?: { stopPropagation: () => void },
        ) => {
            event?.stopPropagation();
            setLoadingBillId(payment.billId);
            try {
                const bill = await triggerGetBill(payment.billId).unwrap();
                setActiveReceipt({
                    bill,
                    tableDisplayName: payment.tableDisplayName,
                    waiterName: payment.waiterName,
                });
            } catch {
                toast.error(tCashier("receiptLoadError"));
            } finally {
                setLoadingBillId(null);
            }
        },
        [triggerGetBill, tCashier],
    );

    async function handleExportPdf() {
        if (!logRef.current) return;
        setIsExportingPdf(true);
        try {
            await exportElementToPdf(logRef.current, {
                filename: `cashier-payments-log-${new Date().toISOString().slice(0, 10)}.pdf`,
                scale: 2.5,
                orientation: "portrait",
            });
        } finally {
            setIsExportingPdf(false);
        }
    }

    const columns = useMemo<
        DataTableColumn<(typeof payments)[number]>[]
    >(() => {
        const cols: DataTableColumn<(typeof payments)[number]>[] = [];
        if (!isBakery) {
            cols.push(
                {
                    id: "table",
                    header: tCommon("table"),
                    cell: row => row.tableDisplayName,
                    sortValue: row => row.tableDisplayName,
                },
                {
                    id: "waiter",
                    header: tCommon("waiter"),
                    cell: row => row.waiterName,
                    sortValue: row => row.waiterName,
                },
            );
        }
        cols.push(
            {
                id: "amount",
                header: tCommon("amount"),
                cell: row => (
                    <span className="tabular-nums">
                        {formatEtb(Number(row.amount))}
                    </span>
                ),
                sortValue: row => Number(row.amount),
                className: "text-right",
                headerClassName: "text-right",
            },
            {
                id: "extraGap",
                header: tExtra("colExtraTip"),
                cell: row => {
                    if (row.method === "CASH") {
                        return <span className="text-slate-gray">—</span>;
                    }
                    const gap = Number(row.extraGap || 0);
                    if (gap > 0) {
                        return (
                            <div className="tabular-nums text-right">
                                <span className="font-semibold text-[#e85d04]">
                                    +{formatEtb(gap)}
                                </span>
                                <p className="text-[11px] text-slate-gray">
                                    {tExtra("bankPrefix")}{" "}
                                    {formatEtb(Number(row.verifiedAmount || 0))}
                                </p>
                            </div>
                        );
                    }
                    if (row.verifiedAmount == null) {
                        return (
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px]"
                                onClick={e => {
                                    e.stopPropagation();
                                    setEditingPayment(row);
                                    setEditingAmount(String(row.amount));
                                }}
                            >
                                {tExtra("addReceiptAmtBtn")}
                            </Button>
                        );
                    }
                    return (
                        <span className="text-slate-gray tabular-nums">
                            {formatEtb(0)}
                        </span>
                    );
                },
                sortValue: row => Number(row.extraGap || 0),
                className: "text-right",
                headerClassName: "text-right",
            },
            {
                id: "method",
                header: tCommon("method"),
                cell: row =>
                    methodLabel(
                        row.method,
                        row.transferChannel,
                        row.bankProvider,
                    ),
                sortValue: row =>
                    methodLabel(
                        row.method,
                        row.transferChannel,
                        row.bankProvider,
                    ),
            },
            {
                id: "bill",
                header: tCommon("bill"),
                cell: row => row.billNumber,
                sortValue: row => row.billNumber,
            },
        );
        if (!isBakery) {
            cols.push({
                id: "status",
                header: tCommon("table"),
                cell: row => {
                    const kind = row.seatingKind ?? "table";
                    if (kind === "outside") {
                        return row.tableClosed
                            ? tCashier("outsideClosed")
                            : tCashier("outsideOpen");
                    }
                    if (kind === "room") {
                        return row.tableClosed
                            ? tCashier("roomClosed")
                            : tCashier("roomOpen");
                    }
                    return row.tableClosed
                        ? tCashier("tableClosed")
                        : tCashier("tableOpen");
                },
            });
        }
        cols.push(
            {
                id: "billReceipt",
                header: tCashier("billReceipt"),
                cell: row => (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={event => void openBillReceipt(row, event)}
                        disabled={loadingBillId === row.billId}
                        className="h-8 gap-1.5 px-2 text-[12px] font-normal"
                    >
                        {loadingBillId === row.billId ? (
                            <RestorchSpinner className="size-3.5 " />
                        ) : (
                            <Receipt className="size-3.5" />
                        )}
                        {tCashier("receipt")}
                    </Button>
                ),
            },
            {
                id: "detail",
                header: tCashier("detail"),
                cell: row => (
                    <span className="text-[12px] text-slate-gray">
                        {row.hasTransferReceipt
                            ? tCashier("viewSlip")
                            : tCashier("openDetail")}
                    </span>
                ),
            },
        );
        return cols;
    }, [
        isBakery,
        loadingBillId,
        methodLabel,
        openBillReceipt,
        tCashier,
        tCommon,
        tExtra,
    ]);

    const changePage = (next: number) => {
        const id = currentData?.data.at(-1)?.paymentId;
        setAnchor(
            !sort && next === page + 1 && id
                ? { page: next, id, scope }
                : undefined,
        );
        setPage(next);
    };
    const filterBar = (
        <div className="flex flex-wrap items-center gap-2">
            <button
                type="button"
                className="text-sm font-medium text-brand disabled:opacity-50"
                disabled={isFetching}
                onClick={() => void refetch()}
            >
                {tCommon("refresh")}
            </button>
            <Input
                type="search"
                className="w-52"
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label={tExtra("searchPaymentsAria")}
                placeholder={tExtra("searchPaymentsPlaceholder")}
            />
            <select
                className="rounded-lg border bg-card p-2 text-sm"
                aria-label={tExtra("paymentMethodAria")}
                value={method}
                onChange={e => {
                    setMethod(e.target.value);
                    setPage(1);
                }}
            >
                <option value="">{tExtra("allMethods")}</option>
                <option value="CASH">{tCashier("cash")}</option>
                <option value="DIGITAL">{tCashier("transfer")}</option>
            </select>
            {(
                [
                    {
                        id: "today",
                        label: tExtra("presetToday"),
                    },
                    {
                        id: "yesterday",
                        label: tExtra("presetYesterday"),
                    },
                    {
                        id: "7d",
                        label: tExtra("preset7d"),
                    },
                    {
                        id: "custom",
                        label: tExtra("presetCustom"),
                    },
                ] as const
            ).map(tab => (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                        setPreset(tab.id);
                        setPage(1);
                    }}
                    className={cn(
                        "h-8 rounded-full px-3.5 text-[12px] font-medium transition-colors",
                        preset === tab.id
                            ? "bg-foreground text-background"
                            : "border border-hairline bg-card text-slate-gray hover:text-foreground",
                    )}
                >
                    {tab.label}
                </button>
            ))}
            {preset === "custom" && (
                <div className="flex items-center gap-2">
                    <Input
                        type="date"
                        value={customFrom}
                        onChange={e => {
                            setCustomFrom(e.target.value);
                            setPage(1);
                        }}
                        className="h-8 w-36 rounded-xl text-[12px]"
                    />
                    <span className="text-[12px] text-slate-gray">→</span>
                    <Input
                        type="date"
                        value={customTo}
                        onChange={e => {
                            setCustomTo(e.target.value);
                            setPage(1);
                        }}
                        className="h-8 w-36 rounded-xl text-[12px]"
                    />
                </div>
            )}
            {isFetching && !isLoading && (
                <RestorchSpinner className="ml-1 size-3.5 text-slate-gray" />
            )}
        </div>
    );

    if (isLoading) {
        return (
            <div className="space-y-3">
                {filterBar}
                <CashierPaymentsSkeleton />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="space-y-3">
                {filterBar}
                <p className="text-[13px] text-red-600">{tCommon("error")}</p>
            </div>
        );
    }

    if (payments.length === 0) {
        return (
            <div className="space-y-3">
                {filterBar}
                <p className="rounded-[14px] border border-hairline bg-card p-5 text-[13px] text-slate-gray">
                    {tCashier("noPayments")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {filterBar}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-hairline bg-card px-4 py-3">
                <div className="flex flex-wrap items-center gap-6">
                    <div>
                        <p className="text-[11px] tracking-wide text-slate-gray">
                            {tCashier("shiftCollections", {
                                count: totalCount,
                            })}
                        </p>
                        <p className="mt-0.5 text-[18px] font-medium tabular-nums tracking-tight">
                            {formatEtb(totalCollected)}
                        </p>
                    </div>
                    <div className="border-l border-hairline pl-6">
                        <p className="text-[11px] tracking-wide text-slate-gray">
                            {tExtra("extraTipGapLabel")}
                        </p>
                        <p
                            className={cn(
                                "mt-0.5 text-[18px] font-semibold tabular-nums tracking-tight",
                                totalExtraGap > 0
                                    ? "text-[#e85d04]"
                                    : "text-foreground",
                            )}
                        >
                            {totalExtraGap > 0
                                ? `+${formatEtb(totalExtraGap)}`
                                : formatEtb(0)}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full border border-hairline p-0.5">
                        <button
                            type="button"
                            onClick={() => setView("table")}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]",
                                view === "table"
                                    ? "bg-secondary text-foreground"
                                    : "text-slate-gray",
                            )}
                        >
                            <Table2 className="size-3.5" />
                            {tCommon("table")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setView("cards")}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]",
                                view === "cards"
                                    ? "bg-secondary text-foreground"
                                    : "text-slate-gray",
                            )}
                        >
                            <LayoutGrid className="size-3.5" />
                            {tCommon("cards")}
                        </button>
                    </div>
                    <Button
                        onClick={() => void handleExportPdf()}
                        disabled={isExportingPdf}
                        variant="outline"
                        className="h-8 gap-1.5 rounded-full text-[12px] font-normal"
                    >
                        {isExportingPdf ? (
                            <RestorchSpinner className="size-3.5 " />
                        ) : (
                            <FileDown className="size-3.5" />
                        )}
                        {tCommon("exportPdf")}
                    </Button>
                </div>
            </div>

            <div ref={logRef}>
                {view === "table" ? (
                    <DataTable
                        columns={columns}
                        data={pagePayments}
                        serverSide
                        serverSort={sort}
                        onServerSort={value => {
                            setSort(value);
                            setPage(1);
                        }}
                        rowKey={row => row.paymentId}
                        empty={tCashier("noPayments")}
                        searchPlaceholder={null}
                        showColumnToggle={false}
                        onRowClick={row => openDetail(row.paymentId)}
                        pagination={{
                            page,
                            totalPages,
                            total: totalCount,
                            onPageChange: changePage,
                        }}
                    />
                ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {pagePayments.map(payment => (
                            <li
                                key={payment.paymentId}
                                role="button"
                                tabIndex={0}
                                onClick={() => openDetail(payment.paymentId)}
                                onKeyDown={event => {
                                    if (
                                        event.key === "Enter" ||
                                        event.key === " "
                                    ) {
                                        event.preventDefault();
                                        openDetail(payment.paymentId);
                                    }
                                }}
                                className="cursor-pointer rounded-[14px] border border-hairline bg-card p-4 transition-colors hover:bg-secondary/30"
                            >
                                <p className="text-[12px] text-slate-gray">
                                    {isBakery
                                        ? payment.billNumber
                                        : `${tCommon("table")} ${payment.tableDisplayName} · ${payment.waiterName}`}
                                </p>
                                <p className="mt-1 text-[15px] font-medium tabular-nums tracking-tight">
                                    {formatEtb(Number(payment.amount))}
                                </p>
                                <p className="mt-1 text-[12px] text-slate-gray">
                                    {methodLabel(
                                        payment.method,
                                        payment.transferChannel,
                                        payment.bankProvider,
                                    )}
                                    {isBakery
                                        ? null
                                        : ` · ${payment.billNumber}${
                                              payment.tableClosed
                                                  ? ` · ${
                                                        payment.seatingKind ===
                                                        "outside"
                                                            ? tCashier(
                                                                  "outsideClosed",
                                                              )
                                                            : payment.seatingKind ===
                                                                "room"
                                                              ? tCashier(
                                                                    "roomClosed",
                                                                )
                                                              : tCashier(
                                                                    "tableClosed",
                                                                )
                                                    }`
                                                  : ` · ${
                                                        payment.seatingKind ===
                                                        "outside"
                                                            ? tCashier(
                                                                  "outsideOpen",
                                                              )
                                                            : payment.seatingKind ===
                                                                "room"
                                                              ? tCashier(
                                                                    "roomOpen",
                                                                )
                                                              : tCashier(
                                                                    "tableOpen",
                                                                )
                                                    }`
                                          }`}
                                </p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={event =>
                                            void openBillReceipt(payment, event)
                                        }
                                        disabled={
                                            loadingBillId === payment.billId
                                        }
                                        className="h-8 gap-1.5 rounded-full text-[12px] font-normal"
                                    >
                                        {loadingBillId === payment.billId ? (
                                            <RestorchSpinner className="size-3.5 " />
                                        ) : (
                                            <Receipt className="size-3.5" />
                                        )}
                                        {tCashier("billReceipt")}
                                    </Button>
                                    <span className="inline-flex h-8 items-center text-[12px] text-slate-gray">
                                        {tCashier("openDetail")}
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {view !== "table" && totalPages > 1 && (
                <div className="flex items-center justify-end gap-3 text-sm">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={page <= 1 || isFetching}
                        onClick={() => changePage(page - 1)}
                    >
                        {tExtra("previousBtn")}
                    </Button>
                    <span>
                        {page} / {totalPages}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={page >= totalPages || isFetching}
                        onClick={() => changePage(page + 1)}
                    >
                        {tExtra("nextBtn")}
                    </Button>
                </div>
            )}
            <CashierReceiptModal
                open={Boolean(activeReceipt)}
                onOpenChange={open => !open && setActiveReceipt(null)}
                bill={activeReceipt?.bill || null}
                tableDisplayName={
                    isBakery ? undefined : activeReceipt?.tableDisplayName
                }
                waiterName={isBakery ? undefined : activeReceipt?.waiterName}
                cashierName={activeReceipt?.bill?.cashierName ?? undefined}
                showSendToWaiter={!isBakery}
                hideTable={isBakery}
            />

            {editingPayment ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-sm rounded-2xl border border-hairline bg-card p-5 shadow-xl space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                    {editingPayment.billNumber}
                                </p>
                                <h3 className="text-[16px] font-semibold">
                                    {tExtra("addReceiptModalTitle")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingPayment(null)}
                                disabled={savingVerified}
                                className="rounded-lg p-1 text-slate-gray hover:bg-secondary/60 hover:text-foreground"
                                aria-label={tExtra("closeAria")}
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="rounded-xl border border-hairline bg-secondary/30 p-3 text-[12.5px] space-y-1">
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    {tExtra("waiterLabel")}
                                </span>
                                <span className="font-medium">
                                    {editingPayment.waiterName}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    {tExtra("billAmountLabel")}
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {formatEtb(Number(editingPayment.amount))}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[12px] font-medium text-slate-gray">
                                {tExtra("totalReceivedLabel")}
                            </label>
                            <Input
                                type="number"
                                step="0.01"
                                min={editingPayment.amount}
                                value={editingAmount}
                                onChange={e => setEditingAmount(e.target.value)}
                                placeholder={String(editingPayment.amount)}
                                autoFocus
                            />
                            {Number(editingAmount) >
                            Number(editingPayment.amount) ? (
                                <p className="text-[12px] font-medium text-[#e85d04]">
                                    {tExtra("extraTipGapPrefix")}
                                    {formatEtb(
                                        Number(editingAmount) -
                                            Number(editingPayment.amount),
                                    )}
                                </p>
                            ) : null}
                        </div>

                        <div className="flex justify-end gap-2 pt-1">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={savingVerified}
                                onClick={() => setEditingPayment(null)}
                            >
                                {tExtra("cancelBtn")}
                            </Button>
                            <Button
                                type="button"
                                disabled={savingVerified}
                                onClick={async () => {
                                    const val = Number(editingAmount);
                                    if (
                                        !Number.isFinite(val) ||
                                        val < Number(editingPayment.amount)
                                    ) {
                                        toast.error(
                                            tExtra("minReceiptAmountError", {
                                                amount: formatEtb(
                                                    Number(
                                                        editingPayment.amount,
                                                    ),
                                                ),
                                            }),
                                        );
                                        return;
                                    }
                                    try {
                                        await setVerifiedAmount({
                                            paymentId: editingPayment.paymentId,
                                            verifiedAmount: val,
                                        }).unwrap();
                                        setEditingPayment(null);
                                        setEditingAmount("");
                                        toast.success(
                                            tExtra("receiptAmountSaved"),
                                        );
                                    } catch (err) {
                                        toast.fromUnknown(
                                            err,
                                            tExtra("receiptAmountSaveFailed"),
                                        );
                                    }
                                }}
                            >
                                {savingVerified
                                    ? tExtra("savingBtn")
                                    : tExtra("saveAmountBtn")}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
