"use client";

import { useMemo, useState } from "react";
import type {
    FbReportData,
    FbReportSoldItem,
} from "@/context/services/managerReportsApi";
import type { FbSubTab } from "./fbReportFormat";

export function useFbReport(data?: FbReportData) {
    const [subTab, setSubTab] = useState<FbSubTab>("overview");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [selectedDish, setSelectedDish] = useState<FbReportSoldItem | null>(
        null,
    );
    const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(
        null,
    );

    // Pagination states for DataTables
    const [soldItemsPage, setSoldItemsPage] = useState(1);
    const [dailyPage, setDailyPage] = useState(1);
    const [hourlyPage, setHourlyPage] = useState(1);
    const [variancePage, setVariancePage] = useState(1);
    const [auditPage, setAuditPage] = useState(1);
    const [dishDetailPage, setDishDetailPage] = useState(1);

    const soldItems = useMemo(() => data?.soldItems ?? [], [data?.soldItems]);
    const orderInstances = useMemo(
        () => data?.orderInstances ?? [],
        [data?.orderInstances],
    );

    // Distinct list of categories for filter pills
    const allCategoriesList = useMemo(() => {
        const set = new Set<string>();
        soldItems.forEach(item => {
            if (item.categoryName) set.add(item.categoryName);
        });
        return Array.from(set).sort();
    }, [soldItems]);

    // Filtered sold items by selected category
    const filteredSoldItems = useMemo(() => {
        if (selectedCategory === "all") return soldItems;
        return soldItems.filter(
            item =>
                item.categoryName.toLowerCase() ===
                selectedCategory.toLowerCase(),
        );
    }, [soldItems, selectedCategory]);

    // Filtered order instances for audit log
    const filteredOrderInstances = useMemo(() => {
        let list = orderInstances;
        if (selectedCategory !== "all") {
            list = list.filter(
                o =>
                    o.categoryName.toLowerCase() ===
                    selectedCategory.toLowerCase(),
            );
        }
        if (selectedDateFilter) {
            list = list.filter(o =>
                o.confirmedAt.startsWith(selectedDateFilter),
            );
        }
        return list;
    }, [orderInstances, selectedCategory, selectedDateFilter]);

    // Orders for the selected dish in Detail Page
    const dishOrders = useMemo(() => {
        if (!selectedDish) return [];
        return orderInstances.filter(
            o => o.itemName.toLowerCase() === selectedDish.name.toLowerCase(),
        );
    }, [orderInstances, selectedDish]);

    function onInspectDish(row: FbReportSoldItem) {
        setSelectedDish(row);
        setDishDetailPage(1);
    }

    function onViewDateOrders(date: string) {
        setSelectedDateFilter(date);
        setSubTab("order-audit");
    }

    return {
        subTab,
        setSubTab,
        selectedCategory,
        setSelectedCategory,
        selectedDish,
        setSelectedDish,
        selectedDateFilter,
        setSelectedDateFilter,
        soldItemsPage,
        setSoldItemsPage,
        dailyPage,
        setDailyPage,
        hourlyPage,
        setHourlyPage,
        variancePage,
        setVariancePage,
        auditPage,
        setAuditPage,
        dishDetailPage,
        setDishDetailPage,
        soldItems,
        allCategoriesList,
        filteredSoldItems,
        filteredOrderInstances,
        dishOrders,
        onInspectDish,
        onViewDateOrders,
    };
}
