import Image from "next/image";
import {
    ChevronDown,
    ChevronRight,
    LayoutGrid,
    MapPin,
    Pencil,
    Table2,
    Trash2,
    X,
} from "lucide-react";
import { ManagerDiningTableCard } from "@/domains/floor/ui/ManagerDiningTableCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { type FloorConfigState } from "./useFloorConfig";

export default function FloorLocations({ floor }: { floor: FloorConfigState }) {
    const {
        t,
        tDetail,
        tCommon,
        basePath,
        locations,
        confirmPlaceId,
        setConfirmPlaceId,
        confirmTableId,
        setConfirmTableId,
        viewMode,
        selectedTableIds,
        setSelectedTableIds,
        setBulkDeleteOpen,
        collapsedPlaceIds,
        handleSetViewMode,
        togglePlaceCollapsed,
        expandAllPlaces,
        collapseAllPlaces,
        totals,
        onTogglePlaceVip,
        toggleTableSelected,
        togglePlaceSelection,
        openEdit,
        onDeleteTable,
        onDeletePlace,
        saving,
    } = floor;
    return (
        <>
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
                                    ? t("unassignedTablesCount", {
                                          count: totals.unassigned,
                                      })
                                    : t("allTablesAssigned")}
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
                                    title={t("cardsViewTitle")}
                                >
                                    <LayoutGrid className="size-3.5" />
                                    <span className="hidden sm:inline">
                                        {t("cardsLabel")}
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
                                    title={t("tableViewTitle")}
                                >
                                    <Table2 className="size-3.5" />
                                    <span className="hidden sm:inline">
                                        {tCommon("table")}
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
                                                            {t("selectHeader")}
                                                        </span>
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        {tCommon("table")}
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        {tCommon("status")}
                                                    </th>
                                                    <th className="px-4 py-3 text-right">
                                                        {t("actionsHeader")}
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
        </>
    );
}
