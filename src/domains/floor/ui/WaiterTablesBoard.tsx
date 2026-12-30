"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useMemo, useState } from "react";
import {
    AlertCircle,
    Armchair,
    ArrowRight,
    BellRing,
    ChefHat,
    ChevronDown,
    Sparkles,
    TrendingUp,
} from "lucide-react";
import { useAppSelector } from "@/context/hooks";
import {
    useStartTableSessionMutation,
    useWaiterTablesQuery,
} from "@/context/services/floorApi";
import { Link, useRouter } from "@/i18n/navigation";
import { useShowFloorTableImages } from "@/domains/floor/application/floorUiPrefs";
import FloorLocationSections from "@/domains/floor/ui/FloorLocationSections";
import FloorTableCard from "@/domains/floor/ui/FloorTableCard";
import { tableNumber } from "@/domains/floor/application/groupFloor";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { FloorGridSkeleton } from "@/components/custom/molecules/Skeletons";

type TableFilter = "all" | "mine" | "free" | "ready";

export default function WaiterTablesBoard({
    hideIntro = false,
}: {
    hideIntro?: boolean;
}) {
    const tWaiter = useTranslations("waiter");
    const session = useAppSelector(state => state.identity.session);
    const rosterMode = session?.waiterFloorMode === "ROSTER";
    const clockedIn = Boolean(session?.shiftSessionId);
    const canWorkFloor = rosterMode || clockedIn;
    const polling = usePollingOptions("live");
    const { data, isLoading, isError } = useWaiterTablesQuery("all", polling);
    const [startSession] = useStartTableSessionMutation();
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<TableFilter>("all");
    const [statsExpanded, setStatsExpanded] = useState(false);
    const [showTableImages] = useShowFloorTableImages();
    const router = useRouter();

    const tables = useMemo(() => data?.data ?? [], [data?.data]);
    const locations = useMemo(() => data?.locations ?? [], [data?.locations]);

    const mine = useMemo(() => tables.filter(table => table.mine), [tables]);
    const freeTables = useMemo(
        () =>
            tables.filter(
                table =>
                    !table.tableSessionId &&
                    (table.openSessionCount ?? 0) === 0,
            ),
        [tables],
    );
    const readyTables = useMemo(
        () => tables.filter(table => table.readyItemCount > 0),
        [tables],
    );

    const readyCount = mine.reduce(
        (sum, table) => sum + table.readyItemCount,
        0,
    );
    const cookingCount = mine.reduce(
        (sum, table) => sum + table.cookingItemCount,
        0,
    );

    // Filter tables based on active tab
    const visibleTables = useMemo(() => {
        if (filter === "mine") return mine;
        if (filter === "free") return freeTables;
        if (filter === "ready") return readyTables;
        return tables;
    }, [filter, tables, mine, freeTables, readyTables]);

    async function openTable(tableId: string, occupied: boolean) {
        setError("");
        if (!occupied) {
            if (!canWorkFloor) {
                const message = tWaiter("clockInBeforeTable");
                setError(message);
                toast.error(message);
                return;
            }
            setBusyId(tableId);
            try {
                await startSession({ tableId }).unwrap();
                toast.success(tWaiter("tableOpened"));
            } catch (err) {
                const message = floorActionError(err, tWaiter);
                setError(message);
                toast.error(message);
                setBusyId(null);
                return;
            }
            setBusyId(null);
        }
        router.push(`/waiter/tables/${tableId}`);
    }

    return (
        <div className="space-y-3 pb-12 animate-in fade-in duration-150 sm:space-y-4">
            {hideIntro ? null : (
                <>
                    {/* Floor stats — collapsed strip by default; tap to expand cards */}
                    <div className="space-y-1.5">
                        <button
                            type="button"
                            onClick={() => setStatsExpanded(v => !v)}
                            aria-expanded={statsExpanded}
                            className={cn(
                                "flex w-full items-center gap-2 rounded-xl border border-hairline bg-card px-2.5 py-1.5 text-left transition-colors hover:bg-secondary/40",
                                readyCount > 0 &&
                                    "border-emerald-500/35 bg-emerald-500/[0.04]",
                            )}
                        >
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold text-muted-foreground sm:text-[12px]">
                                <span className="inline-flex items-center gap-1 text-brand">
                                    <Armchair className="size-3" />
                                    <span>{tWaiter("statsStripMy")}</span>
                                    <span className="ml-0.5 tabular-nums">
                                        {mine.length}
                                    </span>
                                </span>
                                <span className="text-border">·</span>
                                <span
                                    className={cn(
                                        "inline-flex items-center gap-1",
                                        readyCount > 0
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : undefined,
                                    )}
                                >
                                    <BellRing className="size-3" />
                                    <span>{tWaiter("statsStripReady")}</span>
                                    <span className="ml-0.5 tabular-nums">
                                        {readyCount}
                                    </span>
                                </span>
                                <span className="text-border">·</span>
                                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                    <ChefHat className="size-3" />
                                    <span>{tWaiter("statsStripCooking")}</span>
                                    <span className="ml-0.5 tabular-nums">
                                        {cookingCount}
                                    </span>
                                </span>
                                <span className="hidden text-border sm:inline">
                                    ·
                                </span>
                                <span className="hidden items-center gap-1 sm:inline-flex">
                                    <TrendingUp className="size-3 text-sky-500" />
                                    <span>{tWaiter("statsStripSales")}</span>
                                    <span className="ml-0.5 tabular-nums">
                                        {formatEtb(0)}
                                    </span>
                                </span>
                            </div>
                            <ChevronDown
                                className={cn(
                                    "size-4 shrink-0 text-muted-foreground transition-transform",
                                    statsExpanded && "rotate-180",
                                )}
                            />
                        </button>

                        {statsExpanded ? (
                            <div className="grid grid-cols-2 gap-1.5 sm:gap-3 lg:grid-cols-4">
                                <MetricTile
                                    icon={
                                        <Armchair className="size-3.5 text-brand sm:size-5" />
                                    }
                                    label={tWaiter("myTables")}
                                    value={String(mine.length)}
                                    hint={tWaiter("totalOnFloor", {
                                        count: tables.length,
                                    })}
                                    tone="brand"
                                />
                                <MetricTile
                                    icon={
                                        <BellRing className="size-3.5 text-emerald-500 sm:size-5" />
                                    }
                                    label={tWaiter("readyToServe")}
                                    value={String(readyCount)}
                                    hint={
                                        readyCount > 0
                                            ? tWaiter("itemsWaiting")
                                            : tWaiter("allServed")
                                    }
                                    tone={readyCount > 0 ? "ready" : "default"}
                                    highlight={readyCount > 0}
                                />
                                <MetricTile
                                    icon={
                                        <ChefHat className="size-3.5 text-amber-500 sm:size-5" />
                                    }
                                    label={tWaiter("stillCooking")}
                                    value={String(cookingCount)}
                                    hint={tWaiter("inKitchenStations")}
                                    tone="amber"
                                />
                                <MetricTile
                                    icon={
                                        <TrendingUp className="size-3.5 text-sky-500 sm:size-5" />
                                    }
                                    label={tWaiter("shiftSales")}
                                    value={formatEtb(0)}
                                    hint={tWaiter("currentShift")}
                                    tone="default"
                                />
                            </div>
                        ) : null}
                    </div>

                    {/* INTERACTIVE FILTER TABS */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
                        <FilterButton
                            label={tWaiter("allTables")}
                            count={tables.length}
                            active={filter === "all"}
                            onClick={() => setFilter("all")}
                        />
                        <FilterButton
                            label={tWaiter("myTables")}
                            count={mine.length}
                            active={filter === "mine"}
                            onClick={() => setFilter("mine")}
                            dotColor="bg-brand"
                        />
                        <FilterButton
                            label={tWaiter("vacant")}
                            count={freeTables.length}
                            active={filter === "free"}
                            onClick={() => setFilter("free")}
                            dotColor="bg-emerald-500"
                        />
                        {readyTables.length > 0 ? (
                            <FilterButton
                                label={tWaiter("readyToServe")}
                                count={readyTables.length}
                                active={filter === "ready"}
                                onClick={() => setFilter("ready")}
                                dotColor="bg-emerald-500"
                                pulse
                            />
                        ) : null}
                    </div>
                </>
            )}

            {/* Clock-in Warning Alert Banner (SHIFT mode only) */}
            {!rosterMode && !clockedIn ? (
                <div className="flex items-center justify-between gap-3 rounded-[16px] border border-amber-500/30 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                            <AlertCircle className="size-5" />
                        </div>
                        <div>
                            <p className="text-[14px] font-bold">
                                {tWaiter("notClockedIn")}
                            </p>
                            <p className="text-[12.5px] opacity-80">
                                {tWaiter("clockInPrompt")}
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/waiter/shift"
                        className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700"
                    >
                        <span>{tWaiter("clockIn")}</span>
                        <ArrowRight className="size-3" />
                    </Link>
                </div>
            ) : null}

            {error ? (
                <div className="rounded-[14px] border border-destructive-border bg-destructive-soft p-3 text-[13px] font-medium text-destructive">
                    {error}
                </div>
            ) : null}

            {isLoading ? (
                <FloorGridSkeleton />
            ) : isError ? (
                <div className="rounded-[16px] border border-destructive-border bg-destructive-soft p-6 text-center text-destructive">
                    <p className="font-semibold">
                        {tWaiter("couldNotLoadTables")}
                    </p>
                </div>
            ) : visibleTables.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-slate-gray">
                    <Sparkles className="size-8 opacity-40 text-brand" />
                    <p className="text-[15px] font-semibold text-foreground">
                        {tWaiter("noTablesInView")}
                    </p>
                    <p className="text-[13px]">{tWaiter("switchFilterTabs")}</p>
                </div>
            ) : (
                <FloorLocationSections
                    tables={visibleTables}
                    locations={locations}
                    renderTable={table => {
                        const openCount =
                            table.openSessionCount ??
                            (table.tableSessionId ? 1 : 0);
                        const free = !table.tableSessionId && openCount === 0;
                        const multiCustomerSummary =
                            openCount > 1
                                ? tWaiter("customersCountFmt", {
                                      count: openCount,
                                  })
                                : table.customerName?.trim() || null;
                        const sessionNamesLine =
                            openCount > 1 && table.sessions?.length
                                ? table.sessions
                                      .map(
                                          (s, idx) =>
                                              s.customerName ||
                                              `Customer ${idx + 1}`,
                                      )
                                      .join(", ")
                                : null;
                        const badge = free
                            ? {
                                  label: tWaiter("vacant"),
                                  tone: "free" as const,
                              }
                            : table.mine
                              ? {
                                    label: tWaiter("myTables"),
                                    tone: "mine" as const,
                                }
                              : {
                                    label: tWaiter("server"),
                                    tone: "other" as const,
                                };
                        const footerLeft = free
                            ? tWaiter("available")
                            : table.readyItemCount > 0
                              ? tWaiter("readyCountFmt", {
                                    count: table.readyItemCount,
                                })
                              : table.sessionStatus === "BILL_REQUESTED"
                                ? tWaiter("billRequested")
                                : table.cookingItemCount > 0
                                  ? tWaiter("cookingCountFmt", {
                                        count: table.cookingItemCount,
                                    })
                                  : table.mine
                                    ? tWaiter("inService")
                                    : tWaiter("taken");

                        return (
                            <FloorTableCard
                                key={table.tableId}
                                tableNumber={tableNumber(table)}
                                location={table.locationName}
                                badge={badge}
                                waiter={free ? null : table.waiterName}
                                note={sessionNamesLine}
                                extraStatus={multiCustomerSummary}
                                isVip={table.effectiveVip}
                                showImage={showTableImages}
                                footerLeft={footerLeft}
                                footerAction={
                                    busyId === table.tableId
                                        ? tWaiter("opening")
                                        : free
                                          ? tWaiter("takeTable")
                                          : table.mine
                                            ? tWaiter("manageTable")
                                            : tWaiter("viewTable")
                                }
                                onClick={() => {
                                    void openTable(table.tableId, !free);
                                }}
                            />
                        );
                    }}
                />
            )}
        </div>
    );
}

