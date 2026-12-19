"use client";

import FinancialAudit from "@/domains/reporting/ui/FinancialAudit";
import { Link } from "@/i18n/navigation";

import { useState, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import {
    useApproveDailyCloseMutation,
    useCreateDailyCloseMutation,
    useDailyClosePreviewQuery,
    useLockDailyCloseMutation,
    useRefreshDailyCloseMutation,
} from "@/context/services/dailyCloseApi";
import { useForceCloseTableSessionMutation } from "@/context/services/floorApi";
import { useForceCancelOrderItemMutation } from "@/context/services/ordersApi";
import {
    useApproveReconciliationMutation,
    useFlagReconciliationMutation,
    usePendingReconciliationsQuery,
} from "@/context/services/reconciliationApi";
import { useForceCloseRoomSessionMutation } from "@/context/services/roomsApi";
import CalendarDateFilter from "@/components/custom/molecules/CalendarDateFilter";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { formatEtb } from "@/lib/money";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { DailyCloseBlocker } from "@/domains/reporting/domain/dailyCloseApi";
import { useTranslations } from "next-intl";

type ForceActionErrorData = {
    code?: string;
    errors?: {
        session?: string;
        openTicketCount?: number;
    };
};

type ForceErrorInfo = {
    code: "BLOCKED" | "UNPAID" | "GENERIC";
    openTicketCount?: number;
};

function parseForceActionError(err: unknown): ForceErrorInfo {
    if (!err || typeof err !== "object" || !("data" in err)) {
        return { code: "GENERIC" };
    }
    const data = (err as { data?: ForceActionErrorData }).data;
    if (!data) return { code: "GENERIC" };
    if (data.code === "TABLE_FORCE_CLOSE_BLOCKED") {
        return {
            code: "BLOCKED",
            openTicketCount:
                typeof data.errors?.openTicketCount === "number"
                    ? data.errors.openTicketCount
                    : undefined,
        };
    }
    if (
        data.code === "TABLE_FORCE_CLOSE_UNPAID" ||
        data.code === "ROOM_FORCE_CLOSE_UNPAID"
    ) {
        return { code: "UNPAID" };
    }
    return { code: "GENERIC" };
}

function localYmd(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function shiftYmd(ymd: string, days: number) {
    const date = new Date(`${ymd}T12:00:00`);
    date.setDate(date.getDate() + days);
    return localYmd(date);
}

function closeStatusLabel(
    status: string,
    t: ReturnType<typeof useTranslations<"managerDailyClose">>,
) {
    if (status === "NONE") return t("statusNotDrafted");
    if (status === "LOCKED") return t("statusLocked");
    if (status === "APPROVED") return t("statusApproved");
    if (status === "READY_FOR_REVIEW") return t("statusReadyForReview");
    if (status === "DRAFT") return t("statusDraft");
    return status;
}

function blockerTitle(
    code: string,
    t: ReturnType<typeof useTranslations<"managerDailyClose">>,
) {
    const key = `blocker.${code}` as const;
    return t.has(key) ? t(key) : code.replaceAll("_", " ").toLowerCase();
}

/** Pull a short seat / item label from blocker message for denser lists. */
function blockerPrimary(message: string): { title: string; detail: string } {
    const tableOpen = /^(Table\s+\d+|Room\s+\S+)\s+is still\s+(.+)$/i.exec(
        message,
    );
    if (tableOpen) {
        return { title: tableOpen[1], detail: tableOpen[2] };
    }
    const ticket =
        /^(\d+x\s+.+?)\s+on\s+(Table\s+\d+|Room\s+\S+|Unknown seat)\s+is still\s+(.+)$/i.exec(
            message,
        );
    if (ticket) {
        return {
            title: ticket[2],
            detail: `${ticket[1]} · ${ticket[3]}`,
        };
    }
    return { title: message, detail: "" };
}

function FlowStep({
    step,
    title,
    hint,
    state,
    stateLabel,
    children,
}: {
    step: number;
    title: string;
    hint: string;
    state: "done" | "action" | "ready";
    stateLabel: string;
    children: ReactNode;
}) {
    return (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
            <div className="flex items-start gap-3 border-b border-hairline px-3 py-3 sm:px-4">
                <div
                    className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                        state === "done"
                            ? "bg-emerald-600 text-white"
                            : state === "action"
                              ? "bg-amber-500 text-white"
                              : "bg-foreground text-background",
                    )}
                >
                    {step}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15px] font-semibold text-foreground">
                            {title}
                        </h2>
                        <Badge
                            variant={
                                state === "done"
                                    ? "success"
                                    : state === "action"
                                      ? "warning"
                                      : "outline"
                            }
                        >
                            {stateLabel}
                        </Badge>
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-gray">{hint}</p>
                </div>
            </div>
            <div className="p-3 sm:p-4">{children}</div>
        </section>
    );
}

type DailyClosePanelProps = {
    mode?: "manager" | "cashier";
};

