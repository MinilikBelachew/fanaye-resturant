import { useState } from "react";
import { useLocale } from "next-intl";
import { useGetCashCustodyOverviewQuery } from "@/context/services/cashApi";
import type { CashDropOverviewItem } from "@/domains/cash/domain/cashApi";

export interface CashCustodyBoardProps {
    isOwner?: boolean;
}
export function useCashCustody({ isOwner = false }: CashCustodyBoardProps) {
    const locale = useLocale();
    const isAmharic = locale === "am";

    const [selectedBranch, setSelectedBranch] = useState<string>("ALL");
    const [selectedDate, setSelectedDate] = useState<string>("TODAY");
    const [customFromDate, setCustomFromDate] = useState<string>("");
    const [customToDate, setCustomToDate] = useState<string>("");
    const [datePickerOpen, setDatePickerOpen] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<
        "waiters" | "cashiers" | "drops"
    >("waiters");
    const [dropStatusFilter, setDropStatusFilter] = useState<string>("ALL");
    const [searchQuery, setSearchQuery] = useState<string>("");

    // Dispute modal state
    const [selectedDisputeDrop, setSelectedDisputeDrop] =
        useState<CashDropOverviewItem | null>(null);

    const { data, isLoading, isFetching, refetch } =
        useGetCashCustodyOverviewQuery(
            {
                branchId: selectedBranch,
                dateFilter: selectedDate,
                ...(selectedDate === "CUSTOM" && customFromDate
                    ? {
                          fromDate: customFromDate,
                          toDate: customToDate || customFromDate,
                      }
                    : {}),
            },
            { pollingInterval: 10000 },
        );

    const summary = data?.summary ?? {
        totalWaiterUndropped: "0.00",
        totalCashierDrawer: "0.00",
        totalDroppedToday: "0.00",
        activeDisputesCount: 0,
        activeWaitersCount: 0,
        activeCashiersCount: 0,
    };

    const branches = data?.branches ?? [];
    const waiters = data?.waiters ?? [];
    const cashiers = data?.cashiers ?? [];
    const drops = data?.recentDrops ?? [];

    // Filtered drops list
    const filteredDrops = drops.filter(drop => {
        if (dropStatusFilter !== "ALL") {
            if (
                dropStatusFilter === "DISPUTED" &&
                drop.status !== "DISPUTED" &&
                !drop.disputeId
            )
                return false;
            if (dropStatusFilter === "INITIATED" && drop.status !== "INITIATED")
                return false;
            if (
                dropStatusFilter === "RECEIVED" &&
                drop.status !== "RECEIVED" &&
                drop.status !== "RESOLVED"
            )
                return false;
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const matchWaiter = drop.waiterName.toLowerCase().includes(q);
            const matchCashier = (drop.cashierName || "")
                .toLowerCase()
                .includes(q);
            const matchBranch = drop.branchName.toLowerCase().includes(q);
            return matchWaiter || matchCashier || matchBranch;
        }
        return true;
    });

    const formatTime = (iso?: string | null) => {
        if (!iso) return "—";
        try {
            return new Date(iso).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return iso;
        }
    };

    return {
        isOwner,
        isAmharic,
        selectedBranch,
        setSelectedBranch,
        selectedDate,
        setSelectedDate,
        customFromDate,
        setCustomFromDate,
        customToDate,
        setCustomToDate,
        datePickerOpen,
        setDatePickerOpen,
        activeTab,
        setActiveTab,
        dropStatusFilter,
        setDropStatusFilter,
        searchQuery,
        setSearchQuery,
        selectedDisputeDrop,
        setSelectedDisputeDrop,
        data,
        isLoading,
        isFetching,
        refetch,
        summary,
        branches,
        waiters,
        cashiers,
        filteredDrops,
        formatTime,
    };
}
export type CashCustodyState = ReturnType<typeof useCashCustody>;
