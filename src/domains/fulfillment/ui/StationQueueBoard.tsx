"use client";

import {
    AlertTriangle,
    CheckCircle2,
    Flame,
    Inbox,
    LayoutGrid,
    Table2,
    Boxes,
    History,
    Volume2,
    VolumeX,
} from "lucide-react";
import { type DataTableColumn } from "@/components/custom/organisms/DataTable";
import { useAppSelector } from "@/context/hooks";
import { useCurrentStationQueue } from "@/domains/fulfillment/application/useCurrentStationQueue";
import {
    matchesStationFilter,
    parseQueueFilter,
    parseQueueView,
    queueFilterLabel,
    stationQueueHref,
    type QueueFilter,
} from "@/domains/fulfillment/application/queueFilter";
import StationStatusSelect from "@/domains/fulfillment/ui/StationStatusSelect";
import ChefLoadStrip from "@/domains/fulfillment/ui/ChefLoadStrip";
import TableOrderCard, {
    TableGroupData,
} from "@/domains/fulfillment/ui/TableOrderCard";
import GroupedStationTable, {
    GROUP_PAGE_SIZE,
    ShowMoreGroups,
} from "@/domains/fulfillment/ui/GroupedStationTable";
import { parseServingGroup } from "@/domains/fulfillment/application/servingGroup";
import type { StationRole } from "@/domains/identity/domain/role";
import {
    homePathForRole,
    stationOrderPath,
} from "@/domains/identity/application/homePath";
import {
    stationStateLabel,
    stationTicketExtras,
    type StationTicket,
} from "@/domains/fulfillment/domain/stationTicket";
import { lineTotal } from "@/domains/ordering/application/mapWaiterMenu";
import { formatEtb } from "@/lib/money";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useGetTenantSiteQuery } from "@/context/services/siteApi";
import { cn } from "@/lib/utils";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { StationQueueSkeleton } from "@/components/custom/molecules/Skeletons";
import IssueMaterialsModal from "@/domains/outside-orders/ui/IssueMaterialsModal";
import KitchenMaterialsAuditModal from "@/domains/outside-orders/ui/KitchenMaterialsAuditModal";
import { useListActiveMaterialIssuesQuery } from "@/context/services/outsideOrdersApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { Button } from "@/components/ui/button";
import {
    playKitchenNewOrderChime,
    speakKitchenNewOrders,
} from "@/lib/kitchenSound";
import { toast } from "@/lib/toast";

const STATUS_RANK: Record<string, number> = {
    WAITING_BUTCHER: 0,
    QUEUED: 1,
    ACKNOWLEDGED: 2,
    IN_PREPARATION: 3,
    READY: 4,
    CANNOT_PREPARE: 5,
};

function MaterialsButton({
    ticket,
    compact = false,
}: {
    ticket: StationTicket;
    compact?: boolean;
}) {
    const tQ = useTranslations("stationQueue");
    const [showMaterialsModal, setShowMaterialsModal] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setShowMaterialsModal(true)}
                className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border font-medium transition-colors",
                    compact
                        ? "h-7 px-2.5 text-[11px] border-amber-400/40 bg-amber-500/20 text-amber-100 backdrop-blur-md hover:bg-amber-500/30"
                        : "h-8 px-3 text-xs border-amber-400/60 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950",
                )}
            >
                <Boxes className="size-3.5" />
                {tQ("materialsBtn")}
            </button>

            {showMaterialsModal && (
                <IssueMaterialsModal
                    outsideOrderId={ticket.outsideOrderId}
                    destinationName={ticket.tableDisplayName}
                    onClose={() => setShowMaterialsModal(false)}
                    onSuccess={() => {
                        // Modal will close itself after success
                    }}
                />
            )}
        </>
    );
}

type TicketRow = {
    ticket: StationTicket;
    extras: string;
    receivedAt: number;
    receivedLabel: string;
    waitMinutes: number;
    overdueMinutes: number;
};

function pad(value: number) {
    return String(value).padStart(2, "0");
}

