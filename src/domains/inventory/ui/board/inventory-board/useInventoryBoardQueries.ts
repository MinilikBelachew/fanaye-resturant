"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Boxes,
    ChefHat,
    ClipboardCheck,
    Ruler,
    Store,
    Tag,
    Truck,
    type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import {
    useGetInventoryCountQuery,
    useGetInventoryNetworkStatusQuery,
    useGetStoreStationQueueQuery,
    useListInventoryBalancesQuery,
    useListInventoryCategoriesQuery,
    useListInventoryCountsQuery,
    useListInventoryIngredientsQuery,
    useListInventoryLedgerQuery,
    useListInventoryLocationsQuery,
    useListInventoryUnitConversionsQuery,
    useListInventoryUnitsQuery,
    useListPurchaseHandoversQuery,
    useListSupplyRequestsQuery,
    useListYieldTestsQuery,
} from "@/context/services/inventoryApi";
import {
    useCanCreateInventoryItem,
    useCanSeeInventoryMoney,
} from "@/domains/inventory/application/inventoryMoneyVisibility";
import { useAppAbility } from "@/domains/identity/domain/ability";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useIngredientLookup } from "../useInventoryLookup";
import type {
    CategoryMeta,
    CountScope,
    InventoryCategory,
    ItemScope,
    Tab,
} from "./inventoryBoardTypes";

