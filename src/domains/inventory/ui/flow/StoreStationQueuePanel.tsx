"use client";

import { Clock, Send, Warehouse, XCircle } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import EmptyState from "@/components/custom/molecules/EmptyState";
import UnderlineTabs from "@/components/custom/molecules/UnderlineTabs";
import DataTable from "@/components/custom/organisms/DataTable";
import { SendDirectStationSheet } from "./station-queue/SendDirectStationSheet";
import { StationRequestDrawer } from "./station-queue/StationRequestDrawer";
import { useStationQueueColumns } from "./station-queue/stationQueueColumns";
import { useStoreStationQueue } from "./station-queue/useStoreStationQueue";

export function StoreStationQueuePanel({
    locationId,
    readOnly = false,
}: {
    locationId?: string;
    /** View history/queue without send/reject/issue actions (e.g. F&B). */
    readOnly?: boolean;
}) {
    const state = useStoreStationQueue({ locationId, readOnly });
    const { t } = state;

    const { requestColumns, issueColumns, rejectedColumns } =
        useStationQueueColumns({
            conversions: state.conversions,
            readOnly,
            isSendingReq: state.isSendingReq,
            isRejectingReq: state.isRejectingReq,
            requestHasShortage: state.requestHasShortage,
            onOpenDetails: state.openRequestDetails,
            onSendRequest: reqId => void state.handleSendRequest(reqId),
        });

    if (state.isLoading) {
        return (
            <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                <RestorchSpinner className="size-6" />
            </div>
        );
    }

    if (!state.queue?.stationInventoryEnabled) {
        return (
            <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center">
                <Warehouse className="mx-auto size-8 text-slate-gray/60" />
                <p className="mt-2 text-[14px] font-semibold text-foreground">
                    {t("disabledTitle")}
                </p>
                <p className="mt-1 text-[12px] text-slate-gray">
                    {t("disabledDesc")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12px] text-slate-gray">
                    {readOnly
                        ? t("storeQueueViewOnlySubtitle")
                        : t("storeQueueSubtitle")}
                </p>
                {!readOnly ? (
                    <button
                        type="button"
                        onClick={() => state.setDirectOpen(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-[12px] font-semibold text-white hover:opacity-90"
                    >
                        <Send className="size-3.5" />
                        {t("sendDirectBtn")}
                    </button>
                ) : null}
            </div>

            <UnderlineTabs
                ariaLabel={t("storeQueueTitle")}
                tabs={state.viewTabs}
                value={state.view}
                onChange={state.syncView}
                barClassName="mx-0 px-0 sm:mx-0 sm:px-0"
            />

            {state.view === "requests" ? (
                <DataTable
                    columns={requestColumns}
                    data={state.pendingRequests}
                    rowKey={row => row.id}
                    serverSide
                    showColumnToggle={false}
                    searchPlaceholder={null}
                    empty={
                        <EmptyState
                            compact
                            icon={Clock}
                            title={t("noStationAsks")}
                            description={t("storeQueueSubtitle")}
                        />
                    }
                    onRowClick={row => state.openRequestDetails(row.id)}
                    rowClassName={row =>
                        state.requestHasShortage(row)
                            ? "bg-rose-500/[0.03]"
                            : undefined
                    }
                />
            ) : null}

            <StationRequestDrawer
                request={state.expandedReq}
                backStoreBalances={state.backStoreBalances}
                conversions={state.conversions}
                readOnly={readOnly}
                rejectingReqId={state.rejectingReqId}
                rejectReqReason={state.rejectReqReason}
                onChangeRejectReason={state.setRejectReqReason}
                onStartReject={id => {
                    state.setRejectingReqId(id);
                    state.setRejectReqReason("");
                }}
                onCancelReject={() => {
                    state.setRejectingReqId(null);
                    state.setRejectReqReason("");
                }}
                onConfirmReject={id => void state.handleRejectRequest(id)}
                onSendRequest={id => void state.handleSendRequest(id)}
                isSendingReq={state.isSendingReq}
                isRejectingReq={state.isRejectingReq}
                hasShortage={
                    state.expandedReq
                        ? state.requestHasShortage(state.expandedReq)
                        : false
                }
                onClose={state.closeRequestDetails}
            />

            {state.view === "issues" ? (
                <DataTable
                    columns={issueColumns}
                    data={state.sentTransfers}
                    rowKey={row => row.id}
                    serverSide
                    showColumnToggle={false}
                    searchPlaceholder={null}
                    empty={
                        <EmptyState
                            compact
                            icon={Send}
                            title={t("noHistory")}
                            description={t("storeQueueSubtitle")}
                        />
                    }
                />
            ) : null}

            {state.view === "rejected" ? (
                <DataTable
                    columns={rejectedColumns}
                    data={state.rejectedRequests}
                    rowKey={row => row.id}
                    serverSide
                    showColumnToggle={false}
                    searchPlaceholder={null}
                    empty={
                        <EmptyState
                            compact
                            icon={XCircle}
                            title={t("rejectedRequestsTitle")}
                            description={t("noPendingRequests")}
                        />
                    }
                />
            ) : null}

            <SendDirectStationSheet
                open={state.directOpen}
                onClose={() => state.setDirectOpen(false)}
                onSubmit={state.handleSendDirect}
                targetLocationId={state.targetLocationId}
                onChangeTargetLocationId={state.setTargetLocationId}
                stationStores={state.stationStores}
                controls={state.controls}
                directLines={state.directLines}
                setDirectLines={state.setDirectLines}
                ingredients={state.ingredients}
                backStoreBalances={state.backStoreBalances}
                directRequestedByIng={state.directRequestedByIng}
                conversions={state.conversions}
                onChangeDirectIng={state.handleDirectIngChange}
                directNote={state.directNote}
                onChangeDirectNote={state.setDirectNote}
                isSendingDirect={state.isSendingDirect}
                hasDirectStockShortage={state.hasDirectStockShortage}
            />
        </div>
    );
}
