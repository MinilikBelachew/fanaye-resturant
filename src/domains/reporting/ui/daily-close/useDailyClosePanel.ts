"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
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
import type { DailyCloseBlocker } from "@/domains/reporting/domain/dailyCloseApi";
import { toast } from "@/lib/toast";
import {
    blockerPrimary,
    localYmd,
    parseForceActionError,
    shiftYmd,
    type BulkConfirmState,
    type ForceErrorInfo,
    type ForceErrorModalState,
} from "./dailyCloseHelpers";

export function useDailyClosePanel(mode: "manager" | "cashier") {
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
    const [bulkConfirm, setBulkConfirm] = useState<BulkConfirmState | null>(
        null,
    );
    const [forceError, setForceError] = useState<ForceErrorModalState | null>(
        null,
    );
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

    const isInventoryWarningCode = (code: string) =>
        code === "NEGATIVE_INVENTORY_BALANCE" ||
        code === "PENDING_STATION_TRANSFER";
    const inventoryWarnings = blockers.filter(b =>
        isInventoryWarningCode(b.code),
    );
    const displayBlockers = blockers.filter(
        b =>
            b.code !== "CASHIER_RECONCILIATION_FLAGGED" &&
            b.code !== "CASHIER_RECONCILIATION_MISSING" &&
            !isInventoryWarningCode(b.code),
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

    const undropped = Number(preview?.summary.undroppedWaiterCash ?? 0);
    const pendingTransfer = Number(preview?.summary.pendingTransferAmount ?? 0);
    const openTables = preview?.openTableCount ?? 0;

    const step1State: "done" | "action" =
        recons.length === 0
            ? "done"
            : recons.some(r => r.status === "FLAGGED")
              ? "action"
              : "action";
    const step2State: "done" | "action" =
        displayBlockers.length === 0 ? "done" : "action";
    const step3State: "done" | "action" = undropped > 0 ? "action" : "done";
    const step4State: "done" | "action" | "ready" =
        status === "LOCKED"
            ? "done"
            : status === "APPROVED"
              ? "ready"
              : ready
                ? "ready"
                : "action";

    return {
        t,
        isCashier,
        today,
        yesterday,
        selectedDate,
        setSelectedDate,
        datePickerOpen,
        setDatePickerOpen,
        businessDate,
        isCustomDate,
        isLoading,
        isFetching,
        refetch,
        preview,
        closeId,
        status,
        ready,
        waiters,
        recons,
        displayBlockers,
        inventoryWarnings,
        tableBlockers,
        kitchenBlockers,
        otherBlockers,
        undropped,
        pendingTransfer,
        openTables,
        step1State,
        step2State,
        step3State,
        step4State,
        creating,
        refreshing,
        approving,
        locking,
        approvingRecon,
        flaggingRecon,
        reviewingReconId,
        actingEntityId,
        isForcingEntity:
            forceClosingTable || forceClosingRoom || forceCancelling,
        bulkActing,
        bulkConfirm,
        setBulkConfirm,
        forceError,
        setForceError,
        error,
        ok,
        onApproveRecon,
        onFlagRecon,
        onCreate,
        onRefresh,
        onApprove,
        onLock,
        onForceResolve,
        requestForceBulk,
        confirmForceBulk,
    };
}