function MetricTile({
    icon,
    label,
    value,
    hint,
    tone = "default",
    highlight = false,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    hint: string;
    tone?: "default" | "brand" | "amber" | "ready";
    highlight?: boolean;
}) {
    return (
        <div
            className={cn(
                "relative flex flex-col justify-between overflow-hidden rounded-[12px] border bg-card p-2 transition-all duration-150 hover:shadow-subtle sm:rounded-[18px] sm:p-4",
                highlight
                    ? "border-emerald-500/40 bg-emerald-500/[0.04] ring-1 ring-emerald-500/20"
                    : "border-hairline",
            )}
        >
            <div className="flex items-center justify-between gap-1 sm:gap-2">
                <span className="truncate text-[10px] font-medium text-slate-gray sm:text-[11.5px]">
                    {label}
                </span>
                <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary/70 sm:size-7">
                    {icon}
                </div>
            </div>
            <div className="mt-1.5 sm:mt-2.5">
                <p
                    className={cn(
                        "text-[15px] font-semibold leading-none sm:text-[18px]",
                        tone === "brand"
                            ? "text-brand"
                            : tone === "ready"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : tone === "amber"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-foreground",
                    )}
                >
                    {value}
                </p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-slate-gray sm:mt-1 sm:text-[11.5px]">
                    {hint}
                </p>
            </div>
        </div>
    );
}

