"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
    useCreateInventoryTransferMutation,
    useDispatchTransferMutation,
    useListInventoryLocationsQuery,
    useListInventoryUnitConversionsQuery,
} from "@/context/services/inventoryApi";
import { toBaseQtyClient } from "@/domains/inventory/application/unitMath";
import { parsePositiveQty } from "@/domains/inventory/ui/board/InventoryFormControls";
import { formatQty } from "@/lib/money";
import { toast } from "@/lib/toast";
import {
    useDriverLookup,
    useStockLookup,
} from "../../board/useInventoryLookup";

export type SendLine = {
    ingredientId: string;
    name: string;
    unit: string;
    typedUnit: string;
    quantity: string;
    onHandQty: number;
};

export function useSendTransfer() {
    const t = useTranslations("inventory");
    const { data: locationsRes } = useListInventoryLocationsQuery();
    const locations = locationsRes?.data ?? [];
    const main = locations.find(l => l.type === "MAIN_WAREHOUSE");
    const branchStores = locations.filter(l => l.type === "BRANCH_STORE");

    const { data: mainStock, controls } = useStockLookup(main?.id);
    const driverLookup = useDriverLookup();
    const { data: conversionsRes } = useListInventoryUnitConversionsQuery();
    const conversionRows = useMemo(
        () =>
            (conversionsRes?.data ?? [])
                .filter(c => c.status === "ACTIVE")
                .map(c => ({
                    fromUnit: c.fromUnit,
                    toUnit: c.toUnit,
                    factor: c.factor,
                })),
        [conversionsRes?.data],
    );
    const activeDrivers = driverLookup.rows;

    const [createTransfer, sendingSingle] =
        useCreateInventoryTransferMutation();
    const [dispatchTransfer, dispatching] = useDispatchTransferMutation();

    const [driverModalOpen, setDriverModalOpen] = useState(false);
    const [selectedDriverId, setSelectedDriverId] = useState("");

    // Direct Send State
    const [toLocationId, setToLocationId] = useState("");
    const [directNote, setDirectNote] = useState("");
    const [directLines, setDirectLines] = useState<SendLine[]>([]);
    const [triedDirectSubmit, setTriedDirectSubmit] = useState(false);

    const stockRows = useMemo(
        () =>
            (mainStock?.data ?? []).filter(
                row => (Number(row.onHandQty) || 0) > 0,
            ),
        [mainStock?.data],
    );

    const directLineErrors = useMemo(() => {
        const map = new Map<string, string>();
        for (const line of directLines) {
            const qty = parsePositiveQty(line.quantity);
            if (line.quantity !== "" && qty == null) {
                map.set(line.ingredientId, t("errQtyInvalid"));
                continue;
            }
            if (qty != null) {
                const baseQty = toBaseQtyClient(
                    qty,
                    line.typedUnit,
                    line.unit,
                    conversionRows,
                );
                if (baseQty == null) {
                    map.set(line.ingredientId, t("errUnitMismatch"));
                    continue;
                }
                if (baseQty > line.onHandQty) {
                    map.set(
                        line.ingredientId,
                        t("errNotEnoughAtMain", {
                            name: line.name,
                            have: formatQty(line.onHandQty),
                            need: formatQty(baseQty),
                            unit: line.unit,
                        }),
                    );
                }
            }
        }
        return map;
    }, [directLines, conversionRows, t]);

    const validDirectLines = useMemo(
        () =>
            directLines
                .map(l => ({
                    ingredientId: l.ingredientId,
                    quantity: parsePositiveQty(l.quantity),
                    typedUnit: l.typedUnit,
                    unit: l.unit,
                    onHandQty: l.onHandQty,
                }))
                .filter(
                    (
                        l,
                    ): l is {
                        ingredientId: string;
                        quantity: number;
                        typedUnit: string;
                        unit: string;
                        onHandQty: number;
                    } => {
                        if (l.quantity == null || l.quantity <= 0) return false;
                        const baseQty = toBaseQtyClient(
                            l.quantity,
                            l.typedUnit,
                            l.unit,
                            conversionRows,
                        );
                        return baseQty != null && baseQty <= l.onHandQty;
                    },
                ),
        [directLines, conversionRows],
    );

    const canSendDirect =
        Boolean(toLocationId) &&
        Boolean(selectedDriverId) &&
        directLines.length > 0 &&
        validDirectLines.length === directLines.length &&
        directLineErrors.size === 0;

    function toggleDirectLine(ingredientId: string) {
        setDirectLines(prev => {
            const exists = prev.some(l => l.ingredientId === ingredientId);
            if (exists) {
                return prev.filter(l => l.ingredientId !== ingredientId);
            }
            const row = stockRows.find(r => r.ingredientId === ingredientId);
            if (!row) return prev;
            return [
                ...prev,
                {
                    ingredientId: row.ingredientId,
                    name: row.name,
                    unit: row.unit,
                    typedUnit: row.unit,
                    quantity: "",
                    onHandQty: Number(row.onHandQty) || 0,
                },
            ];
        });
    }

    async function onSendDirect(e: FormEvent) {
        e.preventDefault();
        setTriedDirectSubmit(true);
        if (!toLocationId) {
            toast.error(t("errPickDestination"));
            return;
        }
        if (!selectedDriverId) {
            toast.error("Pick a driver to assign this transfer");
            return;
        }
        if (directLines.length === 0) {
            toast.error(t("errTransferIncomplete"));
            return;
        }
        if (!canSendDirect) {
            toast.error(t("errFixLineQuantities"));
            return;
        }

        try {
            const res = await createTransfer({
                toLocationId,
                note: directNote.trim() || undefined,
                lines: validDirectLines.map(l => ({
                    ingredientId: l.ingredientId,
                    quantity: l.quantity,
                    ...(l.typedUnit !== l.unit ? { unit: l.typedUnit } : {}),
                })),
            }).unwrap();

            // If a driver was assigned, immediately dispatch
            if (selectedDriverId && res.data?.id) {
                await dispatchTransfer({
                    id: res.data.id,
                    body: { driverId: selectedDriverId },
                }).unwrap();
                toast.success(
                    "Transfer sent — driver assigned, awaiting their acceptance.",
                );
            } else {
                toast.success(t("toastTransferSent"));
            }

            setDirectLines([]);
            setDirectNote("");
            setToLocationId("");
            setSelectedDriverId("");
            setTriedDirectSubmit(false);
        } catch (err) {
            toast.fromUnknown(err, t("errTransferSend"));
        }
    }

    return {
        t,
        main,
        branchStores,
        controls,
        driverLookup,
        conversionRows,
        activeDrivers,
        driverModalOpen,
        setDriverModalOpen,
        selectedDriverId,
        setSelectedDriverId,
        toLocationId,
        setToLocationId,
        directNote,
        setDirectNote,
        directLines,
        setDirectLines,
        triedDirectSubmit,
        stockRows,
        directLineErrors,
        canSendDirect,
        toggleDirectLine,
        onSendDirect,
        isSubmitting: sendingSingle.isLoading || dispatching.isLoading,
    };
}
