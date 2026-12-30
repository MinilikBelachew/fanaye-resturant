"use client";

import { useTranslations } from "next-intl";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { DailyCloseBlockersStep } from "./daily-close/DailyCloseBlockersStep";
import { DailyCloseDialogs } from "./daily-close/DailyCloseDialogs";
import {
    CashierReconStep,
    ManagerSignOffStep,
    WaiterDropsStep,
} from "./daily-close/DailyCloseStepsPanels";
import { DailyCloseSummarySection } from "./daily-close/DailyCloseSummarySection";
import { useDailyClosePanel } from "./daily-close/useDailyClosePanel";

type DailyClosePanelProps = {
    mode?: "manager" | "cashier";
};

export default function DailyClosePanel({
    mode = "manager",
}: DailyClosePanelProps) {
    const t = useTranslations("managerDailyClose");
    const state = useDailyClosePanel(mode);

    if (state.isLoading && !state.preview) {
        return (
            <div className="flex justify-center py-12">
                <RestorchLoader size="md" label={t("loading")} />
            </div>
        );
    }

    if (!state.preview) {
        return (
            <div className="rounded-2xl border border-hairline bg-card p-4">
                <p className="text-[13px] text-slate-gray">{t("loadError")}</p>
                <p className="mt-1 text-[12px] text-slate-gray">
                    {t("loadErrorHint")}
                </p>
                <button
                    type="button"
                    onClick={() => void state.refetch()}
                    disabled={state.isFetching}
                    className="mt-3 inline-flex h-9 items-center rounded-full bg-foreground px-4 text-[12px] font-medium text-background disabled:opacity-50"
                >
                    {state.isFetching ? t("loading") : t("retryLoad")}
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <DailyCloseSummarySection
                isCashier={state.isCashier}
                today={state.today}
                yesterday={state.yesterday}
                selectedDate={state.selectedDate}
                onSelectDate={state.setSelectedDate}
                datePickerOpen={state.datePickerOpen}
                onToggleDatePicker={() =>
                    state.setDatePickerOpen(open => !open)
                }
                onCloseDatePicker={() => state.setDatePickerOpen(false)}
                businessDate={state.businessDate}
                isCustomDate={state.isCustomDate}
                status={state.status}
                isFetching={state.isFetching}
                closeId={state.closeId}
                creating={state.creating}
                refreshing={state.refreshing}
                onCreate={() => void state.onCreate()}
                onRefresh={() => void state.onRefresh()}
                preview={state.preview}
                openTables={state.openTables}
                undropped={state.undropped}
                pendingTransfer={state.pendingTransfer}
            />

            <p className="pt-1 text-[12px] font-semibold tracking-[0.06em] text-slate-gray uppercase">
                {t("flowTitle")}
            </p>

            {!state.isCashier ? (
                <CashierReconStep
                    recons={state.recons}
                    stepState={state.step1State}
                    reviewingReconId={state.reviewingReconId}
                    approvingRecon={state.approvingRecon}
                    flaggingRecon={state.flaggingRecon}
                    onApproveRecon={id => void state.onApproveRecon(id)}
                    onFlagRecon={id => void state.onFlagRecon(id)}
                />
            ) : null}

            {!state.isCashier ? (
                <ManagerSignOffStep
                    closeId={state.closeId}
                    status={state.status}
                    ready={state.ready}
                    approving={state.approving}
                    locking={state.locking}
                    stepState={state.step4State}
                    onApprove={() => void state.onApprove()}
                    onLock={() => void state.onLock()}
                />
            ) : null}

            <WaiterDropsStep
                isCashier={state.isCashier}
                waiters={state.waiters}
                stepState={state.step3State}
            />

            <DailyCloseBlockersStep
                isCashier={state.isCashier}
                stepState={state.step2State}
                displayBlockers={state.displayBlockers}
                inventoryWarnings={state.inventoryWarnings}
                tableBlockers={state.tableBlockers}
                kitchenBlockers={state.kitchenBlockers}
                otherBlockers={state.otherBlockers}
                actingEntityId={state.actingEntityId}
                isForcingEntity={state.isForcingEntity}
                bulkActing={state.bulkActing}
                onRequestForceBulk={state.requestForceBulk}
                onForceResolve={b => void state.onForceResolve(b)}
            />

            {state.error ? (
                <p className="text-[12px] text-destructive">{state.error}</p>
            ) : null}
            {state.ok ? (
                <p className="text-[12px] text-emerald-700">{state.ok}</p>
            ) : null}

            <DailyCloseDialogs
                bulkConfirm={state.bulkConfirm}
                bulkActing={state.bulkActing}
                onDismissBulkConfirm={() => state.setBulkConfirm(null)}
                onConfirmForceBulk={() => void state.confirmForceBulk()}
                forceError={state.forceError}
                onDismissForceError={() => state.setForceError(null)}
            />
        </div>
    );
}
