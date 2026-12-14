"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    Armchair,
    Banknote,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Coffee,
    LayoutGrid,
    Minus,
    Plus,
    ReceiptText,
    RefreshCw,
    Search,
    ShoppingBag,
    Table2,
    UserCheck,
    X,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppSelector } from "@/context/hooks";
import { useWaiterCashSummaryQuery } from "@/context/services/cashApi";
import { useRequestOutsideOrderBillMutation } from "@/context/services/billingApi";
import {
    useAssignStationDirectOrderWaiterMutation,
    useCreateStationDirectOrderMutation,
    useGetStationDirectContextQuery,
    useGetStationsQuery,
    type StationDirectMenuItem,
    type StationDirectOrderRow,
} from "@/context/services/stationsApi";
import WaiterCashDropPanel from "@/domains/cash/ui/WaiterCashDropPanel";
import WaiterPaymentsPanel from "@/domains/payments/ui/WaiterPaymentsPanel";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { StationRole } from "@/domains/identity/domain/role";

type CounterTab = "order" | "tabs" | "cash";
type TabsViewMode = "cards" | "table";
type TabsStatusFilter = "all" | "open" | "paid";

const TABS_PAGE_SIZE = 8;
const DEFAULT_CHAIR_COUNT = 8;
const MAX_CHAIR_COUNT = 40;

function chairStorageKey(stationId: string) {
    return `restorch.spot-chairs.${stationId}`;
}

function chairLabel(n: number) {
    return `Chair ${n}`;
}

function parseChairNumber(name: string | null | undefined): number | null {
    if (!name) return null;
    const match = /^Chair\s+(\d+)$/i.exec(name.trim());
    if (!match) return null;
    const n = Number(match[1]);
    return Number.isFinite(n) && n > 0 ? n : null;
}

type CartLine = {
    key: string;
    menuItem: StationDirectMenuItem;
    quantity: number;
    modifierOptionIds: string[];
    modifierLabels: string[];
    modifierDelta: number;
    specialInstruction: string;
};

function lineTotal(line: CartLine): number {
    return (Number(line.menuItem.price) + line.modifierDelta) * line.quantity;
}

