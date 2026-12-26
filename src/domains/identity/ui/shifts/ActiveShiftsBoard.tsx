"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRightLeft,
    Banknote,
    Clock,
    LogOut,
    RefreshCw,
    Search,
    ShieldAlert,
    Table2,
    Users,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import {
    useManagerActiveSessionsQuery,
    type ActiveShiftSummary,
} from "@/context/services/shiftsApi";
import { ManagerForceClockOutModal } from "@/domains/floor/ui/ManagerForceClockOutModal";
import { formatEtb } from "@/lib/money";

type FilterTab = "ALL" | "EXPIRED" | "WAITERS" | "CASHIER" | "KITCHEN";

interface ActiveShiftsBoardProps {
    basePath?: string;
}

export default function ActiveShiftsBoard({
    basePath = "/manager/staff",
}: ActiveShiftsBoardProps) {
    const t = useTranslations("managerStaff.activeShifts");
    const _tCommon = useTranslations("common");
    const {
        data: sessions,
        isLoading,
        isFetching,
        refetch,
    } = useManagerActiveSessionsQuery(undefined, {
        pollingInterval: 10000,
        refetchOnFocus: true,
    });

    const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedSession, setSelectedSession] =
        useState<ActiveShiftSummary | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const activeList = useMemo(() => sessions ?? [], [sessions]);

    // KPI summaries
    const expiredList = useMemo(
        () => activeList.filter(s => s.isExpired),
        [activeList],
    );

    const waitersList = useMemo(
        () =>
            activeList.filter(
                s => (s.roleCode || "").toUpperCase() === "WAITER",
            ),
        [activeList],
    );

    const cashiersList = useMemo(
        () =>
            activeList.filter(
                s =>
                    (s.roleCode || "").toUpperCase() === "CASHIER" ||
                    s.hasCashierDrawer,
            ),
        [activeList],
    );

    const kitchenList = useMemo(
        () =>
            activeList.filter(s => {
                const role = (s.roleCode || "").toUpperCase();
                return (
                    role !== "WAITER" &&
                    role !== "CASHIER" &&
                    !s.hasCashierDrawer
                );
            }),
        [activeList],
    );

    // Total cashier expected cash
    const totalCashierDrawerCash = useMemo(() => {
        return cashiersList.reduce(
            (sum, c) => sum + parseFloat(c.drawerExpectedCash || "0"),
            0,
        );
    }, [cashiersList]);

    // Total open tables across waiters
    const totalOpenTables = useMemo(() => {
        return waitersList.reduce(
            (sum, w) => sum + (w.openTablesCount || 0),
            0,
        );
    }, [waitersList]);

    // Filtered list by tab and search
    const filteredList = useMemo(() => {
        return activeList.filter(s => {
            // Tab filter
            if (activeTab === "EXPIRED" && !s.isExpired) return false;
            if (
                activeTab === "WAITERS" &&
                (s.roleCode || "").toUpperCase() !== "WAITER"
            )
                return false;
            if (
                activeTab === "CASHIER" &&
                (s.roleCode || "").toUpperCase() !== "CASHIER" &&
                !s.hasCashierDrawer
            )
                return false;
            if (activeTab === "KITCHEN") {
                const role = (s.roleCode || "").toUpperCase();
                if (
                    role === "WAITER" ||
                    role === "CASHIER" ||
                    s.hasCashierDrawer
                )
                    return false;
            }

            // Search query filter
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const name = (s.staffName || "").toLowerCase();
                const role = (s.roleName || s.roleCode || "").toLowerCase();
                return name.includes(q) || role.includes(q);
            }

            return true;
        });
    }, [activeList, activeTab, searchQuery]);

    // Candidates for table reassignment
    const candidateWaiters = useMemo(() => {
        return waitersList.map(w => ({
            staffMembershipId: w.staffMembershipId,
            name: w.staffName,
            roleName: w.roleName || w.roleCode,
        }));
    }, [waitersList]);

    function handleOpenForceClockOut(session: ActiveShiftSummary) {
        setSelectedSession(session);
        setIsModalOpen(true);
    }

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-4">
                {/* Back to HR */}
                <Link
                    href={basePath}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-gray hover:text-foreground transition-colors w-fit"
                >
                    <ArrowLeft className="size-3.5" />
                    {t("backToHrDirectory")}
                </Link>

                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <PageHeader
                        compact
                        eyebrow={t("eyebrowHrShifts")}
                        title={t("title")}
                        description={t("subtitle")}
                    />
                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <Link href={`${basePath}/handovers`}>
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5 text-xs font-semibold"
                            >
                                <ArrowRightLeft className="size-3.5 text-brand" />
                                {t("shiftHandoversBtn")}
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => refetch()}
                            disabled={isFetching}
                            className="gap-1.5 text-xs font-semibold"
                        >
                            <RefreshCw
                                className={`size-3.5 ${isFetching ? "animate-spin text-brand" : ""}`}
                            />
                            {t("refreshLive")}
                        </Button>
                    </div>
                </div>

                {/* Expired Shifts Action Banner */}
                {expiredList.length > 0 ? (
                    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3 text-amber-950 dark:text-amber-200 animate-in fade-in duration-200">
                        <div className="flex items-center gap-2.5">
                            <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                            <div>
                                <p className="text-sm font-bold">
                                    {t("expiredBannerTitle", {
                                        count: expiredList.length,
                                    })}
                                </p>
                                <p className="text-xs text-amber-900/80 dark:text-amber-300/80">
                                    {t("expiredBannerDesc")}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                            {expiredList.map(exp => (
                                <Button
                                    key={exp.shiftSessionId}
                                    size="sm"
                                    variant="outline"
                                    className="border-amber-500/40 bg-white/90 dark:bg-slate-900 text-xs font-semibold hover:bg-amber-50 shadow-xs"
                                    onClick={() => handleOpenForceClockOut(exp)}
                                >
                                    <LogOut className="mr-1.5 size-3.5 text-amber-600" />
                                    {t("resolve", {
                                        name: exp.staffName,
                                        detail:
                                            exp.hasCashierDrawer ||
                                            exp.roleCode === "CASHIER"
                                                ? t("resolveCashierDrawer")
                                                : exp.openTablesCount > 0
                                                  ? t("resolveOpenTables", {
                                                        count: exp.openTablesCount,
                                                    })
                                                  : exp.roleName ||
                                                    t("resolveStaffFallback"),
                                    })}
                                </Button>
                            ))}
                        </div>
                    </div>
                ) : null}

                {/* Top KPI Cards */}
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
                    <div className="rounded-[18px] border border-hairline bg-card p-3 shadow-subtle sm:p-4">
                        <div className="flex items-center justify-between text-slate-gray">
                            <p className="text-[11px] font-semibold uppercase tracking-wider">
                                {t("totalClockedIn")}
                            </p>
                            <Users className="size-4 text-brand" />
                        </div>
                        <p className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
                            {activeList.length}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-gray">
                            {t("staffActivelyOnDuty")}
                        </p>
                    </div>

                    <div className="rounded-[18px] border border-hairline bg-card p-3 shadow-subtle sm:p-4">
                        <div className="flex items-center justify-between text-slate-gray">
                            <p className="text-[11px] font-semibold uppercase tracking-wider">
                                {t("expiredShifts")}
                            </p>
                            <ShieldAlert
                                className={`size-4 ${expiredList.length > 0 ? "text-amber-500" : "text-emerald-500"}`}
                            />
                        </div>
                        <p
                            className={`mt-2 text-xl font-bold sm:text-2xl ${
                                expiredList.length > 0
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-foreground"
                            }`}
                        >
                            {expiredList.length}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-gray">
                            {expiredList.length > 0
                                ? t("actionNeeded")
                                : t("allShiftsOk")}
                        </p>
                    </div>

                    <div className="rounded-[18px] border border-hairline bg-card p-3 shadow-subtle sm:p-4">
                        <div className="flex items-center justify-between text-slate-gray">
                            <p className="text-[11px] font-semibold uppercase tracking-wider">
                                {t("waitersTables")}
                            </p>
                            <Table2 className="size-4 text-emerald-600" />
                        </div>
                        <p className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
                            {t("waitersCountLabel", {
                                count: waitersList.length,
                            })}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-gray">
                            {t("diningTablesActive", {
                                count: totalOpenTables,
                            })}
                        </p>
                    </div>

                    <div className="rounded-[18px] border border-hairline bg-card p-3 shadow-subtle sm:p-4">
                        <div className="flex items-center justify-between text-slate-gray">
                            <p className="text-[11px] font-semibold uppercase tracking-wider">
                                {t("cashierDrawers")}
                            </p>
                            <Banknote className="size-4 text-emerald-600" />
                        </div>
                        <p className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
                            {formatEtb(totalCashierDrawerCash)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-gray">
                            {t("openRegisterDrawers", {
                                count: cashiersList.length,
                            })}
                        </p>
                    </div>
                </div>

                {/* Filter Tabs & Search Bar */}
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="no-scrollbar scrollbar-none -mx-1 flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto rounded-[14px] border border-hairline bg-secondary/30 p-1 px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                        <button
                            type="button"
                            onClick={() => setActiveTab("ALL")}
                            className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all ${
                                activeTab === "ALL"
                                    ? "bg-white dark:bg-card text-foreground shadow-xs"
                                    : "text-slate-gray hover:text-foreground"
                            }`}
                        >
                            {t("tabAll")} ({activeList.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("EXPIRED")}
                            className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all ${
                                activeTab === "EXPIRED"
                                    ? "bg-white dark:bg-card text-amber-600 dark:text-amber-400 shadow-xs"
                                    : "text-slate-gray hover:text-foreground"
                            }`}
                        >
                            {t("tabExpired")} ({expiredList.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("WAITERS")}
                            className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all ${
                                activeTab === "WAITERS"
                                    ? "bg-white dark:bg-card text-foreground shadow-xs"
                                    : "text-slate-gray hover:text-foreground"
                            }`}
                        >
                            {t("tabWaiters")} ({waitersList.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("CASHIER")}
                            className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all ${
                                activeTab === "CASHIER"
                                    ? "bg-white dark:bg-card text-foreground shadow-xs"
                                    : "text-slate-gray hover:text-foreground"
                            }`}
                        >
                            {t("tabCashiers")} ({cashiersList.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("KITCHEN")}
                            className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all ${
                                activeTab === "KITCHEN"
                                    ? "bg-white dark:bg-card text-foreground shadow-xs"
                                    : "text-slate-gray hover:text-foreground"
                            }`}
                        >
                            {t("tabKitchen")} ({kitchenList.length})
                        </button>
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-gray" />
                        <Input
                            placeholder={t("searchPlaceholder")}
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="h-9 pl-9 text-xs rounded-xl"
                        />
                    </div>
                </div>

                {/* Mobile: active shift cards */}
                <div className="space-y-2 md:hidden">
                    {isLoading ? (
                        <div className="rounded-2xl border border-hairline bg-card px-4 py-10 text-center text-slate-gray">
                            {t("loading")}
                        </div>
                    ) : filteredList.length === 0 ? (
                        <div className="rounded-2xl border border-hairline bg-card px-4 py-10 text-center text-slate-gray">
                            {t("empty")}
                        </div>
                    ) : (
                        filteredList.map(session => {
                            const isCashierRole =
                                session.roleCode === "CASHIER" ||
                                session.hasCashierDrawer;
                            const isWaiterRole = session.roleCode === "WAITER";
                            return (
                                <article
                                    key={session.shiftSessionId}
                                    className="rounded-2xl border border-hairline bg-card p-3.5 shadow-xs"
                                >
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                                            {session.staffName
                                                .charAt(0)
                                                .toUpperCase()}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-foreground">
                                                {session.staffName}
                                            </p>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                <Badge
                                                    variant="outline"
                                                    className={`text-[11px] font-semibold ${
                                                        isCashierRole
                                                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                                            : isWaiterRole
                                                              ? "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
                                                              : "border-slate-300 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                    }`}
                                                >
                                                    {session.roleName ||
                                                        session.roleCode ||
                                                        t(
                                                            "resolveStaffFallback",
                                                        )}
                                                </Badge>
                                                {session.isExpired ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                                        <AlertTriangle className="size-3" />
                                                        {t("expiredLabel")}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                        <Clock className="size-3" />
                                                        {t("onDutyLabel")}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <dl className="mt-3 space-y-2 border-t border-hairline pt-3 text-[12px]">
                                        <div className="flex justify-between gap-3">
                                            <dt className="text-slate-gray">
                                                {t("colClockIn")}
                                            </dt>
                                            <dd className="font-medium text-foreground">
                                                {new Date(
                                                    session.clockInAt,
                                                ).toLocaleTimeString([], {
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })}
                                                {session.scheduledEndAt
                                                    ? t("endInlinePrefix", {
                                                          time: new Date(
                                                              session.scheduledEndAt,
                                                          ).toLocaleTimeString(
                                                              [],
                                                              {
                                                                  hour: "2-digit",
                                                                  minute: "2-digit",
                                                              },
                                                          ),
                                                      })
                                                    : ""}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-slate-gray">
                                                {t("colCustody")}
                                            </dt>
                                            <dd className="mt-1">
                                                {isCashierRole ? (
                                                    <div className="space-y-0.5">
                                                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                                            <Banknote className="size-3.5" />
                                                            {t("drawerPrefix")}{" "}
                                                            {formatEtb(
                                                                parseFloat(
                                                                    session.drawerExpectedCash ||
                                                                        "0",
                                                                ),
                                                            )}
                                                        </div>
                                                        {session.drawerOpeningFloat ? (
                                                            <p className="text-[11px] text-slate-gray">
                                                                {t(
                                                                    "floatPrefix",
                                                                )}{" "}
                                                                {formatEtb(
                                                                    parseFloat(
                                                                        session.drawerOpeningFloat,
                                                                    ),
                                                                )}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                ) : isWaiterRole ? (
                                                    <div className="space-y-0.5">
                                                        <div className="flex items-center gap-1.5 text-xs font-medium">
                                                            <Table2 className="size-3.5 text-slate-gray" />
                                                            {t(
                                                                "activeTablesCount",
                                                                {
                                                                    count: session.openTablesCount,
                                                                },
                                                            )}
                                                        </div>
                                                        {parseFloat(
                                                            session.undroppedCash ||
                                                                "0",
                                                        ) > 0 ? (
                                                            <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                                                {t(
                                                                    "undroppedPrefix",
                                                                )}{" "}
                                                                {formatEtb(
                                                                    parseFloat(
                                                                        session.undroppedCash,
                                                                    ),
                                                                )}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-gray">
                                                        {t(
                                                            "generalStationDuty",
                                                        )}
                                                    </span>
                                                )}
                                            </dd>
                                        </div>
                                    </dl>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className={`mt-3 w-full text-xs font-semibold ${
                                            session.isExpired
                                                ? "border-amber-500/40 bg-amber-500/10 text-amber-900 hover:bg-amber-500/20 dark:text-amber-300"
                                                : "border-hairline text-slate-gray hover:text-foreground"
                                        }`}
                                        onClick={() =>
                                            handleOpenForceClockOut(session)
                                        }
                                    >
                                        <LogOut className="mr-1.5 size-3" />
                                        {isCashierRole
                                            ? t("reconcileDrawerBtn")
                                            : t("forceClockOutBtn")}
                                    </Button>
                                </article>
                            );
                        })
                    )}
                </div>

                {/* Desktop: active shifts table */}
                <div className="hidden overflow-hidden rounded-[20px] border border-hairline bg-card shadow-subtle md:block">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[880px] text-left text-[13px]">
                            <thead className="border-b border-hairline bg-secondary/40 text-[11px] font-semibold tracking-wider text-slate-gray uppercase">
                                <tr>
                                    <th className="px-5 py-3">
                                        {t("colStaff")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colRole")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colClockIn")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colStatus")}
                                    </th>
                                    <th className="px-5 py-3">
                                        {t("colCustody")}
                                    </th>
                                    <th className="px-5 py-3 text-right">
                                        {t("colActions")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-hairline">
                                {isLoading ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-10 text-center text-slate-gray"
                                        >
                                            {t("loading")}
                                        </td>
                                    </tr>
                                ) : filteredList.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-10 text-center text-slate-gray"
                                        >
                                            {t("empty")}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredList.map(session => {
                                        const isCashierRole =
                                            session.roleCode === "CASHIER" ||
                                            session.hasCashierDrawer;
                                        const isWaiterRole =
                                            session.roleCode === "WAITER";

                                        return (
                                            <tr
                                                key={session.shiftSessionId}
                                                className="hover:bg-secondary/20 transition-colors"
                                            >
                                                {/* Staff Info */}
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                                                            {session.staffName
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </span>
                                                        <div>
                                                            <p className="font-semibold text-foreground">
                                                                {
                                                                    session.staffName
                                                                }
                                                            </p>
                                                            <p className="text-[11px] text-slate-gray">
                                                                {t("idPrefix")}{" "}
                                                                {session.staffMembershipId.slice(
                                                                    0,
                                                                    8,
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Role */}
                                                <td className="px-5 py-3.5">
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[11px] font-semibold ${
                                                            isCashierRole
                                                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                                                : isWaiterRole
                                                                  ? "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
                                                                  : "border-slate-300 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                        }`}
                                                    >
                                                        {session.roleName ||
                                                            session.roleCode ||
                                                            t(
                                                                "resolveStaffFallback",
                                                            )}
                                                    </Badge>
                                                </td>

                                                {/* Clock-In */}
                                                <td className="px-5 py-3.5">
                                                    <div className="space-y-0.5">
                                                        <p className="font-medium text-foreground">
                                                            {new Date(
                                                                session.clockInAt,
                                                            ).toLocaleTimeString(
                                                                [],
                                                                {
                                                                    hour: "2-digit",
                                                                    minute: "2-digit",
                                                                },
                                                            )}
                                                        </p>
                                                        {session.scheduledEndAt ? (
                                                            <p className="text-[11px] text-slate-gray">
                                                                {t(
                                                                    "endPrefix",
                                                                    {
                                                                        time: new Date(
                                                                            session.scheduledEndAt,
                                                                        ).toLocaleTimeString(
                                                                            [],
                                                                            {
                                                                                hour: "2-digit",
                                                                                minute: "2-digit",
                                                                            },
                                                                        ),
                                                                    },
                                                                )}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </td>

                                                {/* Shift Status */}
                                                <td className="px-5 py-3.5">
                                                    {session.isExpired ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                                            <AlertTriangle className="size-3" />
                                                            {t(
                                                                "expiredWindowLabel",
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                            <Clock className="size-3" />
                                                            {t("onDutyLabel")}
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Custody / Responsibility */}
                                                <td className="px-5 py-3.5">
                                                    {isCashierRole ? (
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                                                <Banknote className="size-3.5" />
                                                                <span>
                                                                    {t(
                                                                        "drawerPrefix",
                                                                    )}{" "}
                                                                    {formatEtb(
                                                                        parseFloat(
                                                                            session.drawerExpectedCash ||
                                                                                "0",
                                                                        ),
                                                                    )}
                                                                </span>
                                                            </div>
                                                            {session.drawerOpeningFloat ? (
                                                                <p className="text-[11px] text-slate-gray">
                                                                    {t(
                                                                        "floatPrefix",
                                                                    )}{" "}
                                                                    {formatEtb(
                                                                        parseFloat(
                                                                            session.drawerOpeningFloat,
                                                                        ),
                                                                    )}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                    ) : isWaiterRole ? (
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                                                                <Table2 className="size-3.5 text-slate-gray" />
                                                                <span>
                                                                    {t(
                                                                        "activeTablesCount",
                                                                        {
                                                                            count: session.openTablesCount,
                                                                        },
                                                                    )}
                                                                </span>
                                                            </div>
                                                            {parseFloat(
                                                                session.undroppedCash ||
                                                                    "0",
                                                            ) > 0 ? (
                                                                <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                                                    {t(
                                                                        "undroppedPrefix",
                                                                    )}{" "}
                                                                    {formatEtb(
                                                                        parseFloat(
                                                                            session.undroppedCash,
                                                                        ),
                                                                    )}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-gray">
                                                            {t(
                                                                "generalStationDuty",
                                                            )}
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Action */}
                                                <td className="px-5 py-3.5 text-right">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className={`text-xs font-semibold ${
                                                            session.isExpired
                                                                ? "border-amber-500/40 bg-amber-500/10 text-amber-900 hover:bg-amber-500/20 dark:text-amber-300"
                                                                : "border-hairline text-slate-gray hover:text-foreground"
                                                        }`}
                                                        onClick={() =>
                                                            handleOpenForceClockOut(
                                                                session,
                                                            )
                                                        }
                                                    >
                                                        <LogOut className="mr-1.5 size-3" />
                                                        {isCashierRole
                                                            ? t(
                                                                  "reconcileDrawerBtn",
                                                              )
                                                            : t(
                                                                  "forceClockOutBtn",
                                                              )}
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Manager Force Clock Out & Cashier Reconciliation Modal */}
            <ManagerForceClockOutModal
                open={isModalOpen}
                onOpenChange={setIsModalOpen}
                session={selectedSession}
                candidates={candidateWaiters}
                onSuccess={() => refetch()}
            />
        </DashboardFrame>
    );
}