export function useInventoryBoardQueries(initialTab?: Tab) {
    const t = useTranslations("inventory");
    const router = useRouter();
    const pathname = usePathname();
    const staff = useAppSelector(selectCurrentStaff);
    const { can, canAny } = useAppAbility();

    const showMoney = useCanSeeInventoryMoney();
    const canCreateItem = useCanCreateInventoryItem();
    const canReadInventory = can("read", "Inventory");
    const canManageInventory = can("manage", "Inventory");
    const canEditOpeningStock =
        canManageInventory || staff?.role === "fnb_manager";
    const canManageCatalog = can("catalog", "Inventory");
    const canReceiveStock = can("receive", "Inventory");
    const canCountStock = can("count", "Inventory");
    const canWasteStock = can("waste", "Inventory");
    const canProduce = can("create", "Inventory");
    const canTransfer = canAny([
        ["request", "Inventory"],
        ["initiate", "Inventory"],
        ["receive", "Inventory"],
        ["approve", "Inventory"],
    ]);
    const isStorekeeper = staff?.role === "store_manager";
    const isFnbManager = staff?.role === "fnb_manager";
    /** F&B can open station flow as view-only report; storekeeper/manager act. */
    const canViewStationFlow = canReceiveStock || isFnbManager;
    // Storekeeper receives stock but does not manage the vendors directory.
    const canManageVendors =
        (canManageInventory || canReceiveStock) && !isStorekeeper;

    const inventoryBasePath = useMemo(() => {
        const cleaned = pathname.replace(/\/$/, "");
        const invIdx = cleaned.split("/").lastIndexOf("inventory");
        if (invIdx >= 0) {
            return (
                cleaned
                    .split("/")
                    .slice(0, invIdx + 1)
                    .join("/") || "/owner/inventory"
            );
        }
        if (cleaned.includes("/manager/")) return "/manager/inventory";
        if (cleaned.includes("/store/")) return "/store/inventory";
        return "/owner/inventory";
    }, [pathname]);

    const [tab, setTab] = useState<Tab>(() => {
        if (initialTab) return initialTab;
        if (typeof window !== "undefined") {
            const urlTab = new URLSearchParams(window.location.search).get(
                "tab",
            ) as Tab | null;
            if (urlTab) return urlTab;
        }
        return "stock";
    });

    useEffect(() => {
        if (initialTab) {
            setTab(initialTab);
            return;
        }
        if (typeof window !== "undefined") {
            const urlTab = new URLSearchParams(window.location.search).get(
                "tab",
            ) as Tab | null;
            if (urlTab) setTab(urlTab);
        }
    }, [initialTab, pathname]);

    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);
    const [lowStockOnly, setLowStockOnly] = useState(
        () =>
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("lowStock") === "1",
    );
    const [negativeOnly, setNegativeOnly] = useState(
        () =>
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("negative") === "1",
    );
    const [selectedCategoryId, setSelectedCategoryId] = useState("");
    const [itemScope, setItemScope] = useState<ItemScope>("ALL");
    const [ledgerType, setLedgerType] = useState("");
    const [activeCountId, setActiveCountId] = useState<string | null>(null);
    const [countScope, setCountScope] = useState<CountScope>("ALL");
    const [selectedCountIngredientIds, setSelectedCountIngredientIds] =
        useState<string[]>([]);
    const [locationId, setLocationId] = useState("");

    function goToTab(next: Tab) {
        setTab(next);
        setPage(1);
        setActiveCountId(null);
        const params = new URLSearchParams(
            typeof window !== "undefined" ? window.location.search : "",
        );
        params.set("tab", next);
        if (next !== "handovers") {
            params.delete("status");
            params.delete("hq");
        }
        if (next !== "station-issue") {
            params.delete("stationView");
        }
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }

    function ledgerTypeLabel(type: string) {
        const key = `ledgerTypes.${type}`;
        return t.has(key) ? t(key) : type;
    }

    function ledgerFilterLabel(value: string) {
        const groupKey = `ledgerGroups.${value}`;
        if (t.has(groupKey)) return t(groupKey);
        return ledgerTypeLabel(value);
    }

    const { data: unitsRes } = useListInventoryUnitsQuery();
    const unitOptions = unitsRes?.data ?? [];
    const { data: conversionsRes } = useListInventoryUnitConversionsQuery();
    const conversions = useMemo(
        () => conversionsRes?.data ?? [],
        [conversionsRes?.data],
    );
    const { data: categoriesRes } = useListInventoryCategoriesQuery();
    const dbCategories = categoriesRes?.data ?? [];
    const { data: networkRes } = useGetInventoryNetworkStatusQuery();
    const { data: locationsRes } = useListInventoryLocationsQuery();

    const network = networkRes?.data;
    const locations = useMemo(
        () => locationsRes?.data ?? [],
        [locationsRes?.data],
    );
    const isNetwork = network?.mode === "NETWORK";
    const canOperateCentral =
        network?.canOperateCentral ?? staff?.role === "owner";
    const canManageLocations = network?.canManageLocations ?? canOperateCentral;
    const canEnableMain = network?.canEnableMain ?? canOperateCentral;
    const mainLocation =
        locations.find(l => l.type === "MAIN_WAREHOUSE") ??
        network?.mainLocation ??
        null;
    const branchStores = locations.filter(l => l.type === "BRANCH_STORE");
    const isBranchScoped = !canOperateCentral && locations.length <= 1;
    const myBranchStore = isBranchScoped ? (branchStores[0] ?? null) : null;
    const singleLocation = isBranchScoped ? (locations[0] ?? null) : null;
    const selectedLocation = locations.find(l => l.id === locationId);
    const stockTargetName = selectedLocation
        ? selectedLocation.type === "MAIN_WAREHOUSE"
            ? `${selectedLocation.name} (${t("locationMain")})`
            : selectedLocation.type === "STATION_STORE"
              ? `${selectedLocation.station?.name ?? selectedLocation.name} (${t("storeCardStationBadge")})`
              : selectedLocation.branch?.name
                ? `${selectedLocation.name} · ${selectedLocation.branch.name}`
                : selectedLocation.name
        : singleLocation
          ? singleLocation.type === "STATION_STORE"
              ? `${singleLocation.station?.name ?? singleLocation.name} (${t("storeCardStationBadge")})`
              : singleLocation.branch?.name
                ? `${singleLocation.name} · ${singleLocation.branch.name}`
                : singleLocation.name
          : t("stockTargetDefaultBranch");

    function selectStockLocation(nextId: string) {
        setLocationId(nextId);
        setPage(1);
        const next = locations.find(l => l.id === nextId);
        const stationDefault =
            next?.type === "STATION_STORE" ? "STATION_RECIPES" : "ALL";
        setCountScope(stationDefault);
        setItemScope(stationDefault);
        setSelectedCountIngredientIds([]);
        setActiveCountId(null);
    }

    useEffect(() => {
        if (locations.length === 0) return;
        const stillValid = locations.some(l => l.id === locationId);
        const applyDefaultScope = (locId: string) => {
            const loc = locations.find(l => l.id === locId);
            const next =
                loc?.type === "STATION_STORE" ? "STATION_RECIPES" : "ALL";
            setItemScope(next);
            setCountScope(next);
        };
        if (isBranchScoped && singleLocation) {
            if (locationId !== singleLocation.id) {
                setLocationId(singleLocation.id);
                applyDefaultScope(singleLocation.id);
            }
            return;
        }
        if (!locationId || !stillValid) {
            const nextId =
                canOperateCentral && mainLocation
                    ? mainLocation.id
                    : (branchStores[0]?.id ?? locations[0].id);
            setLocationId(nextId);
            applyDefaultScope(nextId);
        }
    }, [
        isBranchScoped,
        singleLocation,
        canOperateCentral,
        mainLocation,
        branchStores,
        locations,
        locationId,
    ]);

    const tabs: {
        id: Tab;
        label: string;
        icon?: LucideIcon;
        iconColor?: string;
    }[] = useMemo(() => {
        const base: {
            id: Tab;
            label: string;
            icon?: LucideIcon;
            iconColor?: string;
        }[] = [
            ...(canReadInventory
                ? [
                      { id: "stock" as Tab, label: t("tabs.stock") },
                      {
                          id: "ingredients" as Tab,
                          label: t("tabs.ingredients"),
                      },
                      { id: "ledger" as Tab, label: t("tabs.ledger") },
                      {
                          id: "categories" as Tab,
                          label: t("tabs.categories"),
                          icon: Tag,
                          iconColor: "text-amber-600",
                      },
                      {
                          id: "units" as Tab,
                          label: t("tabs.units"),
                          icon: Ruler,
                          iconColor: "text-amber-600",
                      },
                  ]
                : []),
            ...(canManageVendors
                ? [
                      {
                          id: "vendors" as Tab,
                          label: t("tabs.vendors"),
                          icon: Store,
                          iconColor: "text-amber-600",
                      },
                  ]
                : []),
            ...(canOperateCentral && canManageInventory
                ? [
                      {
                          id: "drivers" as Tab,
                          label: t("tabs.drivers"),
                          icon: Truck,
                          iconColor: "text-amber-600",
                      },
                  ]
                : []),
            ...(canReceiveStock
                ? [
                      { id: "receive" as Tab, label: t("tabs.receive") },
                      {
                          id: "handovers" as Tab,
                          label: t("tabs.handovers"),
                      },
                  ]
                : []),
            ...(canViewStationFlow &&
            locationsRes?.meta?.stationInventoryEnabled
                ? [
                      {
                          id: "station-issue" as Tab,
                          label: t("tabs.stationIssue"),
                      },
                  ]
                : []),
            // Counts / waste are F&B manager work — hide from storekeeper.
            ...(!isStorekeeper && canWasteStock
                ? [{ id: "waste" as Tab, label: t("tabs.waste") }]
                : []),
            ...(canProduce
                ? [{ id: "yield" as Tab, label: t("tabs.yield") }]
                : []),
            ...(!isStorekeeper && canCountStock
                ? [{ id: "counts" as Tab, label: t("tabs.counts") }]
                : []),
        ];
        if (!isNetwork) return base;
        const networkTabs: {
            id: Tab;
            label: string;
            icon?: LucideIcon;
            iconColor?: string;
        }[] = [];
        if (canProduce) {
            networkTabs.push({ id: "produce", label: t("tabs.produce") });
        }
        if (canTransfer) {
            if (canOperateCentral) {
                networkTabs.push(
                    { id: "send", label: t("tabs.send") },
                    { id: "request", label: t("tabs.request") },
                    {
                        id: "pending-supply",
                        label: t("tabs.pendingSupply"),
                    },
                    { id: "my-requests", label: t("tabs.myRequests") },
                    { id: "outgoing", label: t("tabs.outgoing") },
                );
            } else {
                networkTabs.push(
                    { id: "request", label: t("tabs.request") },
                    { id: "my-requests", label: t("tabs.myRequests") },
                    { id: "incoming", label: t("tabs.incoming") },
                );
            }
        }
        return [...base, ...networkTabs];
    }, [
        t,
        isNetwork,
        canOperateCentral,
        canReadInventory,
        canManageVendors,
        canManageInventory,
        canReceiveStock,
        canViewStationFlow,
        canWasteStock,
        canProduce,
        canCountStock,
        canTransfer,
        isStorekeeper,
        locationsRes?.meta?.stationInventoryEnabled,
    ]);

    const categories: CategoryMeta[] = useMemo(() => {
        const branchSupplyTabs: Tab[] = canOperateCentral
            ? ["pending-supply", "send", "outgoing"]
            : ["request", "my-requests", "incoming"];

        // Produce stays central-prep; Yield is on Stock & Items so branches see it without Main Warehouse.
        const centralPrepTabs: Tab[] = canProduce ? ["produce"] : [];

        const stockTabs: Tab[] = canReadInventory
            ? [
                  "stock",
                  "ingredients",
                  "ledger",
                  "categories",
                  "units",
                  ...(canProduce ? (["yield"] as Tab[]) : []),
                  ...(canManageVendors ? (["vendors"] as Tab[]) : []),
                  ...(canOperateCentral && canManageInventory
                      ? (["drivers"] as Tab[])
                      : []),
              ]
            : [];
        const receivingAuditTabs: Tab[] = [
            ...(canReceiveStock ? (["receive", "handovers"] as Tab[]) : []),
            ...(canViewStationFlow &&
            locationsRes?.meta?.stationInventoryEnabled
                ? (["station-issue"] as Tab[])
                : []),
            ...(!isStorekeeper && canCountStock ? (["counts"] as Tab[]) : []),
            ...(!isStorekeeper && canWasteStock ? (["waste"] as Tab[]) : []),
        ];

        const allCats: CategoryMeta[] = [
            {
                id: "stock_items",
                label: t("categories.stockItems"),
                hint: t("categoryHints.stockItems"),
                icon: Boxes,
                tabs: stockTabs,
            },
            {
                id: "branch_supply",
                label: t("categories.branchSupply"),
                hint: t("categoryHints.branchSupply"),
                icon: Truck,
                tabs: isNetwork && canTransfer ? branchSupplyTabs : [],
            },
            {
                id: "receiving_audit",
                label: t("categories.receivingAudit"),
                hint: t("categoryHints.receivingAudit"),
                icon: ClipboardCheck,
                tabs: receivingAuditTabs,
            },
            {
                id: "central_prep",
                label: t("categories.centralPrep"),
                hint: t("categoryHints.centralPrep"),
                icon: ChefHat,
                tabs: centralPrepTabs,
            },
        ];

        return allCats.filter(cat => cat.tabs.length > 0);
    }, [
        canOperateCentral,
        isNetwork,
        t,
        canReadInventory,
        canManageVendors,
        canManageInventory,
        canTransfer,
        canReceiveStock,
        canViewStationFlow,
        canCountStock,
        canWasteStock,
        canProduce,
        isStorekeeper,
        locationsRes?.meta?.stationInventoryEnabled,
    ]);

    const routeCategory = useMemo<InventoryCategory>(() => {
        if (pathname.includes("/inventory/materials")) return "materials";
        if (pathname.includes("/inventory/transfers")) return "branch_supply";
        if (pathname.includes("/inventory/receiving")) return "receiving_audit";
        if (pathname.includes("/inventory/prep")) return "central_prep";
        return "stock_items";
    }, [pathname]);

    const activeCategory = useMemo<InventoryCategory>(() => {
        if (tab === "materials") return "materials";
        const found = categories.find(cat => cat.tabs.includes(tab));
        return found ? found.id : routeCategory;
    }, [categories, tab, routeCategory]);

    useEffect(() => {
        if (routeCategory === "materials") {
            goToTab("materials");
            return;
        }
        const targetCategory = categories.find(c => c.id === routeCategory);
        if (targetCategory && !targetCategory.tabs.includes(tab)) {
            goToTab(targetCategory.tabs[0]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- sync tab to route category only
    }, [routeCategory, categories]);

    const currentCategoryTabs = useMemo(() => {
        const current = categories.find(c => c.id === activeCategory);
        if (!current) return [];
        return current.tabs.map(tabId => {
            const found = tabs.find(item => item.id === tabId);
            return {
                id: tabId,
                label: found ? found.label : tabId,
                icon: found?.icon,
                iconColor: found?.iconColor,
            };
        });
    }, [categories, activeCategory, tabs]);

    useEffect(() => {
        if (routeCategory === "materials" || tab === "materials") return;
        if (tabs.length > 0 && !tabs.some(item => item.id === tab)) {
            goToTab(tabs[0].id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- correct invalid tab against available tabs
    }, [tabs, tab, routeCategory]);

    const listParams = useMemo(
        () => ({
            page,
            limit: 25,
            q: q.trim() || undefined,
            ...(selectedCategoryId ? { categoryId: selectedCategoryId } : {}),
            ...(tab === "stock" && lowStockOnly ? { lowStock: "true" } : {}),
            ...(tab === "stock" && negativeOnly
                ? { negativeOnly: "true" }
                : {}),
            ...(tab === "ledger" && ledgerType ? { type: ledgerType } : {}),
            ...(locationId ? { locationId } : {}),
            ...((tab === "stock" || tab === "ingredients") &&
            itemScope !== "ALL"
                ? { itemScope }
                : {}),
        }),
        [
            page,
            q,
            tab,
            lowStockOnly,
            negativeOnly,
            ledgerType,
            locationId,
            selectedCategoryId,
            itemScope,
        ],
    );

    const polling = usePollingOptions("inventory");
    const livePolling = usePollingOptions("live");

    const balances = useListInventoryBalancesQuery(listParams, {
        skip: tab !== "stock",
        ...polling,
    });
    const tabCounts = useListInventoryBalancesQuery(
        {
            page: 1,
            limit: 1,
            ...(locationId ? { locationId } : {}),
        },
        polling,
    );
    const ingredientCount = useListInventoryIngredientsQuery({
        page: 1,
        limit: 1,
    });
    const ingredients = useListInventoryIngredientsQuery(listParams, {
        skip:
            tab !== "ingredients" &&
            tab !== "receive" &&
            tab !== "waste" &&
            tab !== "yield" &&
            tab !== "counts",
    });
    const countIngredientPicker = useIngredientLookup(
        locationId,
        tab !== "counts" || !canCountStock || countScope !== "SELECTED",
    );
    const { data: yieldTestsRes, isLoading: yieldTestsLoading } =
        useListYieldTestsQuery(
            {
                page: 1,
                limit: 50,
                ...(locationId ? { locationId } : {}),
            },
            { skip: tab !== "yield" },
        );

    const [ledgerAnchor, setLedgerAnchor] = useState<{
        page: number;
        scope: string;
        id: string;
    }>();
    const ledgerScope = JSON.stringify({ ...listParams, page: undefined });
    const ledger = useListInventoryLedgerQuery(
        {
            ...listParams,
            after:
                ledgerAnchor?.page === page &&
                ledgerAnchor.scope === ledgerScope
                    ? ledgerAnchor.id
                    : undefined,
        },
        {
            skip: tab !== "ledger",
        },
    );
    const ledgerCount = useListInventoryLedgerQuery({
        page: 1,
        limit: 1,
        ...(locationId ? { locationId } : {}),
    });
    const counts = useListInventoryCountsQuery(
        { page, limit: 25, ...(locationId ? { locationId } : {}) },
        { skip: tab !== "counts" || !canCountStock },
    );
    const countsMeta = useListInventoryCountsQuery(
        { page: 1, limit: 1, ...(locationId ? { locationId } : {}) },
        { skip: !canCountStock },
    );
    const countDetail = useGetInventoryCountQuery(activeCountId ?? "", {
        skip: !activeCountId,
    });
    const pendingSupply = useListSupplyRequestsQuery(
        { page: 1, limit: 1, direction: "pending" },
        {
            skip: !isNetwork || !canOperateCentral || !canTransfer,
            ...livePolling,
        },
    );
    const pendingSupplyCount = pendingSupply.data?.meta?.total ?? 0;

    const pendingHandoversQuery = useListPurchaseHandoversQuery(
        {
            status: "PENDING",
            limit: 1,
            ...(locationId ? { locationId } : {}),
        },
        { skip: !canReceiveStock, ...livePolling },
    );
    const pendingHandoversCount =
        pendingHandoversQuery.data?.meta?.pendingCount ?? 0;

    const stationInventoryEnabled = Boolean(
        locationsRes?.meta?.stationInventoryEnabled,
    );
    const stationQueueQuery = useGetStoreStationQueueQuery(
        locationId ? { locationId } : undefined,
        {
            skip: !canViewStationFlow || !stationInventoryEnabled,
            ...livePolling,
        },
    );
    const pendingStationRequestsCount =
        stationQueueQuery.data?.data?.pendingRequests?.length ?? 0;
    const negativeCount = tabCounts.data?.summary?.negativeCount ?? 0;

    function getTabBadge(tabId: Tab): number | undefined {
        if (tabId === "stock") return tabCounts.data?.summary?.skuCount;
        if (tabId === "ingredients") return ingredientCount.data?.meta?.total;
        if (tabId === "ledger") return ledgerCount.data?.meta?.total;
        if (tabId === "counts") return countsMeta.data?.meta?.total;
        if (tabId === "pending-supply") {
            return pendingSupplyCount > 0 ? pendingSupplyCount : undefined;
        }
        if (tabId === "handovers") {
            return pendingHandoversCount > 0
                ? pendingHandoversCount
                : undefined;
        }
        if (tabId === "station-issue") {
            return pendingStationRequestsCount > 0
                ? pendingStationRequestsCount
                : undefined;
        }
        return undefined;
    }

    function resetPageOnSearch(value: string) {
        setQ(value);
        setPage(1);
    }

    const meta =
        tab === "stock"
            ? balances.data?.meta
            : tab === "ingredients"
              ? ingredients.data?.meta
              : tab === "ledger"
                ? ledger.data?.meta
                : counts.data?.meta;

    const ingredientOptions = ingredients.data?.data ?? [];

    return {
        t,
        router,
        pathname,
        showMoney,
        canCreateItem,
        canManageInventory,
        canEditOpeningStock,
        canManageCatalog,
        canReceiveStock,
        canCountStock,
        canWasteStock,
        canProduce,
        canTransfer,
        canViewStationFlow,
        canManageVendors,
        inventoryBasePath,
        tab,
        goToTab,
        q,
        setQ,
        page,
        setPage,
        lowStockOnly,
        setLowStockOnly,
        negativeOnly,
        setNegativeOnly,
        negativeCount,
        selectedCategoryId,
        setSelectedCategoryId,
        itemScope,
        setItemScope,
        ledgerType,
        setLedgerType,
        activeCountId,
        setActiveCountId,
        countScope,
        setCountScope,
        selectedCountIngredientIds,
        setSelectedCountIngredientIds,
        locationId,
        ledgerTypeLabel,
        ledgerFilterLabel,
        unitOptions,
        conversions,
        dbCategories,
        network,
        locations,
        isNetwork,
        canOperateCentral,
        canManageLocations,
        canEnableMain,
        mainLocation,
        branchStores,
        isBranchScoped,
        myBranchStore,
        singleLocation,
        selectedLocation,
        stockTargetName,
        selectStockLocation,
        routeCategory,
        currentCategoryTabs,
        balances,
        ingredients,
        countIngredientPicker,
        yieldTestsRes,
        yieldTestsLoading,
        ledgerAnchor,
        setLedgerAnchor,
        ledgerScope,
        ledger,
        counts,
        countDetail,
        pendingHandoversCount,
        stationInventoryEnabled,
        pendingStationRequestsCount,
        getTabBadge,
        resetPageOnSearch,
        meta,
        ingredientOptions,
    };
}
