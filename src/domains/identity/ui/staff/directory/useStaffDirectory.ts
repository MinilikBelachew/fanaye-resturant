import { useEffect, useMemo, useState } from "react";
import {
    type AdminStaffQueryArg,
    useAdminStaffQuery,
} from "@/context/services/staffApi";
import { useListBranchesQuery } from "@/context/services/branchesApi";

type FilterTab = "all" | "waiters" | "stations" | "management";

type StaffTabLabelKey =
    | "tabAllStaff"
    | "tabWaitersTables"
    | "tabStations"
    | "tabManagement";
export function useStaffDirectory(multiBranch: boolean) {
    const [branchFilter, setBranchFilter] = useState<"all" | string>(
        multiBranch ? "all" : "session",
    );
    const { data: branchesData } = useListBranchesQuery(
        multiBranch ? { activeOnly: true } : undefined,
        { skip: !multiBranch },
    );
    const branches = branchesData?.data ?? [];
    const [activeTab, setActiveTab] = useState<FilterTab>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [page, setPage] = useState(1);
    const staffQueryArg = useMemo((): AdminStaffQueryArg => {
        const base: AdminStaffQueryArg = {
            page,
            limit: 20,
            search: searchQuery.trim() || undefined,
            roleGroup:
                activeTab === "all"
                    ? undefined
                    : (activeTab as AdminStaffQueryArg["roleGroup"]),
        };
        if (!multiBranch) return base;
        if (branchFilter === "all") return { ...base, scope: "all" };
        return { ...base, branchId: branchFilter };
    }, [multiBranch, branchFilter, page, searchQuery, activeTab]);
    const { data, isLoading, isError, refetch } = useAdminStaffQuery(
        staffQueryArg,
        { refetchOnMountOrArgChange: true },
    );
    const liveStaff = useMemo(() => data?.data ?? [], [data?.data]);
    const shifts = data?.shifts ?? [];
    const canRegister =
        !multiBranch || (branchFilter !== "all" && Boolean(branchFilter));
    const registerBranchId =
        multiBranch && branchFilter !== "all" ? branchFilter : undefined;
    useEffect(() => {
        setPage(1);
    }, [activeTab, searchQuery, branchFilter]);

    const filteredStaff = liveStaff;
    const pagination = data?.pagination;
    const totalStaffCount = data?.counts?.total ?? liveStaff.length;
    const waitersCount =
        data?.counts?.waiters ??
        liveStaff.filter(m => m.roleCode === "WAITER").length;
    const stationStaffCount =
        data?.counts?.stations ??
        liveStaff.filter(m => m.roleCode === "STATION_OPERATOR").length;
    const allocatedTables = new Set(
        liveStaff.flatMap(member =>
            member.shiftCoverages.flatMap(coverage =>
                coverage.tables.map(table => table.tableId),
            ),
        ),
    ).size;
    const filterTabs = useMemo((): Array<
        [FilterTab, StaffTabLabelKey, number]
    > => {
        return [
            ["all", "tabAllStaff", totalStaffCount],
            ["waiters", "tabWaitersTables", waitersCount],
            ["stations", "tabStations", stationStaffCount],
            [
                "management",
                "tabManagement",
                totalStaffCount - waitersCount - stationStaffCount,
            ],
        ];
    }, [totalStaffCount, waitersCount, stationStaffCount]);
    return {
        branches,
        branchFilter,
        setBranchFilter,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        page,
        setPage,
        isLoading,
        isError,
        refetch,
        shifts,
        canRegister,
        registerBranchId,
        filteredStaff,
        pagination,
        totalStaffCount,
        waitersCount,
        stationStaffCount,
        allocatedTables,
        filterTabs,
    };
}
