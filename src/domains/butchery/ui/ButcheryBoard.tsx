"use client";

import { Beef } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import { ButcheryCashHandoverPanel } from "@/domains/butchery/ui/ButcheryCashHandoverPanel";
import ButcherTicketPreview from "@/domains/butchery/ui/ButcherTicketPreview";
import { cn } from "@/lib/utils";
import { ButcheryHeaderBar } from "./board/ButcheryHeaderBar";
import { ButcheryHistorySection } from "./board/ButcheryHistoryPanels";
import {
    ButcheryCategoryPills,
    ButcheryMenuGrid,
    ButcheryOrderPanel,
} from "./board/ButcheryMenuAndCartPanel";
import { ButcheryTablesQueuePanel } from "./board/ButcheryTablesQueuePanel";
import { useButcheryBoard } from "./board/useButcheryBoard";

export default function ButcheryBoard() {
    const b = useButcheryBoard();

    return (
        <DashboardFrame>
            {b.loadingSettings ? (
                <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
                    <RestorchSpinner className="mr-2 size-4" />
                    {b.t("loadingWorkspace")}
                </div>
            ) : !b.enabled ? (
                <div className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center">
                    <Beef className="mx-auto size-8 text-muted-foreground/60 mb-2" />
                    <h3 className="text-sm font-semibold text-foreground">
                        {b.t("disabledTitle")}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {b.t("disabledBody")}
                    </p>
                </div>
            ) : (
                <div className="space-y-4 pb-8">
                    <ButcheryHeaderBar
                        t={b.t}
                        isApproveOnly={b.isApproveOnly}
                        canSell={b.canSell}
                        activeTab={b.activeTab}
                        onSelectTab={b.setActiveTab}
                        meatJobsCount={b.meatJobs.length}
                        searchQuery={b.searchQuery}
                        onChangeSearch={b.setSearchQuery}
                    />

                    {b.activeTab === "cash" ? (
                        <ButcheryCashHandoverPanel />
                    ) : b.activeTab === "tables" ? (
                        <ButcheryTablesQueuePanel
                            t={b.t}
                            meatJobs={b.meatJobs}
                            loadingMeatJobs={b.loadingMeatJobs}
                            issuingTicket={b.issuingTicket}
                            markingReady={b.markingReady}
                            markingCant={b.markingCant}
                            onOpenOrIssueTicket={b.openOrIssueTicket}
                            onMarkReady={b.handleMarkMeatReady}
                            onMarkCantFulfill={b.handleMarkMeatCantFulfill}
                        />
                    ) : (
                        <>
                            {b.canSell && (
                                <ButcheryCategoryPills
                                    t={b.t}
                                    categories={b.categories}
                                    selectedCategory={b.selectedCategory}
                                    onSelectCategory={b.setSelectedCategory}
                                />
                            )}

                            <div
                                className={cn(
                                    "grid grid-cols-1 gap-4 sm:gap-5 items-start",
                                    b.canSell && "lg:grid-cols-12",
                                )}
                            >
                                {b.canSell ? (
                                    <ButcheryMenuGrid
                                        t={b.t}
                                        filteredMenuItems={b.filteredMenuItems}
                                        cart={b.cart}
                                        busy={b.busy}
                                        portions={b.portions}
                                        total={b.total}
                                        panelRef={b.panelRef}
                                        onToggleItem={b.toggleItem}
                                    />
                                ) : null}

                                {b.canSell ? (
                                    <ButcheryOrderPanel
                                        t={b.t}
                                        panelRef={b.panelRef}
                                        activeTab={b.activeTab}
                                        channel={b.channel}
                                        cart={b.cart}
                                        busy={b.busy}
                                        creatingTakeaway={b.creatingTakeaway}
                                        creatingKitchen={b.creatingKitchen}
                                        paymentMethod={b.paymentMethod}
                                        onChangePaymentMethod={
                                            b.setPaymentMethod
                                        }
                                        transferCapture={b.transferCapture}
                                        onChangeTransferCapture={
                                            b.setTransferCapture
                                        }
                                        portions={b.portions}
                                        total={b.total}
                                        onChangeCart={b.changeCart}
                                        onChangeLine={b.changeLine}
                                        onSubmitTakeaway={
                                            b.handleCreateTakeaway
                                        }
                                        onSubmitKitchen={
                                            b.handleCreateKitchenOrder
                                        }
                                    />
                                ) : null}

                                <ButcheryHistorySection
                                    t={b.t}
                                    activeTab={b.activeTab}
                                    canSell={b.canSell}
                                    recentOpen={b.recentOpen}
                                    onToggleRecentOpen={() =>
                                        b.setRecentOpen(v => !v)
                                    }
                                    takeawaySales={b.takeawaySales}
                                    loadingTakeaway={b.loadingTakeaway}
                                    currentStaffId={b.staff?.id}
                                    approving={b.approving}
                                    rejecting={b.rejecting}
                                    onApprove={b.handleApprove}
                                    onReject={b.handleReject}
                                    kitchenOrders={b.kitchenOrders}
                                    kitchenTotalCount={b.kitchenTotalCount}
                                    loadingKitchen={b.loadingKitchen}
                                    issuingTicket={b.issuingTicket}
                                    kitchenPage={b.kitchenPage}
                                    kitchenCurrentPage={b.kitchenCurrentPage}
                                    kitchenTotalPages={b.kitchenTotalPages}
                                    onChangePage={b.setKitchenPage}
                                    onOpenOrIssueTicket={b.openOrIssueTicket}
                                />
                            </div>
                        </>
                    )}
                </div>
            )}

            <ButcherTicketPreview
                open={b.ticketModalOpen}
                tickets={b.ticketModalTickets}
                onClose={() => b.setTicketModalOpen(false)}
                onPrinted={b.handleTicketsPrinted}
            />
        </DashboardFrame>
    );
}
