"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
    useGetStoreStationQueueQuery,
    useListInventoryUnitConversionsQuery,
    useRejectStationRequestMutation,
    useSendStationRequestMutation,
    useSendToStationStoreMutation,
    type InventorySupplyRequest,
} from "@/context/services/inventoryApi";
import { convertToBasePreview } from "@/domains/inventory/application/unitFormat";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { usePathname, useRouter } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import { useIngredientLookup } from "../../board/useInventoryLookup";
import {
    makeDirectLine,
    readStationView,
    type DirectLine,
    type StationView,
} from "./stationQueueTypes";

export function useStoreStationQueue({
    locationId,
    readOnly = false,
}: {
    locationId?: string;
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

    const stationStores = useMemo(
        () => queue?.stationStores ?? [],
        [queue?.stationStores],
    );
    const pendingRequests = useMemo(
        () => queue?.pendingRequests ?? [],
        [queue?.pendingRequests],
    );
    const rejectedRequests = useMemo(
        () => queue?.rejectedRequests ?? [],
        [queue?.rejectedRequests],
    );
    const sentTransfers = useMemo(
        () => queue?.sentTransfers ?? [],
        [queue?.sentTransfers],
    );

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

    const handleSendRequest = useCallback(
        async (requestId: string) => {
            try {
                await sendRequest({ id: requestId }).unwrap();
                toast.success(
                    t("toastSentToStation"),
                    t("toastSentToStationDesc"),
                );
                setExpandedReqId(null);
                setRejectingReqId(null);
            } catch (err) {
                toast.fromUnknown(err, t("errSendStation"));
            }
        },
        [sendRequest, t],
    );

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

    async function handleSendDirect(e: FormEvent) {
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

    const requestHasShortage = useCallback(
        (req: InventorySupplyRequest) =>
            req.lines.some(l => {
                const have = backStoreBalances[l.ingredientId] ?? 0;
                return have + 1e-6 < l.quantityRequested;
            }),
        [backStoreBalances],
    );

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

    const expandedReq =
        pendingRequests.find(r => r.id === expandedReqId) ?? null;

    function openRequestDetails(reqId: string) {
        setExpandedReqId(reqId);
        setRejectingReqId(null);
        setRejectReqReason("");
    }

    function closeRequestDetails() {
        setExpandedReqId(null);
        setRejectingReqId(null);
        setRejectReqReason("");
    }

    return {
        t,
        isLoading,
        queue,
        directOpen,
        setDirectOpen,
        targetLocationId,
        setTargetLocationId,
        directLines,
        setDirectLines,
        directNote,
        setDirectNote,
        rejectingReqId,
        setRejectingReqId,
        rejectReqReason,
        setRejectReqReason,
        expandedReq,
        openRequestDetails,
        closeRequestDetails,
        view,
        syncView,
        viewTabs,
        stationStores,
        pendingRequests,
        rejectedRequests,
        sentTransfers,
        ingredients,
        controls,
        conversions,
        backStoreBalances,
        directRequestedByIng,
        hasDirectStockShortage,
        isSendingReq,
        isRejectingReq,
        isSendingDirect,
        handleSendRequest,
        handleRejectRequest,
        handleDirectIngChange,
        handleSendDirect,
        requestHasShortage,
    };
}
