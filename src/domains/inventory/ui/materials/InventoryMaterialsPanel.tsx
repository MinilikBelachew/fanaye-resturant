"use client";
import { InventoryPager } from "../board/InventoryPager";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Boxes,
    Check,
    Coffee,
    Layers,
    Package,
    Plus,
    RefreshCw,
    Search,
    SlidersHorizontal,
    Trash2,
    Upload,
    Utensils,
    Wine,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    useCreateInventoryMaterialMutation,
    useDeleteInventoryMaterialMutation,
    useListInventoryMaterialsQuery,
    useUpdateInventoryMaterialMutation,
    useUpsertMaterialBalanceMutation,
    type InventoryMaterial,
} from "@/context/services/inventoryApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useAppAbility } from "@/domains/identity/domain/ability";
import { useAppSelector } from "@/context/hooks";
import { useTranslations } from "next-intl";

const CATEGORIES = [
    { id: "", label: "All Items" },
    { id: "CUTLERY", label: "Cutlery", icon: Utensils },
    { id: "CROCKERY", label: "Crockery & Plates", icon: Layers },
    { id: "GLASSWARE", label: "Glassware", icon: Wine },
    { id: "TRAYS", label: "Trays", icon: Boxes },
    { id: "WARMERS_CARRIERS", label: "Warmers & Carriers", icon: Coffee },
    { id: "CONTAINERS", label: "Containers & Crates", icon: Package },
] as const;