function formatReceived(iso: string | null) {
    if (!iso) return { stamp: 0, label: "—" };
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return { stamp: 0, label: "—" };
    return {
        stamp: date.getTime(),
        label: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`,
    };
}

function formatOverdueMinutes(minutes: number): string {
    if (minutes <= 0) return "—";
    if (minutes < 60) return `+${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remMinutes = minutes % 60;
    if (hours < 24) {
        return remMinutes > 0 ? `+${hours}h ${remMinutes}m` : `+${hours}h`;
    }
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `+${days}d ${remHours}h` : `+${days}d`;
}

function isFreshTicket(ticket: StationTicket) {
    return ticket.state === "QUEUED";
}

function StationQueueBoardInner({ role }: { role: StationRole }) {
    const tQ = useTranslations("stationQueue");
    const tState = useTranslations("stationStates");
    const tFilter = useTranslations("queueFilters");
    const tFloor = useTranslations("floorUi");
    const tStations = useTranslations("stations");
    const tCommon = useTranslations("common");
    const stationName = useAppSelector(
        state => state.identity.session?.stationName,
    );
    const home = homePathForRole(role);
    const pathname = usePathname();
    const router = useRouter();
    const { data: siteRes } = useGetTenantSiteQuery();
    const featureOutsideOrders = siteRes?.data?.featureOutsideOrders !== false;
    const searchParams = useSearchParams();
    const status = parseQueueFilter(searchParams.get("status"));
    const view = parseQueueView(searchParams.get("view"));
    const query = searchParams.get("q") ?? "";
    const { stationId, tickets, counts, isLoading, isError, data, refetch } =
        useCurrentStationQueue(role);
    const { data: stationSettings } = useGetChefSettingsQuery();
    const soundEnabled = stationSettings?.kitchenOrderSoundEnabled ?? false;
    const voiceAnnounceEnabled =
        stationSettings?.kitchenOrderVoiceAnnounceEnabled ?? false;
    const soundPreset = (stationSettings?.kitchenOrderSoundPreset ??
        "chime") as Parameters<typeof playKitchenNewOrderChime>[0];
    const [soundMuted, setSoundMuted] = useState(false);
    const seenIdsRef = useRef<Set<string> | null>(null);

    useEffect(() => {
        if (!tickets || tickets.length === 0) {
            if (seenIdsRef.current === null && !isLoading) {
                seenIdsRef.current = new Set();
            }
            return;
        }
        const currentIds = new Set(tickets.map(t => t.orderItemId));
        if (seenIdsRef.current === null) {
            seenIdsRef.current = currentIds;
            return;
        }
        const newlyQueued = tickets.filter(
            t =>
                t.state === "QUEUED" && !seenIdsRef.current!.has(t.orderItemId),
        );
        seenIdsRef.current = currentIds;

        if (newlyQueued.length === 0) return;

        const alertsOn = soundEnabled || voiceAnnounceEnabled;
        if (!alertsOn) return;

        if (soundEnabled && !soundMuted) {
            playKitchenNewOrderChime(soundPreset);
        }
        if (voiceAnnounceEnabled && !soundMuted) {
            speakKitchenNewOrders(
                newlyQueued.map(t => ({
                    quantity: t.quantity,
                    itemName: t.itemName,
                })),
            );
        }

        const first = newlyQueued[0];
        toast.info(
            newlyQueued.length === 1
                ? tQ("newOrderBannerSingle", {
                      table: first.tableDisplayName,
                  })
                : tQ("newOrderBannerMulti", { count: newlyQueued.length }),
            newlyQueued.length === 1
                ? `${first.quantity}× ${first.itemName}`
                : newlyQueued
                      .slice(0, 3)
                      .map(t => `${t.itemName} (${t.tableDisplayName})`)
                      .join(", "),
        );
    }, [
        tickets,
        isLoading,
        tQ,
        soundEnabled,
        voiceAnnounceEnabled,
        soundMuted,
        soundPreset,
    ]);
    const workflowMode = data?.workflowMode ?? "FULL_PREP";
    const [showMaterialsAuditModal, setShowMaterialsAuditModal] = useState(
        () => searchParams.get("view_materials") === "true",
    );
    const [visibleCards, setVisibleCards] = useState(GROUP_PAGE_SIZE);
    useEffect(() => {
        setVisibleCards(GROUP_PAGE_SIZE);
    }, [status, query]);
    const { data: activeMaterialsRes } = useListActiveMaterialIssuesQuery(
        undefined,
        {
            pollingInterval: 10000,
        },
    );
    const pendingAuditCount = useMemo(() => {
        return (activeMaterialsRes?.data ?? []).filter(
            i => i.status === "RETURNED",
        ).length;
    }, [activeMaterialsRes?.data]);

    useEffect(() => {
        if (searchParams.get("view_materials") === "true") {
            setShowMaterialsAuditModal(true);
        }
    }, [searchParams]);

    const rows: TicketRow[] = tickets
        .filter(ticket => matchesStationFilter(ticket, status))
        .map(ticket => {
            const received = formatReceived(ticket.queuedAt);
            const waitMinutes = Math.floor(ticket.elapsedSeconds / 60);
            const overdueMinutes = Math.max(
                0,
                waitMinutes - ticket.expectedPrepMinutes,
            );
            return {
                ticket,
                extras: stationTicketExtras(ticket),
                receivedAt: received.stamp,
                receivedLabel: received.label,
                waitMinutes,
                overdueMinutes,
            };
        })
        .filter(row => {
            if (!query.trim()) return true;
            const haystack = [
                row.ticket.itemName,
                row.ticket.quantity,
                row.ticket.tableDisplayName,
                row.extras,
                row.ticket.waiter.displayName,
                row.ticket.specialInstruction ?? "",
                stationStateLabel(row.ticket.state),
                stationStateLabel(row.ticket.state, tState),
            ]
                .join(" ")
                .toLowerCase();
            return haystack.includes(query.trim().toLowerCase());
        })
        .sort((a, b) => {
            // Stable by arrival — status changes must not reshuffle cards/rows.
            // Ready tickets sink to the bottom while keeping relative order.
            const aReady = a.ticket.state === "READY" ? 1 : 0;
            const bReady = b.ticket.state === "READY" ? 1 : 0;
            if (aReady !== bReady) return aReady - bReady;
            return b.receivedAt - a.receivedAt;
        });

    function setView(next: "cards" | "table") {
        if (pathname !== home) return;
        router.replace(
            stationQueueHref(home, { status, q: query, view: next }),
        );
    }

    function setFilter(next: QueueFilter) {
        if (pathname !== home) return;
        router.replace(
            stationQueueHref(home, { status: next, q: query, view }),
        );
    }

    const _columns: DataTableColumn<TicketRow>[] = useMemo(
        () => [
            {
                id: "item",
                header: tStations("item"),
                sortValue: row => row.ticket.itemName,
                cell: row => (
                    <div className="flex items-center gap-2">
                        {isFreshTicket(row.ticket) ? (
                            <span className="inline-flex shrink-0 animate-pulse rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                                {tStations("newOrder")}
                            </span>
                        ) : null}
                        <Link
                            href={stationOrderPath(
                                role,
                                row.ticket.orderItemId,
                            )}
                            className="font-semibold text-foreground hover:text-brand"
                        >
                            {row.ticket.itemName}
                        </Link>
                    </div>
                ),
            },
            {
                id: "table",
                header: tCommon("table"),
                sortValue: row =>
                    Number.parseInt(row.ticket.tableDisplayName, 10) || 0,
                cell: row => row.ticket.tableDisplayName,
            },
            {
                id: "qty",
                header: tCommon("qty"),
                sortValue: row => row.ticket.quantity,
                cell: row => row.ticket.quantity,
            },
            {
                id: "extras",
                header: tStations("extras"),
                sortValue: row => row.extras,
                cell: row => {
                    const modifiers = row.ticket.modifiers
                        .map(entry => entry.name)
                        .join(" · ");
                    const { trayLabel, isSharedTray, cleanInstruction } =
                        parseServingGroup(row.ticket.specialInstruction, {
                            trayNumber: number =>
                                tFloor("trayNumber", { number }),
                            sharedTray: tFloor("sharedTray"),
                        });
                    if (!modifiers && !cleanInstruction && !isSharedTray) {
                        return (
                            <span className="text-slate-gray">
                                {tStations("asListed")}
                            </span>
                        );
                    }
                    return (
                        <div className="space-y-1">
                            {isSharedTray ? (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 px-1.5 py-0.2 text-[10.5px] font-bold uppercase tracking-wider">
                                    🍱 {trayLabel}
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded bg-secondary text-slate-gray border border-hairline px-1.5 py-0.2 text-[10px] font-medium uppercase tracking-wider">
                                    🍽️ {tQ("separateChip")}
                                </span>
                            )}
                            {modifiers ? (
                                <p className="text-[13px] text-foreground">
                                    {modifiers}
                                </p>
                            ) : null}
                            {cleanInstruction ? (
                                <p className="text-[12px] font-semibold text-amber-700 dark:text-amber-300">
                                    {tStations("notePrefix")}:{" "}
                                    {cleanInstruction}
                                </p>
                            ) : null}
                        </div>
                    );
                },
            },
            {
                id: "status",
                header: tCommon("status"),
                sortValue: row => STATUS_RANK[row.ticket.state] ?? 99,
                hideable: false,
                cell: row => (
                    <StationStatusSelect
                        ticket={row.ticket}
                        workflowMode={workflowMode}
                    />
                ),
            },
            {
                id: "waiter",
                header: tCommon("staff"),
                sortValue: row => row.ticket.waiter.displayName,
                cell: row => {
                    const isCall = row.ticket.tableDisplayName
                        .toLowerCase()
                        .startsWith("call");
                    return (
                        <span className="inline-flex flex-col leading-tight">
                            <span>{row.ticket.waiter.displayName}</span>
                            {isCall ? (
                                <span className="text-[11px] font-medium text-slate-gray">
                                    {tQ("dispatcherRole")}
                                </span>
                            ) : null}
                        </span>
                    );
                },
            },
            {
                id: "received",
                header: tStations("received"),
                sortValue: row => row.receivedAt,
                cell: row => (
                    <span className="text-slate-gray">{row.receivedLabel}</span>
                ),
            },
            {
                id: "prep",
                header: tStations("prep"),
                sortValue: row => row.ticket.expectedPrepMinutes,
                defaultHidden: true,
                cell: row => `${row.ticket.expectedPrepMinutes}m`,
            },
            {
                id: "overdue",
                header: tStations("overdue"),
                sortValue: row => row.overdueMinutes,
                cell: row =>
                    row.overdueMinutes > 0 ? (
                        <span className="font-normal text-destructive">
                            {formatOverdueMinutes(row.overdueMinutes)}
                        </span>
                    ) : (
                        <span className="text-slate-gray">—</span>
                    ),
            },
            {
                id: "amount",
                header: tStations("amount"),
                sortValue: row =>
                    lineTotal(
                        row.ticket.unitPrice,
                        row.ticket.quantity,
                        row.ticket.modifiers,
                    ),
                defaultHidden: true,
                cell: row =>
                    formatEtb(
                        lineTotal(
                            row.ticket.unitPrice,
                            row.ticket.quantity,
                            row.ticket.modifiers,
                        ),
                    ),
            },
            {
                id: "materials",
                header: tQ("materialsCol"),
                sortValue: () => 0,
                hideable: true,
                cell: row => {
                    if (!row.ticket.outsideOrderId) {
                        return (
                            <span className="text-slate-gray text-xs">—</span>
                        );
                    }
                    return <MaterialsButton ticket={row.ticket} />;
                },
            },
        ],
        [role, tStations, tCommon, tQ, tFloor, workflowMode],
    );

    // Group tickets into Table Order Cards (Option A) - Must be before early returns for React Hook rules
    const tableGroups = useMemo(() => {
        const map = new Map<string, TableGroupData>();
        for (const row of rows) {
            const t = row.ticket;
            const key =
                t.tableSessionId || t.outsideOrderId || t.tableDisplayName;
            let group = map.get(key);
            if (!group) {
                group = {
                    key,
                    tableDisplayName: t.tableDisplayName,
                    waiterName: t.waiter?.displayName || tQ("serverFallback"),
                    tableSessionId: t.tableSessionId,
                    outsideOrderId: t.outsideOrderId,
                    maxElapsedSeconds: 0,
                    isDelayed: false,
                    hasFresh: false,
                    tray1Items: [],
                    tray2Items: [],
                    tray3Items: [],
                    separateItems: [],
                    allTickets: [],
                };
                map.set(key, group);
            }
            group.allTickets.push(t);
            if (t.elapsedSeconds > group.maxElapsedSeconds) {
                group.maxElapsedSeconds = t.elapsedSeconds;
            }
            if (t.delayed) group.isDelayed = true;
            if (isFreshTicket(t)) group.hasFresh = true;

            const parsed = parseServingGroup(t.specialInstruction);
            if (
                parsed.rawTray?.toLowerCase().includes("1") ||
                parsed.rawTray?.toLowerCase().includes("shared")
            ) {
                group.tray1Items.push(t);
            } else if (parsed.rawTray?.toLowerCase().includes("2")) {
                group.tray2Items.push(t);
            } else if (parsed.rawTray?.toLowerCase().includes("3")) {
                group.tray3Items.push(t);
            } else {
                group.separateItems.push(t);
            }
        }
        // Newest order first (matches Cards view); fully-ready tables sink.
        const allReady = (g: TableGroupData) =>
            g.allTickets.every(t => t.state === "READY") ? 1 : 0;
        const newestElapsed = (g: TableGroupData) =>
            Math.min(...g.allTickets.map(t => t.elapsedSeconds));
        return Array.from(map.values()).sort(
            (a, b) =>
                allReady(a) - allReady(b) ||
                newestElapsed(a) - newestElapsed(b),
        );
    }, [rows, tQ]);

    const emptyLabel = tStations("noTickets");

    if (!stationId) {
        return (
            <div className="rounded-[16px] border border-dashed border-hairline bg-card p-8 text-center">
                <p className="text-[15px] font-semibold text-foreground">
                    {tQ("noStationTitle")}
                </p>
                <p className="mt-1 text-[13px] text-slate-gray">
                    {tQ("noStationDesc")}
                </p>
            </div>
        );
    }

    if (isLoading) {
        return <StationQueueSkeleton />;
    }

    if (isError) {
        return (
            <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/5 p-6 text-center">
                <p className="text-[14px] font-medium text-foreground">
                    {tQ("unreachableTitle")}
                </p>
                <p className="mt-1 text-[12px] text-slate-gray">
                    {tQ("unreachableDesc")}
                </p>
                <button
                    type="button"
                    onClick={() => void refetch()}
                    className="mt-3 rounded-full border border-hairline bg-card px-3 py-1.5 text-[12px] font-normal text-foreground hover:bg-secondary"
                >
                    {tQ("retryNow")}
                </button>
            </div>
        );
    }

    if (data?.stationOffline) {
        return (
            <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/5 p-6 text-center">
                <p className="text-[14px] font-medium text-foreground">
                    {tQ("offlineTitle")}
                </p>
                <p className="mt-1 text-[12px] text-slate-gray">
                    {tQ("offlineDesc")}
                </p>
            </div>
        );
    }

    const filterTabs: Array<{
        key: QueueFilter;
        label: string;
        count: number;
        icon: typeof LayoutGrid;
        badgeClass?: string;
    }> = [
        {
            key: "all",
            label: tStations.has("allTickets")
                ? tStations("allTickets")
                : "All tickets",
            count: counts.all,
            icon: LayoutGrid,
        },
        {
            key: "new",
            label: tStations.has("new") ? tStations("new") : "New",
            count: counts.new,
            icon: Inbox,
            badgeClass:
                counts.new > 0 ? "bg-brand text-brand-foreground" : undefined,
        },
        {
            key: "preparing",
            label: tStations.has("preparing")
                ? tStations("preparing")
                : "In progress",
            count: counts.preparing,
            icon: Flame,
            badgeClass:
                counts.preparing > 0
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                    : undefined,
        },
        {
            key: "ready",
            label: tStations.has("ready") ? tStations("ready") : "Ready",
            count: counts.ready,
            icon: CheckCircle2,
            badgeClass:
                counts.ready > 0
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : undefined,
        },
        {
            key: "exceptions",
            label: tStations.has("exceptions")
                ? tStations("exceptions")
                : "Exceptions",
            count: counts.exceptions,
            icon: AlertTriangle,
            badgeClass:
                counts.exceptions > 0
                    ? "bg-destructive-soft text-destructive"
                    : undefined,
        },
    ];

    return (
        <div className="space-y-3 sm:space-y-4">
            <ChefLoadStrip />
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.08em] text-steel-gray uppercase sm:text-[12px]">
                        {data?.stationName ?? stationName ?? tQ("queueEyebrow")}
                    </p>
                    <h1 className="truncate text-[18px] font-normal sm:text-[22px]">
                        {status === "all"
                            ? tQ("allTicketsHeading")
                            : tStations.has(status)
                              ? tStations(status)
                              : queueFilterLabel(status, k => tFilter(k))}
                    </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {(soundEnabled || voiceAnnounceEnabled) && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setSoundMuted(prev => {
                                    const next = !prev;
                                    if (!next) {
                                        if (soundEnabled) {
                                            playKitchenNewOrderChime(
                                                soundPreset,
                                            );
                                        }
                                        if (voiceAnnounceEnabled) {
                                            speakKitchenNewOrders([
                                                {
                                                    quantity: 1,
                                                    itemName: "tibs",
                                                },
                                            ]);
                                        }
                                    }
                                    return next;
                                });
                            }}
                            className={cn(
                                "h-8 sm:h-9 px-2.5 sm:px-3 text-[12px] sm:text-[13px] font-medium border-hairline cursor-pointer",
                                soundMuted
                                    ? "text-muted-foreground"
                                    : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
                            )}
                        >
                            {soundMuted ? (
                                <>
                                    <VolumeX className="size-3.5 sm:size-4 mr-1" />
                                    <span>{tQ("mutedBtn")}</span>
                                </>
                            ) : (
                                <>
                                    <Volume2 className="size-3.5 sm:size-4 mr-1" />
                                    <span>{tQ("soundOnBtn")}</span>
                                </>
                            )}
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/${role}/history`)}
                        className="h-8 sm:h-9 px-2.5 sm:px-3 text-[12px] sm:text-[13px] font-medium border-hairline text-foreground hover:bg-secondary cursor-pointer"
                    >
                        <History className="size-3.5 sm:size-4 mr-1 text-slate-gray" />
                        <span>{tQ("historyBtn")}</span>
                    </Button>
                    {featureOutsideOrders && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/${role}/materials`)}
                            className={cn(
                                "h-8 sm:h-9 px-2.5 sm:px-3 text-[12px] sm:text-[13px] font-medium border-hairline cursor-pointer",
                                pendingAuditCount > 0
                                    ? "border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20"
                                    : "text-foreground hover:bg-secondary",
                            )}
                        >
                            <Boxes className="size-3.5 sm:size-4 mr-1 text-amber-600 dark:text-amber-400" />
                            <span>{tQ("tablewareAuditBtn")}</span>
                            {pendingAuditCount > 0 && (
                                <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-white animate-pulse">
                                    {pendingAuditCount}
                                </span>
                            )}
                        </Button>
                    )}
                    <div className="flex rounded-[10px] border border-hairline bg-card p-0.5 sm:rounded-[12px] sm:p-1">
                        <button
                            type="button"
                            className={cn(
                                "flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-normal sm:gap-1.5 sm:rounded-[10px] sm:px-3 sm:text-[13px] cursor-pointer",
                                view === "cards"
                                    ? "bg-secondary text-foreground"
                                    : "text-slate-gray hover:bg-secondary/70",
                            )}
                            onClick={() => setView("cards")}
                        >
                            <LayoutGrid className="size-3.5 sm:size-4" />
                            {tStations("cards")}
                        </button>
                        <button
                            type="button"
                            className={cn(
                                "flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-normal sm:gap-1.5 sm:rounded-[10px] sm:px-3 sm:text-[13px] cursor-pointer",
                                view === "table"
                                    ? "bg-secondary text-foreground"
                                    : "text-slate-gray hover:bg-secondary/70",
                            )}
                            onClick={() => setView("table")}
                        >
                            <Table2 className="size-3.5 sm:size-4" />
                            {tStations("table")}
                        </button>
                    </div>
                </div>
            </div>

            {/* Tableware Audit Alert Banner if returns are waiting */}
            {featureOutsideOrders && pendingAuditCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-200 animate-in fade-in-50">
                    <div className="flex items-center gap-2">
                        <span className="flex size-2 rounded-full bg-amber-500 animate-ping" />
                        <Boxes className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>
                            {tQ.rich("pendingAuditBannerRich", {
                                count: pendingAuditCount,
                                bold: chunks => <strong>{chunks}</strong>,
                            })}
                        </span>
                    </div>
                    <Button
                        size="sm"
                        onClick={() => router.push(`/${role}/materials`)}
                        className="h-7 px-3 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs cursor-pointer shadow-xs"
                    >
                        {tQ("verifyApproveAuditBtn")}
                    </Button>
                </div>
            )}

            {showMaterialsAuditModal && (
                <KitchenMaterialsAuditModal
                    onClose={() => setShowMaterialsAuditModal(false)}
                />
            )}

            {/* Interactive Top Status Filter - shown on desktop xl+, on tablet/mobile the top bar tabs handle this cleanly */}
            <div className="hidden xl:grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-2.5">
                {filterTabs.map(tab => {
                    const isActive = status === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setFilter(tab.key)}
                            className={cn(
                                "flex items-center justify-between rounded-[14px] border p-2.5 sm:p-3 text-left transition-all cursor-pointer",
                                isActive
                                    ? "border-brand/70 bg-brand-soft text-foreground ring-1 ring-brand/30"
                                    : "border-hairline bg-card hover:bg-secondary/40 text-foreground",
                            )}
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <tab.icon
                                    className={cn(
                                        "size-4 shrink-0",
                                        isActive
                                            ? "text-brand"
                                            : "text-slate-gray",
                                    )}
                                />
                                <span className="truncate text-[12px] sm:text-[13px] font-normal text-foreground">
                                    {tab.label}
                                </span>
                            </div>
                            <span
                                className={cn(
                                    "rounded-full px-2 py-0.5 text-[11px] font-normal",
                                    tab.badgeClass ??
                                        (isActive
                                            ? "bg-brand-soft text-brand"
                                            : "bg-secondary text-slate-gray"),
                                )}
                            >
                                {tab.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {view === "table" ? (
                <GroupedStationTable
                    tableGroups={tableGroups}
                    role={role}
                    workflowMode={workflowMode}
                    emptyLabel={emptyLabel}
                />
            ) : rows.length === 0 ? (
                <div className="rounded-[16px] border border-hairline bg-card p-10 text-center text-slate-gray">
                    {emptyLabel}
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                        {tableGroups.slice(0, visibleCards).map(group => (
                            <TableOrderCard
                                key={group.key}
                                group={group}
                                role={role}
                                workflowMode={workflowMode}
                            />
                        ))}
                    </div>
                    <ShowMoreGroups
                        shown={visibleCards}
                        total={tableGroups.length}
                        onShowMore={() =>
                            setVisibleCards(n => n + GROUP_PAGE_SIZE)
                        }
                    />
                </div>
            )}
        </div>
    );
}

export default function StationQueueBoard({ role }: { role: StationRole }) {
    const tQ = useTranslations("stationQueue");
    return (
        <Suspense
            fallback={
                <div className="rounded-[16px] border border-hairline bg-card p-10 text-slate-gray">
                    {tQ("loadingQueue")}
                </div>
            }
        >
            <StationQueueBoardInner role={role} />
        </Suspense>
    );
}
