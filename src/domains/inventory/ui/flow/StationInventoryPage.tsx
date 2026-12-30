"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useMemo, useState } from "react";
import {
    AlertTriangle,
    Boxes,
    CheckCircle2,
    Clock,
    History,
    PackageCheck,
    Plus,
    RefreshCw,
    Search,
    Send,
    Trash2,
    Warehouse,
    X,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useAcceptStationTransferMutation,
    useCreateStationRequestMutation,
    useGetMyStationStockQuery,
    useListInventoryUnitConversionsQuery,
    useRejectStationTransferMutation,
    type StationStockItem,
} from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { formatStockWithConversion } from "@/domains/inventory/application/unitFormat";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type RequestLine = {
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
};

function makeRequestLine(item?: StationStockItem): RequestLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: item?.ingredientId ?? "",
        quantity: "",
        unit: item?.unit ?? "",
    };
}

type StationTab = "stock" | "incoming" | "requests" | "history";

export default function StationInventoryPage() {
    const t = useTranslations("stationInventory");
    const [activeTab, setActiveTab] = useState<StationTab>("stock");
    const [searchQuery, setSearchQuery] = useState("");
    const [showOnlyStationItems, setShowOnlyStationItems] = useState(false);
    const [showNegativeOnly, setShowNegativeOnly] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [lines, setLines] = useState<RequestLine[]>([makeRequestLine()]);
    const [requestNote, setRequestNote] = useState("");
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState("");

    const polling = usePollingOptions("live");
    const { data, isLoading, isFetching, refetch } = useGetMyStationStockQuery(
        undefined,
        polling,
    );
    const { data: convRes } = useListInventoryUnitConversionsQuery();
    const conversions = useMemo(() => convRes?.data ?? [], [convRes?.data]);

    const [createRequest, { isLoading: isRequesting }] =
        useCreateStationRequestMutation();
    const [acceptTransfer, { isLoading: isAccepting }] =
        useAcceptStationTransferMutation();
    const [rejectTransfer, { isLoading: isRejecting }] =
        useRejectStationTransferMutation();

    const payload = data?.data;
    const enabled = payload?.stationInventoryEnabled ?? false;
    const items = useMemo(() => payload?.items ?? [], [payload?.items]);
    const pendingRequests = payload?.pendingRequests ?? [];
    const rejectedRequests = payload?.rejectedRequests ?? [];
    const incomingTransfers = payload?.incomingTransfers ?? [];
    const historyTransfers = payload?.historyTransfers ?? [];

    const negativeCount = useMemo(
        () =>
            items.filter(item => item.isNegativeStock ?? item.onHandQty < 0)
                .length,
        [items],
    );

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return items.filter(item => {
            const isNegative = item.isNegativeStock ?? item.onHandQty < 0;
            if (showNegativeOnly && !isNegative) {
                return false;
            }
            if (
                showOnlyStationItems &&
                !item.usedAtStation &&
                item.onHandQty === 0
            ) {
                return false;
            }
            if (q && !item.name.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [items, searchQuery, showOnlyStationItems, showNegativeOnly]);

    function openRequestSheet(presetItem?: StationStockItem) {
        setLines([makeRequestLine(presetItem)]);
        setRequestNote("");
        setSheetOpen(true);
    }

    function updateLine(id: string, patch: Partial<RequestLine>) {
        setLines(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
    }

    function handleIngredientSelect(lineId: string, ingId: string) {
        const found = items.find(i => i.ingredientId === ingId);
        setLines(prev =>
            prev.map(l =>
                l.id === lineId
                    ? { ...l, ingredientId: ingId, unit: found?.unit ?? "" }
                    : l,
            ),
        );
    }

    const validLines = lines.filter(
        l => l.ingredientId && parseFloat(l.quantity) > 0,
    );

    async function handleSubmitRequest(e: React.FormEvent) {
        e.preventDefault();
        if (validLines.length === 0) {
            toast.error(t("errAtLeastOne"));
            return;
        }
        try {
            await createRequest({
                note: requestNote.trim() || undefined,
                lines: validLines.map(l => ({
                    ingredientId: l.ingredientId,
                    quantity: parseFloat(l.quantity),
                    unit: l.unit || undefined,
                })),
            }).unwrap();
            setSheetOpen(false);
            toast.success(t("toastRequested"), t("toastRequestedDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errRequest"));
        }
    }

    async function handleAccept(transferId: string) {
        try {
            await acceptTransfer(transferId).unwrap();
            toast.success(t("toastAccepted"), t("toastAcceptedDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errAccept"));
        }
    }

    async function handleConfirmReject(transferId: string) {
        try {
            await rejectTransfer({
                id: transferId,
                reason: rejectReason.trim() || undefined,
            }).unwrap();
            setRejectingId(null);
            setRejectReason("");
            toast.success(t("toastRejected"), t("toastRejectedDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errReject"));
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

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <RestorchSpinner className="size-7" />
            </div>
        );
    }

    if (!enabled) {
        return (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                <Warehouse className="mx-auto size-10 text-slate-gray/60" />
                <h2 className="mt-3 text-[16px] font-bold text-foreground">
                    {t("disabledTitle")}
                </h2>
                <p className="mt-1.5 text-[13px] text-slate-gray">
                    {t("disabledDesc")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <Warehouse className="size-5 shrink-0 text-primary" />
                        <h1 className="truncate text-[18px] font-bold tracking-tight text-foreground sm:text-[20px]">
                            {payload?.location?.name ||
                                `${payload?.station.name} ${t("titleSuffix")}`}
                        </h1>
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-gray sm:text-[13px]">
                        {t("subtitle")}
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                    <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-background px-3.5 text-[13px] font-medium text-foreground hover:bg-secondary"
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                isFetching && "animate-spin",
                            )}
                        />
                        <span>{t("refresh")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => openRequestSheet()}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-semibold text-white shadow-xs hover:bg-primary/90"
                    >
                        <Send className="size-4" />
                        <span className="truncate">{t("askStorekeeper")}</span>
                    </button>
                </div>
            </div>

            {/* Top Pill Tabs (Horizontal swipe on mobile) */}
            <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                {(
                    [
                        {
                            id: "stock" as const,
                            label: t("tabStock"),
                            icon: Boxes,
                            count: items.length,
                            highlight: false,
                        },
                        {
                            id: "incoming" as const,
                            label: t("tabIncoming"),
                            icon: PackageCheck,
                            count: incomingTransfers.length,
                            highlight: incomingTransfers.length > 0,
                        },
                        {
                            id: "requests" as const,
                            label: t("tabRequests"),
                            icon: Clock,
                            count:
                                pendingRequests.length +
                                rejectedRequests.length,
                            highlight:
                                pendingRequests.length > 0 ||
                                rejectedRequests.length > 0,
                        },
                        {
                            id: "history" as const,
                            label: t("tabHistory"),
                            icon: History,
                            count: historyTransfers.length,
                            highlight: false,
                        },
                    ] as const
                ).map(tabItem => {
                    const active = activeTab === tabItem.id;
                    const Icon = tabItem.icon;
                    return (
                        <button
                            key={tabItem.id}
                            type="button"
                            onClick={() => setActiveTab(tabItem.id)}
                            className={cn(
                                "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all",
                                active
                                    ? "border-foreground bg-foreground text-background font-semibold shadow-xs"
                                    : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                            )}
                        >
                            <Icon className="size-3.5 shrink-0" />
                            <span className="whitespace-nowrap">
                                {tabItem.label}
                            </span>
                            {tabItem.count > 0 ? (
                                <span
                                    className={cn(
                                        "inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                                        active
                                            ? "bg-background/20 text-background"
                                            : tabItem.highlight
                                              ? "bg-emerald-600 text-white"
                                              : "bg-secondary text-slate-gray",
                                    )}
                                >
                                    {tabItem.count}
                                </span>
                            ) : null}
                        </button>
                    );
                })}
            </div>

            {/* Tab: Incoming from Back Store awaiting Accept / Reject */}
            {activeTab === "incoming" ? (
                incomingTransfers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                        <PackageCheck className="mx-auto size-8 text-slate-gray/50" />
                        <p className="mt-2 text-[13px] font-medium text-slate-gray">
                            {t("noIncoming")}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <PackageCheck className="size-4 text-emerald-600" />
                            <h2 className="text-[14px] font-bold text-foreground">
                                {t("incomingTitle")}
                            </h2>
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                {incomingTransfers.length}
                            </span>
                        </div>

                        {incomingTransfers.map(tr => (
                            <div
                                key={tr.id}
                                className="rounded-2xl border border-emerald-500/30 bg-card p-4 shadow-2xs space-y-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-[12px] text-slate-gray">
                                        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                            {t("waitingAcceptBadge")}
                                        </span>
                                        <span>
                                            {t("fromBackStore", {
                                                name: tr.fromLocation.name,
                                            })}
                                        </span>
                                        <span>· {formatDate(tr.sentAt)}</span>
                                    </div>
                                </div>

                                <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                                    {tr.lines.map(line => (
                                        <div
                                            key={line.id}
                                            className="flex items-center justify-between px-3 py-2 text-[13px]"
                                        >
                                            <span className="font-medium text-foreground">
                                                {line.ingredient?.name}
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {formatStockWithConversion(
                                                    line.quantitySent,
                                                    line.ingredient?.unit ||
                                                        line.unitSent ||
                                                        "",
                                                    conversions,
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                {tr.note ? (
                                    <p className="text-[12px] text-slate-gray">
                                        {t("notePrefix", { note: tr.note })}
                                    </p>
                                ) : null}

                                {rejectingId === tr.id ? (
                                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-2.5">
                                        <input
                                            value={rejectReason}
                                            onChange={e =>
                                                setRejectReason(e.target.value)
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
                                                handleConfirmReject(tr.id)
                                            }
                                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-[12px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                                        >
                                            {isRejecting ? (
                                                <RestorchSpinner className="size-3.5" />
                                            ) : null}
                                            {t("confirmReject")}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRejectingId(null);
                                                setRejectReason("");
                                            }}
                                            className="inline-flex h-9 items-center rounded-lg border border-hairline px-3 text-[12px] font-medium text-slate-gray"
                                        >
                                            {t("cancel")}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-wrap justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setRejectingId(tr.id);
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
                                            onClick={() => handleAccept(tr.id)}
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
                                )}
                            </div>
                        ))}
                    </div>
                )
            ) : null}

            {/* Tab: Pending & Rejected Requests */}
            {activeTab === "requests" ? (
                pendingRequests.length === 0 &&
                rejectedRequests.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                        <Clock className="mx-auto size-8 text-slate-gray/50" />
                        <p className="mt-2 text-[13px] font-medium text-slate-gray">
                            {t("noPendingRequests")}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {pendingRequests.length > 0 ? (
                            <div className="space-y-2.5">
                                <div className="flex items-center gap-2">
                                    <Clock className="size-4 text-amber-600" />
                                    <h2 className="text-[14px] font-bold text-foreground">
                                        {t("pendingRequestsTitle")}
                                    </h2>
                                </div>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                    {pendingRequests.map(req => (
                                        <div
                                            key={req.id}
                                            className="rounded-xl border border-hairline bg-card p-3.5 space-y-2"
                                        >
                                            <div className="flex items-center justify-between text-[12px]">
                                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                                    {t(
                                                        "waitingStorekeeperBadge",
                                                    )}
                                                </span>
                                                <span className="text-slate-gray">
                                                    {formatDate(req.createdAt)}
                                                </span>
                                            </div>
                                            <div className="space-y-1 text-[12px]">
                                                {req.lines.map(l => (
                                                    <div
                                                        key={l.id}
                                                        className="flex justify-between"
                                                    >
                                                        <span className="font-medium text-foreground">
                                                            {l.ingredient?.name}
                                                        </span>
                                                        <span className="tabular-nums text-slate-gray">
                                                            {formatStockWithConversion(
                                                                l.quantityRequested,
                                                                l.ingredient
                                                                    ?.unit ||
                                                                    l.unit ||
                                                                    "",
                                                                conversions,
                                                            )}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {rejectedRequests.length > 0 ? (
                            <div className="space-y-2.5">
                                <div className="flex items-center gap-2">
                                    <XCircle className="size-4 text-rose-600" />
                                    <h2 className="text-[14px] font-bold text-foreground">
                                        {t("rejectedRequestsTitle")}
                                    </h2>
                                </div>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                    {rejectedRequests.map(req => (
                                        <div
                                            key={req.id}
                                            className="space-y-2.5 rounded-xl border border-rose-500/30 bg-card p-3.5"
                                        >
                                            <div className="flex items-center justify-between text-[12px]">
                                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                                    <XCircle className="size-3" />
                                                    {t("rejectedBadge")}
                                                </span>
                                                <span className="text-slate-gray">
                                                    {formatDate(
                                                        req.decidedAt ||
                                                            req.createdAt,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="space-y-1 text-[12px]">
                                                {req.lines.map(l => (
                                                    <div
                                                        key={l.id}
                                                        className="flex justify-between"
                                                    >
                                                        <span className="font-medium text-foreground">
                                                            {l.ingredient?.name}
                                                        </span>
                                                        <span className="tabular-nums text-slate-gray">
                                                            {formatStockWithConversion(
                                                                l.quantityRequested,
                                                                l.ingredient
                                                                    ?.unit ||
                                                                    l.unit ||
                                                                    "",
                                                                conversions,
                                                            )}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                            {req.decisionNote ? (
                                                <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-300">
                                                    {t("rejectReasonLabel", {
                                                        reason: req.decisionNote,
                                                    })}
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </div>
                )
            ) : null}

            {/* Tab: Amount on Hand at This Station */}
            {activeTab === "stock" ? (
                <div className="space-y-3">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                            <Boxes className="size-4 text-primary" />
                            <h2 className="text-[15px] font-bold text-foreground">
                                {t("onHandTitle")}
                            </h2>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <button
                                type="button"
                                onClick={() => setShowOnlyStationItems(v => !v)}
                                className={cn(
                                    "inline-flex h-9 items-center justify-center rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                                    showOnlyStationItems
                                        ? "border-foreground bg-foreground text-background font-semibold"
                                        : "border-hairline bg-card text-slate-gray hover:bg-secondary",
                                )}
                            >
                                {t("stationItemsOnly")}
                            </button>
                            <button
                                type="button"
                                aria-pressed={showNegativeOnly}
                                onClick={() => setShowNegativeOnly(v => !v)}
                                className={cn(
                                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                                    showNegativeOnly
                                        ? "border-rose-600 bg-rose-600 text-white font-semibold"
                                        : negativeCount > 0
                                          ? "border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
                                          : "border-hairline bg-card text-slate-gray hover:bg-secondary",
                                )}
                            >
                                <AlertTriangle className="size-3.5" />
                                <span>{t("negativeOnlyFilter")}</span>
                                {negativeCount > 0 ? (
                                    <span
                                        className={cn(
                                            "inline-flex min-w-4 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums",
                                            showNegativeOnly
                                                ? "bg-white/20 text-white"
                                                : "bg-rose-600 text-white",
                                        )}
                                    >
                                        {negativeCount}
                                    </span>
                                ) : null}
                            </button>
                            <div className="relative w-full sm:w-56">
                                <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                                <input
                                    value={searchQuery}
                                    onChange={e =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder={t("searchItems")}
                                    className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                                />
                            </div>
                        </div>
                    </div>

                    {filteredItems.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center text-[13px] text-slate-gray">
                            {t("noItemsFound")}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredItems.map(item => {
                                const isNegative =
                                    item.isNegativeStock ?? item.onHandQty < 0;
                                return (
                                    <div
                                        key={item.ingredientId}
                                        className={cn(
                                            "flex items-center justify-between gap-3 rounded-2xl border p-3.5 shadow-2xs",
                                            isNegative
                                                ? "border-rose-500/40 bg-rose-500/[0.03]"
                                                : "border-hairline bg-card",
                                        )}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <ItemThumbnail
                                                src={item.imageUrl}
                                                name={item.name}
                                                className="size-10 rounded-xl"
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate text-[13px] font-semibold text-foreground">
                                                    {item.name}
                                                </p>
                                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px]">
                                                    <span
                                                        className={cn(
                                                            "font-bold tabular-nums",
                                                            isNegative
                                                                ? "text-rose-600 dark:text-rose-400"
                                                                : item.onHandQty >
                                                                    0
                                                                  ? "text-emerald-600 dark:text-emerald-400"
                                                                  : "text-slate-gray",
                                                        )}
                                                    >
                                                        {formatStockWithConversion(
                                                            item.onHandQty,
                                                            item.unit,
                                                            conversions,
                                                        )}
                                                    </span>
                                                    {isNegative ? (
                                                        <span className="inline-flex items-center rounded-full border border-rose-500/35 bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                                                            {t(
                                                                "negativeReconcileBadge",
                                                            )}
                                                        </span>
                                                    ) : null}
                                                    {item.categoryName ? (
                                                        <span className="truncate text-[11px] text-slate-gray">
                                                            ·{" "}
                                                            {item.categoryName}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                openRequestSheet(item)
                                            }
                                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-primary/10 px-2.5 text-[12px] font-semibold text-primary hover:bg-primary/20"
                                        >
                                            <Plus className="size-3.5" />
                                            {t("askBtn")}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : null}

            {/* Tab: Recent Handover History */}
            {activeTab === "history" ? (
                historyTransfers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                        <History className="mx-auto size-8 text-slate-gray/50" />
                        <p className="mt-2 text-[13px] font-medium text-slate-gray">
                            {t("noHistory")}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        <h2 className="text-[14px] font-bold text-foreground">
                            {t("recentHistoryTitle")}
                        </h2>
                        <div className="space-y-2">
                            {historyTransfers.slice(0, 8).map(tr => (
                                <div
                                    key={tr.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-card px-4 py-2.5 text-[12px]"
                                >
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={cn(
                                                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                                tr.status === "RECEIVED"
                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300",
                                            )}
                                        >
                                            {tr.status === "RECEIVED"
                                                ? t("acceptedBadge")
                                                : t("rejectedBadge")}
                                        </span>
                                        <span className="text-foreground font-medium">
                                            {tr.lines
                                                .map(
                                                    l =>
                                                        `${l.ingredient?.name} (${formatStockWithConversion(l.quantitySent, l.ingredient?.unit || l.unitSent || "", conversions)})`,
                                                )
                                                .join(", ")}
                                        </span>
                                    </div>
                                    <span className="text-slate-gray">
                                        {formatDate(
                                            tr.receivedAt || tr.createdAt,
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )
            ) : null}

            {/* Right Slide-Over Sheet: Ask Storekeeper */}
            {sheetOpen ? (
                <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <div
                        className="flex-1"
                        onClick={() => setSheetOpen(false)}
                    />
                    <aside className="relative flex h-full w-full max-w-xl flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                        <div className="flex items-start justify-between gap-3 border-b border-hairline px-6 py-4">
                            <div>
                                <h2 className="text-[16px] font-semibold text-foreground">
                                    {t("askSheetTitle")}
                                </h2>
                                <p className="text-[12px] text-slate-gray">
                                    {t("askSheetSubtitle")}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSheetOpen(false)}
                                className="rounded-full p-2 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmitRequest}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="app-scroll flex-1 overflow-y-auto space-y-4 p-6">
                                <div className="flex items-center justify-between">
                                    <span className="text-[12px] font-semibold text-foreground">
                                        {t("itemsToAsk")}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setLines(prev => [
                                                ...prev,
                                                makeRequestLine(),
                                            ])
                                        }
                                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                                    >
                                        <Plus className="size-3.5" />
                                        {t("addLine")}
                                    </button>
                                </div>

                                <div className="space-y-2.5">
                                    {lines.map(line => {
                                        const selected = items.find(
                                            i =>
                                                i.ingredientId ===
                                                line.ingredientId,
                                        );
                                        return (
                                            <div
                                                key={line.id}
                                                className="grid grid-cols-1 gap-2 rounded-xl border border-hairline bg-secondary/20 p-3 sm:grid-cols-12"
                                            >
                                                <div className="sm:col-span-6">
                                                    <InventoryNiceSelect
                                                        value={
                                                            line.ingredientId
                                                        }
                                                        placeholder={t(
                                                            "selectItem",
                                                        )}
                                                        options={items.map(
                                                            i => ({
                                                                value: i.ingredientId,
                                                                label: `${i.name} (${i.unit})`,
                                                            }),
                                                        )}
                                                        onChange={v =>
                                                            handleIngredientSelect(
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
                                                        value={line.quantity}
                                                        onChange={e =>
                                                            updateLine(
                                                                line.id,
                                                                {
                                                                    quantity:
                                                                        e.target
                                                                            .value,
                                                                },
                                                            )
                                                        }
                                                        placeholder={t("qty")}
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
                                                            updateLine(
                                                                line.id,
                                                                { unit: u },
                                                            )
                                                        }
                                                        disabled={!selected}
                                                    />
                                                    {lines.length > 1 ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setLines(prev =>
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
                                        );
                                    })}
                                </div>

                                <div>
                                    <label className="mb-1 block text-[12px] font-semibold text-foreground">
                                        {t("noteOptional")}
                                    </label>
                                    <input
                                        value={requestNote}
                                        onChange={e =>
                                            setRequestNote(e.target.value)
                                        }
                                        placeholder={t("notePlaceholder")}
                                        className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 border-t border-hairline bg-background px-6 py-4">
                                <button
                                    type="button"
                                    onClick={() => setSheetOpen(false)}
                                    className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                                >
                                    {t("cancel")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isRequesting}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-[13px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                                >
                                    {isRequesting ? (
                                        <RestorchSpinner className="size-4" />
                                    ) : (
                                        <Send className="size-4" />
                                    )}
                                    {t("submitAsk")}
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            ) : null}
        </div>
    );
}
