import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
    useAdminFloorLayoutQuery,
    useBulkCreateDiningTablesMutation,
    useBulkDeleteDiningTablesMutation,
    useCreateDiningTableMutation,
    useCreateTableLocationMutation,
    useDeleteDiningTableMutation,
    useDeleteTableLocationMutation,
    useUpdateDiningTableMutation,
    useUpdateTableLocationMutation,
} from "@/context/services/floorApi";
import type { AdminDiningTable } from "@/domains/floor/domain/floorLayoutApi";
import { usePathname } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import {
    buildDiningTableBulkCreateSchema,
    buildDiningTableCreateSchema,
    buildDiningTableEditSchema,
    buildPlaceSchema,
    type DiningTableBulkCreateValues,
    type DiningTableCreateValues,
    type DiningTableEditValues,
    type PlaceFormValues,
} from "@/lib/validators/floor";

export function useFloorConfig() {
    const t = useTranslations("managerTables");
    const tDetail = useTranslations("managerTableDetail");
    const tCommon = useTranslations("common");
    const tValidation = useTranslations("validation");
    const pathname = usePathname();
    const basePath = pathname.startsWith("/owner/") ? "/owner" : "/manager";
    const [selectedShiftId, _setSelectedShiftId] = useState<string>("");
    const { data, isLoading, isError } = useAdminFloorLayoutQuery(
        selectedShiftId ? { shiftId: selectedShiftId } : undefined,
    );
    const [createPlace, { isLoading: creatingPlace }] =
        useCreateTableLocationMutation();
    const [updatePlace] = useUpdateTableLocationMutation();
    const [createTable, { isLoading: creatingTable }] =
        useCreateDiningTableMutation();
    const [bulkCreateTables, { isLoading: bulkCreating }] =
        useBulkCreateDiningTablesMutation();
    const [bulkDeleteTables, { isLoading: bulkDeleting }] =
        useBulkDeleteDiningTablesMutation();
    const [updateTable, { isLoading: updatingTable }] =
        useUpdateDiningTableMutation();
    const [deleteTable, { isLoading: deletingTable }] =
        useDeleteDiningTableMutation();
    const [deletePlace, { isLoading: deletingPlace }] =
        useDeleteTableLocationMutation();

    const locations = useMemo(() => data?.data ?? [], [data?.data]);
    const _waiters = data?.waiters ?? [];
    const _shifts = data?.shifts ?? [];
    const _activeShiftId = data?.activeShiftId;

    const [editingTable, setEditingTable] = useState<AdminDiningTable | null>(
        null,
    );
    const [confirmPlaceId, setConfirmPlaceId] = useState<string | null>(null);
    const [confirmTableId, setConfirmTableId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
    const [createMode, setCreateMode] = useState<"one" | "many">("one");
    const [selectedTableIds, setSelectedTableIds] = useState<Set<string>>(
        () => new Set(),
    );
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [collapsedPlaceIds, setCollapsedPlaceIds] = useState<Set<string>>(
        () => new Set(),
    );
    const [placeCollapseReady, setPlaceCollapseReady] = useState(false);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(
                "fanaye_manager_floor_config_view",
            );
            if (saved === "cards" || saved === "table") {
                setViewMode(saved);
            }
            const collapsed = localStorage.getItem(
                "fanaye_manager_floor_collapsed_places",
            );
            if (collapsed) {
                const ids = JSON.parse(collapsed);
                if (Array.isArray(ids)) {
                    setCollapsedPlaceIds(new Set(ids.filter(Boolean)));
                }
            }
        } catch {
            // ignore
        } finally {
            setPlaceCollapseReady(true);
        }
    }, []);

    // First visit: collapse every place except the first so large floors stay scannable
    useEffect(() => {
        if (!placeCollapseReady || locations.length === 0) return;
        try {
            const key = "fanaye_manager_floor_collapsed_places";
            if (localStorage.getItem(key) != null) return;
            if (locations.length <= 1) return;
            const initial = new Set(locations.slice(1).map(l => l.id));
            setCollapsedPlaceIds(initial);
            localStorage.setItem(key, JSON.stringify([...initial]));
        } catch {
            // ignore
        }
    }, [placeCollapseReady, locations]);

    const handleSetViewMode = (mode: "cards" | "table") => {
        setViewMode(mode);
        try {
            localStorage.setItem("fanaye_manager_floor_config_view", mode);
        } catch {
            // ignore
        }
    };

    const togglePlaceCollapsed = (placeId: string) => {
        setCollapsedPlaceIds(prev => {
            const next = new Set(prev);
            if (next.has(placeId)) next.delete(placeId);
            else next.add(placeId);
            try {
                localStorage.setItem(
                    "fanaye_manager_floor_collapsed_places",
                    JSON.stringify([...next]),
                );
            } catch {
                // ignore
            }
            return next;
        });
    };

    const expandAllPlaces = () => {
        setCollapsedPlaceIds(new Set());
        try {
            localStorage.setItem("fanaye_manager_floor_collapsed_places", "[]");
        } catch {
            // ignore
        }
    };

    const collapseAllPlaces = () => {
        const all = new Set(locations.map(l => l.id));
        setCollapsedPlaceIds(all);
        try {
            localStorage.setItem(
                "fanaye_manager_floor_collapsed_places",
                JSON.stringify([...all]),
            );
        } catch {
            // ignore
        }
    };

    const totals = useMemo(() => {
        const tables = locations.reduce(
            (sum, loc) => sum + loc.tables.length,
            0,
        );
        const unassigned = locations.reduce(
            (sum, loc) =>
                sum +
                loc.tables.filter(t => !t.assignedWaiterMembershipId).length,
            0,
        );
        return {
            places: locations.length,
            tables,
            unassigned,
        };
    }, [locations]);

    const placeResolver = useMemo(
        () => zodResolver(buildPlaceSchema(tValidation)),
        [tValidation],
    );
    const createTableResolver = useMemo(
        () => zodResolver(buildDiningTableCreateSchema(tValidation)),
        [tValidation],
    );
    const bulkTableResolver = useMemo(
        () => zodResolver(buildDiningTableBulkCreateSchema(tValidation)),
        [tValidation],
    );
    const editTableResolver = useMemo(
        () => zodResolver(buildDiningTableEditSchema(tValidation)),
        [tValidation],
    );

    const placeForm = useForm<PlaceFormValues>({
        resolver: placeResolver,
        defaultValues: { name: "", isVip: false },
    });

    const tableForm = useForm<DiningTableCreateValues>({
        resolver: createTableResolver,
        defaultValues: {
            displayName: "",
            displayNumber: "",
            locationId: "",
            assignedWaiterMembershipId: "",
            isVip: false,
        },
    });

    const bulkForm = useForm<DiningTableBulkCreateValues>({
        resolver: bulkTableResolver,
        defaultValues: {
            locationId: "",
            startNumber: 1,
            count: 10,
            prefix: "",
            isVip: false,
        },
    });

    const editForm = useForm<DiningTableEditValues>({
        resolver: editTableResolver,
        defaultValues: {
            displayNumber: "",
            displayName: "",
            locationId: "",
            assignedWaiterMembershipId: "",
            isVip: false,
        },
    });

    useEffect(() => {
        if (!tableForm.getValues("locationId") && locations[0]?.id) {
            tableForm.setValue("locationId", locations[0].id);
        }
        if (!bulkForm.getValues("locationId") && locations[0]?.id) {
            bulkForm.setValue("locationId", locations[0].id);
        }
    }, [locations, tableForm, bulkForm]);

    const allTables = useMemo(
        () => locations.flatMap(loc => loc.tables),
        [locations],
    );

    const selectedTables = useMemo(
        () => allTables.filter(t => selectedTableIds.has(t.id)),
        [allTables, selectedTableIds],
    );

    const bulkStartWatch = bulkForm.watch("startNumber");
    const bulkCountWatch = bulkForm.watch("count");
    const bulkPrefixWatch = bulkForm.watch("prefix");
    const bulkPreview = useMemo(() => {
        const start = Number(bulkStartWatch) || 1;
        const count = Math.min(Math.max(Number(bulkCountWatch) || 0, 0), 200);
        const prefix = (bulkPrefixWatch ?? "").trim();
        if (count < 1) return "";
        const first = `${prefix}${start}`;
        const last = `${prefix}${start + count - 1}`;
        return count === 1 ? first : `${first} … ${last}`;
    }, [bulkStartWatch, bulkCountWatch, bulkPrefixWatch]);

    async function onCreatePlace(values: PlaceFormValues) {
        try {
            await createPlace({
                name: values.name,
                isVip: values.isVip ?? false,
            }).unwrap();
            placeForm.reset({ name: "", isVip: false });
            toast.success(t("toastPlaceCreated"), values.name);
        } catch (err) {
            toast.fromUnknown(err, t("toastPlaceCreateError"));
        }
    }

    async function onTogglePlaceVip(locationId: string, isVip: boolean) {
        try {
            await updatePlace({ id: locationId, body: { isVip } }).unwrap();
            toast.success(isVip ? t("toastPlaceVipOn") : t("toastPlaceVipOff"));
        } catch (err) {
            toast.fromUnknown(err, t("toastPlaceVipError"));
        }
    }

    async function onCreateTable(values: DiningTableCreateValues) {
        const number = values.displayNumber.trim();
        const label =
            values.displayName?.trim() || t("defaultTableLabel", { number });
        try {
            await createTable({
                locationId: values.locationId,
                displayName: label,
                displayNumber: number,
                isVip: values.isVip ?? false,
            }).unwrap();
            tableForm.reset({
                displayName: "",
                displayNumber: "",
                locationId: values.locationId,
                assignedWaiterMembershipId: "",
                isVip: false,
            });
            toast.success(t("toastTableCreated"), `#${number} · ${label}`);
        } catch (err) {
            toast.fromUnknown(err, t("toastTableCreateError"));
        }
    }

    async function onBulkCreateTables(values: DiningTableBulkCreateValues) {
        try {
            const res = await bulkCreateTables({
                locationId: values.locationId,
                startNumber: values.startNumber,
                count: values.count,
                prefix: values.prefix?.trim() || undefined,
                isVip: values.isVip ?? false,
            }).unwrap();
            toast.success(t("toastBulkCreated"), res.message);
            bulkForm.reset({
                locationId: values.locationId,
                startNumber: values.startNumber + values.count,
                count: values.count,
                prefix: values.prefix ?? "",
                isVip: false,
            });
        } catch (err) {
            toast.fromUnknown(err, t("toastBulkCreateError"));
        }
    }

    function toggleTableSelected(table: AdminDiningTable, selected: boolean) {
        setSelectedTableIds(prev => {
            const next = new Set(prev);
            if (selected) next.add(table.id);
            else next.delete(table.id);
            return next;
        });
    }

    function togglePlaceSelection(tableIds: string[], selectAll: boolean) {
        setSelectedTableIds(prev => {
            const next = new Set(prev);
            for (const id of tableIds) {
                if (selectAll) next.add(id);
                else next.delete(id);
            }
            return next;
        });
    }

    async function onConfirmBulkDelete() {
        if (selectedTables.length === 0) return;
        try {
            const res = await bulkDeleteTables({
                tableIds: selectedTables.map(t => t.id),
            }).unwrap();
            toast.success(t("toastBulkDeleted"), res.message);
            setSelectedTableIds(new Set());
            setBulkDeleteOpen(false);
        } catch (err) {
            toast.fromUnknown(err, t("toastBulkDeleteError"));
        }
    }

    function openEdit(table: AdminDiningTable) {
        setEditingTable(table);
        setConfirmTableId(null);
        editForm.reset({
            displayNumber: table.displayNumber ?? "",
            displayName: table.displayName,
            locationId: table.locationId,
            assignedWaiterMembershipId: "",
            isVip: table.isVip,
        });
    }

    async function onSaveEdit(values: DiningTableEditValues) {
        if (!editingTable) return;
        try {
            await updateTable({
                id: editingTable.id,
                body: {
                    displayNumber: values.displayNumber.trim(),
                    displayName: values.displayName.trim(),
                    locationId: values.locationId,
                    isVip: values.isVip ?? false,
                },
            }).unwrap();
            setEditingTable(null);
            toast.success(
                t("toastTableUpdated"),
                `#${values.displayNumber.trim()} · ${values.displayName.trim()}`,
            );
        } catch (err) {
            toast.fromUnknown(err, t("toastTableUpdateError"));
        }
    }

    async function onDeleteTable(table: AdminDiningTable) {
        if (confirmTableId !== table.id) {
            setConfirmTableId(table.id);
            return;
        }
        try {
            const res = await deleteTable(table.id).unwrap();
            toast.success(
                t("toastTableDeleted"),
                res.message || table.displayName,
            );
            setConfirmTableId(null);
            if (editingTable?.id === table.id) setEditingTable(null);
        } catch (err) {
            toast.fromUnknown(err, t("toastTableDeleteError"));
            setConfirmTableId(null);
        }
    }

    async function onDeletePlace(locationId: string, name: string) {
        if (confirmPlaceId !== locationId) {
            setConfirmPlaceId(locationId);
            return;
        }
        try {
            const res = await deletePlace(locationId).unwrap();
            toast.success(t("toastPlaceDeleted"), res.message || name);
            setConfirmPlaceId(null);
        } catch (err) {
            toast.fromUnknown(err, t("toastPlaceDeleteError"));
            setConfirmPlaceId(null);
        }
    }

    const saving =
        creatingPlace ||
        creatingTable ||
        bulkCreating ||
        updatingTable ||
        deletingTable ||
        bulkDeleting ||
        deletingPlace;

    return {
        t,
        tDetail,
        tCommon,
        basePath,
        isLoading,
        isError,
        bulkDeleting,
        locations,
        editingTable,
        setEditingTable,
        confirmPlaceId,
        setConfirmPlaceId,
        confirmTableId,
        setConfirmTableId,
        viewMode,
        createMode,
        setCreateMode,
        selectedTableIds,
        setSelectedTableIds,
        bulkDeleteOpen,
        setBulkDeleteOpen,
        collapsedPlaceIds,
        handleSetViewMode,
        togglePlaceCollapsed,
        expandAllPlaces,
        collapseAllPlaces,
        totals,
        placeForm,
        tableForm,
        bulkForm,
        editForm,
        selectedTables,
        bulkPreview,
        onCreatePlace,
        onTogglePlaceVip,
        onCreateTable,
        onBulkCreateTables,
        toggleTableSelected,
        togglePlaceSelection,
        onConfirmBulkDelete,
        openEdit,
        onSaveEdit,
        onDeleteTable,
        onDeletePlace,
        saving,
    };
}
export type FloorConfigState = ReturnType<typeof useFloorConfig>;
