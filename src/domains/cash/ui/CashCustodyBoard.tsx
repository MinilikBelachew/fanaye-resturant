"use client";

import type { CashCustodyBoardProps } from "./cash-custody/useCashCustody";
import { ArrowDownRight, Landmark, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import DisputeResolutionModal from "./cash-custody/DisputeResolutionModal";
import { useCashCustody } from "./cash-custody/useCashCustody";
import CustodyFilters from "./cash-custody/CustodyFilters";
import CustodySummary from "./cash-custody/CustodySummary";
import WaiterBalances from "./cash-custody/WaiterBalances";
import CashierDrawers from "./cash-custody/CashierDrawers";
import CashDrops from "./cash-custody/CashDrops";

export default function CashCustodyBoard(props: CashCustodyBoardProps) {
    const custody = useCashCustody(props);
    const {
        isAmharic,
        activeTab,
        setActiveTab,
        selectedDisputeDrop,
        setSelectedDisputeDrop,
        refetch,
        summary,
        waiters,
        cashiers,
    } = custody;
    return (
        <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
            <CustodyFilters custody={custody} />
            <CustodySummary custody={custody} />
            {/* Navigation Tabs */}
            <div className="-mx-1 overflow-x-auto border-b border-hairline/80 px-1 [scrollbar-width:thin]">
                <div className="flex min-w-max gap-1">
                    <button
                        type="button"
                        onClick={() => setActiveTab("waiters")}
                        className={cn(
                            "flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-[12px] font-semibold transition-all sm:gap-2 sm:px-4 sm:py-3 sm:text-sm",
                            activeTab === "waiters"
                                ? "border-primary text-primary"
                                : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <User className="size-3.5 sm:size-4" />
                        <span className="whitespace-nowrap">
                            {isAmharic ? "አስተናጋጆች" : "Waiters"}
                        </span>
                        <Badge
                            variant="secondary"
                            className="px-1.5 py-0 text-[10px]"
                        >
                            {waiters.length}
                        </Badge>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("cashiers")}
                        className={cn(
                            "flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-[12px] font-semibold transition-all sm:gap-2 sm:px-4 sm:py-3 sm:text-sm",
                            activeTab === "cashiers"
                                ? "border-primary text-primary"
                                : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <Landmark className="size-3.5 sm:size-4" />
                        <span className="whitespace-nowrap">
                            {isAmharic ? "መሳቢያዎች" : "Drawers"}
                        </span>
                        <Badge
                            variant="secondary"
                            className="px-1.5 py-0 text-[10px]"
                        >
                            {cashiers.length}
                        </Badge>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("drops")}
                        className={cn(
                            "flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2.5 text-[12px] font-semibold transition-all sm:gap-2 sm:px-4 sm:py-3 sm:text-sm",
                            activeTab === "drops"
                                ? "border-primary text-primary"
                                : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        <ArrowDownRight className="size-3.5 sm:size-4" />
                        <span className="whitespace-nowrap">
                            {isAmharic ? "ዝውውሮች" : "Drops"}
                        </span>
                        {summary.activeDisputesCount > 0 ? (
                            <span className="flex size-2 rounded-full bg-rose-500 animate-pulse" />
                        ) : null}
                    </button>
                </div>
            </div>

            {/* TAB CONTENT */}

            {/* 1. WAITERS POUCH TAB */}
            <WaiterBalances custody={custody} />

            {/* 2. CASHIERS TILLS TAB */}
            <CashierDrawers custody={custody} />

            {/* 3. CASH DROPS & DISPUTES TAB */}
            <CashDrops custody={custody} />

            {/* DISPUTE RESOLUTION MODAL */}
            {selectedDisputeDrop && (
                <DisputeResolutionModal
                    drop={selectedDisputeDrop}
                    isOpen={Boolean(selectedDisputeDrop)}
                    onClose={() => setSelectedDisputeDrop(null)}
                    isAmharic={isAmharic}
                    onResolved={() => {
                        setSelectedDisputeDrop(null);
                        void refetch();
                    }}
                />
            )}
        </div>
    );
}
