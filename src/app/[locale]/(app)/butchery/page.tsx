"use client";

import { useMemo, useRef, useState } from "react";
import {
    Beef,
    CheckCircle2,
    Clock,
    Flame,
    HandCoins,
    Plus,
    Scale,
    Search,
    ShoppingBag,
    Split,
    Trash2,
    XCircle,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    type ButcheryMenuItem,
    useApproveTakeawayMeatSaleMutation,
    useCreateButcheryKitchenOrderMutation,
    useCreateTakeawayMeatSaleMutation,
    useGetButcherySettingsQuery,
    useListButcheryKitchenOrdersQuery,
    useListButcheryMenuItemsQuery,
    useListTakeawayMeatSalesQuery,
    useRejectTakeawayMeatSaleMutation,
} from "@/context/services/butcheryApi";
import {
    filePublicUrl,
    IMAGE_KEY_TO_URL,
    imageForDish,
} from "@/domains/catalog/application/menuImages";
import { useAppSelector } from "@/context/hooks";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { ButcheryCashHandoverPanel } from "@/domains/butchery/ui/ButcheryCashHandoverPanel";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const QUICK_WEIGHTS = [
    { label: "¼ kg", value: "0.25" },
    { label: "½ kg", value: "0.5" },
    { label: "1 kg", value: "1" },
    { label: "1.5 kg", value: "1.5" },
    { label: "2 kg", value: "2" },
];

function resolveItemImage(item: ButcheryMenuItem): string | undefined {
    return (
        filePublicUrl(item.imagePath) ||
        (item.imageKey ? IMAGE_KEY_TO_URL[item.imageKey] : undefined) ||
        imageForDish(item.name)
    );
}

