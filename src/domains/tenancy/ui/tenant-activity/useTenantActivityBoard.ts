"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { SortState } from "@/components/custom/organisms/DataTable";
import {
    useGetSuperAdminTenantActivityQuery,
    useGetSuperAdminTenantOptionsQuery,
} from "@/context/services/superAdminApi";
import { useImpersonation } from "@/domains/identity/application/useImpersonation";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { daysAgoYmd, toYmd } from "./tenantActivitySupport";

export function useTenantActivityBoard(fixedTenantId?: string) {
    const t = useTranslations("tenantActivity");
    const todayStr = useMemo(() => toYmd(new Date()), []);

    const [selectedTenantId, setSelectedTenantId] = useState<string>(
        fixedTenantId || "",
    );
    const [selectedBranchId, setSelectedBranchId] = useState<string>("");
    const [datePreset, setDatePreset] = useState<
        "today" | "yesterday" | "7d" | "30d" | "custom"
    >("7d");
    const [startDate, setStartDate] = useState<string>(() => daysAgoYmd(6));
    const [endDate, setEndDate] = useState<string>(() => toYmd(new Date()));
    const [activeSection, setActiveSection] = useState<
        "daily" | "tables" | "movements"
    >("daily");

    const [dailySearch, setDailySearch] = useState<string>("");
    const [debouncedDailySearch, setDebouncedDailySearch] =
        useState<string>("");
    const [dailySort, setDailySort] = useState<SortState>(null);
    const [dailyPage, setDailyPage] = useState<number>(1);
    const [dailyPageSize, setDailyPageSize] = useState<number>(10);

    const [tableFilter, setTableFilter] = useState<
        "all" | "occupied" | "available"
    >("all");
    const [tableSearch, setTableSearch] = useState<string>("");
    const [debouncedTableSearch, setDebouncedTableSearch] =
        useState<string>("");
    const [tablesPage, setTablesPage] = useState<number>(1);
    const tablesPerPage = 16;

    const [movementCategory, setMovementCategory] = useState<string>("ALL");
    const [movementSearch, setMovementSearch] = useState<string>("");
    const [debouncedSearch, setDebouncedSearch] = useState<string>("");
    const [movementPage, setMovementPage] = useState<number>(1);
    const [movementPageSize, setMovementPageSize] = useState<number>(25);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedDailySearch(dailySearch);
            setDailyPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [dailySearch]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedTableSearch(tableSearch);
            setTablesPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [tableSearch]);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(movementSearch);
            setMovementPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [movementSearch]);

    useEffect(() => {
        setDailyPage(1);
        setTablesPage(1);
        setMovementPage(1);
    }, [selectedTenantId, selectedBranchId, startDate, endDate]);

    const effectiveTenantId = fixedTenantId || selectedTenantId || undefined;

    const { data: tenantsRes } = useGetSuperAdminTenantOptionsQuery(undefined, {
        skip: Boolean(fixedTenantId),
    });
    const tenants = tenantsRes?.data ?? [];

    const polling = usePollingOptions("live");
    const {
        data: activity,
        isLoading,
        isFetching,
        refetch,
    } = useGetSuperAdminTenantActivityQuery(
        {
            tenantId: effectiveTenantId,
            branchId: selectedBranchId || undefined,
            startDate,
            endDate,
            dailyPage,
            dailyLimit: dailyPageSize,
            dailySearch: debouncedDailySearch.trim() || undefined,
            dailySortBy: dailySort?.id,
            dailySortDir: dailySort?.dir,
            movementType: movementCategory,
            tablePage: tablesPage,
            tableLimit: tablesPerPage,
            tableFilter,
            tableSearch: debouncedTableSearch.trim() || undefined,
            movementPage,
            movementLimit: movementPageSize,
            movementSearch: debouncedSearch.trim() || undefined,
        },
        activeSection === "tables"
            ? polling
            : { refetchOnMountOrArgChange: true },
    );

    const { impersonate, isStarting: isImpersonating } = useImpersonation();

    function applyPreset(preset: "today" | "yesterday" | "7d" | "30d") {
        setDatePreset(preset);
        if (preset === "today") {
            setStartDate(todayStr);
            setEndDate(todayStr);
        } else if (preset === "yesterday") {
            const y = daysAgoYmd(1);
            setStartDate(y);
            setEndDate(y);
        } else if (preset === "7d") {
            setStartDate(daysAgoYmd(6));
            setEndDate(todayStr);
        } else if (preset === "30d") {
            setStartDate(daysAgoYmd(29));
            setEndDate(todayStr);
        }
    }

    const summary = activity?.summary;
    const branches = activity?.branches ?? [];
    const dailyRows = activity?.dailyBreakdown ?? [];
    const paginatedTables = useMemo(
        () => activity?.activeTables ?? [],
        [activity?.activeTables],
    );
    const movements = useMemo(
        () => activity?.movements ?? [],
        [activity?.movements],
    );

    const totalDailyRows = activity?.dailyPagination?.total ?? dailyRows.length;
    const totalDailyPages =
        activity?.dailyPagination?.totalPages ??
        Math.max(1, Math.ceil(totalDailyRows / dailyPageSize));
    const resolvedDailyPage = activity
        ? Math.min(dailyPage, totalDailyPages)
        : dailyPage;
    const unfilteredDailyRowsCount = summary?.dailyRowsCount ?? totalDailyRows;

    const totalTables = summary?.totalTablesCount ?? 0;
    const occupied = summary?.activeTablesCount ?? 0;
    const available = Math.max(0, totalTables - occupied);
    const fallbackFilteredCount =
        tableFilter === "occupied"
            ? occupied
            : tableFilter === "available"
              ? available
              : totalTables;
    const filteredCount =
        activity?.tablePagination?.total ?? fallbackFilteredCount;
    const totalTablePages =
        activity?.tablePagination?.totalPages ??
        Math.max(1, Math.ceil(filteredCount / tablesPerPage));
    const resolvedTablePage = activity
        ? Math.min(tablesPage, totalTablePages)
        : tablesPage;

    const totalMovements =
        activity?.movementPagination?.total ?? movements.length;
    const totalMovementPages =
        activity?.movementPagination?.totalPages ??
        Math.max(1, Math.ceil(totalMovements / movementPageSize));
    const resolvedMovementPage = activity
        ? Math.min(movementPage, totalMovementPages)
        : movementPage;

    const cashPct =
        summary && summary.cashVolume + summary.digitalVolume > 0
            ? Math.round(
                  (summary.cashVolume /
                      (summary.cashVolume + summary.digitalVolume)) *
                      100,
              )
            : 0;
    const digitalPct =
        summary && summary.cashVolume + summary.digitalVolume > 0
            ? 100 - cashPct
            : 0;

    return {
        t,
        effectiveTenantId,
        tenants,
        selectedTenantId,
        setSelectedTenantId,
        selectedBranchId,
        setSelectedBranchId,
        datePreset,
        setDatePreset,
        startDate,
        setStartDate,
        endDate,
        setEndDate,
        applyPreset,
        activeSection,
        setActiveSection,
        dailySearch,
        setDailySearch,
        dailySort,
        setDailySort,
        dailyPage: resolvedDailyPage,
        setDailyPage,
        dailyPageSize,
        setDailyPageSize,
        totalDailyRows,
        totalDailyPages,
        unfilteredDailyRowsCount,
        tableFilter,
        setTableFilter,
        tableSearch,
        setTableSearch,
        movementCategory,
        setMovementCategory,
        movementSearch,
        setMovementSearch,
        tablesPage: resolvedTablePage,
        setTablesPage,
        tablesPerPage,
        movementPage: resolvedMovementPage,
        setMovementPage,
        movementPageSize,
        setMovementPageSize,
        isLoading,
        isFetching,
        refetch,
        impersonate,
        isImpersonating,
        summary,
        branches,
        dailyRows,
        paginatedTables,
        movements,
        totalTables,
        occupied,
        available,
        filteredCount,
        totalTablePages,
        totalMovements,
        totalMovementPages,
        cashPct,
        digitalPct,
    };
}

export type TenantActivityBoardState = ReturnType<
    typeof useTenantActivityBoard
>;