export default function StationCounterPage({ role }: { role: StationRole }) {
    const t = useTranslations("stationCounter");
    const sessionStationId = useAppSelector(
        state => state.identity.session?.stationId,
    );
    const { data: stations = [] } = useGetStationsQuery(undefined, {
        skip: Boolean(sessionStationId),
    });

    const stationId = useMemo(() => {
        if (sessionStationId) return sessionStationId;
        const normalizedRole = role.toLowerCase().replace(/[-_]/g, "");
        return (
            stations.find(s => {
                const code = (s.code ?? "").toLowerCase().replace(/[-_]/g, "");
                const name = (s.name ?? "").toLowerCase().replace(/[-_]/g, "");
                return (
                    code === normalizedRole ||
                    name.includes(normalizedRole) ||
                    (normalizedRole === "softdrinks" &&
                        (code.includes("drink") ||
                            name.includes("drink") ||
                            name.includes("bar")))
                );
            })?.id ?? null
        );
    }, [sessionStationId, role, stations]);

    const pollMs = useRealtimePollMs(12_000);
    const {
        data: ctx,
        isLoading,
        isFetching,
        refetch,
    } = useGetStationDirectContextQuery(stationId ?? "", {
        skip: !stationId,
        pollingInterval: pollMs,
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });
    const { data: cashSummary } = useWaiterCashSummaryQuery(undefined, {
        skip: !ctx?.station.directOrderEnabled || !ctx?.callerShiftSessionId,
    });

    const [createDirectOrder, { isLoading: submitting }] =
        useCreateStationDirectOrderMutation();
    const [requestBill, { isLoading: requestingBill }] =
        useRequestOutsideOrderBillMutation();
    const [assignWaiter, { isLoading: assigningWaiter }] =
        useAssignStationDirectOrderWaiterMutation();

    const [activeTab, setActiveTab] = useState<CounterTab>("order");
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
    const [cart, setCart] = useState<CartLine[]>([]);
    const [targetOutsideOrderId, setTargetOutsideOrderId] = useState("");
    const [selectedChair, setSelectedChair] = useState<number | null>(null);
    const [chairCount, setChairCount] = useState(DEFAULT_CHAIR_COUNT);
    const [selectedWaiterId, setSelectedWaiterId] = useState("");
    const [sendToPrepQueue, setSendToPrepQueue] = useState(false);

    // Modifier picker dialog state
    const [configuringItem, setConfiguringItem] =
        useState<StationDirectMenuItem | null>(null);
    const [pickedModifiers, setPickedModifiers] = useState<
        Record<string, string[]>
    >({});
    const [itemNote, setItemNote] = useState("");

    // Selected tab & view/filter/pagination in Counter Tabs
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
    const [tabsView, setTabsView] = useState<TabsViewMode>("cards");
    const [tabsFilter, setTabsFilter] = useState<TabsStatusFilter>("all");
    const [tabsPage, setTabsPage] = useState(1);

    const menuItems = useMemo(() => ctx?.items ?? [], [ctx?.items]);
    const waiters = useMemo(() => ctx?.waiters ?? [], [ctx?.waiters]);
    const orders = useMemo(() => ctx?.orders ?? [], [ctx?.orders]);

    const openOrders = useMemo(
        () => orders.filter(o => o.status !== "CLOSED"),
        [orders],
    );
    const filteredOrders = useMemo(() => {
        if (tabsFilter === "all") return orders;
        return orders.filter(o => {
            const isPaid = o.status === "CLOSED" || o.bill?.status === "PAID";
            return tabsFilter === "paid" ? isPaid : !isPaid;
        });
    }, [orders, tabsFilter]);
    const totalTabsPages = Math.max(
        1,
        Math.ceil(filteredOrders.length / TABS_PAGE_SIZE),
    );
    const safeTabsPage = Math.min(tabsPage, totalTabsPages);
    const pagedCardOrders = useMemo(() => {
        const start = (safeTabsPage - 1) * TABS_PAGE_SIZE;
        return filteredOrders.slice(start, start + TABS_PAGE_SIZE);
    }, [filteredOrders, safeTabsPage]);

    const selectedOrder = useMemo(() => {
        if (selectedOrderId) {
            const match = orders.find(o => o.id === selectedOrderId);
            if (match) return match;
        }
        return openOrders[0] ?? orders[0] ?? null;
    }, [orders, openOrders, selectedOrderId]);

    const tabColumns = useMemo<DataTableColumn<StationDirectOrderRow>[]>(
        () => [
            {
                id: "order",
                header: t("colOrder"),
                sortValue: row => row.openedAt,
                cell: row => (
                    <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                            {row.destinationName}
                        </p>
                        {row.bill ? (
                            <p className="text-[11px] text-slate-gray">
                                #{row.bill.billNumber}
                            </p>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "items",
                header: t("colItems"),
                cell: row => (
                    <span className="text-xs text-foreground">
                        {row.items
                            .map(i => `${i.quantity}× ${i.itemName}`)
                            .join(", ")}
                    </span>
                ),
            },
            {
                id: "owner",
                header: t("colHandledBy"),
                sortValue: row => row.assignedOwner.displayName,
                cell: row => (
                    <span className="text-xs text-slate-gray">
                        {row.isSelfOwned
                            ? t("ownedByStation")
                            : t("ownedByWaiter", {
                                  name: row.assignedOwner.displayName,
                              })}
                    </span>
                ),
            },
            {
                id: "status",
                header: t("colStatus"),
                sortValue: row => row.bill?.status ?? row.status,
                cell: row => {
                    const isPaid =
                        row.status === "CLOSED" || row.bill?.status === "PAID";
                    return (
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase whitespace-nowrap",
                                isPaid
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : row.status === "BILL_REQUESTED"
                                      ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                                      : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                            )}
                        >
                            {row.bill?.status ?? row.status}
                        </span>
                    );
                },
            },
            {
                id: "total",
                header: t("colTotal"),
                sortValue: row => Number(row.bill?.total ?? row.estimatedTotal),
                className: "whitespace-nowrap font-semibold",
                cell: row =>
                    formatEtb(Number(row.bill?.total ?? row.estimatedTotal)),
            },
            {
                id: "time",
                header: t("colTime"),
                sortValue: row => row.openedAt,
                className: "whitespace-nowrap text-xs text-slate-gray",
                cell: row =>
                    new Date(row.openedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                    }),
            },
        ],
        [t],
    );
    const appendableOrders = useMemo(
        () =>
            openOrders.filter(
                o =>
                    !o.bill &&
                    o.status !== "BILL_REQUESTED" &&
                    o.status !== "PAID",
            ),
        [openOrders],
    );

    useEffect(() => {
        if (!stationId || typeof window === "undefined") return;
        try {
            const raw = window.localStorage.getItem(chairStorageKey(stationId));
            const parsed = raw ? Number(raw) : NaN;
            if (
                Number.isFinite(parsed) &&
                parsed >= DEFAULT_CHAIR_COUNT &&
                parsed <= MAX_CHAIR_COUNT
            ) {
                setChairCount(parsed);
            } else {
                setChairCount(DEFAULT_CHAIR_COUNT);
            }
        } catch {
            setChairCount(DEFAULT_CHAIR_COUNT);
        }
    }, [stationId]);

    useEffect(() => {
        const highest = appendableOrders.reduce((max, order) => {
            const n = parseChairNumber(order.destinationName);
            return n != null && n > max ? n : max;
        }, 0);
        if (highest > chairCount) {
            setChairCount(Math.min(MAX_CHAIR_COUNT, highest));
        }
    }, [appendableOrders, chairCount]);

    useEffect(() => {
        if (!stationId || typeof window === "undefined") return;
        try {
            window.localStorage.setItem(
                chairStorageKey(stationId),
                String(chairCount),
            );
        } catch {
            /* ignore quota / private mode */
        }
    }, [stationId, chairCount]);

    const orderByChair = useMemo(() => {
        const map = new Map<number, StationDirectOrderRow>();
        for (const order of appendableOrders) {
            const n = parseChairNumber(order.destinationName);
            if (n != null && !map.has(n)) map.set(n, order);
        }
        return map;
    }, [appendableOrders]);

    const selectedChairOrder =
        selectedChair != null
            ? (orderByChair.get(selectedChair) ?? null)
            : null;

    useEffect(() => {
        setTargetOutsideOrderId(selectedChairOrder?.id ?? "");
    }, [selectedChairOrder?.id]);

    const chairNumbers = useMemo(
        () => Array.from({ length: chairCount }, (_, i) => i + 1),
        [chairCount],
    );

    function selectChair(n: number) {
        setSelectedChair(prev => {
            if (prev !== n) setCart([]);
            return n;
        });
        const existing = orderByChair.get(n);
        setTargetOutsideOrderId(existing?.id ?? "");
    }

    function clearChairSelection() {
        setSelectedChair(null);
        setTargetOutsideOrderId("");
        setCart([]);
    }

    function addChair() {
        setChairCount(prev => Math.min(MAX_CHAIR_COUNT, prev + 1));
    }

    const categories = useMemo(() => {
        const set = new Set<string>();
        for (const item of menuItems) {
            if (item.categoryName) set.add(item.categoryName);
        }
        return ["ALL", ...Array.from(set)];
    }, [menuItems]);

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return menuItems.filter(item => {
            if (
                selectedCategory !== "ALL" &&
                item.categoryName !== selectedCategory
            ) {
                return false;
            }
            if (!q) return true;
            return (
                item.name.toLowerCase().includes(q) ||
                (item.categoryName ?? "").toLowerCase().includes(q)
            );
        });
    }, [menuItems, selectedCategory, search]);

    const cartTotal = useMemo(
        () => cart.reduce((sum, l) => sum + lineTotal(l), 0),
        [cart],
    );
    const cartCount = useMemo(
        () => cart.reduce((sum, l) => sum + l.quantity, 0),
        [cart],
    );

    function openModifierPicker(item: StationDirectMenuItem) {
        if (item.soldOut) return;
        if (item.modifierGroups.length === 0) {
            addLineToCart(item, [], [], 0, "");
            return;
        }
        const defaults: Record<string, string[]> = {};
        for (const g of item.modifierGroups) {
            defaults[g.id] = [];
        }
        setPickedModifiers(defaults);
        setItemNote("");
        setConfiguringItem(item);
    }

    function toggleOption(groupId: string, optionId: string, max: number) {
        setPickedModifiers(prev => {
            const curr = prev[groupId] ?? [];
            if (curr.includes(optionId)) {
                return { ...prev, [groupId]: curr.filter(x => x !== optionId) };
            }
            if (max === 1) {
                return { ...prev, [groupId]: [optionId] };
            }
            if (max > 0 && curr.length >= max) {
                return prev;
            }
            return { ...prev, [groupId]: [...curr, optionId] };
        });
    }

    function confirmModifierItem() {
        if (!configuringItem) return;
        const optionIds: string[] = [];
        const labels: string[] = [];
        let delta = 0;

        for (const group of configuringItem.modifierGroups) {
            const chosen = pickedModifiers[group.id] ?? [];
            if (
                chosen.length < group.minSelections ||
                (group.required && chosen.length === 0)
            ) {
                toast.error(
                    t("requiredModifierTitle"),
                    t("requiredModifierBody", { name: group.name }),
                );
                return;
            }
            for (const id of chosen) {
                const opt = group.options.find(o => o.id === id);
                if (opt) {
                    optionIds.push(opt.id);
                    labels.push(opt.name);
                    delta += Number(opt.priceDelta);
                }
            }
        }
        addLineToCart(configuringItem, optionIds, labels, delta, itemNote);
        setConfiguringItem(null);
    }

    function addLineToCart(
        item: StationDirectMenuItem,
        modifierOptionIds: string[],
        modifierLabels: string[],
        modifierDelta: number,
        specialInstruction: string,
    ) {
        const sortedIds = [...modifierOptionIds].sort().join(",");
        const cleanNote = specialInstruction.trim();
        const key = `${item.id}:${sortedIds}:${cleanNote}`;
        setCart(prev => {
            const existing = prev.find(l => l.key === key);
            if (existing) {
                return prev.map(l =>
                    l.key === key ? { ...l, quantity: l.quantity + 1 } : l,
                );
            }
            return [
                ...prev,
                {
                    key,
                    menuItem: item,
                    quantity: 1,
                    modifierOptionIds,
                    modifierLabels,
                    modifierDelta,
                    specialInstruction: cleanNote,
                },
            ];
        });
    }

    function updateQty(key: string, delta: number) {
        setCart(prev =>
            prev
                .map(l =>
                    l.key === key
                        ? { ...l, quantity: Math.max(0, l.quantity + delta) }
                        : l,
                )
                .filter(l => l.quantity > 0),
        );
    }

    function resetDraft() {
        setCart([]);
    }

    async function handleSubmitOrder(mode: "self_open" | "self_request_bill") {
        if (!stationId || cart.length === 0) return;
        if (selectedChair == null) {
            toast.error(t("selectChairRequired"));
            return;
        }
        try {
            const existingId =
                targetOutsideOrderId || selectedChairOrder?.id || undefined;
            const res = await createDirectOrder({
                stationId,
                outsideOrderId: existingId,
                customerLabel: existingId
                    ? undefined
                    : chairLabel(selectedChair),
                sendToPrepQueue,
                items: cart.map(l => ({
                    menuItemId: l.menuItem.id,
                    quantity: l.quantity,
                    modifierOptionIds: l.modifierOptionIds.length
                        ? l.modifierOptionIds
                        : undefined,
                    specialInstruction: l.specialInstruction || undefined,
                })),
            }).unwrap();

            resetDraft();

            if (mode === "self_request_bill") {
                await requestBill({
                    outsideOrderId: res.outsideOrderId,
                    expectedOutsideOrderVersion: res.version,
                }).unwrap();
                toast.success(t("billRequestedTitle"), t("billRequestedBody"));
            } else {
                toast.success(t("tabSavedTitle"), res.destinationName);
            }
            setSelectedOrderId(res.outsideOrderId);
            clearChairSelection();
            setActiveTab("tabs");
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("submitError"));
        }
    }

    async function handleAssignWaiterToTab(order: StationDirectOrderRow) {
        if (!stationId || !selectedWaiterId) {
            toast.error(t("selectWaiterRequired"));
            return;
        }
        try {
            const res = await assignWaiter({
                stationId,
                outsideOrderId: order.id,
                waiterMembershipId: selectedWaiterId,
            }).unwrap();
            setSelectedWaiterId("");
            setMobileDetailOpen(false);
            toast.success(
                t("assignedToWaiterTitle"),
                t("handoffSuccessBody", {
                    name: res.assignedWaiter.displayName,
                }),
            );
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("handoffError"));
        }
    }

    async function handleRequestBill(order: StationDirectOrderRow) {
        try {
            await requestBill({
                outsideOrderId: order.id,
                expectedOutsideOrderVersion: order.version,
            }).unwrap();
            toast.success(t("billRequestedTitle"), t("billRequestedBody"));
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("billError"));
        }
    }

    const undroppedCash = Number(cashSummary?.undroppedCash ?? 0);

    if (isLoading || !ctx) {
        return (
            <DashboardFrame>
                <PageHeader compact title={t("title")} />
                <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-hairline bg-card">
                    <RestorchSpinner />
                </div>
            </DashboardFrame>
        );
    }

    if (!ctx.station.directOrderEnabled) {
        return (
            <DashboardFrame>
                <PageHeader
                    compact
                    eyebrow={ctx.station.name}
                    title={t("title")}
                />
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card px-6 py-14 text-center">
                    <ShoppingBag className="size-8 text-slate-gray" />
                    <h2 className="mt-3 text-[15px] font-semibold text-foreground">
                        {t("disabledTitle")}
                    </h2>
                    <p className="mt-1 max-w-md text-[13px] text-slate-gray">
                        {t("disabledDesc")}
                    </p>
                </div>
            </DashboardFrame>
        );
    }

    return (
        <DashboardFrame>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <PageHeader
                    compact
                    eyebrow={ctx.station.name}
                    title={t("title")}
                    description={t("subtitle")}
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="h-9 rounded-xl text-xs"
                >
                    <RefreshCw
                        className={cn(
                            "mr-1.5 size-3.5",
                            isFetching && "animate-spin",
                        )}
                    />
                    {t("refresh")}
                </Button>
            </div>

            {/* Top Pill Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {(
                    [
                        {
                            key: "order" as const,
                            label: t("tabOrder"),
                            icon: Coffee,
                            badge: cartCount > 0 ? cartCount : undefined,
                        },
                        {
                            key: "tabs" as const,
                            label: t("tabTabs"),
                            icon: Armchair,
                            badge:
                                openOrders.length > 0
                                    ? openOrders.length
                                    : undefined,
                        },
                        {
                            key: "cash" as const,
                            label: t("tabCash"),
                            icon: Banknote,
                            badge:
                                undroppedCash > 0
                                    ? formatEtb(undroppedCash)
                                    : undefined,
                        },
                    ] as const
                ).map(tab => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={cn(
                                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px]",
                                active
                                    ? "border-transparent bg-foreground text-background"
                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            <Icon className="size-4" />
                            <span>{tab.label}</span>
                            {tab.badge !== undefined ? (
                                <span
                                    className={cn(
                                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                        active
                                            ? "bg-background/20 text-background"
                                            : "bg-secondary text-foreground",
                                    )}
                                >
                                    {tab.badge}
                                </span>
                            ) : null}
                        </button>
                    );
                })}
            </div>

            {activeTab === "order" ? (
                selectedChair == null ? (
                    /* Step 1: chairs first — pick a chair before the menu */
                    <div className="space-y-4 rounded-2xl border border-hairline bg-card p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="text-[15px] font-semibold text-foreground">
                                    {t("chairPickTitle")}
                                </h2>
                                <p className="mt-0.5 text-[13px] text-slate-gray">
                                    {t("chairPickHint")}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-9 rounded-xl px-3 text-xs"
                                disabled={chairCount >= MAX_CHAIR_COUNT}
                                onClick={addChair}
                            >
                                <Plus className="mr-1.5 size-3.5" />
                                {t("addChair")}
                            </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-4">
                            {chairNumbers.map(n => {
                                const occupied = orderByChair.get(n);
                                return (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => selectChair(n)}
                                        className={cn(
                                            "flex min-h-[96px] flex-col items-center justify-center rounded-2xl border px-3 py-4 text-center transition-colors",
                                            occupied
                                                ? "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                                                : "border-hairline bg-background text-foreground hover:border-primary/40 hover:bg-secondary",
                                        )}
                                    >
                                        <Armchair className="mb-1.5 size-6 opacity-70" />
                                        <span className="text-sm font-semibold">
                                            {t("chairShort", { n })}
                                        </span>
                                        <span
                                            className={cn(
                                                "mt-1 text-[11px] font-medium",
                                                occupied
                                                    ? "text-amber-800 dark:text-amber-200"
                                                    : "text-slate-gray",
                                            )}
                                        >
                                            {occupied
                                                ? formatEtb(
                                                      Number(
                                                          occupied.estimatedTotal,
                                                      ),
                                                  )
                                                : t("chairFree")}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    /* Step 2: chair chosen — menu + cart for that chair */
                    <div
                        className={cn(
                            "grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px]",
                            cartCount > 0 && "pb-20 lg:pb-0",
                        )}
                    >
                        <div className="min-w-0 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hairline bg-card px-3 py-2.5">
                                <div className="flex min-w-0 items-center gap-2">
                                    <Armchair className="size-4 shrink-0 text-primary" />
                                    <div className="min-w-0">
                                        <p className="truncate text-[13px] font-semibold text-foreground">
                                            {selectedChairOrder
                                                ? t("orderingOnOpenChair", {
                                                      chair: chairLabel(
                                                          selectedChair,
                                                      ),
                                                      total: formatEtb(
                                                          Number(
                                                              selectedChairOrder.estimatedTotal,
                                                          ),
                                                      ),
                                                  })
                                                : t("orderingOnNewChair", {
                                                      chair: chairLabel(
                                                          selectedChair,
                                                      ),
                                                  })}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 shrink-0 rounded-xl px-2.5 text-[11px]"
                                    onClick={clearChairSelection}
                                >
                                    <ChevronLeft className="mr-1 size-3.5" />
                                    {t("changeChair")}
                                </Button>
                            </div>

                            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                                <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-gray" />
                                    <Input
                                        value={search}
                                        onChange={e =>
                                            setSearch(e.target.value)
                                        }
                                        placeholder={t("searchPlaceholder")}
                                        className="h-10 rounded-xl pl-9"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {categories.map(cat => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() =>
                                                setSelectedCategory(cat)
                                            }
                                            className={cn(
                                                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                                                selectedCategory === cat
                                                    ? "border-primary bg-primary-soft text-primary"
                                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                            )}
                                        >
                                            {cat === "ALL"
                                                ? t("allCategories")
                                                : cat}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {filteredItems.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-hairline bg-card py-12 text-center text-sm text-slate-gray">
                                    {t("noMenuItems")}
                                </div>
                            ) : (
                                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                    {filteredItems.map(item => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            disabled={item.soldOut}
                                            onClick={() =>
                                                openModifierPicker(item)
                                            }
                                            className={cn(
                                                "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all",
                                                item.soldOut
                                                    ? "cursor-not-allowed border-hairline bg-muted/40 opacity-60"
                                                    : "border-hairline bg-card hover:border-primary/50 hover:shadow-sm active:scale-[0.99]",
                                            )}
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="text-[14px] font-semibold text-foreground">
                                                        {item.name}
                                                    </h3>
                                                    <span className="shrink-0 text-[13px] font-bold text-primary">
                                                        {formatEtb(
                                                            Number(item.price),
                                                        )}
                                                    </span>
                                                </div>
                                                {item.categoryName ? (
                                                    <p className="mt-0.5 text-[11px] text-slate-gray">
                                                        {item.categoryName}
                                                    </p>
                                                ) : null}
                                            </div>

                                            <div className="mt-3 flex items-center justify-between text-[11px]">
                                                {item.soldOut ? (
                                                    <span className="rounded-full bg-destructive-soft px-2 py-0.5 font-medium text-destructive">
                                                        {t("soldOut")}
                                                    </span>
                                                ) : item.remainingQty !=
                                                  null ? (
                                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                                        {t("leftCount", {
                                                            count: item.remainingQty,
                                                        })}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-gray">
                                                        {item.modifierGroups
                                                            .length > 0
                                                            ? t("customizable")
                                                            : t("tapToAdd")}
                                                    </span>
                                                )}
                                                <Plus className="size-4 text-primary" />
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div
                            id="counter-cart"
                            className="flex h-fit flex-col gap-4 rounded-2xl border border-hairline bg-card p-4 lg:sticky lg:top-4"
                        >
                            <div className="flex items-center justify-between border-b border-hairline pb-3">
                                <h2 className="text-[15px] font-semibold text-foreground">
                                    {t("cartTitle")}
                                </h2>
                                <span className="text-[13px] font-bold text-foreground">
                                    {formatEtb(cartTotal)}
                                </span>
                            </div>

                            {cart.length === 0 ? (
                                <p className="py-8 text-center text-xs text-slate-gray">
                                    {t("emptyCartForChair", {
                                        chair: chairLabel(selectedChair),
                                    })}
                                </p>
                            ) : (
                                <div className="max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
                                    {cart.map(line => (
                                        <div
                                            key={line.key}
                                            className="flex items-start justify-between gap-2 rounded-xl border border-hairline bg-surface-ivory p-2.5"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[13px] font-medium text-foreground">
                                                    {line.menuItem.name}
                                                </p>
                                                {line.modifierLabels.length >
                                                0 ? (
                                                    <p className="text-[11px] text-slate-gray">
                                                        {line.modifierLabels.join(
                                                            ", ",
                                                        )}
                                                    </p>
                                                ) : null}
                                                {line.specialInstruction ? (
                                                    <p className="text-[11px] italic text-slate-gray">
                                                        {
                                                            line.specialInstruction
                                                        }
                                                    </p>
                                                ) : null}
                                                <p className="mt-0.5 text-[11px] font-semibold text-primary">
                                                    {formatEtb(lineTotal(line))}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQty(line.key, -1)
                                                    }
                                                    className="flex size-7 items-center justify-center rounded-lg border border-hairline bg-background text-foreground hover:bg-secondary"
                                                >
                                                    <Minus className="size-3" />
                                                </button>
                                                <span className="w-6 text-center text-xs font-semibold">
                                                    {line.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateQty(line.key, 1)
                                                    }
                                                    className="flex size-7 items-center justify-center rounded-lg border border-hairline bg-background text-foreground hover:bg-secondary"
                                                >
                                                    <Plus className="size-3" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-surface-ivory px-3 py-2 text-xs">
                                <span className="text-foreground">
                                    {t("sendToPrepLabel")}
                                </span>
                                <input
                                    type="checkbox"
                                    checked={sendToPrepQueue}
                                    onChange={e =>
                                        setSendToPrepQueue(e.target.checked)
                                    }
                                    className="size-4 accent-primary"
                                />
                            </label>

                            <div className="space-y-2 border-t border-hairline pt-3">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                                    {t("directCollectHeading")}
                                </p>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    <Button
                                        type="button"
                                        disabled={
                                            submitting ||
                                            requestingBill ||
                                            cart.length === 0
                                        }
                                        onClick={() =>
                                            void handleSubmitOrder(
                                                "self_request_bill",
                                            )
                                        }
                                        className="h-10 rounded-xl text-xs font-semibold"
                                    >
                                        <ReceiptText className="mr-1.5 size-3.5" />
                                        {t("placeAndRequestBill")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={
                                            submitting ||
                                            requestingBill ||
                                            cart.length === 0
                                        }
                                        onClick={() =>
                                            void handleSubmitOrder("self_open")
                                        }
                                        className="h-10 rounded-xl text-xs font-semibold"
                                    >
                                        {t("keepOpenTab")}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            ) : activeTab === "tabs" ? (
                orders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card py-14 text-center text-sm text-slate-gray">
                        {t("noOrdersToday")}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Filter pills + Cards / Table switch */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                    [
                                        { key: "all", label: t("filterAll") },
                                        { key: "open", label: t("filterOpen") },
                                        { key: "paid", label: t("filterPaid") },
                                    ] as const
                                ).map(f => (
                                    <button
                                        key={f.key}
                                        type="button"
                                        onClick={() => {
                                            setTabsFilter(f.key);
                                            setTabsPage(1);
                                        }}
                                        className={cn(
                                            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                                            tabsFilter === f.key
                                                ? "border-primary bg-primary-soft text-primary"
                                                : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            <div className="inline-flex items-center gap-1 rounded-xl border border-hairline bg-card p-1">
                                <button
                                    type="button"
                                    onClick={() => setTabsView("cards")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                                        tabsView === "cards"
                                            ? "bg-foreground text-background"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <LayoutGrid className="size-3.5" />
                                    {t("viewCards")}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTabsView("table")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                                        tabsView === "table"
                                            ? "bg-foreground text-background"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    <Table2 className="size-3.5" />
                                    {t("viewTable")}
                                </button>
                            </div>
                        </div>

                        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
                            {/* Left: Cards View OR Table View + Pagination */}
                            <div className="min-w-0 space-y-3">
                                {tabsView === "table" ? (
                                    <DataTable<StationDirectOrderRow>
                                        columns={tabColumns}
                                        data={filteredOrders}
                                        rowKey={row => row.id}
                                        showColumnToggle={false}
                                        searchPlaceholder={t(
                                            "searchTabsPlaceholder",
                                        )}
                                        searchText={row =>
                                            `${row.destinationName} ${row.bill?.billNumber ?? ""} ${row.assignedOwner.displayName} ${row.items.map(i => i.itemName).join(" ")}`
                                        }
                                        rowClassName={row =>
                                            selectedOrder?.id === row.id
                                                ? "bg-primary/5"
                                                : undefined
                                        }
                                        onRowClick={row => {
                                            setSelectedOrderId(row.id);
                                            setSelectedWaiterId("");
                                            setMobileDetailOpen(true);
                                        }}
                                        pagination={{
                                            page: safeTabsPage,
                                            totalPages: totalTabsPages,
                                            total: filteredOrders.length,
                                            limit: TABS_PAGE_SIZE,
                                            onPageChange: p => setTabsPage(p),
                                        }}
                                        empty={
                                            <div className="py-10 text-center text-xs text-slate-gray">
                                                {t("noOrdersToday")}
                                            </div>
                                        }
                                    />
                                ) : (
                                    <>
                                        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
                                            {pagedCardOrders.map(order => {
                                                const isClosed =
                                                    order.status === "CLOSED";
                                                const isPaid =
                                                    isClosed ||
                                                    order.bill?.status ===
                                                        "PAID";
                                                const isSelected =
                                                    selectedOrder?.id ===
                                                    order.id;

                                                return (
                                                    <button
                                                        key={order.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedOrderId(
                                                                order.id,
                                                            );
                                                            setSelectedWaiterId(
                                                                "",
                                                            );
                                                            setMobileDetailOpen(
                                                                true,
                                                            );
                                                        }}
                                                        className={cn(
                                                            "flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-left transition-all",
                                                            isSelected
                                                                ? "border-primary bg-card ring-1 ring-primary/25 shadow-sm"
                                                                : "border-hairline bg-card hover:border-foreground/20",
                                                        )}
                                                    >
                                                        <div className="flex w-full min-w-0 items-start justify-between gap-2">
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex flex-wrap items-center gap-1.5">
                                                                    <h3 className="truncate text-[14px] font-semibold text-foreground">
                                                                        {
                                                                            order.destinationName
                                                                        }
                                                                    </h3>
                                                                    <span
                                                                        className={cn(
                                                                            "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                                                                            isPaid
                                                                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                                                                : order.status ===
                                                                                    "BILL_REQUESTED"
                                                                                  ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                                                                                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                                                                        )}
                                                                    >
                                                                        {order
                                                                            .bill
                                                                            ?.status ??
                                                                            order.status}
                                                                    </span>
                                                                </div>
                                                                <p className="mt-0.5 truncate text-xs text-slate-gray">
                                                                    {order.isSelfOwned
                                                                        ? t(
                                                                              "ownedByStation",
                                                                          )
                                                                        : t(
                                                                              "ownedByWaiter",
                                                                              {
                                                                                  name: order
                                                                                      .assignedOwner
                                                                                      .displayName,
                                                                              },
                                                                          )}
                                                                </p>
                                                            </div>

                                                            <div className="shrink-0 text-right">
                                                                <p className="text-[14px] font-bold text-foreground whitespace-nowrap">
                                                                    {formatEtb(
                                                                        Number(
                                                                            order
                                                                                .bill
                                                                                ?.total ??
                                                                                order.estimatedTotal,
                                                                        ),
                                                                    )}
                                                                </p>
                                                                {order.bill ? (
                                                                    <p className="text-[11px] text-slate-gray">
                                                                        #
                                                                        {
                                                                            order
                                                                                .bill
                                                                                .billNumber
                                                                        }
                                                                    </p>
                                                                ) : null}
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-wrap gap-1.5">
                                                            {order.items
                                                                .slice(0, 4)
                                                                .map(it => (
                                                                    <span
                                                                        key={
                                                                            it.id
                                                                        }
                                                                        className="rounded-lg border border-hairline bg-surface-ivory px-2 py-0.5 text-[11px] text-foreground"
                                                                    >
                                                                        {
                                                                            it.quantity
                                                                        }
                                                                        ×{" "}
                                                                        {
                                                                            it.itemName
                                                                        }
                                                                    </span>
                                                                ))}
                                                            {order.items
                                                                .length > 4 ? (
                                                                <span className="rounded-lg bg-secondary px-2 py-0.5 text-[11px] text-slate-gray">
                                                                    +
                                                                    {order.items
                                                                        .length -
                                                                        4}
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {totalTabsPages > 1 ? (
                                            <div className="flex items-center justify-between rounded-2xl border border-hairline bg-card px-4 py-2.5 text-xs">
                                                <span className="text-slate-gray">
                                                    {t("pageOf", {
                                                        page: safeTabsPage,
                                                        totalPages:
                                                            totalTabsPages,
                                                    })}
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        disabled={
                                                            safeTabsPage <= 1
                                                        }
                                                        onClick={() =>
                                                            setTabsPage(
                                                                Math.max(
                                                                    1,
                                                                    safeTabsPage -
                                                                        1,
                                                                ),
                                                            )
                                                        }
                                                        className="h-8 rounded-xl px-2.5 text-xs"
                                                    >
                                                        <ChevronLeft className="mr-1 size-3.5" />
                                                        {t("prevPage")}
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        disabled={
                                                            safeTabsPage >=
                                                            totalTabsPages
                                                        }
                                                        onClick={() =>
                                                            setTabsPage(
                                                                Math.min(
                                                                    totalTabsPages,
                                                                    safeTabsPage +
                                                                        1,
                                                                ),
                                                            )
                                                        }
                                                        className="h-8 rounded-xl px-2.5 text-xs"
                                                    >
                                                        {t("nextPage")}
                                                        <ChevronRight className="ml-1 size-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : null}
                                    </>
                                )}
                            </div>

                            {/* Right (Desktop): Compact Payment & Waiter Handoff Workspace */}
                            <div className="hidden min-w-0 lg:block lg:sticky lg:top-4">
                                {selectedOrder ? (
                                    <CounterTabDetailCard
                                        order={selectedOrder}
                                        waiters={waiters}
                                        selectedWaiterId={selectedWaiterId}
                                        onSelectWaiter={setSelectedWaiterId}
                                        requestingBill={requestingBill}
                                        assigningWaiter={assigningWaiter}
                                        onAddItems={order => {
                                            const n = parseChairNumber(
                                                order.destinationName,
                                            );
                                            if (n != null) {
                                                selectChair(n);
                                            } else {
                                                setSelectedChair(null);
                                                setTargetOutsideOrderId(
                                                    order.id,
                                                );
                                            }
                                            setActiveTab("order");
                                        }}
                                        onRequestBill={order =>
                                            void handleRequestBill(order)
                                        }
                                        onAssignWaiter={order =>
                                            void handleAssignWaiterToTab(order)
                                        }
                                        onPaymentSuccess={() => void refetch()}
                                    />
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center text-xs text-slate-gray">
                                        {t("selectTabHint")}
                                    </div>
                                )}
                            </div>

                            {/* Mobile & Tablet (< lg): Compact Modal / Bottom Sheet */}
                            {mobileDetailOpen && selectedOrder ? (
                                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 lg:hidden">
                                    <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl sm:rounded-2xl">
                                        <CounterTabDetailCard
                                            order={selectedOrder}
                                            waiters={waiters}
                                            selectedWaiterId={selectedWaiterId}
                                            onSelectWaiter={setSelectedWaiterId}
                                            requestingBill={requestingBill}
                                            assigningWaiter={assigningWaiter}
                                            onAddItems={order => {
                                                setMobileDetailOpen(false);
                                                const n = parseChairNumber(
                                                    order.destinationName,
                                                );
                                                if (n != null) {
                                                    selectChair(n);
                                                } else {
                                                    setSelectedChair(null);
                                                    setTargetOutsideOrderId(
                                                        order.id,
                                                    );
                                                }
                                                setActiveTab("order");
                                            }}
                                            onRequestBill={order =>
                                                void handleRequestBill(order)
                                            }
                                            onAssignWaiter={order =>
                                                void handleAssignWaiterToTab(
                                                    order,
                                                )
                                            }
                                            onPaymentSuccess={() =>
                                                void refetch()
                                            }
                                            onClose={() =>
                                                setMobileDetailOpen(false)
                                            }
                                        />
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                )
            ) : (
                <div className="mx-auto w-full max-w-5xl space-y-6">
                    <WaiterCashDropPanel />
                    <div className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
                        <div className="mb-1">
                            <h3 className="text-sm font-bold text-foreground">
                                Daily transactions
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                Settled payments you collected — filter by
                                today, yesterday, or a custom date range
                            </p>
                        </div>
                        <WaiterPaymentsPanel forceEnabled hideDropLink />
                    </div>
                </div>
            )}

            {activeTab === "order" && cartCount > 0 ? (
                <div className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-foreground px-4 py-3 text-background shadow-xl lg:hidden">
                    <div className="min-w-0">
                        <p className="text-xs opacity-80">{t("cartTitle")}</p>
                        <p className="text-sm font-bold">
                            {cartCount} · {formatEtb(cartTotal)}
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                            document
                                .getElementById("counter-cart")
                                ?.scrollIntoView({ behavior: "smooth" })
                        }
                        className="h-9 shrink-0 rounded-xl px-4 text-xs font-semibold"
                    >
                        {t("cartTitle")}
                    </Button>
                </div>
            ) : null}

            {/* Modifier modal */}
            {configuringItem ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-xl">
                        <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
                            <div>
                                <h3 className="text-[15px] font-semibold text-foreground">
                                    {configuringItem.name}
                                </h3>
                                <p className="text-xs text-primary font-semibold">
                                    {formatEtb(Number(configuringItem.price))}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setConfiguringItem(null)}
                                className="rounded-lg p-1 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 max-h-[55vh] space-y-4 overflow-y-auto pr-1">
                            {configuringItem.modifierGroups.map(group => {
                                const selected =
                                    pickedModifiers[group.id] ?? [];
                                return (
                                    <div key={group.id} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-foreground">
                                                {group.name}
                                            </span>
                                            {group.required ? (
                                                <span className="text-[11px] font-medium text-amber-600">
                                                    {t("requiredBadge")}
                                                </span>
                                            ) : null}
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {group.options.map(opt => {
                                                const active =
                                                    selected.includes(opt.id);
                                                return (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() =>
                                                            toggleOption(
                                                                group.id,
                                                                opt.id,
                                                                group.maxSelections,
                                                            )
                                                        }
                                                        className={cn(
                                                            "flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors",
                                                            active
                                                                ? "border-primary bg-primary-soft text-primary font-medium"
                                                                : "border-hairline bg-background text-foreground",
                                                        )}
                                                    >
                                                        <span className="truncate">
                                                            {opt.name}
                                                        </span>
                                                        {Number(
                                                            opt.priceDelta,
                                                        ) > 0 ? (
                                                            <span className="ml-1 shrink-0 text-[10px]">
                                                                +
                                                                {formatEtb(
                                                                    Number(
                                                                        opt.priceDelta,
                                                                    ),
                                                                )}
                                                            </span>
                                                        ) : null}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}

                            <Input
                                value={itemNote}
                                onChange={e => setItemNote(e.target.value)}
                                placeholder={t("itemNotePlaceholder")}
                                className="h-9 rounded-xl text-xs"
                            />
                        </div>

                        <div className="mt-4 flex justify-end gap-2 border-t border-hairline pt-3">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setConfiguringItem(null)}
                            >
                                {t("cancel")}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={confirmModifierItem}
                            >
                                {t("addToCart")}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </DashboardFrame>
    );
}

function CounterTabDetailCard({
    order,
    waiters,
    selectedWaiterId,
    onSelectWaiter,
    requestingBill,
    assigningWaiter,
    onAddItems,
    onRequestBill,
    onAssignWaiter,
    onPaymentSuccess,
    onClose,
}: {
    order: StationDirectOrderRow;
    waiters: Array<{
        membershipId: string;
        shiftSessionId: string;
        displayName: string;
        roleCode: string;
    }>;
    selectedWaiterId: string;
    onSelectWaiter: (id: string) => void;
    requestingBill: boolean;
    assigningWaiter: boolean;
    onAddItems: (order: StationDirectOrderRow) => void;
    onRequestBill: (order: StationDirectOrderRow) => void;
    onAssignWaiter: (order: StationDirectOrderRow) => void;
    onPaymentSuccess: () => void;
    onClose?: () => void;
}) {
    const t = useTranslations("stationCounter");
    const isClosed = order.status === "CLOSED";
    const isPaid = isClosed || order.bill?.status === "PAID";
    const hasPaymentsStarted = Number(order.bill?.amountPaid ?? 0) > 0;
    const canHandoffToWaiter = !isPaid && !hasPaymentsStarted;

    return (
        <div className="space-y-4 rounded-2xl border border-hairline bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {order.destinationName}
                        </h3>
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                                isPaid
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                            )}
                        >
                            {order.bill?.status ?? order.status}
                        </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-gray">
                        {order.isSelfOwned
                            ? t("ownedByStation")
                            : t("ownedByWaiter", {
                                  name: order.assignedOwner.displayName,
                              })}
                    </p>
                </div>

                <div className="flex items-start gap-2">
                    <div className="text-right">
                        <p className="text-[15px] font-bold text-foreground">
                            {formatEtb(
                                Number(
                                    order.bill?.total ?? order.estimatedTotal,
                                ),
                            )}
                        </p>
                        {order.bill ? (
                            <p className="text-[11px] text-slate-gray">
                                #{order.bill.billNumber}
                            </p>
                        ) : null}
                    </div>
                    {onClose ? (
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg p-1 text-slate-gray hover:bg-secondary"
                        >
                            <X className="size-4" />
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="space-y-1.5">
                {order.items.map(it => (
                    <div
                        key={it.id}
                        className="flex items-start justify-between gap-2 text-xs"
                    >
                        <div className="min-w-0 text-foreground">
                            <span>
                                {it.quantity}× {it.itemName}
                            </span>
                            {it.modifiers.length > 0 ? (
                                <span className="ml-1 text-slate-gray">
                                    ({it.modifiers.join(", ")})
                                </span>
                            ) : null}
                        </div>
                        <span className="shrink-0 font-medium text-foreground">
                            {formatEtb(Number(it.lineTotal))}
                        </span>
                    </div>
                ))}
            </div>

            {/* Station self-owned flow: Add / Request Bill -> Collect Cash or Transfer */}
            {order.isSelfOwned && !isPaid && !order.bill ? (
                order.status === "BILL_REQUESTED" ? (
                    <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                        {t("waitingCashierBill")}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-2 border-t border-hairline pt-3 sm:grid-cols-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onAddItems(order)}
                            className="h-9 rounded-xl text-xs"
                        >
                            <Plus className="mr-1 size-3.5" />
                            {t("addMoreItems")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={requestingBill}
                            onClick={() => onRequestBill(order)}
                            className="h-9 rounded-xl text-xs font-semibold"
                        >
                            <ReceiptText className="mr-1.5 size-3.5" />
                            {t("requestBillBtn")}
                        </Button>
                    </div>
                )
            ) : null}

            {order.isSelfOwned && !isPaid && order.bill ? (
                <div className="border-t border-hairline pt-3">
                    <WaiterPaymentPanel
                        bill={order.bill}
                        tableSessionId={order.id}
                        onSuccess={onPaymentSuccess}
                    />
                </div>
            ) : null}

            {isPaid ? (
                <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 className="size-4" />
                    <span>{t("settledLabel")}</span>
                </div>
            ) : null}

            {/* Post-Order Hand Off to On-Shift Waiter (before payment settles) */}
            {canHandoffToWaiter ? (
                <div className="space-y-2 border-t border-hairline pt-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            {t("assignWaiterHeading")}
                        </p>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground">
                            {waiters.length}
                        </span>
                    </div>
                    {waiters.length > 0 ? (
                        <>
                            <div className="flex flex-wrap gap-1.5">
                                {waiters.map(w => {
                                    const active =
                                        selectedWaiterId === w.membershipId;
                                    return (
                                        <button
                                            key={w.membershipId}
                                            type="button"
                                            onClick={() =>
                                                onSelectWaiter(
                                                    active
                                                        ? ""
                                                        : w.membershipId,
                                                )
                                            }
                                            className={cn(
                                                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                                                active
                                                    ? "border-primary bg-primary-soft text-primary"
                                                    : "border-hairline bg-background text-foreground hover:bg-secondary",
                                            )}
                                        >
                                            {w.displayName}
                                        </button>
                                    );
                                })}
                            </div>
                            <Button
                                type="button"
                                variant="secondary"
                                disabled={assigningWaiter || !selectedWaiterId}
                                onClick={() => onAssignWaiter(order)}
                                className="h-9 w-full rounded-xl text-xs font-semibold"
                            >
                                <UserCheck className="mr-1.5 size-3.5" />
                                {t("assignToWaiterBtn")}
                            </Button>
                        </>
                    ) : (
                        <p className="text-xs text-slate-gray">
                            {t("noActiveWaiters")}
                        </p>
                    )}
                </div>
            ) : null}
        </div>
    );
}
