"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Table2, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFloorTablesQuery } from "@/context/services/floorApi";
import { useShowFloorTableImages } from "@/domains/floor/application/floorUiPrefs";
import { tableNumber } from "@/domains/floor/application/groupFloor";
import FloorLocationSections from "@/domains/floor/ui/FloorLocationSections";
import FloorTableCard from "@/domains/floor/ui/FloorTableCard";
import ManagerTablesTableView from "@/domains/floor/ui/ManagerTablesTableView";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default function ManagerTablesBoard() {
    const t = useTranslations("managerTables");
    const tDetail = useTranslations("managerTableDetail");
    const tCommon = useTranslations("common");
    const router = useRouter();
    const pathname = usePathname();
    const basePath = pathname.startsWith("/owner/") ? "/owner" : "/manager";
    const polling = usePollingOptions("live");
    const { data, isLoading, isError } = useFloorTablesQuery(
        undefined,
        polling,
    );
    const tables = useMemo(() => data?.data ?? [], [data?.data]);
    const locations = data?.locations ?? [];

    const [statusFilter, setStatusFilter] = useState<
        "all" | "occupied" | "available"
    >("all");
    const [waiterFilter, setWaiterFilter] = useState("all");
    const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
    const [showTableImages] = useShowFloorTableImages();

    useEffect(() => {
        try {
            const saved = localStorage.getItem("fanaye_manager_tables_view");
            if (saved === "cards" || saved === "table") {
                setViewMode(saved);
            }
        } catch {
            // ignore localStorage error
        }
    }, []);

    const handleSetViewMode = (mode: "cards" | "table") => {
        setViewMode(mode);
        try {
            localStorage.setItem("fanaye_manager_tables_view", mode);
        } catch {
            // ignore
        }
    };

    const stats = useMemo(() => {
        const occupied = tables.filter(table => table.tableSessionId);
        const waiters = new Set(
            occupied
                .map(table => table.primaryWaiterMembershipId)
                .filter(Boolean),
        );
        return {
            total: tables.length,
            occupiedCount: occupied.length,
            availableCount: tables.length - occupied.length,
            occupancyRate:
                tables.length > 0
                    ? Math.round((occupied.length / tables.length) * 100)
                    : 0,
            totalGuests: occupied.reduce(
                (sum, table) => sum + (table.guestCount ?? 0),
                0,
            ),
            activeWaitersCount: waiters.size,
        };
    }, [tables]);

    const waiterOptions = useMemo(() => {
        const map = new Map<string, string>();
        for (const table of tables) {
            if (table.assignedWaiterMembershipId && table.assignedWaiterName) {
                map.set(
                    table.assignedWaiterMembershipId,
                    table.assignedWaiterName,
                );
            }
            if (table.primaryWaiterMembershipId && table.waiterName) {
                map.set(table.primaryWaiterMembershipId, table.waiterName);
            }
        }
        return [...map.entries()].map(([id, name]) => ({ id, name }));
    }, [tables]);

    const filteredTables = tables.filter(table => {
        const occupied = Boolean(table.tableSessionId);
        if (statusFilter === "occupied" && !occupied) return false;
        if (statusFilter === "available" && occupied) return false;
        if (waiterFilter !== "all") {
            return (
                table.assignedWaiterMembershipId === waiterFilter ||
                table.primaryWaiterMembershipId === waiterFilter
            );
        }
        return true;
    });

    if (isLoading) {
        return <p className="text-slate-gray">{t("loadingFloor")}</p>;
    }
    if (isError) {
        return <p className="text-red-600">{t("loadTablesError")}</p>;
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 md:grid-cols-4 lg:grid-cols-5">
                <div className="rounded-[16px] border border-hairline bg-card p-4">
                    <p className="text-[13px] font-medium text-slate-gray">
                        {t("occupiedTables")}
                    </p>
                    <p className="mt-2 text-[26px] font-semibold">
                        {stats.occupiedCount}{" "}
                        <span className="text-[16px] font-normal text-slate-gray">
                            / {stats.total}
                        </span>
                    </p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("percentFull", { rate: stats.occupancyRate })}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card p-4">
                    <p className="text-[13px] font-medium text-slate-gray">
                        {t("availableTables")}
                    </p>
                    <p className="mt-2 text-[26px] font-semibold">
                        {stats.availableCount}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[13px] font-medium text-slate-gray">
                            {t("waitersOnFloor")}
                        </p>
                        <User className="size-4 text-slate-gray" />
                    </div>
                    <p className="mt-2 text-[26px] font-semibold">
                        {stats.activeWaitersCount}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card p-4">
                    <p className="text-[13px] font-medium text-slate-gray">
                        {t("guestsSeated")}
                    </p>
                    <p className="mt-2 text-[26px] font-semibold text-primary">
                        {stats.totalGuests}
                    </p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("runningTabsHint")}
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-[16px] border border-hairline bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                    {(
                        [
                            ["all", t("allTables", { count: stats.total })],
                            [
                                "occupied",
                                t("occupiedFilter", {
                                    count: stats.occupiedCount,
                                }),
                            ],
                            [
                                "available",
                                t("availableFilter", {
                                    count: stats.availableCount,
                                }),
                            ],
                        ] as const
                    ).map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setStatusFilter(id)}
                            className={cn(
                                "rounded-full px-3.5 py-1.5 text-[12px] font-semibold",
                                statusFilter === id
                                    ? "bg-foreground text-background"
                                    : "text-slate-gray hover:bg-secondary",
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <select
                        value={waiterFilter}
                        onChange={e => setWaiterFilter(e.target.value)}
                        className="rounded-full border border-hairline bg-surface-ivory px-3 py-1.5 text-[12px] font-medium outline-none"
                    >
                        <option value="all">{t("allServers")}</option>
                        {waiterOptions.map(waiter => (
                            <option key={waiter.id} value={waiter.id}>
                                {waiter.name}
                            </option>
                        ))}
                    </select>

                    {/* View Switcher: Cards vs Table with localStorage persistence */}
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

            {viewMode === "table" ? (
                <ManagerTablesTableView
                    tables={filteredTables}
                    locations={locations}
                    onSelectTable={id =>
                        router.push(`${basePath}/tables/${id}`)
                    }
                    labels={{
                        table: tCommon("table"),
                        location: t("zoneLocationHeader"),
                        status: tCommon("status"),
                        server:
                            t("assignedServerFallback") || "Assigned Server",
                        orderStatus: t("orderProgressHeader"),
                        guests: t("guestsHeader"),
                        action: t("actionHeader"),
                        viewDetail: tDetail("viewDetail"),
                        available: t("available"),
                        occupied: t("occupied"),
                        vipBadge: "VIP",
                        unassigned: t("noWaiterAssigned"),
                    }}
                />
            ) : (
                <FloorLocationSections
                    tables={filteredTables}
                    locations={locations}
                    renderTable={table => {
                        const openCount =
                            table.openSessionCount ??
                            (table.tableSessionId ? 1 : 0);
                        const occupied =
                            Boolean(table.tableSessionId) || openCount > 0;
                        const multiCustomerSummary =
                            openCount > 1
                                ? t("customersCountFmt", {
                                      count: openCount,
                                  })
                                : table.customerName?.trim() || null;
                        const footerLeft = !occupied
                            ? t("available")
                            : table.readyItemCount > 0
                              ? t("readyCount", { count: table.readyItemCount })
                              : table.cookingItemCount > 0
                                ? t("cookingCount", {
                                      count: table.cookingItemCount,
                                  })
                                : (table.sessionStatus ?? t("open"));

                        return (
                            <FloorTableCard
                                key={table.tableId}
                                tableNumber={tableNumber(table)}
                                location={table.locationName}
                                isVip={table.effectiveVip}
                                showImage={showTableImages}
                                badge={
                                    occupied
                                        ? {
                                              label: t("occupied"),
                                              tone: "occupied",
                                          }
                                        : {
                                              label: t("available"),
                                              tone: "available",
                                          }
                                }
                                waiter={
                                    occupied
                                        ? table.waiterName
                                        : table.assignedWaiterName
                                }
                                note={
                                    occupied
                                        ? null
                                        : table.assignedWaiterName
                                          ? t("assignedWaiterNote", {
                                                name: table.assignedWaiterName,
                                            })
                                          : t("noWaiterAssigned")
                                }
                                extraStatus={multiCustomerSummary}
                                total={null}
                                footerLeft={footerLeft}
                                footerAction={tDetail("viewDetail")}
                                onClick={() =>
                                    router.push(
                                        `${basePath}/tables/${table.tableId}`,
                                    )
                                }
                            />
                        );
                    }}
                />
            )}
        </div>
    );
}
