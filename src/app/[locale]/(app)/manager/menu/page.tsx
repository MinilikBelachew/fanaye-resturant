"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    CookingPot,
    Edit3,
    Eye,
    LayoutGrid,
    Plus,
    QrCode,
    ScanLine,
    Search,
    Table as TableIcon,
    Trash2,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
    useAdminMenuItemsQuery,
    useAdminMenuMetaQuery,
    useClearMenuItemSoldOutMutation,
    useDeleteAdminMenuItemMutation,
    useMarkMenuItemSoldOutMutation,
} from "@/context/services/menuApi";
import { adminMenuItemToCatalog } from "@/domains/catalog/application/mapAdminMenu";
import type { MenuItem } from "@/domains/catalog/domain/menu";
import { DEFAULT_STATIONS } from "@/domains/fulfillment/domain/station";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import AddMenuItemSheet from "@/domains/catalog/ui/AddMenuItemSheet";
import CreateModifierGroupSheet from "@/domains/catalog/ui/CreateModifierGroupSheet";
import MenuItemDetailSheet from "@/domains/catalog/ui/MenuItemDetailSheet";
import MenuScanSheet from "@/domains/catalog/ui/MenuScanSheet";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { MenuCatalogSkeleton } from "@/components/custom/molecules/Skeletons";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
import { useTranslations } from "next-intl";

function resolveStationName(
    stationId: string,
    stationsList: Array<{ id: string; name: string }>,
    tStations: ReturnType<typeof useTranslations<"stationDefaults">>,
    packagingLabel: string,
): string {
    const fromMeta = stationsList.find(s => s.id === stationId);
    if (fromMeta) return fromMeta.name;
    if (stationId === "kitchen" || stationId === "station-kitchen")
        return tStations("kitchenName");
    if (stationId === "barista" || stationId === "station-barista")
        return tStations("baristaName");
    if (stationId === "cakes" || stationId === "station-cakes")
        return tStations("cakesName");
    if (
        stationId === "soft_drinks" ||
        stationId === "soft-drinks" ||
        stationId === "station-soft-drinks"
    )
        return tStations("softDrinksName");
    const fromDefault = DEFAULT_STATIONS.find(
        s => s.id === stationId || s.code === stationId,
    );
    if (fromDefault) return fromDefault.name;
    if (!stationId) return packagingLabel;
    return stationId || tStations("kitchenName");
}

