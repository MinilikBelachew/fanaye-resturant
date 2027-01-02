import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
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
import { toast } from "@/lib/toast";
import type { StationRole } from "@/domains/identity/domain/role";
import { useCounterColumns } from "./useCounterColumns";
import {
    type CounterTab,
    type TabsViewMode,
    type TabsStatusFilter,
    TABS_PAGE_SIZE,
    DEFAULT_CHAIR_COUNT,
    MAX_CHAIR_COUNT,
    chairStorageKey,
    chairLabel,
    parseChairNumber,
    type CartLine,
    lineTotal,
} from "./counterCart";

export type StationCounterPageProps = { role: StationRole };

export function useStationCounter({ role }: StationCounterPageProps) {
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

    const polling = usePollingOptions("live");
    const {
        data: ctx,
        isLoading,
        isFetching,
        refetch,
    } = useGetStationDirectContextQuery(stationId ?? "", {
        skip: !stationId,
        ...polling,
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

    const tabColumns = useCounterColumns();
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

    async function handleRequestBill(
        order: StationDirectOrderRow,
        opts?: { navigateToTabs?: boolean },
    ) {
        try {
            await requestBill({
                outsideOrderId: order.id,
                expectedOutsideOrderVersion: order.version,
            }).unwrap();
            toast.success(t("billRequestedTitle"), t("billRequestedBody"));
            if (opts?.navigateToTabs) {
                setSelectedOrderId(order.id);
                clearChairSelection();
                setActiveTab("tabs");
            }
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("billError"));
        }
    }

    const undroppedCash = Number(cashSummary?.undroppedCash ?? 0);

    return {
        t,
        ctx,
        isLoading,
        isFetching,
        refetch,
        submitting,
        requestingBill,
        assigningWaiter,
        activeTab,
        setActiveTab,
        search,
        setSearch,
        selectedCategory,
        setSelectedCategory,
        cart,
        setTargetOutsideOrderId,
        selectedChair,
        setSelectedChair,
        chairCount,
        selectedWaiterId,
        setSelectedWaiterId,
        sendToPrepQueue,
        setSendToPrepQueue,
        configuringItem,
        setConfiguringItem,
        pickedModifiers,
        itemNote,
        setItemNote,
        setSelectedOrderId,
        mobileDetailOpen,
        setMobileDetailOpen,
        tabsView,
        setTabsView,
        tabsFilter,
        setTabsFilter,
        setTabsPage,
        waiters,
        orders,
        openOrders,
        filteredOrders,
        totalTabsPages,
        safeTabsPage,
        pagedCardOrders,
        selectedOrder,
        tabColumns,
        orderByChair,
        selectedChairOrder,
        chairNumbers,
        selectChair,
        clearChairSelection,
        addChair,
        categories,
        filteredItems,
        cartTotal,
        cartCount,
        openModifierPicker,
        toggleOption,
        confirmModifierItem,
        updateQty,
        handleSubmitOrder,
        handleAssignWaiterToTab,
        handleRequestBill,
        undroppedCash,
    };
}
export type StationCounterState = ReturnType<typeof useStationCounter>;
