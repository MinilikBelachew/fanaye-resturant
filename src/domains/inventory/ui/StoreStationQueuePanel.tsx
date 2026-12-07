"use client";

import { useMemo, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Plus,
    RefreshCw,
    Send,
    Trash2,
    Warehouse,
    X,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useGetStoreStationQueueQuery,
    useListInventoryIngredientsQuery,
    useListInventoryUnitConversionsQuery,
    useRejectStationRequestMutation,
    useSendStationRequestMutation,
    useSendToStationStoreMutation,
} from "@/context/services/inventoryApi";
import { InventoryNiceSelect } from "@/domains/inventory/ui/InventoryFormControls";
import { UnitPicker } from "@/domains/inventory/ui/UnitPicker";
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

function makeDirectLine(): DirectLine {
    return {
        id: `${Date.now()}-${Math.random()}`,
        ingredientId: "",
        quantity: "",
        unit: "",
    };
}

export function StoreStationQueuePanel({
    locationId,
}: {
    locationId?: string;
}) {
    const t = useTranslations("stationInventory");
    const [directOpen, setDirectOpen] = useState(false);
    const [targetLocationId, setTargetLocationId] = useState("");
    const [directLines, setDirectLines] = useState<DirectLine[]>([
        makeDirectLine(),
    ]);
    const [directNote, setDirectNote] = useState("");
    const [rejectingReqId, setRejectingReqId] = useState<string | null>(null);
    const [rejectReqReason, setRejectReqReason] = useState("");

    const { data, isLoading, isFetching, refetch } =
        useGetStoreStationQueueQuery(locationId ? { locationId } : undefined, {
            pollingInterval: 15000,
        });
    const queue = data?.data;
    const backStoreId = queue?.backStore?.id || locationId;

    const { data: ingRes } = useListInventoryIngredientsQuery({
        page: 1,
        limit: 100,
        ...(backStoreId ? { locationId: backStoreId } : {}),
    });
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
    const ingredients = useMemo(() => ingRes?.data ?? [], [ingRes?.data]);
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
            toast.success(t("toastReqRejected"), t("toastReqRejectedDesc"));
        } catch (err) {
            toast.fromUnknown(err, t("errRejectReq"));
        }
    }

    function handleDirectIngChange(lineId: string, ingId: string) {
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
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Warehouse className="size-4 text-primary" />
                        <h3 className="text-[14px] font-semibold text-foreground">
                            {t("storeQueueTitle")}
                        </h3>
                        {pendingRequests.length > 0 ? (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                {pendingRequests.length}
                            </span>
                        ) : null}
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {t("storeQueueSubtitle")}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-background px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                        />
                        {t("refresh")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setDirectOpen(v => !v)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[12px] font-semibold text-white hover:bg-primary/90"
                    >
                        <Send className="size-3.5" />
                        {t("sendDirectBtn")}
                    </button>
                </div>
            </div>

            {directOpen ? (
                <div className="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <div
                        className="flex-1"
                        onClick={() => setDirectOpen(false)}
                    />
                    <aside className="relative flex h-full w-full max-w-xl flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                        <div className="flex items-start justify-between gap-3 border-b border-hairline px-6 py-4">
                            <div>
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
                                className="rounded-full p-2 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSendDirect}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="app-scroll flex-1 space-y-4 overflow-y-auto p-6">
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
                                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                                    >
                                        <Plus className="size-3.5" />
                                        {t("addLine")}
                                    </button>
                                </div>

                                <div className="space-y-2.5">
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

                            <div className="flex justify-end gap-2 border-t border-hairline bg-background px-6 py-4">
                                <button
                                    type="button"
                                    onClick={() => setDirectOpen(false)}
                                    className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                                >
                                    {t("cancel")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={
                                        isSendingDirect ||
                                        hasDirectStockShortage
                                    }
                                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-[13px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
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

            {/* Pending Requests from Stations */}
            <div className="space-y-3">
                <h4 className="flex items-center gap-2 text-[13px] font-bold text-foreground">
                    <Clock className="size-4 text-amber-600" />
                    {t("stationAsksTitle")}
                </h4>

                {pendingRequests.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-[13px] text-slate-gray">
                        {t("noStationAsks")}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {pendingRequests.map(req => {
                            const hasShortage = req.lines.some(l => {
                                const have =
                                    backStoreBalances[l.ingredientId] ?? 0;
                                return have + 1e-6 < l.quantityRequested;
                            });
                            return (
                                <div
                                    key={req.id}
                                    className={cn(
                                        "space-y-3 rounded-2xl border bg-card p-4",
                                        hasShortage
                                            ? "border-rose-500/35"
                                            : "border-hairline",
                                    )}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                                {req.fromLocation.name}
                                            </span>
                                            <span className="text-[12px] text-slate-gray">
                                                {formatDate(req.createdAt)}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={
                                                    isSendingReq ||
                                                    isRejectingReq
                                                }
                                                onClick={() => {
                                                    setRejectingReqId(req.id);
                                                    setRejectReqReason("");
                                                }}
                                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                                            >
                                                <XCircle className="size-3.5" />
                                                {t("rejectBtn")}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={
                                                    isSendingReq ||
                                                    isRejectingReq ||
                                                    hasShortage
                                                }
                                                onClick={() =>
                                                    handleSendRequest(req.id)
                                                }
                                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-[12px] font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {isSendingReq ? (
                                                    <RestorchSpinner className="size-3.5" />
                                                ) : (
                                                    <Send className="size-3.5" />
                                                )}
                                                {t("sendFromBackStore")}
                                            </button>
                                        </div>
                                    </div>
                                    {rejectingReqId === req.id ? (
                                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-2.5">
                                            <input
                                                value={rejectReqReason}
                                                onChange={e =>
                                                    setRejectReqReason(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={t(
                                                    "rejectReqReasonPlaceholder",
                                                )}
                                                className="h-9 min-w-[200px] flex-1 rounded-lg border border-hairline bg-background px-3 text-[12px]"
                                            />
                                            <button
                                                type="button"
                                                disabled={isRejectingReq}
                                                onClick={() =>
                                                    handleRejectRequest(req.id)
                                                }
                                                className="inline-flex h-9 items-center gap-1 rounded-lg bg-rose-600 px-3 text-[12px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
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
                                                className="inline-flex h-9 items-center rounded-lg border border-hairline px-3 text-[12px] font-medium text-slate-gray"
                                            >
                                                {t("cancel")}
                                            </button>
                                        </div>
                                    ) : null}
                                    <div className="divide-y divide-hairline rounded-xl border border-hairline bg-background/60">
                                        {req.lines.map(l => {
                                            const baseUnit =
                                                l.ingredient?.unit ??
                                                l.unit ??
                                                "";
                                            const have =
                                                backStoreBalances[
                                                    l.ingredientId
                                                ] ?? 0;
                                            const lineShort =
                                                have + 1e-6 <
                                                l.quantityRequested;
                                            return (
                                                <div
                                                    key={l.id}
                                                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[13px]"
                                                >
                                                    <div>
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
                                                    <span className="font-semibold tabular-nums">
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
                                        <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-rose-600 dark:text-rose-400">
                                            <AlertTriangle className="size-3.5 shrink-0" />
                                            {t("insufficientBackStoreBanner")}
                                        </p>
                                    ) : null}
                                    {req.note ? (
                                        <p className="text-[12px] text-slate-gray">
                                            {t("notePrefix", {
                                                note: req.note,
                                            })}
                                        </p>
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Rejected Station Requests Log */}
            {rejectedRequests.length > 0 ? (
                <div className="space-y-2.5">
                    <h4 className="text-[13px] font-bold text-foreground">
                        {t("rejectedRequestsTitle")}
                    </h4>
                    <div className="space-y-2">
                        {rejectedRequests.map(req => (
                            <div
                                key={req.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/25 bg-card px-4 py-3 text-[12px]"
                            >
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                            <XCircle className="size-3" />
                                            {t("rejectedBadge")}
                                        </span>
                                        <span className="font-semibold text-foreground">
                                            {req.fromLocation.name}
                                        </span>
                                    </div>
                                    <p className="text-slate-gray">
                                        {req.lines
                                            .map(
                                                l =>
                                                    `${l.ingredient?.name} (${formatStockWithConversion(l.quantityRequested, l.ingredient?.unit || l.unit || "", conversions)})`,
                                            )
                                            .join(", ")}
                                        {req.decisionNote
                                            ? ` — ${req.decisionNote}`
                                            : ""}
                                    </p>
                                </div>
                                <span className="text-slate-gray">
                                    {formatDate(req.decidedAt || req.createdAt)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            {/* Sent / Accepted / Rejected Transfers Log */}
            {sentTransfers.length > 0 ? (
                <div className="space-y-2.5">
                    <h4 className="text-[13px] font-bold text-foreground">
                        {t("recentStationIssuesTitle")}
                    </h4>
                    <div className="space-y-2">
                        {sentTransfers.map(tr => (
                            <div
                                key={tr.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-card px-4 py-3 text-[12px]"
                            >
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={cn(
                                                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                                tr.status === "RECEIVED"
                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                    : tr.status === "REJECTED"
                                                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                            )}
                                        >
                                            {tr.status === "RECEIVED" ? (
                                                <CheckCircle2 className="size-3" />
                                            ) : tr.status === "REJECTED" ? (
                                                <XCircle className="size-3" />
                                            ) : (
                                                <Clock className="size-3" />
                                            )}
                                            {tr.status === "RECEIVED"
                                                ? t("acceptedBadge")
                                                : tr.status === "REJECTED"
                                                  ? t("rejectedBadge")
                                                  : t("waitingAcceptBadge")}
                                        </span>
                                        <span className="font-semibold text-foreground">
                                            → {tr.toLocation.name}
                                        </span>
                                    </div>
                                    <p className="text-slate-gray">
                                        {tr.lines
                                            .map(
                                                l =>
                                                    `${l.ingredient?.name} (${formatStockWithConversion(l.quantitySent, l.ingredient?.unit || l.unitSent || "", conversions)})`,
                                            )
                                            .join(", ")}
                                        {tr.status === "REJECTED" &&
                                        tr.rejectionReason
                                            ? ` — ${tr.rejectionReason}`
                                            : ""}
                                    </p>
                                </div>
                                <span className="text-slate-gray">
                                    {formatDate(tr.receivedAt || tr.sentAt)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
