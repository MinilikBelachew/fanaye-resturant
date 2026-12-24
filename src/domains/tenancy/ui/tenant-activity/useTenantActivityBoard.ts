"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    useGetSuperAdminTenantActivityQuery,
    useGetSuperAdminTenantOptionsQuery,
} from "@/context/services/superAdminApi";
import { useImpersonation } from "@/domains/identity/application/useImpersonation";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { daysAgoYmd, toYmd } from "./tenantActivitySupport";

export function useTenantActivityBoard(fixedTenantId?: string) {
    const t = useTranslations("tenantActivity");
    const isAm = useLocale() === "am";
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
    const [tableFilter, setTableFilter] = useState<
        "all" | "occupied" | "available"
    >("all");
    const [movementCategory, setMovementCategory] = useState<string>("ALL");
    const [movementSearch, setMovementSearch] = useState<string>("");
    const [debouncedSearch, setDebouncedSearch] = useState<string>("");

    const [dailyPage, setDailyPage] = useState<number>(1);
    const dailyPageSize = 10;
    const [tablesPage, setTablesPage] = useState<number>(1);
    const tablesPerPage = 16;
    const [movementPage, setMovementPage] = useState<number>(1);
    const [movementPageSize, setMovementPageSize] = useState<number>(25);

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
            movementType: movementCategory,
            tablePage: tablesPage,
            tableLimit: tablesPerPage,
            tableFilter,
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

    const totalTables = summary?.totalTablesCount ?? 0;
    const occupied = summary?.activeTablesCount ?? 0;
    const available = Math.max(0, totalTables - occupied);
    const filteredCount =
        tableFilter === "occupied"
            ? occupied
            : tableFilter === "available"
              ? available
              : totalTables;
    const totalTablePages = Math.max(
        1,
        Math.ceil(filteredCount / tablesPerPage),
    );
    useEffect(() => {
        if (summary && tablesPage > totalTablePages) {
            setTablesPage(totalTablePages);
        }
    }, [summary, tablesPage, totalTablePages]);

    const totalMovements =
        activity?.movementPagination?.total ?? movements.length;
    const totalMovementPages =
        activity?.movementPagination?.totalPages ??
        Math.max(1, Math.ceil(totalMovements / movementPageSize));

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
        isAm,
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
        tableFilter,
        setTableFilter,
        movementCategory,
        setMovementCategory,
        movementSearch,
        setMovementSearch,
        dailyPage,
        setDailyPage,
        dailyPageSize,
        tablesPage,
        setTablesPage,
        tablesPerPage,
        movementPage,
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