export default function DailyClosePanel({
    mode = "manager",
}: DailyClosePanelProps) {
    const t = useTranslations("managerDailyClose");
    const isCashier = mode === "cashier";
    const today = localYmd();
    const yesterday = shiftYmd(today, -1);
    const [selectedDate, setSelectedDate] = useState(today);
    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const businessDate = isCashier ? today : selectedDate;
    const isCustomDate =
        !isCashier && selectedDate !== today && selectedDate !== yesterday;
    const { data, isLoading, isFetching, refetch } = useDailyClosePreviewQuery(
        { businessDate },
        { pollingInterval: 10000, refetchOnFocus: true },
    );
    const { data: pendingRecons } = usePendingReconciliationsQuery(undefined, {
        skip: isCashier,
        pollingInterval: 10000,
    });
    const [createClose, { isLoading: creating }] =
        useCreateDailyCloseMutation();
    const [refreshClose, { isLoading: refreshing }] =
        useRefreshDailyCloseMutation();
    const [approveClose, { isLoading: approving }] =
        useApproveDailyCloseMutation();
    const [lockClose, { isLoading: locking }] = useLockDailyCloseMutation();
    const [approveRecon, { isLoading: approvingRecon }] =
        useApproveReconciliationMutation();
    const [flagRecon, { isLoading: flaggingRecon }] =
        useFlagReconciliationMutation();
    const [forceCloseTable, { isLoading: forceClosingTable }] =
        useForceCloseTableSessionMutation();
    const [forceCloseRoom, { isLoading: forceClosingRoom }] =
        useForceCloseRoomSessionMutation();
    const [forceCancelTicket, { isLoading: forceCancelling }] =
        useForceCancelOrderItemMutation();
    const [actingEntityId, setActingEntityId] = useState<string | null>(null);
    const [bulkActing, setBulkActing] = useState<"tables" | "kitchen" | null>(
        null,
    );
    const [bulkConfirm, setBulkConfirm] = useState<{
        kind: "tables" | "kitchen";
        count: number;
    } | null>(null);
    const [forceError, setForceError] = useState<{
        title: string;
        body: string;
        hint: string;
    } | null>(null);
    const [reviewingReconId, setReviewingReconId] = useState<string | null>(
        null,
    );
    const [error, setError] = useState("");
    const [ok, setOk] = useState("");

    async function onApproveRecon(reconciliationId: string) {
        setError("");
        setOk("");
        setReviewingReconId(reconciliationId);
        try {
            await approveRecon({ reconciliationId }).unwrap();
            toast.success(t("okReconApproved"));
            setOk(t("okReconApproved"));
        } catch {
            toast.error(t("errorReconReview"));
            setError(t("errorReconReview"));
        } finally {
            setReviewingReconId(null);
        }
    }

    async function onFlagRecon(reconciliationId: string) {
        setError("");
        setOk("");
        setReviewingReconId(reconciliationId);
        try {
            await flagRecon({
                reconciliationId,
                reviewComment: t("flagFollowUp"),
            }).unwrap();
            toast.success(t("okReconFlagged"));
            setOk(t("okReconFlagged"));
        } catch {
            toast.error(t("errorReconReview"));
            setError(t("errorReconReview"));
        } finally {
            setReviewingReconId(null);
        }
    }

    const preview = data?.data;
    const closeId = preview?.existingDailyCloseId ?? null;
    const version = preview?.existingVersion ?? 1;
    const status = preview?.existingStatus ?? "NONE";
    const ready = preview?.readiness.ready ?? false;
    const blockers = preview?.readiness.blockers ?? [];
    const waiters = preview?.waiters ?? [];
    const recons = pendingRecons?.data ?? [];

    async function onCreate() {
        if (!preview) return;
        setError("");
        setOk("");
        try {
            await createClose({ businessDate: preview.businessDate }).unwrap();
            setOk(t("okDraftCreated"));
        } catch (err) {
            if (err && typeof err === "object" && "data" in err) {
                const code = (err as { data?: { code?: string } }).data?.code;
                if (code === "DAILY_CLOSE_ALREADY_EXISTS") {
                    setError(t("errorAlreadyExists"));
                    return;
                }
            }
            setError(t("errorCreate"));
        }
    }

    async function onRefresh() {
        if (!closeId) return;
        setError("");
        setOk("");
        try {
            await refreshClose({ dailyCloseId: closeId }).unwrap();
            setOk(t("okRefreshed"));
        } catch {
            setError(t("errorRefresh"));
        }
    }

    async function onApprove() {
        if (!closeId) return;
        setError("");
        setOk("");
        try {
            await approveClose({
                dailyCloseId: closeId,
                expectedVersion: version,
            }).unwrap();
            setOk(t("okApproved"));
        } catch {
            setError(t("errorApprove"));
        }
    }

    async function onLock() {
        if (!closeId) return;
        setError("");
        setOk("");
        try {
            await lockClose({
                dailyCloseId: closeId,
                expectedVersion: version,
            }).unwrap();
            setOk(t("okLocked"));
        } catch (err) {
            if (err && typeof err === "object" && "data" in err) {
                const code = (err as { data?: { code?: string } }).data?.code;
                if (code === "DAILY_CLOSE_BLOCKED") {
                    setError(t("errorBlocked"));
                    return;
                }
            }
            setError(t("errorLock"));
        }
    }

    async function forceOne(
        blocker: DailyCloseBlocker,
        reason: string,
    ): Promise<void> {
        if (!blocker.entityId || blocker.expectedVersion == null) {
            throw new Error("missing");
        }
        if (blocker.code === "OPEN_TABLE_SESSION") {
            await forceCloseTable({
                tableSessionId: blocker.entityId,
                expectedVersion: blocker.expectedVersion,
                reason,
            }).unwrap();
            return;
        }
        if (blocker.code === "OPEN_ROOM_SESSION") {
            await forceCloseRoom({
                roomSessionId: blocker.entityId,
                expectedVersion: blocker.expectedVersion,
                reason,
            }).unwrap();
            return;
        }
        if (blocker.code === "OPEN_KITCHEN_TICKET") {
            await forceCancelTicket({
                orderItemId: blocker.entityId,
                expectedVersion: blocker.expectedVersion,
                reason,
            }).unwrap();
        }
    }

    function showForceError(err: unknown, tableLabel?: string) {
        const info = parseForceActionError(err);
        if (info.code === "UNPAID") {
            setForceError({
                title: t("forceErrorUnpaidTitle"),
                body: tableLabel
                    ? t("forceErrorUnpaidBodyNamed", { table: tableLabel })
                    : t("forceErrorUnpaidBody"),
                hint: t("forceErrorUnpaidHint"),
            });
            return;
        }
        if (info.code === "BLOCKED") {
            setForceError({
                title: t("forceErrorTicketsTitle"),
                body:
                    typeof info.openTicketCount === "number"
                        ? t("forceErrorTicketsBodyCount", {
                              count: info.openTicketCount,
                          })
                        : t("forceErrorTicketsBody"),
                hint: t("forceErrorTicketsHint"),
            });
            return;
        }
        setForceError({
            title: t("forceErrorGenericTitle"),
            body: t("errorForceAction"),
            hint: t("forceErrorGenericHint"),
        });
    }

    async function onForceResolve(blocker: DailyCloseBlocker) {
        if (isCashier || !blocker.entityId || blocker.expectedVersion == null) {
            return;
        }
        setError("");
        setOk("");
        setActingEntityId(blocker.entityId);
        const reason = t("forceReasonDefault");
        const label = blockerPrimary(blocker.message).title;
        try {
            await forceOne(blocker, reason);
            const okMsg =
                blocker.code === "OPEN_KITCHEN_TICKET"
                    ? t("okForceCancelled")
                    : t("okForceClosed");
            setOk(okMsg);
            toast.success(okMsg);
        } catch (err) {
            showForceError(
                err,
                blocker.code === "OPEN_KITCHEN_TICKET" ? undefined : label,
            );
        } finally {
            setActingEntityId(null);
        }
    }

    function getBulkItems(kind: "tables" | "kitchen") {
        const source = (preview?.readiness.blockers ?? []).filter(
            b =>
                b.code !== "CASHIER_RECONCILIATION_FLAGGED" &&
                b.code !== "CASHIER_RECONCILIATION_MISSING",
        );
        return kind === "tables"
            ? source.filter(
                  b =>
                      Boolean(b.entityId) &&
                      b.expectedVersion != null &&
                      (b.code === "OPEN_TABLE_SESSION" ||
                          b.code === "OPEN_ROOM_SESSION"),
              )
            : source.filter(
                  b =>
                      Boolean(b.entityId) &&
                      b.expectedVersion != null &&
                      b.code === "OPEN_KITCHEN_TICKET",
              );
    }

    function requestForceBulk(kind: "tables" | "kitchen") {
        if (isCashier || bulkActing) return;
        const items = getBulkItems(kind);
        if (items.length === 0) return;
        setBulkConfirm({ kind, count: items.length });
    }

    async function confirmForceBulk() {
        if (!bulkConfirm || bulkActing) return;
        const { kind } = bulkConfirm;
        const items = getBulkItems(kind);
        setBulkConfirm(null);
        if (items.length === 0) return;

        setError("");
        setOk("");
        setBulkActing(kind);
        const reason = t("forceReasonDefault");
        let okCount = 0;
        let failCount = 0;
        let lastFail: ForceErrorInfo = { code: "GENERIC" };

        for (const blocker of items) {
            setActingEntityId(blocker.entityId ?? null);
            try {
                await forceOne(blocker, reason);
                okCount += 1;
            } catch (err) {
                failCount += 1;
                lastFail = parseForceActionError(err);
            }
        }

        setActingEntityId(null);
        setBulkActing(null);
        void refetch();

        if (failCount === 0) {
            const msg =
                kind === "tables"
                    ? t("bulkCloseTablesOk", { count: okCount })
                    : t("bulkCancelTicketsOk", { count: okCount });
            setOk(msg);
            toast.success(msg);
        } else {
            const hint =
                lastFail.code === "UNPAID"
                    ? t("forceErrorUnpaidHint")
                    : lastFail.code === "BLOCKED"
                      ? t("forceErrorTicketsHint")
                      : t("forceErrorGenericHint");
            setForceError({
                title: t("bulkForcePartialTitle"),
                body: t("bulkForcePartial", {
                    ok: okCount,
                    fail: failCount,
                }),
                hint,
            });
        }
    }

    if (isLoading && !preview) {
        return (
            <div className="flex justify-center py-12">
                <RestorchLoader size="md" label={t("loading")} />
            </div>
        );
    }

    if (!preview) {
        return (
            <div className="rounded-2xl border border-hairline bg-card p-4">
                <p className="text-[13px] text-slate-gray">{t("loadError")}</p>
                <p className="mt-1 text-[12px] text-slate-gray">
                    {t("loadErrorHint")}
                </p>
                <button
                    type="button"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="mt-3 inline-flex h-9 items-center rounded-full bg-foreground px-4 text-[12px] font-medium text-background disabled:opacity-50"
                >
                    {isFetching ? t("loading") : t("retryLoad")}
                </button>
            </div>
        );
    }

    const summary = preview.summary;
    const pendingTransfer = Number(summary.pendingTransferAmount);
    const undropped = Number(summary.undroppedWaiterCash);
    const openTables = preview.openTableCount ?? 0;
    // Cashier flag/missing handled in the cashier card above — don't repeat here.
    const displayBlockers = blockers.filter(
        b =>
            b.code !== "CASHIER_RECONCILIATION_FLAGGED" &&
            b.code !== "CASHIER_RECONCILIATION_MISSING",
    );
    const tableBlockers = displayBlockers.filter(
        b => b.code === "OPEN_TABLE_SESSION" || b.code === "OPEN_ROOM_SESSION",
    );
    const kitchenBlockers = displayBlockers.filter(
        b => b.code === "OPEN_KITCHEN_TICKET",
    );
    const otherBlockers = displayBlockers.filter(
        b =>
            b.code !== "OPEN_TABLE_SESSION" &&
            b.code !== "OPEN_ROOM_SESSION" &&
            b.code !== "OPEN_KITCHEN_TICKET",
    );

    const step1State =
        recons.length === 0
            ? "done"
            : recons.some(r => r.status === "FLAGGED")
              ? "action"
              : "action";
    const step2State = displayBlockers.length === 0 ? "done" : "action";
    const step3State = undropped > 0 ? "action" : "done";
    const step4State =
        status === "LOCKED"
            ? "done"
            : status === "APPROVED"
              ? "ready"
              : ready
                ? "ready"
                : "action";

    return (
        <div className="space-y-3">
            <div className="relative z-[40] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    {isCashier ? (
                        <p className="text-[12px] font-medium text-foreground">
                            {t("todayOnly")}
                        </p>
                    ) : (
                        <>
                            <div className="inline-flex rounded-full border border-hairline bg-card p-0.5">
                                {(
                                    [
                                        { id: today, label: t("today") },
                                        {
                                            id: yesterday,
                                            label: t("yesterday"),
                                        },
                                    ] as const
                                ).map(chip => (
                                    <button
                                        key={chip.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedDate(chip.id);
                                            setDatePickerOpen(false);
                                        }}
                                        className={cn(
                                            "h-6 rounded-full px-2 text-[11px] font-medium",
                                            selectedDate === chip.id
                                                ? "bg-foreground text-background"
                                                : "text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {chip.label}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setDatePickerOpen(open => !open)}
                                className={cn(
                                    "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors",
                                    datePickerOpen || isCustomDate
                                        ? "border-brand/40 bg-brand/10 text-brand"
                                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                )}
                            >
                                <CalendarDays className="size-3" />
                                {isCustomDate ? selectedDate : t("pickPastDay")}
                            </button>
                            {datePickerOpen ? (
                                <div className="absolute left-0 top-full mt-2 w-full min-w-[280px] sm:w-auto">
                                    <CalendarDateFilter
                                        variant="popover"
                                        selectionMode="single"
                                        from={selectedDate}
                                        to={selectedDate}
                                        applyLabel={t("applyDay")}
                                        clearLabel={t("backToToday")}
                                        onDismiss={() =>
                                            setDatePickerOpen(false)
                                        }
                                        onApply={({ from }) => {
                                            setSelectedDate(from);
                                            setDatePickerOpen(false);
                                        }}
                                        onClear={() => {
                                            setSelectedDate(today);
                                            setDatePickerOpen(false);
                                        }}
                                    />
                                </div>
                            ) : null}
                        </>
                    )}
                    <Badge
                        variant={
                            status === "LOCKED"
                                ? "success"
                                : status === "NONE"
                                  ? "outline"
                                  : "warning"
                        }
                    >
                        {closeStatusLabel(status, t)}
                    </Badge>
                    {isFetching ? (
                        <span className="text-[11px] text-slate-gray">
                            {t("loading")}
                        </span>
                    ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {!closeId ? (
                        <button
                            type="button"
                            disabled={creating}
                            onClick={() => void onCreate()}
                            className="inline-flex h-7 items-center rounded-full bg-foreground px-3 text-[11px] font-medium text-background disabled:opacity-50"
                        >
                            {creating ? t("creating") : t("createDraft")}
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={refreshing || status === "LOCKED"}
                            onClick={() => void onRefresh()}
                            className="inline-flex h-7 items-center rounded-full border border-hairline px-3 text-[11px] font-medium disabled:opacity-50"
                        >
                            {refreshing ? t("refreshing") : t("refresh")}
                        </button>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate-gray">
                <span>
                    <strong className="text-[16px] text-foreground">
                        {preview.orderCount ?? 0}
                    </strong>{" "}
                    {t("ordersToday")}
                </span>
                <span>
                    <strong className="text-[16px] text-foreground">
                        {preview.itemCount ?? 0}
                    </strong>{" "}
                    {t("itemsToday")}
                </span>
                <span
                    className={openTables > 0 ? "text-destructive" : undefined}
                >
                    <strong className="text-[16px]">{openTables}</strong>{" "}
                    {t("openTables")}
                </span>
            </div>

            {!isCashier && (
                <FinancialAudit key={businessDate} initialDate={businessDate} />
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                    [
                        {
                            label: "Gross order value",
                            value: formatEtb(Number(summary.grossOrderValue)),
                        },
                        {
                            label: "Cancelled items",
                            value: formatEtb(Number(summary.cancelledValue)),
                        },
                        {
                            label: "Kitchen tickets",
                            value: formatEtb(
                                Number(summary.kitchenTicketValue),
                            ),
                        },
                        {
                            label: "Verified transfers",
                            value: formatEtb(
                                Number(summary.verifiedTransferSales),
                            ),
                        },
                        {
                            label: t("netBilled"),
                            value: formatEtb(Number(summary.netBilledSales)),
                        },
                        {
                            label: t("cashSales"),
                            value: formatEtb(Number(summary.cashSales)),
                        },
                        {
                            label: t("expectedCash"),
                            value: formatEtb(
                                Number(summary.cashierExpectedCash),
                            ),
                        },
                        {
                            label: t("undroppedCash"),
                            value: formatEtb(undropped),
                            warn: undropped > 0,
                        },
                    ] as const
                ).map(card => (
                    <div
                        key={card.label}
                        className="rounded-2xl border border-hairline bg-card px-4 py-3"
                    >
                        <p className="text-[11px] font-medium text-slate-gray">
                            {card.label}
                        </p>
                        <p
                            className={cn(
                                "mt-1 text-[18px] font-semibold tracking-tight",
                                "warn" in card && card.warn
                                    ? "text-destructive"
                                    : "text-foreground",
                            )}
                        >
                            {card.value}
                        </p>
                    </div>
                ))}
            </div>

            {pendingTransfer > 0 ? (
                <p className="text-[13px] text-destructive">
                    {t("pendingTransfer")}: {formatEtb(pendingTransfer)}
                </p>
            ) : null}

            <p className="pt-1 text-[12px] font-semibold tracking-[0.06em] text-slate-gray uppercase">
                {t("flowTitle")}
            </p>

            {!isCashier ? (
                <FlowStep
                    step={1}
                    title={t("flowStep1")}
                    hint={t("flowStep1Hint")}
                    state={step1State}
                    stateLabel={
                        step1State === "done"
                            ? t("flowDone")
                            : t("flowNeedsAction")
                    }
                >
                    {recons.length > 0 ? (
                        <ul className="mt-3 divide-y divide-hairline rounded-xl border border-hairline overflow-hidden">
                            {recons.map(recon => {
                                const variance = Number(recon.variance);
                                const isFlagged = recon.status === "FLAGGED";
                                const busy =
                                    reviewingReconId ===
                                        recon.reconciliationId &&
                                    (approvingRecon || flaggingRecon);
                                return (
                                    <li
                                        key={recon.reconciliationId}
                                        className="bg-background p-3 sm:p-4"
                                    >
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-[14px] font-semibold text-foreground">
                                                {recon.cashierName ??
                                                    t("cashierFallback")}
                                            </p>
                                            <Badge
                                                variant={
                                                    isFlagged
                                                        ? "warning"
                                                        : "outline"
                                                }
                                            >
                                                {isFlagged
                                                    ? t("cashierStatusFlagged")
                                                    : t(
                                                          "cashierStatusSubmitted",
                                                      )}
                                            </Badge>
                                        </div>
                                        <div className="mt-3 grid grid-cols-3 gap-2">
                                            <div className="rounded-lg border border-hairline bg-secondary/30 px-2.5 py-2">
                                                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                                    {t("expectedCash")}
                                                </p>
                                                <p className="mt-0.5 text-[13px] font-semibold tabular-nums sm:text-[14px]">
                                                    {formatEtb(
                                                        Number(
                                                            recon.expectedCash,
                                                        ),
                                                    )}
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-hairline bg-secondary/30 px-2.5 py-2">
                                                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                                    {t("countedCash")}
                                                </p>
                                                <p className="mt-0.5 text-[13px] font-semibold tabular-nums sm:text-[14px]">
                                                    {formatEtb(
                                                        Number(
                                                            recon.countedCash,
                                                        ),
                                                    )}
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-hairline bg-secondary/30 px-2.5 py-2">
                                                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-gray">
                                                    {t("cashierVariance")}
                                                </p>
                                                <p
                                                    className={cn(
                                                        "mt-0.5 text-[13px] font-semibold tabular-nums sm:text-[14px]",
                                                        variance !== 0
                                                            ? "text-destructive"
                                                            : "text-foreground",
                                                    )}
                                                >
                                                    {formatEtb(variance)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() =>
                                                    void onApproveRecon(
                                                        recon.reconciliationId,
                                                    )
                                                }
                                                className="h-10 rounded-full bg-foreground text-[13px] font-medium text-background disabled:opacity-50"
                                            >
                                                {busy && approvingRecon
                                                    ? t("approving")
                                                    : t("approve")}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={busy || isFlagged}
                                                onClick={() =>
                                                    void onFlagRecon(
                                                        recon.reconciliationId,
                                                    )
                                                }
                                                className="h-10 rounded-full border border-hairline text-[13px] font-medium disabled:opacity-50"
                                            >
                                                {busy && flaggingRecon
                                                    ? t("flag")
                                                    : t("flag")}
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-[13px] text-slate-gray">
                            {t("cashierReviewEmpty")}
                        </p>
                    )}
                </FlowStep>
            ) : null}

            {!isCashier ? (
                <FlowStep
                    step={2}
                    title={t("flowStep2")}
                    hint={t("flowStep2Hint")}
                    state={step4State}
                    stateLabel={
                        step4State === "done"
                            ? t("flowDone")
                            : step4State === "ready"
                              ? t("flowReady")
                              : t("flowNeedsAction")
                    }
                >
                    <div className="space-y-3">
                        <p className="text-[13px] text-slate-gray">
                            {t("managerHint")}
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                                type="button"
                                disabled={
                                    !closeId ||
                                    approving ||
                                    status === "LOCKED" ||
                                    status === "APPROVED"
                                }
                                onClick={() => void onApprove()}
                                className="h-11 rounded-full border border-hairline text-[13px] font-medium disabled:opacity-50"
                            >
                                {approving ? t("approving") : t("approve")}
                            </button>
                            <button
                                type="button"
                                disabled={
                                    !closeId ||
                                    locking ||
                                    status === "LOCKED" ||
                                    !ready
                                }
                                onClick={() => void onLock()}
                                className="h-11 rounded-full bg-foreground text-[13px] font-medium text-background disabled:opacity-50"
                            >
                                {locking ? t("locking") : t("lockDay")}
                            </button>
                        </div>
                        {!closeId ? (
                            <p className="text-[12px] text-slate-gray">
                                {t("createDraft")} — {t("stepPrepareWho")}
                            </p>
                        ) : null}
                        {!ready && closeId ? (
                            <p className="text-[12px] text-amber-800">
                                {t("forceCloseAllHint")}
                            </p>
                        ) : null}
                    </div>
                </FlowStep>
            ) : null}

            <FlowStep
                step={isCashier ? 1 : 3}
                title={t("flowStep3")}
                hint={t("flowStep3Hint")}
                state={step3State}
                stateLabel={
                    step3State === "done" ? t("flowDone") : t("flowNeedsAction")
                }
            >
                {waiters.length > 0 ? (
                    <>
                        <div className="divide-y divide-hairline sm:hidden">
                            {waiters.map(waiter => {
                                const still = Number(waiter.undroppedCash);
                                return (
                                    <div
                                        key={waiter.shiftSessionId}
                                        className="px-3 py-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-[13px] font-semibold">
                                                {waiter.waiterName}
                                            </p>
                                            <p className="text-[11px] text-slate-gray">
                                                {waiter.ordersCreatedCount}{" "}
                                                {t("colOrders").toLowerCase()}
                                            </p>
                                        </div>
                                        <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                                            <div className="rounded-lg bg-secondary/40 px-2 py-1.5">
                                                <p className="text-slate-gray">
                                                    {t("colCash")}
                                                </p>
                                                <p className="font-semibold tabular-nums">
                                                    {formatEtb(
                                                        Number(
                                                            waiter.cashCollected,
                                                        ),
                                                    )}
                                                </p>
                                            </div>
                                            <div className="rounded-lg bg-secondary/40 px-2 py-1.5">
                                                <p className="text-slate-gray">
                                                    {t("colDropped")}
                                                </p>
                                                <p className="font-semibold tabular-nums">
                                                    {formatEtb(
                                                        Number(
                                                            waiter.cashDropped,
                                                        ),
                                                    )}
                                                </p>
                                            </div>
                                            <div className="rounded-lg bg-secondary/40 px-2 py-1.5">
                                                <p className="text-slate-gray">
                                                    {t("colStill")}
                                                </p>
                                                <p
                                                    className={cn(
                                                        "font-semibold tabular-nums",
                                                        still > 0
                                                            ? "text-destructive"
                                                            : undefined,
                                                    )}
                                                >
                                                    {formatEtb(still)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="hidden overflow-x-auto sm:block">
                            <table className="w-full text-left text-[13px]">
                                <thead>
                                    <tr className="border-b border-hairline text-[11px] font-medium text-slate-gray">
                                        <th className="px-4 py-2">
                                            {t("colWaiter")}
                                        </th>
                                        <th className="px-4 py-2 text-right">
                                            {t("colOrders")}
                                        </th>
                                        <th className="px-4 py-2 text-right">
                                            {t("colCash")}
                                        </th>
                                        <th className="px-4 py-2 text-right">
                                            {t("colDropped")}
                                        </th>
                                        <th className="px-4 py-2 text-right">
                                            {t("colStill")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {waiters.map(waiter => (
                                        <tr key={waiter.shiftSessionId}>
                                            <td className="px-4 py-2.5 font-medium">
                                                {waiter.waiterName}
                                            </td>
                                            <td className="px-4 py-2.5 text-right text-slate-gray">
                                                {waiter.ordersCreatedCount}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">
                                                {formatEtb(
                                                    Number(
                                                        waiter.cashCollected,
                                                    ),
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums">
                                                {formatEtb(
                                                    Number(waiter.cashDropped),
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    "px-4 py-2.5 text-right font-medium tabular-nums",
                                                    Number(
                                                        waiter.undroppedCash,
                                                    ) > 0
                                                        ? "text-destructive"
                                                        : "text-slate-gray",
                                                )}
                                            >
                                                {formatEtb(
                                                    Number(
                                                        waiter.undroppedCash,
                                                    ),
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <p className="text-[13px] text-slate-gray">
                        {t("waiterLinesHint")}
                    </p>
                )}
            </FlowStep>

            <FlowStep
                step={isCashier ? 2 : 4}
                title={t("flowStep4")}
                hint={t("flowStep4Hint")}
                state={step2State}
                stateLabel={
                    step2State === "done" ? t("flowDone") : t("flowNeedsAction")
                }
            >
                {displayBlockers.length > 0 ? (
                    <div className="space-y-3">
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            {(
                                [
                                    {
                                        key: "tables",
                                        title: t("leftoverTables"),
                                        items: tableBlockers,
                                        accent: "border-sky-500/25 bg-sky-500/5",
                                        empty: t("leftoverTablesEmpty"),
                                    },
                                    {
                                        key: "kitchen",
                                        title: t("leftoverKitchen"),
                                        items: kitchenBlockers,
                                        accent: "border-orange-500/25 bg-orange-500/5",
                                        empty: t("leftoverKitchenEmpty"),
                                    },
                                ] as const
                            ).map(col => (
                                <div
                                    key={col.key}
                                    className={cn(
                                        "overflow-hidden rounded-xl border",
                                        col.accent,
                                    )}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/80 px-3 py-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <p className="text-[12px] font-semibold text-foreground">
                                                {col.title}
                                            </p>
                                            <Badge
                                                variant={
                                                    col.items.length > 0
                                                        ? "warning"
                                                        : "outline"
                                                }
                                            >
                                                {col.items.length}
                                            </Badge>
                                        </div>
                                        {col.items.length > 0 && !isCashier ? (
                                            <button
                                                type="button"
                                                disabled={Boolean(bulkActing)}
                                                onClick={() =>
                                                    requestForceBulk(
                                                        col.key === "tables"
                                                            ? "tables"
                                                            : "kitchen",
                                                    )
                                                }
                                                className={cn(
                                                    "h-8 shrink-0 rounded-full px-3 text-[11px] font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                                                    col.key === "kitchen"
                                                        ? "bg-destructive text-white hover:bg-destructive/90"
                                                        : "bg-foreground text-background hover:bg-foreground/90",
                                                )}
                                            >
                                                {bulkActing ===
                                                (col.key === "tables"
                                                    ? "tables"
                                                    : "kitchen")
                                                    ? t("forceActing")
                                                    : col.key === "kitchen"
                                                      ? t("bulkCancelAll")
                                                      : t("bulkCloseAll")}
                                            </button>
                                        ) : null}
                                    </div>
                                    {col.items.length > 0 ? (
                                        <ul className="max-h-[22rem] divide-y divide-hairline overflow-y-auto">
                                            {col.items.map(blocker => {
                                                const isKitchen =
                                                    blocker.code ===
                                                    "OPEN_KITCHEN_TICKET";
                                                const primary = blockerPrimary(
                                                    blocker.message,
                                                );
                                                const canForce =
                                                    !isCashier &&
                                                    Boolean(blocker.entityId) &&
                                                    blocker.expectedVersion !=
                                                        null;
                                                const isActing =
                                                    actingEntityId ===
                                                        blocker.entityId &&
                                                    (forceClosingTable ||
                                                        forceClosingRoom ||
                                                        forceCancelling);
                                                return (
                                                    <li
                                                        key={`${blocker.code}-${blocker.entityId ?? blocker.message}`}
                                                        className="flex items-center gap-2 bg-card/80 px-3 py-2"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-[13px] font-semibold text-foreground">
                                                                {primary.title}
                                                            </p>
                                                            <p className="truncate text-[11px] text-slate-gray">
                                                                {primary.detail ||
                                                                    blockerTitle(
                                                                        blocker.code,
                                                                        t,
                                                                    )}
                                                            </p>
                                                        </div>
                                                        {canForce ? (
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    isActing ||
                                                                    Boolean(
                                                                        bulkActing,
                                                                    )
                                                                }
                                                                onClick={() =>
                                                                    void onForceResolve(
                                                                        blocker,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    "h-9 shrink-0 rounded-full px-3 text-[12px] font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                                                                    isKitchen
                                                                        ? "bg-destructive text-white hover:bg-destructive/90 active:scale-[0.98]"
                                                                        : "bg-foreground text-background hover:bg-foreground/90 active:scale-[0.98]",
                                                                )}
                                                            >
                                                                {isActing
                                                                    ? t(
                                                                          "forceActing",
                                                                      )
                                                                    : isKitchen
                                                                      ? t(
                                                                            "forceCancel",
                                                                        )
                                                                      : t(
                                                                            "forceClose",
                                                                        )}
                                                            </button>
                                                        ) : null}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    ) : (
                                        <p className="px-3 py-4 text-[12px] text-slate-gray">
                                            {col.empty}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>

                        {otherBlockers.length > 0 ? (
                            <div className="overflow-hidden rounded-xl border border-hairline">
                                <div className="flex items-center justify-between gap-2 border-b border-hairline px-3 py-2">
                                    <p className="text-[12px] font-semibold">
                                        {t("leftoverOther")}
                                    </p>
                                    <Badge variant="warning">
                                        {otherBlockers.length}
                                    </Badge>
                                </div>
                                <ul className="divide-y divide-hairline">
                                    {otherBlockers.map(blocker => {
                                        const isActing =
                                            actingEntityId ===
                                                blocker.entityId &&
                                            (forceClosingTable ||
                                                forceClosingRoom ||
                                                forceCancelling);
                                        return (
                                            <li
                                                key={`${blocker.code}-${blocker.entityId ?? blocker.message}`}
                                                className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-[12px] font-semibold">
                                                        {blockerTitle(
                                                            blocker.code,
                                                            t,
                                                        )}
                                                    </p>
                                                    <p className="text-[12px] text-slate-gray">
                                                        {blocker.message}
                                                    </p>
                                                </div>
                                                {!isCashier &&
                                                blocker.code ===
                                                    "UNDROPPED_WAITER_CASH" ? (
                                                    <Link
                                                        href="/manager/staff/active-shifts"
                                                        className="inline-flex h-8 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 px-3 text-[11px] font-semibold text-amber-900 dark:text-amber-200"
                                                    >
                                                        Active shifts
                                                    </Link>
                                                ) : isActing ? (
                                                    <span className="text-[11px] text-slate-gray">
                                                        {t("forceActing")}
                                                    </span>
                                                ) : null}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ) : null}
                    </div>
                ) : (
                    <p className="text-[13px] text-slate-gray">
                        {t("leftoverEmpty")}
                    </p>
                )}
            </FlowStep>

            {error ? (
                <p className="text-[12px] text-destructive">{error}</p>
            ) : null}
            {ok ? <p className="text-[12px] text-emerald-700">{ok}</p> : null}

            <Dialog
                open={Boolean(bulkConfirm)}
                onOpenChange={open => {
                    if (!open && !bulkActing) setBulkConfirm(null);
                }}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>
                            {bulkConfirm?.kind === "kitchen"
                                ? t("bulkCancelAllTitle")
                                : t("bulkCloseAllTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {bulkConfirm?.kind === "kitchen"
                                ? t("bulkCancelTicketsConfirm", {
                                      count: bulkConfirm?.count ?? 0,
                                  })
                                : t("bulkCloseTablesConfirm", {
                                      count: bulkConfirm?.count ?? 0,
                                  })}
                        </DialogDescription>
                    </DialogHeader>
                    <p className="mt-3 text-[12px] leading-snug text-slate-gray">
                        {bulkConfirm?.kind === "kitchen"
                            ? t("bulkCancelAllHint")
                            : t("bulkCloseAllHint")}
                    </p>
                    <DialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            disabled={Boolean(bulkActing)}
                            onClick={() => setBulkConfirm(null)}
                            className="h-10 rounded-full border border-hairline px-4 text-[13px] font-medium disabled:opacity-50"
                        >
                            {t("bulkDialogCancel")}
                        </button>
                        <button
                            type="button"
                            disabled={Boolean(bulkActing)}
                            onClick={() => void confirmForceBulk()}
                            className={cn(
                                "h-10 rounded-full px-4 text-[13px] font-semibold text-white shadow-sm disabled:opacity-50",
                                bulkConfirm?.kind === "kitchen"
                                    ? "bg-destructive hover:bg-destructive/90"
                                    : "bg-foreground text-background hover:bg-foreground/90",
                            )}
                        >
                            {bulkConfirm?.kind === "kitchen"
                                ? t("bulkCancelAll")
                                : t("bulkCloseAll")}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(forceError)}
                onOpenChange={open => {
                    if (!open) setForceError(null);
                }}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>
                            {forceError?.title ?? t("forceErrorGenericTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {forceError?.body ?? t("errorForceAction")}
                        </DialogDescription>
                    </DialogHeader>
                    {forceError?.hint ? (
                        <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[12px] leading-snug text-amber-950 dark:text-amber-100">
                            {forceError.hint}
                        </p>
                    ) : null}
                    <DialogFooter className="mt-5">
                        <button
                            type="button"
                            onClick={() => setForceError(null)}
                            className="h-10 w-full rounded-full bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 sm:w-auto"
                        >
                            {t("forceErrorDismiss")}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