export default function ManagerMenuPage() {
    const tStations = useTranslations("stationDefaults");
    const t = useTranslations("manager");
    const tNav = useTranslations("appNav");
    const tHeader = useTranslations("pageHeaders");
    const tCommon = useTranslations("common");
    const { data: metaData } = useAdminMenuMetaQuery();
    const [viewMode, setViewMode] = useState<"grid" | "table">("table");
    const [sheetOpen, setSheetOpen] = useState(false);
    const [modifierSheetOpen, setModifierSheetOpen] = useState(false);
    const [scanSheetOpen, setScanSheetOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
    const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
    const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);
    const [hoveredDesc, setHoveredDesc] = useState<{
        name: string;
        text: string;
        x: number;
        y: number;
    } | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStation, setSelectedStation] = useState<string>("all");
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const deferredSearch = useDeferredValue(searchQuery.trim());

    const pollMs = useRealtimePollMs(15_000);
    const { data, isLoading, isError, isFetching } = useAdminMenuItemsQuery(
        {
            q: deferredSearch || undefined,
            stationId: selectedStation === "all" ? undefined : selectedStation,
            page,
            limit: pageSize,
        },
        { pollingInterval: pollMs, refetchOnFocus: true },
    );
    const [markSoldOut] = useMarkMenuItemSoldOutMutation();
    const [clearSoldOut] = useClearMenuItemSoldOutMutation();
    const [deleteMenuItem] = useDeleteAdminMenuItemMutation();

    const stations = useMemo(
        () => metaData?.data.stations ?? [],
        [metaData?.data.stations],
    );
    const menuItems = useMemo(
        () => (data?.data ?? []).map(item => adminMenuItemToCatalog(item)),
        [data],
    );

    useEffect(() => {
        setPage(1);
    }, [deferredSearch, selectedStation]);

    const totalPages = Math.max(1, data?.pagination?.totalPages ?? 1);
    const paginatedGridItems = menuItems;

    const stationFilters = useMemo(
        () => [
            { id: "all", label: t("allItems") },
            ...stations.map(station => ({
                id: station.id,
                label: station.name,
            })),
        ],
        [stations, t],
    );

    const activeCount =
        data?.counts?.available ?? menuItems.filter(i => i.available).length;
    const soldOutCount =
        data?.counts?.soldOut ?? menuItems.length - activeCount;

    const currentDetailItem = useMemo(() => {
        if (!detailItem) return null;
        return menuItems.find(i => i.id === detailItem.id) ?? detailItem;
    }, [menuItems, detailItem]);

    function handleOpenAdd() {
        setEditingItem(null);
        setSheetOpen(true);
    }

    function handleOpenEdit(item: MenuItem) {
        setDetailItem(null);
        setEditingItem(item);
        setSheetOpen(true);
    }

    function handleOpenDetail(item: MenuItem) {
        setDetailItem(item);
    }

    async function handleToggleAvailability(item: MenuItem) {
        if (item.available) {
            await markSoldOut({ id: item.id });
        } else {
            await clearSoldOut({ id: item.id });
        }
    }

    async function handleDeleteMenuItem(item: MenuItem) {
        try {
            await deleteMenuItem({ id: item.id }).unwrap();
            setDeletingItem(null);
            setDetailItem(null);
        } catch (error) {
            console.error("Failed to delete menu item:", error);
        }
    }

    const tableColumns: DataTableColumn<MenuItem>[] = useMemo(
        () => [
            {
                id: "dish",
                header: t("colDishDescription"),
                sortValue: row => row.name,
                className: "max-w-[280px] sm:max-w-[340px]",
                cell: row => (
                    <div className="flex items-center gap-3">
                        {row.image ? (
                            <div className="size-10 shrink-0 overflow-hidden rounded-[8px] border border-hairline bg-secondary">
                                <img
                                    src={row.image}
                                    alt={row.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="size-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-[8px] border border-hairline bg-secondary text-[11px] font-medium text-slate-gray">
                                {row.category.slice(0, 2).toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0 max-w-[220px] sm:max-w-[280px] md:max-w-[340px]">
                            <button
                                type="button"
                                onClick={() => handleOpenDetail(row)}
                                className="block w-full truncate text-left font-semibold text-foreground hover:text-brand hover:underline"
                            >
                                {row.name}
                            </button>
                            <p
                                className="truncate text-[12px] text-slate-gray cursor-help transition-colors hover:text-foreground"
                                title={row.description || undefined}
                                onMouseEnter={e => {
                                    if (!row.description) return;
                                    const rect =
                                        e.currentTarget.getBoundingClientRect();
                                    setHoveredDesc({
                                        name: row.name,
                                        text: row.description,
                                        x: rect.left,
                                        y: rect.bottom + 6,
                                    });
                                }}
                                onMouseLeave={() => setHoveredDesc(null)}
                            >
                                {row.description}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                id: "category",
                header: t("colCategory"),
                sortValue: row => row.category,
                cell: row => (
                    <Badge
                        variant="outline"
                        className="font-normal text-[11px]"
                    >
                        {row.category || t("generalCategory")}
                    </Badge>
                ),
            },
            {
                id: "station",
                header: t("colStation"),
                sortValue: row =>
                    resolveStationName(
                        row.stationId,
                        stations,
                        tStations,
                        t("packagingStation"),
                    ),
                cell: row => (
                    <Badge
                        variant="secondary"
                        className="bg-secondary/80 font-medium text-[11px] text-foreground"
                    >
                        {resolveStationName(
                            row.stationId,
                            stations,
                            tStations,
                            t("packagingStation"),
                        )}
                    </Badge>
                ),
            },
            {
                id: "price",
                header: t("colPrice"),
                sortValue: row => row.price,
                cell: row => (
                    <span className="font-medium">{formatEtb(row.price)}</span>
                ),
            },
            {
                id: "prep",
                header: t("colPrep"),
                sortValue: row => row.expectedPreparationMinutes,
                cell: row => (
                    <span className="text-slate-gray">
                        ~{row.expectedPreparationMinutes}m
                    </span>
                ),
            },
            {
                id: "status",
                header: t("colFloor"),
                sortValue: row => (row.available ? 1 : 0),
                cell: row => (
                    <button
                        type="button"
                        onClick={() => {
                            void handleToggleAvailability(row);
                        }}
                    >
                        <Badge variant={row.available ? "success" : "warning"}>
                            {row.available ? t("active") : t("soldOut")}
                        </Badge>
                    </button>
                ),
            },
            {
                id: "actions",
                header: "",
                cell: row => (
                    <div className="flex justify-end gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDetail(row)}
                        >
                            <Eye className="size-3.5" />
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenEdit(row)}
                        >
                            <Edit3 className="size-3.5" />
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:bg-destructive-soft-hover hover:text-destructive"
                            onClick={() => setDeletingItem(row)}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                ),
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [t, stations],
    );

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={tNav("house")}
                title={tNav("menu")}
                description={tHeader("menuDesc")}
                action={
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Link href="/manager/qr-menu">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 text-muted-foreground hover:text-foreground"
                            >
                                <QrCode className="size-3.5" />
                                {t("qrBuilder")}
                            </Button>
                        </Link>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1.5 text-muted-foreground hover:text-foreground"
                            onClick={() => setScanSheetOpen(true)}
                        >
                            <ScanLine className="size-3.5" />
                            {t("scanMenuPhoto")}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            onClick={() => setModifierSheetOpen(true)}
                        >
                            <Plus className="size-3.5" />
                            {t("addModifierGroup")}
                        </Button>
                        <Button
                            size="sm"
                            className="gap-1.5 shadow-none"
                            onClick={handleOpenAdd}
                        >
                            <Plus className="size-3.5" />
                            {t("addMenuItem")}
                        </Button>
                    </div>
                }
            />

            <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={searchQuery}
                        onChange={event => setSearchQuery(event.target.value)}
                        placeholder={t("searchDishes")}
                        className="pl-9"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {stationFilters.map(filter => (
                        <button
                            key={filter.id}
                            type="button"
                            onClick={() => setSelectedStation(filter.id)}
                            className={cn(
                                "rounded-md border px-2.5 py-1 text-[12px] transition-colors",
                                selectedStation === filter.id
                                    ? "border-foreground bg-foreground text-background"
                                    : "border-border text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
                <div className="ml-auto flex items-center gap-2 text-[12px] text-muted-foreground">
                    <span>{t("activeCount", { count: activeCount })}</span>
                    <span>·</span>
                    <span>{t("soldOutCount", { count: soldOutCount })}</span>
                    {isFetching && !isLoading ? (
                        <span className="text-[11px]">{t("searching")}</span>
                    ) : null}
                    <div className="ml-1 inline-flex rounded-md border border-border p-0.5">
                        <button
                            type="button"
                            onClick={() => setViewMode("table")}
                            className={cn(
                                "rounded-[5px] p-1.5 transition-colors",
                                viewMode === "table"
                                    ? "bg-foreground text-background"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                            aria-label={t("toggleView")}
                        >
                            <TableIcon className="size-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("grid")}
                            className={cn(
                                "rounded-[5px] p-1.5 transition-colors",
                                viewMode === "grid"
                                    ? "bg-foreground text-background"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                            aria-label={t("toggleView")}
                        >
                            <LayoutGrid className="size-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? <MenuCatalogSkeleton /> : null}
            {isError ? (
                <p className="text-red-600">{t("loadMenuError")}</p>
            ) : null}

            {!isLoading && !isError && viewMode === "table" ? (
                <DataTable
                    columns={tableColumns}
                    data={menuItems}
                    rowKey={row => row.id}
                    searchPlaceholder={null}
                    serverSide
                    pagination={{
                        page,
                        limit: pageSize,
                        total: data?.pagination?.total ?? menuItems.length,
                        totalPages,
                        onPageChange: setPage,
                    }}
                />
            ) : null}

            {!isLoading && !isError && viewMode === "grid" ? (
                <div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {paginatedGridItems.map(item => (
                            <article
                                key={item.id}
                                className="group overflow-hidden rounded-xl border border-border bg-background"
                            >
                                <div className="relative aspect-[4/3] bg-secondary">
                                    {item.image ? (
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            loading="lazy"
                                            decoding="async"
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex size-full items-center justify-center text-slate-gray">
                                            <CookingPot className="size-10 opacity-40" />
                                        </div>
                                    )}
                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-4 text-white">
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <Badge
                                                variant={
                                                    item.available
                                                        ? "success"
                                                        : "warning"
                                                }
                                                className="cursor-pointer"
                                                onClick={() => {
                                                    void handleToggleAvailability(
                                                        item,
                                                    );
                                                }}
                                            >
                                                {item.available
                                                    ? t("active")
                                                    : t("soldOut")}
                                            </Badge>
                                            <span className="text-[12px] text-white/70">
                                                {item.category}
                                            </span>
                                        </div>
                                        <h2 className="text-[22px] leading-tight font-semibold">
                                            {item.name}
                                        </h2>
                                        <p
                                            className="mt-1.5 line-clamp-2 text-[13px] text-white/75"
                                            title={
                                                item.description || undefined
                                            }
                                        >
                                            {item.description}
                                        </p>
                                        {item.modifierGroups.length > 0 ? (
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {item.modifierGroups.map(
                                                    group => (
                                                        <span
                                                            key={group.id}
                                                            className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm"
                                                        >
                                                            {group.name}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                        ) : null}
                                        <div className="mt-4 flex items-center justify-between gap-3">
                                            <p className="text-[16px] font-semibold">
                                                {formatEtb(item.price)}
                                            </p>
                                            <div className="flex items-center gap-1 text-[12px] text-white/70">
                                                <Clock className="size-3.5" />
                                                <span>
                                                    ~
                                                    {
                                                        item.expectedPreparationMinutes
                                                    }
                                                    m
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    handleOpenDetail(item);
                                                }}
                                                className="flex items-center gap-1 text-[12px] font-medium text-white/80 hover:text-white"
                                            >
                                                <Eye className="size-3.5" />
                                                {t("details")}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    handleOpenEdit(item);
                                                }}
                                                className="flex items-center gap-1 text-[12px] font-medium text-white hover:underline"
                                            >
                                                <Edit3 className="size-3.5" />
                                                {t("edit")}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    setDeletingItem(item);
                                                }}
                                                className="flex items-center gap-1 text-[12px] font-medium text-rose-400 hover:text-rose-300 hover:underline"
                                            >
                                                <Trash2 className="size-3.5" />
                                                {t("delete")}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        ))}

                        {menuItems.length === 0 ? (
                            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
                                <CookingPot className="size-10 text-muted-foreground/60" />
                                <h3 className="mt-3 text-[15px] text-foreground">
                                    {t("noMenuItemsFound")}
                                </h3>
                                <p className="mt-1 text-[13px] text-muted-foreground">
                                    {searchQuery
                                        ? t("noDishesMatch", {
                                              query: searchQuery,
                                          })
                                        : t("noItemsForStation")}
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleOpenAdd}
                                    className="mt-4"
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    {t("addNewDish")}
                                </Button>
                            </div>
                        ) : null}
                    </div>

                    {totalPages > 1 ? (
                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[12px] text-muted-foreground">
                            <span>
                                {t("menuPagination", {
                                    page,
                                    totalPages,
                                    total:
                                        data?.pagination?.total ??
                                        menuItems.length,
                                })}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={page <= 1}
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                    className="h-7 gap-1 rounded-full px-2.5 text-[11px] font-normal"
                                >
                                    <ChevronLeft className="size-3.5" />
                                    <span>{tCommon("prev")}</span>
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={page >= totalPages}
                                    onClick={() =>
                                        setPage(p =>
                                            Math.min(totalPages, p + 1),
                                        )
                                    }
                                    className="h-7 gap-1 rounded-full px-2.5 text-[11px] font-normal"
                                >
                                    <span>{tCommon("next")}</span>
                                    <ChevronRight className="size-3.5" />
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </div>
            ) : null}

            <AddMenuItemSheet
                isOpen={sheetOpen}
                initialItem={editingItem}
                onClose={() => {
                    setSheetOpen(false);
                    setEditingItem(null);
                }}
            />

            <CreateModifierGroupSheet
                isOpen={modifierSheetOpen}
                onClose={() => setModifierSheetOpen(false)}
            />

            <MenuScanSheet
                isOpen={scanSheetOpen}
                onClose={() => setScanSheetOpen(false)}
            />

            <MenuItemDetailSheet
                item={currentDetailItem}
                isOpen={Boolean(currentDetailItem)}
                onClose={() => setDetailItem(null)}
                onEdit={item => {
                    setDetailItem(null);
                    handleOpenEdit(item);
                }}
                onDelete={item => {
                    setDeletingItem(item);
                }}
                onToggleAvailability={item => {
                    void handleToggleAvailability(item);
                }}
            />

            {/* Confirmation Modal for Delete */}
            {deletingItem ? (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-sm space-y-4 rounded-2xl border border-hairline bg-card p-5 shadow-xl animate-in fade-in zoom-in duration-200">
                        <div>
                            <h3 className="text-[15px] font-semibold text-foreground">
                                {t("deleteMenuItem")}
                            </h3>
                            <p className="mt-2 text-[13px] leading-relaxed text-slate-gray">
                                {t("deleteConfirmBody", {
                                    name: deletingItem.name,
                                })}
                            </p>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                variant="ghost"
                                onClick={() => setDeletingItem(null)}
                                className="h-9 rounded-lg text-[13px]"
                            >
                                {t("cancel")}
                            </Button>
                            <Button
                                onClick={() =>
                                    void handleDeleteMenuItem(deletingItem)
                                }
                                className="h-9 rounded-lg bg-rose-600 px-5 text-[13px] text-white hover:bg-rose-700"
                            >
                                {t("delete")}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
            {hoveredDesc ? (
                <div
                    className="pointer-events-none fixed z-50 max-w-sm rounded-xl border border-hairline bg-popover/95 p-3 text-[12px] text-popover-foreground shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
                    style={{
                        top: Math.min(
                            hoveredDesc.y,
                            typeof window !== "undefined"
                                ? window.innerHeight - 150
                                : hoveredDesc.y,
                        ),
                        left: Math.max(
                            12,
                            Math.min(
                                hoveredDesc.x,
                                typeof window !== "undefined"
                                    ? window.innerWidth - 360
                                    : hoveredDesc.x,
                            ),
                        ),
                    }}
                >
                    <p className="mb-1 text-[11px] font-semibold text-foreground">
                        {hoveredDesc.name}
                    </p>
                    <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-slate-gray">
                        {hoveredDesc.text}
                    </p>
                </div>
            ) : null}
        </DashboardFrame>
    );
}