const PRESET_IMAGES = [
    { label: "Dinner Plate", url: "/images/materials/dinner-plate.jpg" },
    { label: "Side Plate", url: "/images/materials/side-plate.jpg" },
    { label: "Pasta Bowl", url: "/images/materials/pasta-bowl.jpg" },
    { label: "Soup Bowl", url: "/images/materials/soup-bowl.jpg" },
    { label: "Salad Bowl", url: "/images/materials/salad-bowl.jpg" },
    { label: "Oval Platter", url: "/images/materials/oval-platter.jpg" },
    { label: "Square Plate", url: "/images/materials/square-plate.jpg" },
    { label: "Ramekin / Dip", url: "/images/materials/ramekin.jpg" },
    { label: "Coffee Cup", url: "/images/materials/coffee-cup.jpg" },
    { label: "Mug", url: "/images/materials/mug.jpg" },
    { label: "Espresso Cup", url: "/images/materials/espresso-cup.jpg" },
    { label: "Teapot", url: "/images/materials/teapot.jpg" },
    { label: "Clay Desta Pot", url: "/images/materials/clay-desta.jpg" },
    { label: "Water Goblet", url: "/images/materials/water-goblet.jpg" },
    { label: "Wine Glass", url: "/images/materials/red-wine-glass.jpg" },
    { label: "White Wine", url: "/images/materials/white-wine-glass.jpg" },
    { label: "Champagne Flute", url: "/images/materials/champagne-flute.jpg" },
    { label: "Highball Glass", url: "/images/materials/highball-glass.jpg" },
    { label: "Whiskey Tumbler", url: "/images/materials/whiskey-glass.jpg" },
    { label: "Beer Mug", url: "/images/materials/beer-mug.jpg" },
    { label: "Cocktail Glass", url: "/images/materials/cocktail-glass.jpg" },
    { label: "Shot Glass", url: "/images/materials/shot-glass.jpg" },
    { label: "Glass Carafe", url: "/images/materials/glass-carafe.jpg" },
    { label: "Ice Bucket", url: "/images/materials/ice-bucket.jpg" },
    { label: "Cocktail Shaker", url: "/images/materials/cocktail-shaker.jpg" },
    { label: "Waiter Tray", url: "/images/materials/waiter-tray.jpg" },
    { label: "Oval Tray", url: "/images/materials/oval-tray.jpg" },
    {
        label: "Room Service Tray",
        url: "/images/materials/room-service-tray.jpg",
    },
    {
        label: "Stainless Platter",
        url: "/images/materials/stainless-platter.jpg",
    },
    { label: "Pizza Board", url: "/images/materials/wooden-pizza-board.jpg" },
    { label: "Cheese Board", url: "/images/materials/cheese-board.jpg" },
    { label: "Bread Basket", url: "/images/materials/bread-basket.jpg" },
    { label: "Bill Folder", url: "/images/materials/bill-folder.jpg" },
    { label: "Fork", url: "/images/materials/fork.jpg" },
    { label: "Knife", url: "/images/materials/knife.jpg" },
    { label: "Spoon", url: "/images/materials/spoon.jpg" },
    { label: "Teaspoon", url: "/images/materials/teaspoon.jpg" },
    { label: "Cutlery Set", url: "/images/materials/cutlery-set.jpg" },
    { label: "Chopsticks", url: "/images/materials/chopsticks.jpg" },
    {
        label: "Delivery Backpack",
        url: "/images/materials/thermal-backpack.jpg",
    },
    { label: "Insulated Box", url: "/images/materials/insulated-box.jpg" },
    { label: "Pizza Bag", url: "/images/materials/pizza-delivery-bag.jpg" },
    { label: "Chafing Dish", url: "/images/materials/chafing-dish.jpg" },
    { label: "Soup Kettle", url: "/images/materials/soup-kettle.jpg" },
    {
        label: "Beverage Dispenser",
        url: "/images/materials/beverage-dispenser.jpg",
    },
    { label: "Thermal Carafe", url: "/images/materials/thermal-carafe.jpg" },
    { label: "GN Food Pan", url: "/images/materials/gn-food-pan.jpg" },
    {
        label: "Glass Rack Crate",
        url: "/images/materials/glass-rack-crate.jpg",
    },
    { label: "Bussing Tub", url: "/images/materials/bussing-tub.jpg" },
    { label: "Squeeze Bottle", url: "/images/materials/squeeze-bottle.jpg" },
    { label: "Salt & Pepper", url: "/images/materials/salt-pepper.jpg" },
    { label: "Copper Mug", url: "/images/materials/copper-mug.jpg" },
    { label: "Hurricane Glass", url: "/images/materials/hurricane-glass.jpg" },
    { label: "Brandy Snifter", url: "/images/materials/brandy-snifter.jpg" },
    { label: "Beer Pitcher", url: "/images/materials/beer-pitcher.jpg" },
    { label: "Water Pitcher", url: "/images/materials/water-pitcher.jpg" },
    { label: "Glass Rimmer", url: "/images/materials/glass-rimmer.jpg" },
    {
        label: "Wine Bucket Stand",
        url: "/images/materials/wine-bucket-stand.jpg",
    },
    {
        label: "Wine Opener / Corkscrew",
        url: "/images/materials/wine-opener.jpg",
    },
    {
        label: "Cocktail Strainer",
        url: "/images/materials/cocktail-strainer.jpg",
    },
    { label: "Bar Muddler", url: "/images/materials/bar-muddler.jpg" },
    { label: "Bar Spoon", url: "/images/materials/bar-spoon.jpg" },
    { label: "Ice Scoop", url: "/images/materials/ice-scoop.jpg" },
    { label: "Bar Spill Mat", url: "/images/materials/bar-mat.jpg" },
    {
        label: "Bar Garnish Center",
        url: "/images/materials/bar-garnish-center.jpg",
    },
    { label: "Speed Pourer Spout", url: "/images/materials/speed-pourer.jpg" },
    {
        label: "Cast Iron Sizzler Platter",
        url: "/images/materials/cast-iron-sizzler.jpg",
    },
    {
        label: "Table Number Stand",
        url: "/images/materials/table-number-stand.jpg",
    },
    { label: "Napkin Dispenser", url: "/images/materials/napkin-holder.jpg" },
    { label: "Taco Shell Holder", url: "/images/materials/taco-holder.jpg" },
    {
        label: "Fry Cone Wire Stand",
        url: "/images/materials/fry-cone-holder.jpg",
    },
    { label: "Sauce / Gravy Boat", url: "/images/materials/sauce-boat.jpg" },
    {
        label: "Oil & Vinegar Cruet Set",
        url: "/images/materials/oil-vinegar-cruet.jpg",
    },
    { label: "Menu Tent Stand", url: "/images/materials/menu-stand.jpg" },
    { label: "Table Crumber", url: "/images/materials/table-crumber.jpg" },
];

