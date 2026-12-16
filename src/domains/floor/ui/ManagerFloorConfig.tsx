"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Image from "next/image";
import {
    ChevronDown,
    ChevronRight,
    LayoutGrid,
    MapPin,
    Pencil,
    Plus,
    Save,
    Table2,
    Trash2,
    Utensils,
    X,
} from "lucide-react";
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
import { ManagerDiningTableCard } from "@/domains/floor/ui/ManagerDiningTableCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, usePathname } from "@/i18n/navigation";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast";
import {
    diningTableBulkCreateSchema,
    diningTableCreateSchema,
    diningTableEditSchema,
    placeSchema,
    type DiningTableBulkCreateValues,
    type DiningTableCreateValues,
    type DiningTableEditValues,
    type PlaceFormValues,
} from "@/lib/validators/floor";
import { cn } from "@/lib/utils";

export default function ManagerFloorConfig() {
    const t = useTranslations("managerTables");
    const tDetail = useTranslations("managerTableDetail");
    const tCommon = useTranslations("common");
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

    const placeForm = useForm<PlaceFormValues>({
        resolver: zodResolver(placeSchema),
        defaultValues: { name: "", isVip: false },
    });

    const tableForm = useForm<DiningTableCreateValues>({
        resolver: zodResolver(diningTableCreateSchema),
        defaultValues: {
            displayName: "",
            displayNumber: "",
            locationId: "",
            assignedWaiterMembershipId: "",
            isVip: false,
        },
    });

    const bulkForm = useForm<DiningTableBulkCreateValues>({
        resolver: zodResolver(diningTableBulkCreateSchema),
        defaultValues: {
            locationId: "",
            startNumber: 1,
            count: 10,
            prefix: "",
            isVip: false,
        },
    });

    const editForm = useForm<DiningTableEditValues>({
        resolver: zodResolver(diningTableEditSchema),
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
        const label = values.displayName?.trim() || `Table ${number}`;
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

    if (isLoading) {
        return (
            <div className="rounded-[16px] border border-hairline bg-card px-4 py-10 text-center text-[13px] text-slate-gray">
                {t("loadingLayout")}
            </div>
        );
    }
    if (isError) {
        return (
            <p className="rounded-[16px] border border-destructive-border bg-destructive-soft p-4 text-[13px] text-destructive">
                {t("loadLayoutError")}
            </p>
        );
    }

    const saving =
        creatingPlace ||
        creatingTable ||
        bulkCreating ||
        updatingTable ||
        deletingTable ||
        bulkDeleting ||
        deletingPlace;

    return (
        <div className="space-y-5">
            <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("places")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold">
                        {totals.places}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("tables")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold text-brand">
                        {totals.tables}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("unassigned")}
                    </p>
                    <p
                        className={cn(
                            "mt-1 text-[22px] font-semibold",
                            totals.unassigned > 0
                                ? "text-amber-600"
                                : "text-emerald-600",
                        )}
                    >
                        {totals.unassigned}
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <Form {...placeForm}>
                    <form
                        onSubmit={placeForm.handleSubmit(
                            values => void onCreatePlace(values),
                        )}
                        className="space-y-3 rounded-[16px] border border-hairline bg-card p-4"
                    >
                        <div className="flex items-center gap-2">
                            <MapPin className="size-4 text-brand" />
                            <div>
                                <h3 className="text-[15px] font-semibold">
                                    {t("createPlace")}
                                </h3>
                                <p className="text-[12px] text-slate-gray">
                                    {t("createPlaceDesc")}
                                </p>
                            </div>
                        </div>
                        <FormField
                            control={placeForm.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormControl>
                                        <Input
                                            placeholder={t("placePlaceholder")}
                                            className="h-10"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={placeForm.control}
                            name="isVip"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center gap-2 space-y-0">
                                    <FormControl>
                                        <Checkbox
                                            checked={field.value}
                                            onCheckedChange={checked =>
                                                field.onChange(checked === true)
                                            }
                                        />
                                    </FormControl>
                                    <FormLabel className="text-[13px] font-normal">
                                        {t("markPlaceVip")}
                                    </FormLabel>
                                </FormItem>
                            )}
                        />
                        <Button
                            type="submit"
                            disabled={saving}
                            className="w-full sm:w-auto"
                        >
                            <Plus className="size-4" />
                            {t("addPlace")}
                        </Button>
                    </form>
                </Form>

                <div className="space-y-3 rounded-[16px] border border-hairline bg-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Utensils className="size-4 text-brand" />
                            <div>
                                <h3 className="text-[15px] font-semibold">
                                    {t("createTable")}
                                </h3>
                                <p className="text-[12px] text-slate-gray">
                                    {createMode === "one"
                                        ? t("createTableDesc")
                                        : t("createManyDesc")}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center rounded-full border border-hairline bg-surface-ivory p-0.5">
                            <button
                                type="button"
                                onClick={() => setCreateMode("one")}
                                className={cn(
                                    "rounded-full px-3 py-1 text-[12px] font-medium transition-all",
                                    createMode === "one"
                                        ? "bg-foreground text-background shadow-xs font-semibold"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {t("createModeOne")}
                            </button>
                            <button
                                type="button"
                                onClick={() => setCreateMode("many")}
                                className={cn(
                                    "rounded-full px-3 py-1 text-[12px] font-medium transition-all",
                                    createMode === "many"
                                        ? "bg-foreground text-background shadow-xs font-semibold"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {t("createModeMany")}
                            </button>
                        </div>
                    </div>

                    {createMode === "one" ? (
                        <Form {...tableForm}>
                            <form
                                onSubmit={tableForm.handleSubmit(
                                    values => void onCreateTable(values),
                                )}
                                className="space-y-3"
                            >
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <FormField
                                        control={tableForm.control}
                                        name="displayNumber"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        placeholder={t(
                                                            "tableNumberPlaceholder",
                                                        )}
                                                        className="h-10"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={tableForm.control}
                                        name="displayName"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        placeholder={t(
                                                            "tableLabelPlaceholder",
                                                        )}
                                                        className="h-10"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <p className="text-[11px] text-slate-gray">
                                    {t("tableIdentityHint")}
                                </p>
                                <FormField
                                    control={tableForm.control}
                                    name="locationId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <select
                                                    value={field.value}
                                                    onChange={e =>
                                                        field.onChange(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px]"
                                                >
                                                    {locations.length === 0 ? (
                                                        <option value="">
                                                            {t(
                                                                "createPlaceFirst",
                                                            )}
                                                        </option>
                                                    ) : null}
                                                    {locations.map(location => (
                                                        <option
                                                            key={location.id}
                                                            value={location.id}
                                                        >
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <p className="text-[11px] text-slate-gray">
                                    {t("waiterAssignHint")}
                                </p>
                                <FormField
                                    control={tableForm.control}
                                    name="isVip"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center gap-2 space-y-0">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value}
                                                    onCheckedChange={checked =>
                                                        field.onChange(
                                                            checked === true,
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <FormLabel className="text-[13px] font-normal">
                                                {t("markTableVip")}
                                            </FormLabel>
                                        </FormItem>
                                    )}
                                />
                                <Button
                                    type="submit"
                                    disabled={saving || locations.length === 0}
                                    className="w-full sm:w-auto"
                                >
                                    <Plus className="size-4" />
                                    {t("addTable")}
                                </Button>
                            </form>
                        </Form>
                    ) : (
                        <Form {...bulkForm}>
                            <form
                                onSubmit={bulkForm.handleSubmit(
                                    values => void onBulkCreateTables(values),
                                )}
                                className="space-y-3"
                            >
                                <FormField
                                    control={bulkForm.control}
                                    name="locationId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-[12px]">
                                                {t("place")}
                                            </FormLabel>
                                            <FormControl>
                                                <select
                                                    value={field.value}
                                                    onChange={e =>
                                                        field.onChange(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px]"
                                                >
                                                    {locations.length === 0 ? (
                                                        <option value="">
                                                            {t(
                                                                "createPlaceFirst",
                                                            )}
                                                        </option>
                                                    ) : null}
                                                    {locations.map(location => (
                                                        <option
                                                            key={location.id}
                                                            value={location.id}
                                                        >
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
                                    <FormField
                                        control={bulkForm.control}
                                        name="startNumber"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[12px]">
                                                    {t("bulkStart")}
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        max={9999}
                                                        className="h-10"
                                                        value={field.value}
                                                        onBlur={field.onBlur}
                                                        name={field.name}
                                                        ref={field.ref}
                                                        onChange={e =>
                                                            field.onChange(
                                                                e.target
                                                                    .value ===
                                                                    ""
                                                                    ? NaN
                                                                    : Number(
                                                                          e
                                                                              .target
                                                                              .value,
                                                                      ),
                                                            )
                                                        }
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={bulkForm.control}
                                        name="count"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[12px]">
                                                    {t("bulkCount")}
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        max={200}
                                                        className="h-10"
                                                        value={field.value}
                                                        onBlur={field.onBlur}
                                                        name={field.name}
                                                        ref={field.ref}
                                                        onChange={e =>
                                                            field.onChange(
                                                                e.target
                                                                    .value ===
                                                                    ""
                                                                    ? NaN
                                                                    : Number(
                                                                          e
                                                                              .target
                                                                              .value,
                                                                      ),
                                                            )
                                                        }
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={bulkForm.control}
                                        name="prefix"
                                        render={({ field }) => (
                                            <FormItem className="col-span-2 sm:col-span-1">
                                                <FormLabel className="text-[12px]">
                                                    {t("bulkPrefix")}
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder={t(
                                                            "bulkPrefixPlaceholder",
                                                        )}
                                                        className="h-10"
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <p className="text-[11px] text-slate-gray">
                                    {t("bulkPrefixHint")}
                                </p>
                                {bulkPreview ? (
                                    <p className="rounded-[10px] border border-hairline bg-secondary/40 px-3 py-2 text-[12px] font-medium text-foreground">
                                        {t("bulkPreview", {
                                            range: bulkPreview,
                                        })}
                                    </p>
                                ) : null}
                                <FormField
                                    control={bulkForm.control}
                                    name="isVip"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center gap-2 space-y-0">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value}
                                                    onCheckedChange={checked =>
                                                        field.onChange(
                                                            checked === true,
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <FormLabel className="text-[13px] font-normal">
                                                {t("markBulkVip")}
                                            </FormLabel>
                                        </FormItem>
                                    )}
                                />
                                <Button
                                    type="submit"
                                    disabled={saving || locations.length === 0}
                                    className="w-full sm:w-auto"
                                >
                                    <Plus className="size-4" />
                                    {t("addManyTables")}
                                </Button>
                            </form>
                        </Form>
                    )}
                </div>
            </div>

            {locations.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-hairline bg-card px-4 py-12 text-center">
                    <MapPin className="mx-auto size-8 text-slate-gray" />
                    <p className="mt-3 text-[15px] font-semibold">
                        {t("noPlacesYet")}
                    </p>
                    <p className="mt-1 text-[13px] text-slate-gray">
                        {t("noPlacesDesc")}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                        <div>
                            <h3 className="text-[14px] font-semibold text-foreground">
                                {totals.places} {t("placesCount") || "places"} •{" "}
                                {totals.tables} {t("tablesCount") || "tables"}
                            </h3>
                            <p className="text-[12px] text-slate-gray">
                                {totals.unassigned > 0
                                    ? `${totals.unassigned} tables unassigned`
                                    : "All tables assigned"}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {selectedTableIds.size > 0 ? (
                                <div className="flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5">
                                    <span className="pl-1 text-[12px] font-semibold text-rose-700 dark:text-rose-300">
                                        {t("selectedCount", {
                                            count: selectedTableIds.size,
                                        })}
                                    </span>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="destructive"
                                        className="h-7 rounded-full px-2.5 text-[11px]"
                                        onClick={() => setBulkDeleteOpen(true)}
                                    >
                                        <Trash2 className="size-3.5" />
                                        {t("deleteSelected")}
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedTableIds(new Set())
                                        }
                                        className="rounded-full p-1 text-rose-600 hover:bg-rose-500/15"
                                        aria-label={t("clearSelection")}
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                </div>
                            ) : null}
                            <div className="flex items-center rounded-full border border-hairline bg-surface-ivory p-0.5 shadow-2xs">
                                <button
                                    type="button"
                                    onClick={() => handleSetViewMode("cards")}
                                    className={cn(
                                        "flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-all select-none",
                                        viewMode === "cards"
                                            ? "bg-foreground text-background shadow-xs font-semibold"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                    title="Cards Grid View"
                                >
                                    <LayoutGrid className="size-3.5" />
                                    <span className="hidden sm:inline">
                                        Cards
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSetViewMode("table")}
                                    className={cn(
                                        "flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-all select-none",
                                        viewMode === "table"
                                            ? "bg-foreground text-background shadow-xs font-semibold"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                    title="Data Table View"
                                >
                                    <Table2 className="size-3.5" />
                                    <span className="hidden sm:inline">
                                        Table
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {locations.length > 1 ? (
                        <div className="flex flex-wrap items-center gap-2 px-1">
                            <button
                                type="button"
                                onClick={expandAllPlaces}
                                className="text-[11px] font-semibold text-slate-gray hover:text-foreground"
                            >
                                {t("expandAllPlaces")}
                            </button>
                            <span className="text-slate-gray/50">·</span>
                            <button
                                type="button"
                                onClick={collapseAllPlaces}
                                className="text-[11px] font-semibold text-slate-gray hover:text-foreground"
                            >
                                {t("collapseAllPlaces")}
                            </button>
                        </div>
                    ) : null}

                    {locations.map(location => {
                        const isCollapsed = collapsedPlaceIds.has(location.id);
                        return (
                            <section
                                key={location.id}
                                className="overflow-hidden rounded-xl border border-hairline bg-card"
                            >
                                <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-3 py-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            togglePlaceCollapsed(location.id)
                                        }
                                        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-secondary/40"
                                        aria-expanded={!isCollapsed}
                                    >
                                        <ChevronDown
                                            className={cn(
                                                "size-4 shrink-0 text-slate-gray transition-transform",
                                                isCollapsed && "-rotate-90",
                                            )}
                                        />
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                                            <MapPin className="size-3.5" />
                                        </span>
                                        <span className="min-w-0 truncate text-[13px] font-semibold">
                                            {location.name}
                                        </span>
                                        <Badge
                                            variant="secondary"
                                            className="px-1.5 py-0 text-[10px]"
                                        >
                                            {location.tables.length === 1
                                                ? t("tableOne", {
                                                      count: location.tables
                                                          .length,
                                                  })
                                                : t("tableMany", {
                                                      count: location.tables
                                                          .length,
                                                  })}
                                        </Badge>
                                        {location.isVip ? (
                                            <Badge
                                                variant="default"
                                                className="px-1.5 py-0 text-[10px]"
                                            >
                                                {t("vipBadge")}
                                            </Badge>
                                        ) : null}
                                        <span className="hidden text-[11px] text-slate-gray sm:inline">
                                            {isCollapsed
                                                ? t("placeCollapsed")
                                                : t("placeExpanded")}
                                        </span>
                                    </button>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {location.tables.length > 0 &&
                                        !isCollapsed ? (
                                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-gray">
                                                <Checkbox
                                                    checked={location.tables.every(
                                                        tb =>
                                                            selectedTableIds.has(
                                                                tb.id,
                                                            ),
                                                    )}
                                                    onCheckedChange={checked =>
                                                        togglePlaceSelection(
                                                            location.tables.map(
                                                                tb => tb.id,
                                                            ),
                                                            checked === true,
                                                        )
                                                    }
                                                />
                                                <span>
                                                    {t("selectAllInPlace")}
                                                </span>
                                            </label>
                                        ) : null}
                                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-gray">
                                            <Checkbox
                                                checked={location.isVip}
                                                disabled={saving}
                                                onCheckedChange={checked =>
                                                    void onTogglePlaceVip(
                                                        location.id,
                                                        checked === true,
                                                    )
                                                }
                                            />
                                            {t("markPlaceVip")}
                                        </label>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={
                                                confirmPlaceId === location.id
                                                    ? "destructive"
                                                    : "ghost"
                                            }
                                            disabled={saving}
                                            className="h-7 px-2 text-[11px]"
                                            onClick={() =>
                                                void onDeletePlace(
                                                    location.id,
                                                    location.name,
                                                )
                                            }
                                            onBlur={() => {
                                                if (
                                                    confirmPlaceId ===
                                                    location.id
                                                ) {
                                                    setTimeout(
                                                        () =>
                                                            setConfirmPlaceId(
                                                                null,
                                                            ),
                                                        200,
                                                    );
                                                }
                                            }}
                                        >
                                            <Trash2 className="size-3.5" />
                                            {confirmPlaceId === location.id
                                                ? t("confirmDeletePlace")
                                                : t("deletePlace")}
                                        </Button>
                                    </div>
                                </div>

                                {isCollapsed ? null : location.tables.length ===
                                  0 ? (
                                    <p className="px-3 py-5 text-center text-[12px] text-slate-gray">
                                        {t("noTablesInPlace")}
                                    </p>
                                ) : viewMode === "cards" ? (
                                    <div className="grid gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                                        {location.tables.map((table, index) => (
                                            <ManagerDiningTableCard
                                                key={table.id}
                                                table={table}
                                                index={index}
                                                detailHref={`${basePath}/tables/${table.id}`}
                                                saving={saving}
                                                confirmTableId={confirmTableId}
                                                selected={selectedTableIds.has(
                                                    table.id,
                                                )}
                                                onToggleSelect={
                                                    toggleTableSelected
                                                }
                                                onOpenEdit={openEdit}
                                                onDeleteTable={onDeleteTable}
                                                onResetConfirm={() =>
                                                    setConfirmTableId(null)
                                                }
                                                labels={{
                                                    assigned: t("assigned"),
                                                    open: t("open"),
                                                    vipBadge: t("vipBadge"),
                                                    noWaiterAssigned:
                                                        t("noWaiterAssigned"),
                                                    viewDetail:
                                                        tDetail("viewDetail"),
                                                    edit: tCommon("edit"),
                                                    delete: tCommon("delete"),
                                                    confirm: tCommon("confirm"),
                                                }}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse text-left text-[13px]">
                                            <thead>
                                                <tr className="border-b border-hairline/60 bg-muted/20 text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                                    <th className="w-10 px-3 py-3">
                                                        <span className="sr-only">
                                                            Select
                                                        </span>
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        {tCommon("table")}
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        Status
                                                    </th>
                                                    <th className="px-4 py-3 text-right">
                                                        Actions
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-hairline/50">
                                                {location.tables.map(table => {
                                                    const assigned = Boolean(
                                                        table.assignedWaiterName,
                                                    );
                                                    const isConfirmingDelete =
                                                        confirmTableId ===
                                                        table.id;
                                                    const tableNum =
                                                        table.displayNumber
                                                            ? `#${table.displayNumber}`
                                                            : table.displayName;

                                                    return (
                                                        <tr
                                                            key={table.id}
                                                            className={cn(
                                                                "group transition-colors hover:bg-secondary/40",
                                                                selectedTableIds.has(
                                                                    table.id,
                                                                ) &&
                                                                    "bg-brand/5",
                                                            )}
                                                        >
                                                            <td className="px-3 py-3">
                                                                <Checkbox
                                                                    checked={selectedTableIds.has(
                                                                        table.id,
                                                                    )}
                                                                    onCheckedChange={checked =>
                                                                        toggleTableSelected(
                                                                            table,
                                                                            checked ===
                                                                                true,
                                                                        )
                                                                    }
                                                                    aria-label={
                                                                        tableNum
                                                                    }
                                                                />
                                                            </td>
                                                            {/* Table column with thumbnail preview */}
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-hairline bg-neutral-900 shadow-2xs">
                                                                        <Image
                                                                            src="/images/dining_table_round.jpg"
                                                                            alt={
                                                                                table.displayName
                                                                            }
                                                                            fill
                                                                            sizes="40px"
                                                                            className="object-cover object-center"
                                                                        />
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-1.5">
                                                                            <span className="font-bold text-foreground">
                                                                                {
                                                                                    tableNum
                                                                                }
                                                                            </span>
                                                                            {table.effectiveVip ? (
                                                                                <Badge
                                                                                    variant="outline"
                                                                                    className="border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1 py-0 text-[9px] font-semibold"
                                                                                >
                                                                                    VIP
                                                                                </Badge>
                                                                            ) : null}
                                                                        </div>
                                                                        {table.displayNumber ? (
                                                                            <p className="truncate text-[11px] text-slate-gray">
                                                                                {
                                                                                    table.displayName
                                                                                }
                                                                            </p>
                                                                        ) : null}
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            {/* Status column */}
                                                            <td className="px-4 py-3">
                                                                <Badge
                                                                    variant={
                                                                        assigned
                                                                            ? "success"
                                                                            : "warning"
                                                                    }
                                                                    className="gap-1.5 px-2.5 py-0.5 text-[11px] font-medium"
                                                                >
                                                                    <span
                                                                        className={cn(
                                                                            "size-1.5 rounded-full",
                                                                            assigned
                                                                                ? "bg-emerald-500 animate-pulse"
                                                                                : "bg-amber-500",
                                                                        )}
                                                                    />
                                                                    {assigned
                                                                        ? t(
                                                                              "assigned",
                                                                          )
                                                                        : t(
                                                                              "open",
                                                                          )}
                                                                </Badge>
                                                            </td>

                                                            {/* Actions column */}
                                                            <td className="px-4 py-3 text-right">
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-8 gap-1 px-2.5 text-[12px] font-medium"
                                                                        asChild
                                                                    >
                                                                        <Link
                                                                            href={`${basePath}/tables/${table.id}`}
                                                                        >
                                                                            {tDetail(
                                                                                "viewDetail",
                                                                            )}
                                                                            <ChevronRight className="size-3.5" />
                                                                        </Link>
                                                                    </Button>
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="outline"
                                                                        onClick={() =>
                                                                            openEdit(
                                                                                table,
                                                                            )
                                                                        }
                                                                        className="h-8 gap-1 px-2.5 text-[12px] font-medium"
                                                                    >
                                                                        <Pencil className="size-3.5" />
                                                                        {tCommon(
                                                                            "edit",
                                                                        )}
                                                                    </Button>
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant={
                                                                            isConfirmingDelete
                                                                                ? "destructive"
                                                                                : "outline"
                                                                        }
                                                                        disabled={
                                                                            saving
                                                                        }
                                                                        onClick={() =>
                                                                            void onDeleteTable(
                                                                                table,
                                                                            )
                                                                        }
                                                                        onBlur={() => {
                                                                            if (
                                                                                isConfirmingDelete
                                                                            ) {
                                                                                setTimeout(
                                                                                    () =>
                                                                                        setConfirmTableId(
                                                                                            null,
                                                                                        ),
                                                                                    200,
                                                                                );
                                                                            }
                                                                        }}
                                                                        className="h-8 px-2.5"
                                                                        title={tCommon(
                                                                            "delete",
                                                                        )}
                                                                    >
                                                                        <Trash2 className="size-3.5" />
                                                                        {isConfirmingDelete
                                                                            ? tCommon(
                                                                                  "confirm",
                                                                              )
                                                                            : null}
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            )}

            {bulkDeleteOpen ? (
                <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center">
                    <button
                        type="button"
                        aria-label={tCommon("cancel")}
                        className="absolute inset-0 cursor-default"
                        onClick={() => setBulkDeleteOpen(false)}
                    />
                    <div className="relative w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-2xl">
                        <h3 className="text-[16px] font-semibold text-foreground">
                            {t("bulkDeleteTitle")}
                        </h3>
                        <p className="mt-1 text-[13px] text-slate-gray">
                            {t("bulkDeleteDesc", {
                                count: selectedTables.length,
                            })}
                        </p>
                        <div className="mt-3 max-h-40 overflow-y-auto rounded-xl border border-hairline bg-secondary/30 px-3 py-2">
                            <p className="text-[12px] font-medium text-foreground">
                                {selectedTables
                                    .map(
                                        tb =>
                                            `#${tb.displayNumber || tb.displayName}`,
                                    )
                                    .join(", ")}
                            </p>
                        </div>
                        <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
                            {t("bulkDeleteWarn")}
                        </p>
                        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setBulkDeleteOpen(false)}
                                disabled={bulkDeleting}
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={bulkDeleting}
                                onClick={() => void onConfirmBulkDelete()}
                            >
                                <Trash2 className="size-4" />
                                {bulkDeleting
                                    ? t("bulkDeleting")
                                    : t("confirmBulkDelete", {
                                          count: selectedTables.length,
                                      })}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}

            {editingTable ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
                    <div
                        className="flex-1"
                        onClick={() => setEditingTable(null)}
                        aria-hidden
                    />
                    <Form {...editForm}>
                        <form
                            onSubmit={editForm.handleSubmit(
                                values => void onSaveEdit(values),
                            )}
                            className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-xl"
                        >
                            <div className="border-b border-hairline px-5 py-4">
                                <h2 className="text-[17px] font-semibold">
                                    {t("editTable")}
                                </h2>
                                <p className="text-[12px] text-slate-gray">
                                    {t("editTableDesc")}
                                </p>
                            </div>
                            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                                <FormField
                                    control={editForm.control}
                                    name="displayNumber"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                {t("tableNumber")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    className="h-10"
                                                    placeholder={t(
                                                        "tableNumberPlaceholder",
                                                    )}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={editForm.control}
                                    name="displayName"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                {t("tableLabel")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    className="h-10"
                                                    placeholder={t(
                                                        "tableLabelPlaceholder",
                                                    )}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <p className="text-[11px] text-slate-gray">
                                    {t("tableIdentityHint")}
                                </p>
                                <FormField
                                    control={editForm.control}
                                    name="locationId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("place")}</FormLabel>
                                            <FormControl>
                                                <select
                                                    value={field.value}
                                                    onChange={e =>
                                                        field.onChange(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px]"
                                                >
                                                    {locations.map(location => (
                                                        <option
                                                            key={location.id}
                                                            value={location.id}
                                                        >
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={editForm.control}
                                    name="isVip"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center gap-2 space-y-0 rounded-[10px] border border-hairline px-3 py-2.5">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value}
                                                    onCheckedChange={checked =>
                                                        field.onChange(
                                                            checked === true,
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <div className="space-y-0.5">
                                                <FormLabel className="text-[13px] font-medium">
                                                    {t("markTableVip")}
                                                </FormLabel>
                                                <p className="text-[11px] text-slate-gray">
                                                    {t("tableVipHint")}
                                                </p>
                                            </div>
                                        </FormItem>
                                    )}
                                />
                                <p className="text-[11px] text-slate-gray">
                                    Waiter table assignments are managed by
                                    shift in{" "}
                                    <span className="font-semibold text-foreground">
                                        HR → Directory
                                    </span>
                                    .
                                </p>
                            </div>
                            <div className="flex flex-col gap-2 border-t border-hairline px-5 py-4">
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="flex-1"
                                        onClick={() => setEditingTable(null)}
                                    >
                                        {tCommon("cancel")}
                                    </Button>
                                    <Button
                                        type="submit"
                                        className="flex-1"
                                        disabled={saving}
                                    >
                                        <Save className="size-4" />
                                        {tCommon("save")}
                                    </Button>
                                </div>
                                <Button
                                    type="button"
                                    variant={
                                        confirmTableId === editingTable.id
                                            ? "destructive"
                                            : "outline"
                                    }
                                    disabled={saving}
                                    onClick={() =>
                                        void onDeleteTable(editingTable)
                                    }
                                >
                                    <Trash2 className="size-4" />
                                    {confirmTableId === editingTable.id
                                        ? t("confirmDeleteTable")
                                        : t("deleteTable")}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </div>
            ) : null}
        </div>
    );
}
