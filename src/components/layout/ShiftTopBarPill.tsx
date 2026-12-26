"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, ArrowRightLeft, LogIn, LogOut, X } from "lucide-react";
import { useAppSelector } from "@/context/hooks";
import { useWaiterCashSummaryQuery } from "@/context/services/cashApi";
import { useReconciliationPreviewQuery } from "@/context/services/reconciliationApi";
import { useWaiterTablesQuery } from "@/context/services/floorApi";
import {
    useClockInMutation,
    useClockOutMutation,
    useCurrentShiftQuery,
} from "@/context/services/shiftsApi";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import {
    useRealtimePollMs,
    usePollingOptions,
} from "@/domains/notifications/application/useRealtimePollMs";
import CashierHandoverModal from "@/domains/payments/ui/CashierHandoverModal";
import WaiterHandoverModal from "@/domains/ordering/ui/WaiterHandoverModal";
import {
    isStationRole,
    roleUsesShiftClock,
} from "@/domains/identity/domain/role";
import { useCurrentStationQueue } from "@/domains/fulfillment/application/useCurrentStationQueue";
import { checkShiftExpiry } from "@/domains/identity/domain/shift";
import { Link } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function formatElapsed(
    clockInAt: string,
    t: ReturnType<typeof useTranslations>,
): string {
    const diff = Math.max(0, Date.now() - new Date(clockInAt).getTime());
    const totalMinutes = Math.floor(diff / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return t("elapsedMinutes", { minutes });
    return t("elapsedHoursMinutes", { hours, minutes });
}

export default function ShiftTopBarPill() {
    const t = useTranslations("shiftPill");
    const staff = useAppSelector(selectCurrentStaff);
    const rosterMode = useAppSelector(
        state => state.identity.session?.waiterFloorMode === "ROSTER",
    );
    const stationRole = Boolean(staff?.role && isStationRole(staff.role));
    const stationQueue = useCurrentStationQueue(staff?.role, stationRole);
    const hideStationClock =
        stationRole &&
        (rosterMode ||
            (stationQueue.isSuccess && !stationQueue.directOrderEnabled));
    const usesClock =
        roleUsesShiftClock(staff?.role) &&
        !(staff?.role === "waiter" && rosterMode) &&
        !hideStationClock;
    const hasSession = useAppSelector(state => Boolean(state.identity.session));
    const polling = usePollingOptions("live");
    const pollMs = useRealtimePollMs(15_000);
    const { data: shift, isFetching } = useCurrentShiftQuery(undefined, {
        skip: !hasSession || !usesClock,
        pollingInterval: pollMs || 30_000,
        skipPollingIfUnfocused: staff?.role !== "cashier",
        refetchOnFocus: true,
    });
    const [clockIn, { isLoading: clockingIn }] = useClockInMutation();
    const [clockOut, { isLoading: clockingOut }] = useClockOutMutation();

    const [now, setNow] = useState(Date.now());
    const [openMenu, setOpenMenu] = useState(false);
    const [openHandover, setOpenHandover] = useState(false);
    const [openWaiterHandover, setOpenWaiterHandover] = useState(false);

    // Keep timer ticking every 30 seconds
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    const clockedIn = Boolean(shift?.clockedIn && shift?.shiftSession);
    const session = shift?.shiftSession ?? null;
    const isCashier = staff?.role === "cashier";
    const isWaiter = staff?.role === "waiter";

    const { data: floor } = useWaiterTablesQuery("my", {
        skip: !isWaiter || !clockedIn,
        ...polling,
    });
    const { data: cashSummary } = useWaiterCashSummaryQuery(undefined, {
        skip: !isWaiter || !clockedIn,
        ...polling,
    });
    const { data: recon } = useReconciliationPreviewQuery(undefined, {
        skip: !isCashier || !clockedIn || !openHandover,
    });
    const expectedCash = Number(recon?.data?.expectedCash ?? 0);
    const myTables = floor?.data ?? [];
    const activeTables = myTables.filter(t => Boolean(t.tableSessionId));
    const openTablesCount = activeTables.length;
    const openTablesNames = activeTables.map(
        tbl =>
            tbl.displayName || t("tableFallback", { id: String(tbl.tableId) }),
    );
    const cashOnHand = Number(cashSummary?.undroppedCash ?? 0);

    const shiftExpiry = useMemo(
        () => checkShiftExpiry(session, now),
        [session, now],
    );

    const elapsed = useMemo(() => {
        if (!session?.clockInAt) return "";
        return formatElapsed(session.clockInAt, t);
    }, [t, session?.clockInAt]);

    if (!staff || !hasSession) return null;

    const handleClockIn = async () => {
        try {
            await clockIn().unwrap();
            toast.success(t("clockedInSuccess"));
            setOpenMenu(false);
        } catch (err: unknown) {
            const data = (
                err as {
                    data?: {
                        message?: string;
                        code?: string;
                    };
                }
            )?.data;
            toast.error(data?.message || t("clockInFailed"));
        }
    };

    const handleClockOut = async () => {
        if (!session) return;
        try {
            await clockOut({
                shiftSessionId: session.id,
                expectedVersion: session.version,
            }).unwrap();
            toast.success(t("clockedOutSuccess"));
            setOpenMenu(false);
        } catch (err: unknown) {
            const data = (
                err as {
                    data?: { errors?: { shift?: string }; openTables?: number };
                }
            )?.data;
            if (data?.errors?.shift === "drawerOpen") {
                toast.error(t("clockOutDrawerOpen"));
            } else if (data?.errors?.shift === "openTables") {
                toast.error(
                    t("clockOutOpenTables", {
                        count: data.openTables ?? 0,
                    }),
                );
            } else {
                toast.error(t("clockOutFailed"));
            }
        }
    };

    if (!usesClock) return null;

    return (
        <>
            <div className="relative">
                {/* Top Bar Trigger Button */}
                {clockedIn ? (
                    <button
                        type="button"
                        onClick={() => setOpenMenu(prev => !prev)}
                        className={cn(
                            "group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-normal transition-all cursor-pointer",
                            shiftExpiry.isPast
                                ? "border-rose-400/40 bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/20"
                                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20",
                        )}
                        aria-label={t("shiftDetailsLabel")}
                    >
                        <span className="relative flex size-2">
                            <span
                                className={cn(
                                    "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
                                    shiftExpiry.isPast
                                        ? "bg-rose-400"
                                        : "bg-emerald-400",
                                )}
                            />
                            <span
                                className={cn(
                                    "relative inline-flex size-2 rounded-full",
                                    shiftExpiry.isPast
                                        ? "bg-rose-500"
                                        : "bg-emerald-500",
                                )}
                            />
                        </span>
                        <span className="max-w-[4.5rem] truncate font-normal sm:max-w-none">
                            {session?.definitionName || t("shiftFallback")}
                        </span>
                        <span className="text-muted-foreground/60">·</span>
                        {shiftExpiry.isPast ? (
                            <span className="font-mono text-[11px] font-normal text-rose-600 dark:text-rose-400">
                                {shiftExpiry.endTime === ">14h"
                                    ? t("overdue", { elapsed })
                                    : t("shiftEnded", {
                                          minutes: shiftExpiry.minutesOverdue,
                                      })}
                            </span>
                        ) : (
                            <span className="font-mono text-[11px] font-normal tabular-nums">
                                {elapsed}
                            </span>
                        )}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={() => setOpenMenu(prev => !prev)}
                        className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition-all cursor-pointer sm:gap-1.5 sm:px-2.5",
                            "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400",
                        )}
                        aria-label={t("offTheClockLabel")}
                    >
                        <span className="size-2 shrink-0 rounded-full bg-amber-500" />
                        <span className="font-semibold whitespace-nowrap sm:hidden">
                            {t("inShort")}
                        </span>
                        <span className="hidden font-semibold whitespace-nowrap sm:inline">
                            {t("clockIn")}
                        </span>
                    </button>
                )}

                {/* Dropdown / Popover Menu */}
                {openMenu && (
                    <>
                        <div
                            className="fixed inset-0 z-40"
                            onClick={() => setOpenMenu(false)}
                        />
                        <div className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-border bg-card p-4 shadow-2xl text-xs animate-in zoom-in-95 duration-150">
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-border/60 pb-2.5 mb-3">
                                <div>
                                    <p className="font-bold text-foreground text-sm">
                                        {clockedIn
                                            ? t("shiftInProgress")
                                            : t("offTheClockTitle")}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                        {staff.name} ({staff.role})
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpenMenu(false)}
                                    className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>

                            {/* Details */}
                            {clockedIn ? (
                                <div className="space-y-3">
                                    {shiftExpiry.isPast && (
                                        <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/80 dark:bg-rose-950/40 p-2.5 text-[11px] text-rose-800 dark:text-rose-300 flex items-start gap-2 font-normal">
                                            <AlertTriangle className="size-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                                            <span>
                                                {shiftExpiry.endTime === ">14h"
                                                    ? t("longShiftWarning", {
                                                          elapsed,
                                                          date: new Date(
                                                              session?.clockInAt ||
                                                                  "",
                                                          ).toLocaleDateString(),
                                                      })
                                                    : t("endedShiftWarning", {
                                                          endTime:
                                                              shiftExpiry.endTime,
                                                          minutes:
                                                              shiftExpiry.minutesOverdue,
                                                      })}
                                            </span>
                                        </div>
                                    )}
                                    <div className="rounded-xl border border-border bg-muted/30 p-2.5 space-y-1">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                {t("startedAt")}
                                            </span>
                                            <span className="font-normal text-foreground">
                                                {session?.clockInAt
                                                    ? new Date(
                                                          session.clockInAt,
                                                      ).toLocaleTimeString([], {
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      })
                                                    : "—"}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                {t("duration")}
                                            </span>
                                            <span
                                                className={cn(
                                                    "font-normal",
                                                    shiftExpiry.isPast
                                                        ? "text-rose-600 dark:text-rose-400"
                                                        : "text-emerald-600 dark:text-emerald-400",
                                                )}
                                            >
                                                {elapsed}
                                            </span>
                                        </div>
                                        {session?.definitionName && (
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    {t("schedule")}
                                                </span>
                                                <span className="font-medium text-foreground">
                                                    {session.definitionName}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    <div className="space-y-2 pt-1">
                                        {isCashier && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenu(false);
                                                        setOpenHandover(true);
                                                    }}
                                                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer shadow-xs"
                                                >
                                                    <ArrowRightLeft className="size-3.5" />
                                                    {t("handoverNextCashier")}
                                                </button>
                                                <Link
                                                    href="/cashier/shift"
                                                    onClick={() =>
                                                        setOpenMenu(false)
                                                    }
                                                    className="w-full flex items-center justify-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors text-center"
                                                >
                                                    {t("goToCashDesk")}
                                                </Link>
                                            </>
                                        )}

                                        {isWaiter && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenu(false);
                                                        setOpenWaiterHandover(
                                                            true,
                                                        );
                                                    }}
                                                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer shadow-xs"
                                                >
                                                    <ArrowRightLeft className="size-3.5" />
                                                    {t("handoverNextWaiter")}
                                                </button>
                                                <Link
                                                    href="/waiter/shift"
                                                    onClick={() =>
                                                        setOpenMenu(false)
                                                    }
                                                    className="w-full flex items-center justify-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors text-center"
                                                >
                                                    {t(
                                                        "viewWaiterShiftDetails",
                                                    )}
                                                </Link>
                                            </>
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleClockOut}
                                            disabled={clockingOut}
                                            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-destructive-border bg-destructive-soft px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive-soft-hover transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            <LogOut className="size-3.5" />
                                            {clockingOut
                                                ? t("clockingOut")
                                                : t("clockOut")}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-xs text-muted-foreground">
                                        {t("notClockedInHelp")}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={handleClockIn}
                                        disabled={clockingIn || isFetching}
                                        className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                                    >
                                        <LogIn className="size-3.5" />
                                        {clockingIn
                                            ? t("clockingIn")
                                            : t("clockInNow")}
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Handover Modals */}
            <CashierHandoverModal
                isOpen={openHandover}
                onClose={() => setOpenHandover(false)}
                currentVersion={session?.version ?? 1}
                expectedCash={expectedCash}
            />
            <WaiterHandoverModal
                isOpen={openWaiterHandover}
                onClose={() => setOpenWaiterHandover(false)}
                currentVersion={session?.version ?? 1}
                openTablesCount={openTablesCount}
                openTablesNames={openTablesNames}
                cashOnHand={cashOnHand}
            />
        </>
    );
}