const PRESET_URL_SET = new Set(PRESET_IMAGES.map(p => p.url));
const MATERIAL_COUNT_UNITS = ["pcs", "set", "dozen", "pair", "tray"] as const;

function isCustomMaterialImage(url: string | undefined) {
    return Boolean(url?.trim() && !PRESET_URL_SET.has(url));
}

export function InventoryMaterialsPanel() {
    const t = useTranslations("inventory.materials");
    const { can } = useAppAbility();
    const canManageMaterials = can("manage", "InventoryMaterial");
    const branchId = useAppSelector(state => state.identity.session?.branchId);
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [searchQuery, setSearchQuery] = useState("");
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingMaterial, setEditingMaterial] =
        useState<InventoryMaterial | null>(null);
    const [adjustingMaterial, setAdjustingMaterial] =
        useState<InventoryMaterial | null>(null);
    const [archivingMaterial, setArchivingMaterial] =
        useState<InventoryMaterial | null>(null);
    const [isArchiving, setIsArchiving] = useState(false);

    const [page, setPage] = useState(1);
    const queryArgs = useMemo(
        () => ({
            category: selectedCategory || undefined,
            q: searchQuery.trim() || undefined,
            page,
            limit: 25,
            branchId: branchId || undefined,
        }),
        [selectedCategory, searchQuery, branchId, page],
    );

    const { data, isLoading, isFetching, refetch } =
        useListInventoryMaterialsQuery(queryArgs, { skip: !branchId });
    const [deleteMaterial] = useDeleteInventoryMaterialMutation();

    async function confirmArchive() {
        if (!archivingMaterial) return;
        setIsArchiving(true);
        try {
            await deleteMaterial(archivingMaterial.id).unwrap();
            toast.success(`"${archivingMaterial.name}" archived.`);
            setArchivingMaterial(null);
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Failed to archive material.";
            toast.error(message);
        } finally {
            setIsArchiving(false);
        }
    }

    const materials = useMemo(() => data?.data ?? [], [data?.data]);

    const stats = data?.summary ?? {
        totalItems: 0,
        totalOnHand: 0,
        totalIssued: 0,
        totalLost: 0,
    };

    return (
        <div className="space-y-4">
            {/* Header KPI Strip (Clean & Minimal, 0 shadows) */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Catalog items
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-foreground">
                        {stats.totalItems}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        Registered materials
                    </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Available on hand
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400">
                        {stats.totalOnHand}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        Ready for outside issue
                    </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Currently out
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-sky-600 dark:text-sky-400">
                        {stats.totalIssued}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        Issued to waiters/outside
                    </p>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/30 p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                        Recorded loss
                    </p>
                    <p className="mt-1 text-xl font-medium tracking-tight tabular-nums text-rose-600 dark:text-rose-400">
                        {stats.totalLost}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        Shortfalls &amp; damaged
                    </p>
                </div>
            </div>

            {/* Controls: category dropdown + search (categories are predefined) */}
            <div className="flex flex-wrap items-center gap-2">
                <label className="flex min-w-[10rem] flex-col gap-1">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                        Category
                    </span>
                    <select
                        value={selectedCategory}
                        onChange={e => {
                            setPage(1);
                            setSelectedCategory(e.target.value);
                        }}
                        className="h-9 min-w-[11rem] rounded-md border border-hairline bg-background px-2 text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                    >
                        {CATEGORIES.map(cat => (
                            <option key={cat.id || "ALL"} value={cat.id}>
                                {cat.id
                                    ? t(
                                          `categories.${cat.id}` as Parameters<
                                              typeof t
                                          >[0],
                                      )
                                    : t("categories.ALL")}
                            </option>
                        ))}
                    </select>
                </label>

                <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
                    <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                        Search
                    </span>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                        <input
                            type="text"
                            placeholder={t("searchPlaceholder")}
                            value={searchQuery}
                            onChange={e => {
                                setPage(1);
                                setSearchQuery(e.target.value);
                            }}
                            className="h-9 w-full rounded-md border border-hairline bg-background pl-8 pr-8 text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                        />
                        {searchQuery ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setPage(1);
                                    setSearchQuery("");
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-gray hover:text-foreground"
                            >
                                <X className="size-3.5" />
                            </button>
                        ) : null}
                    </div>
                </div>

                <div className="ml-auto flex items-end gap-2 self-end">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        className="h-9 gap-1.5 border-hairline text-[13px] font-medium shadow-none"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                        />
                    </Button>

                    {canManageMaterials ? (
                        <Button
                            size="sm"
                            onClick={() => setIsAddOpen(true)}
                            className="h-9 gap-1.5 bg-brand px-3 text-[13px] font-medium text-white shadow-none hover:opacity-90"
                        >
                            <Plus className="size-3.5" />
                            <span>{t("addMaterial")}</span>
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* Materials Table / List */}
            {isLoading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/20 py-16 text-xs text-muted-foreground">
                    <RestorchSpinner className="size-4 " />
                    {t("loadingCatalog")}
                </div>
            ) : materials.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 bg-card/20 py-14 text-center">
                    <Boxes className="size-8 text-muted-foreground/40" />
                    <p className="text-xs font-medium text-foreground">
                        {t("noMaterialsFound")}
                    </p>
                    <p className="max-w-xs text-[11px] text-muted-foreground">
                        {searchQuery || selectedCategory
                            ? t("noMaterialsHint")
                            : t("noMaterialsEmptyHint")}
                    </p>
                    {canManageMaterials ? (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setIsAddOpen(true)}
                            className="mt-2 h-7.5 gap-1.5 text-xs font-medium"
                        >
                            <Plus className="size-3.5" />
                            <span>{t("addFirstMaterial")}</span>
                        </Button>
                    ) : null}
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border/60 bg-card/20">
                    <table className="w-full min-w-[760px] text-xs">
                        <thead className="border-b border-border/50 bg-muted/20 text-[10px] text-muted-foreground">
                            <tr>
                                <th className="px-3.5 py-2.5 text-left font-medium">
                                    Material
                                </th>
                                <th className="px-3 py-2.5 text-left font-medium">
                                    Category
                                </th>
                                <th className="px-3 py-2.5 text-center font-medium">
                                    Type
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Available
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Issued (Out)
                                </th>
                                <th className="px-3 py-2.5 text-right font-medium">
                                    Lost
                                </th>
                                {canManageMaterials ? (
                                    <th className="px-3.5 py-2.5 text-right font-medium">
                                        Actions
                                    </th>
                                ) : null}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                            {materials.map((item: InventoryMaterial) => (
                                <tr
                                    key={item.id}
                                    className="transition-colors hover:bg-muted/30"
                                >
                                    <td className="px-3.5 py-2.5">
                                        <div className="flex items-center gap-3">
                                            {item.imageUrl ? (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.name}
                                                    className="size-9 shrink-0 rounded-lg border border-border/50 object-cover"
                                                />
                                            ) : (
                                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 text-muted-foreground">
                                                    <Boxes className="size-4" />
                                                </div>
                                            )}
                                            <div>
                                                <p className="font-medium text-foreground leading-snug">
                                                    {item.name}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    <span className="font-mono text-muted-foreground/80">
                                                        {item.code}
                                                    </span>
                                                    {item.amharicName && (
                                                        <span>
                                                            {" "}
                                                            · {item.amharicName}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <span className="inline-flex items-center rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 text-[10px] font-medium text-foreground">
                                            {item.category.replace(/_/g, " ")}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                        <span
                                            className={cn(
                                                "inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-medium",
                                                item.isReusable
                                                    ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                                                    : "border-border/60 bg-muted/30 text-muted-foreground",
                                            )}
                                        >
                                            {item.isReusable
                                                ? "Returnable"
                                                : "Disposable"}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span className="font-mono text-xs font-medium text-foreground">
                                            {item.onHandQty}
                                        </span>
                                        <span className="ml-1 text-[10px] text-muted-foreground">
                                            {item.unit}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span
                                            className={cn(
                                                "font-mono text-xs font-medium",
                                                Number(item.issuedQty) > 0
                                                    ? "text-sky-600 dark:text-sky-400"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {item.issuedQty}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 text-right tabular-nums">
                                        <span
                                            className={cn(
                                                "font-mono text-xs font-medium",
                                                Number(item.lostQty) > 0
                                                    ? "text-rose-600 dark:text-rose-400"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {item.lostQty}
                                        </span>
                                    </td>
                                    {canManageMaterials ? (
                                        <td className="px-3.5 py-2.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setAdjustingMaterial(
                                                            item,
                                                        )
                                                    }
                                                    className="h-7 border-border/60 px-2 text-[11px] font-medium"
                                                    title="Adjust stock balance"
                                                >
                                                    <SlidersHorizontal className="size-3 mr-1" />
                                                    Stock
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setEditingMaterial(item)
                                                    }
                                                    className="h-7 border-border/60 px-2 text-[11px] font-medium"
                                                >
                                                    Edit
                                                </Button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setArchivingMaterial(
                                                            item,
                                                        )
                                                    }
                                                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600"
                                                    title="Archive material"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    ) : null}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <InventoryPager
                page={page}
                pages={Math.ceil((data?.meta.total ?? 0) / 25)}
                setPage={setPage}
            />
            {/* Add Material Modal */}
            {isAddOpen && (
                <MaterialFormModal
                    isOpen={isAddOpen}
                    onClose={() => setIsAddOpen(false)}
                />
            )}

            {/* Edit Material Modal */}
            {editingMaterial && (
                <MaterialFormModal
                    isOpen={Boolean(editingMaterial)}
                    material={editingMaterial}
                    onClose={() => setEditingMaterial(null)}
                />
            )}

            {/* Adjust Stock Balance Modal */}
            {adjustingMaterial && (
                <AdjustBalanceModal
                    material={adjustingMaterial}
                    onClose={() => setAdjustingMaterial(null)}
                />
            )}

            {archivingMaterial ? (
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="archive-material-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
                    onClick={() => !isArchiving && setArchivingMaterial(null)}
                >
                    <div
                        className="w-full max-w-sm rounded-xl border border-hairline bg-background p-5 shadow-lg"
                        onClick={e => e.stopPropagation()}
                    >
                        <h3
                            id="archive-material-title"
                            className="text-sm font-semibold text-foreground"
                        >
                            Archive material?
                        </h3>
                        <p className="mt-2 text-[12px] leading-relaxed text-slate-gray">
                            Remove{" "}
                            <span className="font-medium text-foreground">
                                {archivingMaterial.name}
                            </span>{" "}
                            from the active catalog. You can register it again
                            later if needed.
                        </p>
                        <div className="mt-4 flex justify-end gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isArchiving}
                                onClick={() => setArchivingMaterial(null)}
                                className="h-8 border-hairline px-3 text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                disabled={isArchiving}
                                onClick={() => void confirmArchive()}
                                className="h-8 gap-1.5 bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-600/90"
                            >
                                {isArchiving ? (
                                    <RestorchSpinner className="size-3" />
                                ) : null}
                                Archive
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Add / Edit Modal with Image Picker
// ---------------------------------------------------------------------------

function MaterialFormModal({
    isOpen,
    material,
    onClose,
}: {
    isOpen: boolean;
    material?: InventoryMaterial | null;
    onClose: () => void;
}) {
    const t = useTranslations("inventory.materials");
    const isEdit = Boolean(material);
    const sheetTitleId = useId();
    const reusableId = useId();
    const photoInputId = useId();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [createMaterial, { isLoading: creating }] =
        useCreateInventoryMaterialMutation();
    const [updateMaterial, { isLoading: updating }] =
        useUpdateInventoryMaterialMutation();
    const [upsertBalance] = useUpsertMaterialBalanceMutation();
    const [uploadImage, { isLoading: isUploading }] =
        useUploadMenuImageMutation();

    const [name, setName] = useState(material?.name ?? "");
    const [nameTouched, setNameTouched] = useState(Boolean(material?.name));
    const [amharicName, setAmharicName] = useState(material?.amharicName ?? "");
    const [category, setCategory] = useState(material?.category ?? "CUTLERY");
    const [unit, setUnit] = useState(material?.unit ?? "pcs");
    const [isReusable, setIsReusable] = useState(material?.isReusable ?? true);
    const [imageUrl, setImageUrl] = useState(
        material?.imageUrl ?? "/images/materials/dinner-plate.jpg",
    );
    const [description, setDescription] = useState(material?.description ?? "");
    const [initialStock, setInitialStock] = useState("50");

    const unitOptions = useMemo(() => {
        const options = new Set<string>(MATERIAL_COUNT_UNITS);
        const current = unit.trim();
        if (current) options.add(current);
        return Array.from(options);
    }, [unit]);

    useEffect(() => {
        if (!isOpen) return;
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [isOpen, onClose]);

    function pickPreset(preset: (typeof PRESET_IMAGES)[number]) {
        setImageUrl(preset.url);
        if (!nameTouched) setName(preset.label);
    }

    async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            toast.error("Please select a valid image file (PNG, JPG, WEBP).");
            return;
        }
        try {
            const res = await uploadImage(file).unwrap();
            if (res?.file?.path) {
                setImageUrl(res.file.path);
                toast.success("Photo uploaded");
            }
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Upload failed.";
            toast.error(message);
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim()) return;

        const finalImage = imageUrl.trim() || undefined;

        try {
            if (isEdit && material) {
                await updateMaterial({
                    id: material.id,
                    body: {
                        name: name.trim(),
                        amharicName: amharicName.trim() || undefined,
                        category,
                        unit: unit.trim() || "pcs",
                        isReusable,
                        imageUrl: finalImage,
                        description: description.trim() || undefined,
                    },
                }).unwrap();
                toast.success("Material updated.");
            } else {
                const res = await createMaterial({
                    name: name.trim(),
                    amharicName: amharicName.trim() || undefined,
                    category,
                    unit: unit.trim() || "pcs",
                    isReusable,
                    imageUrl: finalImage,
                    description: description.trim() || undefined,
                }).unwrap();

                const stockQty = Number(initialStock);
                if (stockQty > 0 && res?.data?.id) {
                    await upsertBalance({
                        materialId: res.data.id,
                        onHandQty: stockQty,
                    }).unwrap();
                }
                toast.success("Material saved.");
            }
            onClose();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Failed to save material.";
            toast.error(message);
        }
    }

    if (!isOpen) return null;

    const showCustomPreview = isCustomMaterialImage(imageUrl);

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby={sheetTitleId}
                className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-background animate-in slide-in-from-right duration-300"
            >
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-8 items-center justify-center rounded-md border border-hairline text-brand">
                            <Boxes className="size-4" />
                        </span>
                        <div>
                            <h2
                                id={sheetTitleId}
                                className="text-[15px] font-semibold tracking-tight text-foreground"
                            >
                                {isEdit
                                    ? "Edit material"
                                    : "Register returnable material"}
                            </h2>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {isEdit
                                    ? "Update picture, names, and how you count stock."
                                    : "Pick a picture, name it, then save."}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5">
                        <div>
                            <span className="text-[12px] font-medium text-slate-gray">
                                1. Pick a picture
                            </span>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                Tap a preset — we fill the English name if you
                                have not typed your own.
                            </p>
                            <div className="mt-2 max-h-44 overflow-y-auto rounded-md border border-hairline">
                                <div className="grid grid-cols-5 gap-px bg-border/50 sm:grid-cols-6">
                                    {PRESET_IMAGES.map(preset => {
                                        const active = imageUrl === preset.url;
                                        return (
                                            <button
                                                key={preset.url}
                                                type="button"
                                                onClick={() =>
                                                    pickPreset(preset)
                                                }
                                                className={cn(
                                                    "relative flex flex-col items-center gap-0.5 bg-background p-1 text-center transition-colors hover:bg-secondary/60",
                                                    active &&
                                                        "ring-1 ring-inset ring-brand",
                                                )}
                                            >
                                                <img
                                                    src={preset.url}
                                                    alt={preset.label}
                                                    className="size-9 object-cover"
                                                />
                                                <span className="line-clamp-2 max-w-full text-[8px] font-medium leading-tight text-foreground">
                                                    {preset.label}
                                                </span>
                                                {active ? (
                                                    <span className="absolute right-0.5 top-0.5 rounded-full bg-brand p-0.5 text-white">
                                                        <Check className="size-2" />
                                                    </span>
                                                ) : null}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                <input
                                    ref={fileInputRef}
                                    id={photoInputId}
                                    type="file"
                                    accept="image/*"
                                    className="sr-only"
                                    onChange={e => void handlePhotoUpload(e)}
                                />
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isUploading}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="h-8 gap-1.5 border-hairline text-[12px]"
                                >
                                    {isUploading ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : (
                                        <Upload className="size-3.5" />
                                    )}
                                    Upload your photo
                                </Button>
                            </div>
                            {showCustomPreview ? (
                                <div className="mt-2 flex items-center gap-2 rounded-md border border-hairline bg-secondary/30 p-2">
                                    <img
                                        src={imageUrl}
                                        alt="Uploaded"
                                        className="size-14 shrink-0 rounded-md border border-hairline object-cover"
                                    />
                                    <p className="text-[11px] text-slate-gray">
                                        Custom photo selected
                                    </p>
                                </div>
                            ) : null}
                        </div>

                        <div>
                            <span className="text-[12px] font-medium text-slate-gray">
                                2. Name &amp; details
                            </span>
                            <div className="mt-2 grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Name (English) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={e => {
                                            setNameTouched(true);
                                            setName(e.target.value);
                                        }}
                                        placeholder={t("namePlaceholder")}
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2.5 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Name (Amharic)
                                    </label>
                                    <input
                                        type="text"
                                        value={amharicName}
                                        onChange={e =>
                                            setAmharicName(e.target.value)
                                        }
                                        placeholder={t(
                                            "nameAmharicPlaceholder",
                                        )}
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2.5 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    />
                                </div>
                            </div>

                            {isEdit && material?.code ? (
                                <p className="mt-2 text-[11px] text-slate-gray">
                                    Item code:{" "}
                                    <span className="font-mono text-foreground">
                                        {material.code}
                                    </span>{" "}
                                    (auto)
                                </p>
                            ) : null}

                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Category
                                    </label>
                                    <select
                                        value={category}
                                        onChange={e =>
                                            setCategory(e.target.value)
                                        }
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    >
                                        <option value="CUTLERY">
                                            {t("categories.CUTLERY")}
                                        </option>
                                        <option value="CROCKERY">
                                            {t("categories.CROCKERY")}
                                        </option>
                                        <option value="GLASSWARE">
                                            {t("categories.GLASSWARE")}
                                        </option>
                                        <option value="TRAYS">
                                            {t("categories.TRAYS")}
                                        </option>
                                        <option value="WARMERS_CARRIERS">
                                            {t("categories.WARMERS_CARRIERS")}
                                        </option>
                                        <option value="CONTAINERS">
                                            {t("categories.CONTAINERS")}
                                        </option>
                                        <option value="OTHER">
                                            {t("categories.OTHER")}
                                        </option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Unit
                                    </label>
                                    <select
                                        value={unit}
                                        onChange={e => setUnit(e.target.value)}
                                        className="h-9 w-full rounded-md border border-hairline bg-background px-2 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    >
                                        {unitOptions.map(opt => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="mt-1 text-[10px] leading-snug text-slate-gray">
                                        How you count this material in stock —
                                        not the Units manager.
                                    </p>
                                </div>
                            </div>

                            {!isEdit ? (
                                <div className="mt-3">
                                    <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                        Opening available stock (on hand)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={initialStock}
                                        onChange={e =>
                                            setInitialStock(e.target.value)
                                        }
                                        className="h-9 w-32 rounded-md border border-hairline bg-background px-2.5 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                    />
                                </div>
                            ) : null}

                            <div className="mt-3">
                                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                    Description / specification
                                </label>
                                <textarea
                                    rows={2}
                                    value={description}
                                    onChange={e =>
                                        setDescription(e.target.value)
                                    }
                                    placeholder={t("notesPlaceholder")}
                                    className="w-full rounded-md border border-hairline bg-background p-2 text-[13px] text-foreground shadow-none outline-none focus:border-brand"
                                />
                            </div>

                            <div className="mt-3 flex items-start gap-2">
                                <input
                                    type="checkbox"
                                    id={reusableId}
                                    checked={isReusable}
                                    onChange={e =>
                                        setIsReusable(e.target.checked)
                                    }
                                    className="mt-0.5 size-3.5 rounded border-border"
                                />
                                <label
                                    htmlFor={reusableId}
                                    className="cursor-pointer text-[12px] leading-snug text-foreground"
                                >
                                    Returnable asset (mandatory return checklist
                                    on outside orders)
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-hairline px-5 py-4">
                        <p className="mb-3 text-[12px] font-medium text-slate-gray">
                            3. Save
                        </p>
                        <div className="flex items-center justify-end gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={onClose}
                                className="h-9 border-hairline px-3 text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={creating || updating || !name.trim()}
                                className="h-9 gap-1.5 bg-brand px-4 text-xs font-medium text-white hover:opacity-90"
                            >
                                {(creating || updating) && (
                                    <RestorchSpinner className="size-3" />
                                )}
                                <span>
                                    {isEdit
                                        ? "Update material"
                                        : "Save material"}
                                </span>
                            </Button>
                        </div>
                    </div>
                </form>
            </aside>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Adjust Balance Modal
// ---------------------------------------------------------------------------

function AdjustBalanceModal({
    material,
    onClose,
}: {
    material: InventoryMaterial;
    onClose: () => void;
}) {
    const t = useTranslations("inventory.materials");
    const [upsertBalance, { isLoading }] = useUpsertMaterialBalanceMutation();
    const [onHand, setOnHand] = useState(String(material.onHandQty ?? 0));
    const [issued, setIssued] = useState(String(material.issuedQty ?? 0));
    const [lost, setLost] = useState(String(material.lostQty ?? 0));

    useEffect(() => {
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [onClose]);

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        try {
            await upsertBalance({
                materialId: material.id,
                onHandQty: Number(onHand) || 0,
                issuedQty: Number(issued) || 0,
                lostQty: Number(lost) || 0,
            }).unwrap();
            toast.success("Stock balance updated.");
            onClose();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Failed to adjust balance.";
            toast.error(message);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="adjust-stock-sheet-title"
                className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-background animate-in slide-in-from-right duration-300"
            >
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-8 items-center justify-center rounded-md border border-hairline text-amber-600">
                            <SlidersHorizontal className="size-4" />
                        </span>
                        <div>
                            <h3
                                id="adjust-stock-sheet-title"
                                className="text-[15px] font-semibold tracking-tight text-foreground"
                            >
                                Adjust stock
                            </h3>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {material.name}
                                {material.code ? ` · ${material.code}` : ""}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={handleSave}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5">
                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                Available on hand ({material.unit})
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={onHand}
                                onChange={e => setOnHand(e.target.value)}
                                className="h-10 w-full rounded-md border border-hairline bg-background px-3 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                Currently issued out ({material.unit})
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={issued}
                                onChange={e => setIssued(e.target.value)}
                                className="h-10 w-full rounded-md border border-hairline bg-background px-3 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                Recorded lost / damaged ({material.unit})
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={lost}
                                onChange={e => setLost(e.target.value)}
                                className="h-10 w-full rounded-md border border-hairline bg-background px-3 font-mono text-[13px] text-foreground shadow-none outline-none focus:border-amber-500"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-4">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 border-hairline px-3.5 text-[13px] shadow-none"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={isLoading}
                            className="h-9 gap-1.5 bg-brand px-4 text-[13px] font-medium text-white shadow-none hover:opacity-90"
                        >
                            {isLoading ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : null}
                            <span>{t("updateBalance")}</span>
                        </Button>
                    </div>
                </form>
            </aside>
        </div>
    );
}
export default InventoryMaterialsPanel;