export default function ButcheryPage() {
    const staff = useAppSelector(selectCurrentStaff);
    const panelRef = useRef<HTMLFormElement | null>(null);

    const { data: settings, isLoading: loadingSettings } =
        useGetButcherySettingsQuery();
    const enabled = settings?.butcheryEnabled ?? false;

    const [activeTab, setActiveTab] = useState<"takeaway" | "kitchen" | "cash">(
        "takeaway",
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [selectedMenuItemId, setSelectedMenuItemId] = useState("");
    const [weightKg, setWeightKg] = useState("1");
    const [splitRows, setSplitRows] = useState<
        Array<{ id: string; prepStyle: string; weightKg: string }>
    >([{ id: "row-1", prepStyle: "Tibs", weightKg: "1" }]);
    const [paymentMethod, setPaymentMethod] = useState<"CASH" | "TRANSFER">(
        "CASH",
    );
    const [transferChannel, setTransferChannel] = useState("CBE");
    const [transferReference, setTransferReference] = useState("");
    const [note, setNote] = useState("");

    const prepStyles = useMemo(
        () =>
            settings?.prepStyles && settings.prepStyles.length > 0
                ? settings.prepStyles
                : ["Tibs", "Gashlight", "Derek Tibs", "Kurt", "Kitfo"],
        [settings?.prepStyles],
    );

    const { data: menuRes } = useListButcheryMenuItemsQuery(undefined, {
        skip: !enabled,
    });
    const menuItems = useMemo(() => menuRes?.data ?? [], [menuRes?.data]);

    const { data: takeawayRes, isLoading: loadingTakeaway } =
        useListTakeawayMeatSalesQuery(undefined, {
            skip: !enabled,
            pollingInterval: 10000,
        });
    const takeawaySales = useMemo(
        () => takeawayRes?.data ?? [],
        [takeawayRes?.data],
    );

    const { data: kitchenRes, isLoading: loadingKitchen } =
        useListButcheryKitchenOrdersQuery(undefined, {
            skip: !enabled,
            pollingInterval: 10000,
        });
    const kitchenOrders = useMemo(
        () => kitchenRes?.data ?? [],
        [kitchenRes?.data],
    );

    const [createTakeaway, { isLoading: creatingTakeaway }] =
        useCreateTakeawayMeatSaleMutation();
    const [approveSale, { isLoading: approving }] =
        useApproveTakeawayMeatSaleMutation();
    const [rejectSale, { isLoading: rejecting }] =
        useRejectTakeawayMeatSaleMutation();
    const [createKitchenOrder, { isLoading: creatingKitchen }] =
        useCreateButcheryKitchenOrderMutation();

    const categories = useMemo(() => {
        const set = new Set<string>();
        for (const item of menuItems) {
            if (item.categoryName) set.add(item.categoryName);
        }
        return Array.from(set).sort();
    }, [menuItems]);

    const filteredMenuItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return menuItems.filter(item => {
            if (
                selectedCategory !== "ALL" &&
                item.categoryName !== selectedCategory
            ) {
                return false;
            }
            if (q && !item.name.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [menuItems, selectedCategory, searchQuery]);

    const selectedItem = useMemo(
        () => menuItems.find(i => i.id === selectedMenuItemId) ?? null,
        [menuItems, selectedMenuItemId],
    );

    const parsedWeight = Number(weightKg) || 0;
    const lineTotal = selectedItem
        ? Math.round(selectedItem.price * parsedWeight * 100) / 100
        : 0;

    const splitSumKg = useMemo(
        () =>
            Math.round(
                splitRows.reduce(
                    (sum, r) => sum + (Number(r.weightKg) || 0),
                    0,
                ) * 1000,
            ) / 1000,
        [splitRows],
    );

    const remainingKg = useMemo(() => {
        const rem = parsedWeight - splitSumKg;
        return Math.round(rem * 1000) / 1000;
    }, [parsedWeight, splitSumKg]);

    const splitExceedsTotal = splitSumKg > parsedWeight + 0.001;

    function handleSelectMenuItem(id: string) {
        setSelectedMenuItemId(id);
        if (typeof window !== "undefined" && window.innerWidth < 1024) {
            setTimeout(() => {
                panelRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                });
            }, 60);
        }
    }

    function handleTotalWeightChange(nextVal: string) {
        setWeightKg(nextVal);
        if (splitRows.length === 1) {
            setSplitRows(prev => [{ ...prev[0], weightKg: nextVal }]);
        }
    }

    function handleAddSplitRow() {
        const defaultStyle =
            prepStyles.find(s => !splitRows.some(r => r.prepStyle === s)) ??
            prepStyles[0] ??
            "Tibs";
        const suggestWeight = remainingKg > 0 ? String(remainingKg) : "0.5";
        setSplitRows(prev => [
            ...prev,
            {
                id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                prepStyle: defaultStyle,
                weightKg: suggestWeight,
            },
        ]);
    }

    async function handleCreateTakeaway(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedMenuItemId) {
            toast.error("Select a meat item from the menu.");
            return;
        }
        if (parsedWeight <= 0) {
            toast.error("Enter a valid weight in kg.");
            return;
        }
        try {
            const res = await createTakeaway({
                menuItemId: selectedMenuItemId,
                weightKg: parsedWeight,
                paymentMethod,
                transferChannel:
                    paymentMethod === "TRANSFER" ? transferChannel : undefined,
                transferReference:
                    paymentMethod === "TRANSFER"
                        ? transferReference
                        : undefined,
                note: note.trim() || undefined,
            }).unwrap();
            toast.success(
                `Takeaway ${res.data.saleNumber} recorded`,
                "Waiting for 2nd butcher / manager approval.",
            );
            setWeightKg("1");
            setTransferReference("");
            setNote("");
        } catch (err) {
            toast.fromUnknown(err, "Failed to record takeaway meat sale.");
        }
    }

    async function handleCreateKitchenOrder(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedMenuItemId) {
            toast.error("Select a meat item from the menu.");
            return;
        }
        if (parsedWeight <= 0) {
            toast.error("Enter the total weight in kg.");
            return;
        }
        if (splitExceedsTotal) {
            toast.error(
                `Split sum (${splitSumKg} kg) cannot exceed total weight (${parsedWeight} kg).`,
            );
            return;
        }

        const validRows = splitRows
            .map(r => ({
                prepStyle: r.prepStyle,
                weightKg: Number(r.weightKg) || 0,
            }))
            .filter(r => r.weightKg > 0);

        if (validRows.length === 0) {
            toast.error("Enter a weight for at least one preparation style.");
            return;
        }

        try {
            const res = await createKitchenOrder({
                items: validRows.map(r => ({
                    menuItemId: selectedMenuItemId,
                    weightKg: r.weightKg,
                    prepStyle: r.prepStyle || undefined,
                    note: note.trim() || undefined,
                })),
            }).unwrap();
            toast.success(
                `Sent to ${res.data.stationName}`,
                `${res.data.itemName} — ready for waiter to claim to a table.`,
            );
            setWeightKg("1");
            setSplitRows([
                {
                    id: `row-${Date.now()}`,
                    prepStyle: prepStyles[0] || "Tibs",
                    weightKg: "1",
                },
            ]);
            setNote("");
        } catch (err) {
            toast.fromUnknown(err, "Failed to send meat to kitchen.");
        }
    }

    async function handleApprove(id: string) {
        try {
            await approveSale(id).unwrap();
            toast.success("Takeaway meat sale approved.");
        } catch (err) {
            toast.fromUnknown(err, "Could not approve sale.");
        }
    }

    async function handleReject(id: string) {
        try {
            await rejectSale({
                id,
                reason: "Rejected by 2nd butcher",
            }).unwrap();
            toast.success("Takeaway meat sale rejected.");
        } catch (err) {
            toast.fromUnknown(err, "Could not reject sale.");
        }
    }

    return (
        <DashboardFrame>
            <PageHeader
                title="Butchery & Meat Counter"
                description="Select meat from the menu, weigh in kg, and choose Takeaway (2-person approval) or Inside / Kitchen."
            />

            {loadingSettings ? (
                <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
                    <RestorchSpinner className="mr-2 size-4" />
                    Loading butchery workspace...
                </div>
            ) : !enabled ? (
                <div className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center">
                    <Beef className="mx-auto size-8 text-muted-foreground/60 mb-2" />
                    <h3 className="text-sm font-semibold text-foreground">
                        Butchery Feature is Disabled
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Enable &ldquo;Butchery &amp; Meat Counter&rdquo; in
                        Owner Settings &rarr; Floor &amp; Kitchen to use this
                        workspace.
                    </p>
                </div>
            ) : (
                <div className="mt-4 space-y-4 pb-8">
                    {/* Top Mode Switcher + Search Bar */}
                    <div className="sticky top-0 z-20 rounded-2xl border border-hairline bg-card/95 backdrop-blur p-2.5 sm:p-3 shadow-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-muted/60 p-1 gap-1 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => setActiveTab("takeaway")}
                                className={cn(
                                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                    activeTab === "takeaway"
                                        ? "bg-foreground text-background shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <ShoppingBag className="size-3.5 shrink-0" />
                                <span className="truncate">Takeaway</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("kitchen")}
                                className={cn(
                                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                    activeTab === "kitchen"
                                        ? "bg-foreground text-background shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Flame className="size-3.5 shrink-0" />
                                <span className="truncate">
                                    Inside / Kitchen
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("cash")}
                                className={cn(
                                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                    activeTab === "cash"
                                        ? "bg-foreground text-background shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <HandCoins className="size-3.5 shrink-0" />
                                <span className="truncate">
                                    Cash &amp; Handover
                                </span>
                            </button>
                        </div>

                        {activeTab !== "cash" && (
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={e =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Search meat or menu item..."
                                    className="h-9 pl-8 text-xs"
                                />
                            </div>
                        )}
                    </div>

                    {activeTab === "cash" ? (
                        <ButcheryCashHandoverPanel />
                    ) : (
                        <>
                            {/* Category Filter Pills */}
                            {categories.length > 0 && (
                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory("ALL")
                                        }
                                        className={cn(
                                            "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition",
                                            selectedCategory === "ALL"
                                                ? "border-foreground bg-foreground text-background"
                                                : "border-border bg-card text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        All
                                    </button>
                                    {categories.map(cat => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() =>
                                                setSelectedCategory(cat)
                                            }
                                            className={cn(
                                                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition",
                                                selectedCategory === cat
                                                    ? "border-foreground bg-foreground text-background"
                                                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                                            )}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Responsive Grid: Mobile stacks Menu -> Weigh Panel -> History; Tablet/Desktop puts Menu+History left (7 cols) & Weigh Panel right (5 cols) */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
                                {/* 1. Visual Menu Cards */}
                                <div className="lg:col-span-7 order-1 space-y-4">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                                        {filteredMenuItems.map(item => {
                                            const img = resolveItemImage(item);
                                            const isSelected =
                                                selectedMenuItemId === item.id;
                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() =>
                                                        handleSelectMenuItem(
                                                            item.id,
                                                        )
                                                    }
                                                    className={cn(
                                                        "group text-left rounded-2xl border bg-card overflow-hidden transition-all shadow-subtle hover:shadow-md active:scale-[0.98]",
                                                        isSelected
                                                            ? "border-primary ring-2 ring-primary/30"
                                                            : "border-hairline hover:border-border",
                                                    )}
                                                >
                                                    <div className="relative h-24 sm:h-28 w-full bg-muted/40 overflow-hidden flex items-center justify-center">
                                                        {img ? (
                                                            <img
                                                                src={img}
                                                                alt={item.name}
                                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                            />
                                                        ) : (
                                                            <Beef className="size-8 text-muted-foreground/40" />
                                                        )}
                                                        {item.categoryName ? (
                                                            <span className="absolute top-2 left-2 rounded-full bg-background/90 backdrop-blur px-2 py-0.5 text-[10px] font-medium text-foreground">
                                                                {
                                                                    item.categoryName
                                                                }
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <div className="p-2.5 space-y-0.5">
                                                        <div className="text-xs font-semibold text-foreground line-clamp-1">
                                                            {item.name}
                                                        </div>
                                                        <div className="text-[11px] font-bold text-primary">
                                                            {formatEtb(
                                                                item.price,
                                                            )}{" "}
                                                            / kg
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* 2. Weigh / Split / Order Panel (2nd on mobile, sticky right column on tablet/desktop) */}
                                <form
                                    ref={panelRef}
                                    onSubmit={
                                        activeTab === "takeaway"
                                            ? handleCreateTakeaway
                                            : handleCreateKitchenOrder
                                    }
                                    className="lg:col-span-5 lg:row-span-2 order-2 lg:sticky lg:top-20 rounded-2xl border border-hairline bg-card p-4 sm:p-5 shadow-subtle space-y-4"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <Scale className="size-4 text-rose-500" />
                                            <h2 className="text-sm font-bold text-foreground">
                                                {activeTab === "takeaway"
                                                    ? "Takeaway Meat Sale"
                                                    : "Send Dine-In Meat to Kitchen"}
                                            </h2>
                                        </div>
                                        {selectedItem && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedMenuItemId("")
                                                }
                                                className="text-[11px] text-muted-foreground hover:text-foreground"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>

                                    {selectedItem ? (
                                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3 flex items-center justify-between gap-3">
                                            <div>
                                                <div className="text-xs font-bold text-foreground">
                                                    {selectedItem.name}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground">
                                                    {formatEtb(
                                                        selectedItem.price,
                                                    )}{" "}
                                                    / kg
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                                    This Line
                                                </div>
                                                <div className="text-xs font-bold text-foreground">
                                                    {formatEtb(lineTotal)}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                                            Tap a meat item card to weigh and
                                            select it.
                                        </div>
                                    )}

                                    {/* 1. Total Weight at Top */}
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-medium text-foreground">
                                                {activeTab === "kitchen"
                                                    ? "Total Order Weight (kg)"
                                                    : "Weight (kg)"}
                                            </label>
                                            {activeTab === "kitchen" &&
                                            selectedItem &&
                                            parsedWeight > 0 ? (
                                                <span className="text-[11px] font-semibold text-foreground">
                                                    {formatEtb(lineTotal)}
                                                </span>
                                            ) : null}
                                        </div>
                                        <div className="grid grid-cols-5 gap-1.5">
                                            {QUICK_WEIGHTS.map(w => (
                                                <button
                                                    key={w.value}
                                                    type="button"
                                                    onClick={() =>
                                                        handleTotalWeightChange(
                                                            w.value,
                                                        )
                                                    }
                                                    className={cn(
                                                        "rounded-lg border py-2 text-[11px] font-semibold transition",
                                                        weightKg === w.value
                                                            ? "border-foreground bg-foreground text-background"
                                                            : "border-border bg-background text-foreground hover:bg-muted",
                                                    )}
                                                >
                                                    {w.label}
                                                </button>
                                            ))}
                                        </div>
                                        <Input
                                            type="number"
                                            step="0.05"
                                            min="0.05"
                                            value={weightKg}
                                            onChange={e =>
                                                handleTotalWeightChange(
                                                    e.target.value,
                                                )
                                            }
                                            className="h-9 text-xs"
                                            placeholder="e.g. 1, 2, 3"
                                        />
                                    </div>

                                    {/* 2. Direct Inline Split Rows (Inside / Kitchen) */}
                                    {activeTab === "kitchen" && (
                                        <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                    <Split className="size-3.5 text-rose-500" />
                                                    Split by Style
                                                </span>
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                                                        splitExceedsTotal
                                                            ? "bg-rose-500/15 text-rose-600"
                                                            : remainingKg === 0
                                                              ? "bg-emerald-500/15 text-emerald-600"
                                                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                                    )}
                                                >
                                                    {splitExceedsTotal
                                                        ? `Over by ${Math.abs(remainingKg)} kg`
                                                        : remainingKg === 0
                                                          ? `${splitSumKg} / ${parsedWeight} kg`
                                                          : `${remainingKg} kg left`}
                                                </span>
                                            </div>

                                            <div className="space-y-2">
                                                {splitRows.map(row => (
                                                    <div
                                                        key={row.id}
                                                        className="flex items-center gap-2"
                                                    >
                                                        <select
                                                            value={
                                                                row.prepStyle
                                                            }
                                                            onChange={e =>
                                                                setSplitRows(
                                                                    prev =>
                                                                        prev.map(
                                                                            r =>
                                                                                r.id ===
                                                                                row.id
                                                                                    ? {
                                                                                          ...r,
                                                                                          prepStyle:
                                                                                              e
                                                                                                  .target
                                                                                                  .value,
                                                                                      }
                                                                                    : r,
                                                                        ),
                                                                )
                                                            }
                                                            className="h-9 flex-1 min-w-0 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                                                        >
                                                            {prepStyles.map(
                                                                style => (
                                                                    <option
                                                                        key={
                                                                            style
                                                                        }
                                                                        value={
                                                                            style
                                                                        }
                                                                    >
                                                                        {style}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>

                                                        <div className="relative w-24 shrink-0">
                                                            <Input
                                                                type="number"
                                                                step="0.05"
                                                                min="0.05"
                                                                value={
                                                                    row.weightKg
                                                                }
                                                                onChange={e =>
                                                                    setSplitRows(
                                                                        prev =>
                                                                            prev.map(
                                                                                r =>
                                                                                    r.id ===
                                                                                    row.id
                                                                                        ? {
                                                                                              ...r,
                                                                                              weightKg:
                                                                                                  e
                                                                                                      .target
                                                                                                      .value,
                                                                                          }
                                                                                        : r,
                                                                            ),
                                                                    )
                                                                }
                                                                className="h-9 pr-7 text-xs"
                                                                placeholder="kg"
                                                            />
                                                            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                                                                kg
                                                            </span>
                                                        </div>

                                                        {splitRows.length >
                                                        1 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setSplitRows(
                                                                        prev =>
                                                                            prev.filter(
                                                                                r =>
                                                                                    r.id !==
                                                                                    row.id,
                                                                            ),
                                                                    )
                                                                }
                                                                className="p-1.5 text-muted-foreground hover:text-rose-600 shrink-0"
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                ))}
                                            </div>

                                            {splitExceedsTotal ? (
                                                <p className="text-[11px] font-medium text-rose-600">
                                                    Split sum ({splitSumKg} kg)
                                                    cannot exceed total (
                                                    {parsedWeight} kg).
                                                </p>
                                            ) : null}

                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={remainingKg <= 0}
                                                onClick={handleAddSplitRow}
                                                className="w-full h-8 text-xs font-semibold"
                                            >
                                                <Plus className="mr-1.5 size-3.5" />
                                                Add Style Split
                                            </Button>
                                        </div>
                                    )}

                                    {/* Payment (Takeaway) */}
                                    {activeTab === "takeaway" && (
                                        <>
                                            <div className="space-y-1.5">
                                                <label className="text-xs font-medium text-foreground">
                                                    Payment Method (Collected by
                                                    Butcher)
                                                </label>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {(
                                                        [
                                                            "CASH",
                                                            "TRANSFER",
                                                        ] as const
                                                    ).map(m => (
                                                        <button
                                                            key={m}
                                                            type="button"
                                                            onClick={() =>
                                                                setPaymentMethod(
                                                                    m,
                                                                )
                                                            }
                                                            className={cn(
                                                                "h-9 rounded-lg border text-xs font-semibold transition",
                                                                paymentMethod ===
                                                                    m
                                                                    ? "border-foreground bg-foreground text-background"
                                                                    : "border-border bg-background text-foreground",
                                                            )}
                                                        >
                                                            {m === "CASH"
                                                                ? "Cash"
                                                                : "Bank / Telebirr"}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {paymentMethod === "TRANSFER" && (
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="space-y-1">
                                                        <label className="text-[11px] text-muted-foreground">
                                                            Channel
                                                        </label>
                                                        <select
                                                            value={
                                                                transferChannel
                                                            }
                                                            onChange={e =>
                                                                setTransferChannel(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
                                                        >
                                                            <option value="CBE">
                                                                CBE
                                                            </option>
                                                            <option value="TELEBIRR">
                                                                Telebirr
                                                            </option>
                                                            <option value="BOA">
                                                                Abyssinia (BOA)
                                                            </option>
                                                            <option value="CBE_BIRR">
                                                                CBE Birr
                                                            </option>
                                                        </select>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-[11px] text-muted-foreground">
                                                            Reference
                                                        </label>
                                                        <Input
                                                            value={
                                                                transferReference
                                                            }
                                                            onChange={e =>
                                                                setTransferReference(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="FT..."
                                                            className="h-9 text-xs"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-medium text-foreground">
                                            Note (optional)
                                        </label>
                                        <Input
                                            value={note}
                                            onChange={e =>
                                                setNote(e.target.value)
                                            }
                                            placeholder={
                                                activeTab === "takeaway"
                                                    ? "e.g. Boneless, packed"
                                                    : "e.g. Less spicy / guest note"
                                            }
                                            className="h-9 text-xs"
                                        />
                                    </div>

                                    {/* Step 3: Order Total + Submit */}
                                    <div className="rounded-xl bg-muted/50 border border-border/60 px-3.5 py-2.5 flex items-center justify-between">
                                        <div className="text-xs font-medium text-muted-foreground">
                                            {activeTab === "kitchen"
                                                ? `Order Total (${splitSumKg} kg)`
                                                : "Order Total"}
                                        </div>
                                        <span className="text-base font-bold text-foreground">
                                            {formatEtb(
                                                activeTab === "kitchen" &&
                                                    selectedItem
                                                    ? Math.round(
                                                          selectedItem.price *
                                                              splitSumKg *
                                                              100,
                                                      ) / 100
                                                    : lineTotal,
                                            )}
                                        </span>
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={
                                            creatingTakeaway ||
                                            creatingKitchen ||
                                            !selectedItem ||
                                            (activeTab === "kitchen" &&
                                                (splitExceedsTotal ||
                                                    splitSumKg <= 0))
                                        }
                                        className="w-full h-10 text-xs font-semibold"
                                    >
                                        {creatingTakeaway || creatingKitchen
                                            ? "Submitting..."
                                            : activeTab === "takeaway"
                                              ? "Record Takeaway Sale (2nd Approval)"
                                              : `Send Order to Kitchen (${splitRows.filter(r => Number(r.weightKg) > 0).length} ${splitRows.filter(r => Number(r.weightKg) > 0).length === 1 ? "line" : "lines"})`}
                                    </Button>
                                </form>

                                {/* 3. Live Queue / History (3rd on mobile, below menu on desktop) */}
                                <div className="lg:col-span-7 order-3 rounded-2xl border border-hairline bg-card p-4 shadow-subtle space-y-3">
                                    {activeTab === "takeaway" ? (
                                        <>
                                            <h3 className="text-sm font-bold text-foreground">
                                                Today&apos;s Takeaway Sales
                                                &amp; Approvals
                                            </h3>
                                            {loadingTakeaway ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground">
                                                    Loading sales...
                                                </div>
                                            ) : takeawaySales.length === 0 ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                                                    No takeaway meat sales
                                                    recorded today.
                                                </div>
                                            ) : (
                                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                                    {takeawaySales.map(sale => {
                                                        const isOwnSale =
                                                            sale.createdByMembershipId ===
                                                            staff?.id;
                                                        return (
                                                            <div
                                                                key={sale.id}
                                                                className="rounded-xl border border-border/60 p-3 flex flex-wrap items-center justify-between gap-3"
                                                            >
                                                                <div className="space-y-0.5">
                                                                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                                                                        <span>
                                                                            {
                                                                                sale.saleNumber
                                                                            }
                                                                        </span>
                                                                        <span>
                                                                            ·
                                                                        </span>
                                                                        <span>
                                                                            {
                                                                                sale.weightKg
                                                                            }{" "}
                                                                            kg{" "}
                                                                            {
                                                                                sale.itemName
                                                                            }
                                                                        </span>
                                                                        <span
                                                                            className={cn(
                                                                                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                                                sale.status ===
                                                                                    "APPROVED"
                                                                                    ? "bg-emerald-500/10 text-emerald-600"
                                                                                    : sale.status ===
                                                                                        "REJECTED"
                                                                                      ? "bg-rose-500/10 text-rose-600"
                                                                                      : "bg-amber-500/10 text-amber-600",
                                                                            )}
                                                                        >
                                                                            {
                                                                                sale.status
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-[11px] text-muted-foreground">
                                                                        {formatEtb(
                                                                            sale.totalAmount,
                                                                        )}{" "}
                                                                        ·{" "}
                                                                        {
                                                                            sale.paymentMethod
                                                                        }{" "}
                                                                        {sale.transferReference
                                                                            ? `(${sale.transferChannel || ""} ${sale.transferReference})`
                                                                            : ""}{" "}
                                                                        ·
                                                                        Seller:{" "}
                                                                        {
                                                                            sale.createdByName
                                                                        }
                                                                        {sale.approvedByName
                                                                            ? ` · Approved by: ${sale.approvedByName}`
                                                                            : ""}
                                                                    </div>
                                                                </div>

                                                                {sale.status ===
                                                                    "PENDING_APPROVAL" && (
                                                                    <div className="flex items-center gap-1.5">
                                                                        {isOwnSale ? (
                                                                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                                                                                <Clock className="size-3" />
                                                                                Needs
                                                                                2nd
                                                                                butcher
                                                                            </span>
                                                                        ) : (
                                                                            <>
                                                                                <Button
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    disabled={
                                                                                        approving ||
                                                                                        rejecting
                                                                                    }
                                                                                    onClick={() =>
                                                                                        void handleApprove(
                                                                                            sale.id,
                                                                                        )
                                                                                    }
                                                                                    className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                                >
                                                                                    <CheckCircle2 className="mr-1 size-3" />
                                                                                    Approve
                                                                                </Button>
                                                                                <Button
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    disabled={
                                                                                        approving ||
                                                                                        rejecting
                                                                                    }
                                                                                    onClick={() =>
                                                                                        void handleReject(
                                                                                            sale.id,
                                                                                        )
                                                                                    }
                                                                                    className="h-7 text-[11px] text-rose-600"
                                                                                >
                                                                                    <XCircle className="mr-1 size-3" />
                                                                                    Reject
                                                                                </Button>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <h3 className="text-sm font-bold text-foreground">
                                                Today&apos;s Dine-In Meat Sent
                                                to Kitchen
                                            </h3>
                                            {loadingKitchen ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground">
                                                    Loading kitchen
                                                    dispatches...
                                                </div>
                                            ) : kitchenOrders.length === 0 ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                                                    No dine-in meat sent to
                                                    kitchen today.
                                                </div>
                                            ) : (
                                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                                    {kitchenOrders.map(ord => (
                                                        <div
                                                            key={ord.orderId}
                                                            className="rounded-xl border border-border/60 p-3 space-y-1.5"
                                                        >
                                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                                <span className="font-semibold text-foreground">
                                                                    #
                                                                    {ord.orderId
                                                                        .slice(
                                                                            0,
                                                                            4,
                                                                        )
                                                                        .toUpperCase()}{" "}
                                                                    ·{" "}
                                                                    {
                                                                        ord.createdByName
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={cn(
                                                                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                                        ord.tableSessionId
                                                                            ? "bg-emerald-500/10 text-emerald-600"
                                                                            : "bg-amber-500/10 text-amber-600",
                                                                    )}
                                                                >
                                                                    {ord.tableDisplayName
                                                                        ? `Table ${ord.tableDisplayName}`
                                                                        : "Unclaimed (Waiting Waiter)"}
                                                                </span>
                                                            </div>
                                                            {ord.items.map(
                                                                item => (
                                                                    <div
                                                                        key={
                                                                            item.orderItemId
                                                                        }
                                                                        className="flex items-center justify-between text-xs bg-muted/30 rounded-lg px-2.5 py-1.5"
                                                                    >
                                                                        <span>
                                                                            {
                                                                                item.itemName
                                                                            }{" "}
                                                                            {item.specialInstruction
                                                                                ? `(${item.specialInstruction})`
                                                                                : ""}
                                                                        </span>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-medium">
                                                                                {formatEtb(
                                                                                    item.unitPrice,
                                                                                )}
                                                                            </span>
                                                                            <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold border border-border/50">
                                                                                {
                                                                                    item.state
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                ),
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </DashboardFrame>
    );
}