function FilterButton({
    label,
    count,
    active,
    onClick,
    dotColor,
    pulse = false,
}: {
    label: string;
    count: number;
    active: boolean;
    onClick: () => void;
    dotColor?: string;
    pulse?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all duration-150",
                active
                    ? "bg-foreground text-background shadow-xs"
                    : "border border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
            )}
        >
            {dotColor ? (
                <span
                    className={cn(
                        "size-2 rounded-full",
                        dotColor,
                        pulse && "animate-ping",
                    )}
                />
            ) : null}
            <span>{label}</span>
            <span
                className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10.5px] font-bold",
                    active
                        ? "bg-background/20 text-background"
                        : "bg-secondary text-slate-gray",
                )}
            >
                {count}
            </span>
        </button>
    );
}

function floorActionError(error: unknown, tWaiter: (key: string) => string) {
    if (error && typeof error === "object" && "data" in error) {
        const data = (
            error as {
                data?: {
                    code?: string;
                    errors?: { table?: string; shift?: string };
                };
            }
        ).data;
        if (data?.code === "TABLE_NOT_ASSIGNED") {
            return tWaiter("tableAssignedOther");
        }
        if (
            data?.code === "TABLE_NOT_AVAILABLE" ||
            data?.errors?.table === "TABLE_NOT_AVAILABLE"
        ) {
            return tWaiter("tableAlreadyTaken");
        }
        if (data?.errors?.table === "TABLE_NOT_ASSIGNED") {
            return tWaiter("tableAssignedOther");
        }
        if (data?.code === "SHIFT_REQUIRED" || data?.errors?.shift) {
            return tWaiter("clockInBeforeTable");
        }
    }
    return tWaiter("couldNotOpenTable");
}
