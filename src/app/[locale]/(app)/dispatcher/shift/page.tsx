"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { Bell, Flame, LogIn, LogOut, Phone, Wallet } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import { useWaiterCashSummaryQuery } from "@/context/services/cashApi";
import { useDispatcherCallsQuery } from "@/context/services/floorApi";
import {
    useClockInMutation,
    useClockOutMutation,
    useCurrentShiftQuery,
} from "@/context/services/shiftsApi";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";

function formatClock(value?: string | null) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function DispatcherShiftPage() {
    const tExt = useTranslations("dispatcherExtra");
    const staff = useAppSelector(selectCurrentStaff);
    const hasSession = useAppSelector(state => Boolean(state.identity.session));
    const { data: shift, isFetching } = useCurrentShiftQuery(undefined, {
        skip: !hasSession,
    });
    const [clockIn, { isLoading: clockingIn }] = useClockInMutation();
    const [clockOut, { isLoading: clockingOut }] = useClockOutMutation();
    const [actionError, setActionError] = useState("");
    const polling = usePollingOptions("live");
    const { data: board } = useDispatcherCallsQuery(undefined, {
        skip: !staff || !hasSession,
        ...polling,
    });
    const { data: cashSummary } = useWaiterCashSummaryQuery(undefined, {
        skip: !staff || !hasSession,
        ...polling,
    });
    const calls = board?.data ?? [];
    const openCalls = calls.filter(c => c.boardColumn !== "PAID").length;
    const cashOnHand = Number(cashSummary?.undroppedCash ?? 0);
    const clockedIn = Boolean(shift?.clockedIn && shift.shiftSession);
    const session = shift?.shiftSession ?? null;
    const upcoming = shift?.upcomingAssignment ?? null;
    const busy = clockingIn || clockingOut || isFetching;

    async function handleClockIn() {
        setActionError("");
        try {
            await clockIn({}).unwrap();
        } catch {
            setActionError(tExt("couldNotClockIn"));
        }
    }

    async function handleClockOut() {
        if (!session) return;
        setActionError("");
        try {
            await clockOut({
                shiftSessionId: session.id,
                expectedVersion: session.version,
            }).unwrap();
        } catch (error) {
            if (error && typeof error === "object" && "data" in error) {
                const data = (
                    error as { data?: { errors?: { shift?: string } } }
                ).data;
                if (data?.errors?.shift === "openTables") {
                    setActionError(tExt("closeOpenCallsBeforeOut"));
                    return;
                }
            }
            setActionError(tExt("couldNotClockOut"));
        }
    }

    return (
        <section
            className={`mx-auto w-full ${APP_CONTENT_MAX_CLASS} space-y-6`}
        >
            <PageHeader
                eyebrow={tExt("shiftEyebrow")}
                title={clockedIn ? tExt("onCallsTitle") : tExt("offClockTitle")}
                description={
                    clockedIn
                        ? tExt("onCallsDesc", {
                              name: staff?.name ?? tExt("dispatcherFallback"),
                          })
                        : tExt("offCallsDesc", {
                              name: staff?.name ?? tExt("dispatcherFallback"),
                          })
                }
            />

            <div className="flex flex-col gap-4 rounded-[20px] border border-hairline bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[17px] font-semibold">
                            {staff?.name}
                        </p>
                        <p className="text-[13px] text-slate-gray">
                            {tExt("roleLabel")}
                        </p>
                    </div>
                    <Badge variant={clockedIn ? "success" : "secondary"}>
                        {clockedIn
                            ? tExt("clockedInBadge")
                            : tExt("clockedOutBadge")}
                    </Badge>
                </div>
                <div className="grid grid-cols-1 gap-3 border-t border-hairline pt-3.5 text-[13px] sm:grid-cols-3">
                    <div>
                        <p className="font-semibold">
                            {session?.definitionName ||
                                upcoming?.definitionName ||
                                tExt("shiftFallback")}
                        </p>
                        <p className="text-[12px] text-slate-gray">
                            {formatClock(
                                session?.scheduledStartAt ??
                                    upcoming?.scheduledStartAt,
                            )}
                            {" – "}
                            {formatClock(
                                session?.scheduledEndAt ??
                                    upcoming?.scheduledEndAt,
                            )}
                        </p>
                    </div>
                    <div>
                        <p className="font-semibold">{tExt("clockInCol")}</p>
                        <p className="text-[12px] text-slate-gray">
                            {formatClock(session?.clockInAt)}
                        </p>
                    </div>
                    <div>
                        <p className="font-semibold">{tExt("clockOutCol")}</p>
                        <p className="text-[12px] text-slate-gray">
                            {formatClock(session?.clockOutAt)}
                        </p>
                    </div>
                </div>
                {actionError ? (
                    <p className="text-[13px] text-red-600">{actionError}</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                    {clockedIn ? (
                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={handleClockOut}
                        >
                            <LogOut className="size-4" />
                            {clockingOut
                                ? tExt("clockingOutBtn")
                                : tExt("clockOutBtn")}
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            disabled={busy}
                            onClick={handleClockIn}
                        >
                            <LogIn className="size-4" />
                            {clockingIn
                                ? tExt("clockingInBtn")
                                : tExt("clockInBtn")}
                        </Button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-[20px] border border-hairline bg-card p-5">
                    <p className="text-[13px] text-slate-gray">
                        {tExt("openCallsStat")}
                    </p>
                    <p className="mt-2 text-[28px] font-semibold">
                        {openCalls}
                    </p>
                    <Phone className="mt-2 size-4 text-slate-gray" />
                </div>
                <div className="rounded-[20px] border border-hairline bg-card p-5">
                    <p className="text-[13px] text-slate-gray">
                        {tExt("cashCollectedStat")}
                    </p>
                    <p className="mt-2 text-[22px] font-semibold text-brand">
                        {formatEtb(Number(cashSummary?.cashCollected ?? 0))}
                    </p>
                    <Wallet className="mt-2 size-4 text-slate-gray" />
                </div>
                <div className="rounded-[20px] border border-hairline bg-card p-5">
                    <p className="text-[13px] text-slate-gray">
                        {tExt("readyItemsStat")}
                    </p>
                    <p className="mt-2 text-[28px] font-semibold">
                        {calls.reduce((s, c) => s + c.readyItemCount, 0)}
                    </p>
                    <Bell className="mt-2 size-4 text-slate-gray" />
                </div>
                <div className="rounded-[20px] border border-hairline bg-card p-5">
                    <p className="text-[13px] text-slate-gray">
                        {tExt("cookingStat")}
                    </p>
                    <p className="mt-2 text-[28px] font-semibold">
                        {calls.reduce((s, c) => s + c.cookingItemCount, 0)}
                    </p>
                    <Flame className="mt-2 size-4 text-slate-gray" />
                </div>
            </div>

            <div className="space-y-2 rounded-[20px] border border-hairline bg-card p-5">
                <p className="text-[15px] font-semibold">
                    {tExt("cashOnYouPrefix")} {formatEtb(cashOnHand)}
                </p>
                <Link
                    href="/dispatcher/cash"
                    className="inline-flex items-center gap-1.5 text-[14px] font-medium text-brand"
                >
                    <Wallet className="size-4" /> {tExt("dropCashLink")}
                </Link>
                <Link
                    href="/dispatcher"
                    className="flex items-center gap-1.5 pt-2 text-[14px] font-medium text-foreground"
                >
                    <Phone className="size-4" /> {tExt("openCallBoardLink")}
                </Link>
            </div>
        </section>
    );
}
