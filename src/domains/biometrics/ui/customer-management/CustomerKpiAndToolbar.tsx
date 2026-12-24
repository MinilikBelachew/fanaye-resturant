"use client";

import {
    Calendar,
    Crown,
    LayoutGrid,
    List,
    Search,
    UserCheck,
    Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

type BranchOption = {
    id: string;
    name: string;
    displayCode?: string | null;
};

type BiometricStats = {
    totalEnrolledCustomers: number;
    totalVisitsAccumulated: number;
    vipCount: number;
    regularCount: number;
};

export function CustomerKpiAndToolbar({
    isAm,
    isOwnerView,
    stats,
    search,
    onChangeSearch,
    selectedBranchFilter,
    onChangeBranchFilter,
    branches,
    tierFilter,
    onChangeTierFilter,
    viewMode,
    setViewMode,
}: {
    isAm: boolean;
    isOwnerView: boolean;
    stats: BiometricStats;
    search: string;
    onChangeSearch: (value: string) => void;
    selectedBranchFilter: string;
    onChangeBranchFilter: (value: string) => void;
    branches: BranchOption[];
    tierFilter: string;
    onChangeTierFilter: (value: string) => void;
    viewMode: "cards" | "table";
    setViewMode: (mode: "cards" | "table") => void;
}) {
    return (
        <>
            {/* KPI Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-slate-50 to-white dark:from-slate-900 dark:to-slate-850 border-slate-200 dark:border-slate-800">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {isOwnerView
                                        ? "Brand-Wide Enrolled Faces"
                                        : "Total Enrolled Faces"}
                                </p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                                    {stats.totalEnrolledCustomers}
                                </p>
                            </div>
                            <div className="p-2.5 bg-blue-500/10 text-blue-500 rounded-full">
                                <UserCheck className="size-5" />
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2">
                            Unique biometric customers
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-slate-50 to-white dark:from-slate-900 dark:to-slate-850 border-slate-200 dark:border-slate-800">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Total Dining Visits
                                </p>
                                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                    {stats.totalVisitsAccumulated}
                                </p>
                            </div>
                            <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-full">
                                <Calendar className="size-5" />
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2">
                            Debounced dining sessions
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-slate-50 to-white dark:from-slate-900 dark:to-slate-850 border-slate-200 dark:border-slate-800">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    VIP &amp; VVIP Guests
                                </p>
                                <p className="text-2xl font-bold text-amber-500 mt-1">
                                    {stats.vipCount}
                                </p>
                            </div>
                            <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-full">
                                <Crown className="size-5" />
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2">
                            10% &amp; 15% discount eligible
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-slate-50 to-white dark:from-slate-900 dark:to-slate-850 border-slate-200 dark:border-slate-800">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Regular Guests
                                </p>
                                <p className="text-2xl font-bold text-slate-700 dark:text-slate-300 mt-1">
                                    {stats.regularCount}
                                </p>
                            </div>
                            <div className="p-2.5 bg-slate-500/10 text-slate-500 rounded-full">
                                <Users className="size-5" />
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2">
                            Active customer pool
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Search, Branch Switcher & View Mode Toolbar */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2.5 flex-1 max-w-xl">
                    <div className="relative flex-1 min-w-[240px]">
                        <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <Input
                            value={search}
                            onChange={e => onChangeSearch(e.target.value)}
                            placeholder={
                                isAm
                                    ? "ኮድ (#CUST-XXXX)፣ ስም፣ ስልክ፣ ማስታወሻ ፈልግ..."
                                    : "Search code (#CUST-XXXX), name, phone, notes..."
                            }
                            className="pl-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs"
                        />
                    </div>

                    {/* Owner Branch Switcher */}
                    {isOwnerView && (
                        <Select
                            value={selectedBranchFilter}
                            onValueChange={onChangeBranchFilter}
                        >
                            <SelectTrigger className="w-40 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs">
                                <SelectValue
                                    placeholder={
                                        isAm ? "ሁሉም ቅርንጫፎች" : "All Branches"
                                    }
                                />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">
                                    🏢 {isAm ? "ሁሉም ቅርንጫፎች" : "All Branches"}
                                </SelectItem>
                                {branches.map(b => (
                                    <SelectItem
                                        key={b.id}
                                        value={b.id}
                                        className="text-xs"
                                    >
                                        {b.name} ({b.displayCode})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}

                    <Select
                        value={tierFilter}
                        onValueChange={onChangeTierFilter}
                    >
                        <SelectTrigger className="w-36 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs">
                            <SelectValue
                                placeholder={isAm ? "ሁሉም ደረጃዎች" : "All Tiers"}
                            />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">
                                {isAm ? "ሁሉም ደረጃዎች" : "All Tiers"}
                            </SelectItem>
                            <SelectItem value="REGULAR">
                                {isAm
                                    ? "መደበኛ (ደረጃውን የጠበቀ)"
                                    : "Regular (Standard)"}
                            </SelectItem>
                            <SelectItem value="VIP">
                                {isAm ? "ቪአይፒ (10% ቅናሽ)" : "VIP (10% Off)"}
                            </SelectItem>
                            <SelectItem value="VVIP">
                                {isAm ? "ቪቪአይፒ (15% ቅናሽ)" : "VVIP (15% Off)"}
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* View Mode Toggle: Cards vs DataTable */}
                <div className="flex items-center gap-2 self-end lg:self-auto">
                    <span className="text-xs text-slate-400 font-medium">
                        View:
                    </span>
                    <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-slate-100 dark:bg-slate-900">
                        <Button
                            variant={viewMode === "cards" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("cards")}
                            className={`h-7 px-3 text-xs gap-1.5 ${
                                viewMode === "cards"
                                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold"
                                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            }`}
                        >
                            <LayoutGrid className="size-3.5" />
                            Cards
                        </Button>
                        <Button
                            variant={viewMode === "table" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("table")}
                            className={`h-7 px-3 text-xs gap-1.5 ${
                                viewMode === "table"
                                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold"
                                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            }`}
                        >
                            <List className="size-3.5" />
                            DataTable
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
}
