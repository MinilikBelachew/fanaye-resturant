"use client";

import { PurchaseHandoversPanel } from "@/domains/inventory/ui/flow/PurchaseHandoversPanel";
import { ReceiveHistoryView } from "@/domains/inventory/ui/flow/ReceiveHistoryView";
import { ReceiveStockSheet } from "@/domains/inventory/ui/flow/ReceiveStockSheet";
import { StoreStationQueuePanel } from "@/domains/inventory/ui/flow/StoreStationQueuePanel";
import {
    IncomingTransfersPanel,
    InventoryCategoriesPanel,
    InventoryCountsPanel,
    InventoryDriversPanel,
    InventoryIngredientsTab,
    InventoryLedgerTab,
    InventoryMaterialsPanel,
    InventoryProductionPanel,
    InventoryStockTab,
    InventoryUnitsPanel,
    InventoryVendorsPanel,
    InventoryWastePanel,
    InventoryYieldPanel,
    MySupplyRequestsPanel,
    OutgoingTransfersPanel,
    PendingSupplyPanel,
    RequestSupplyPanel,
    SendTransferPanel,
} from "./inventoryBoardLazyTabs";
import type { useInventoryBoard } from "./useInventoryBoard";

export function InventoryTabContent({
    board,
}: {
    board: ReturnType<typeof useInventoryBoard>;
}) {
    const { tab } = board;

    return (
        <>
            {tab === "stock" ? (
                <InventoryStockTab
                    isLoading={board.balances.isLoading}
                    rows={board.balances.data?.data ?? []}
                    showMoney={board.showMoney}
                    conversions={board.conversions}
                />
            ) : null}

            {tab === "ingredients" ? (
                <InventoryIngredientsTab
                    isLoading={board.ingredients.isLoading}
                    rows={board.ingredients.data?.data ?? []}
                    showMoney={board.showMoney}
                    canManageCatalog={board.canManageCatalog}
                    canCreateItem={board.canCreateItem}
                    canOperateCentral={board.canOperateCentral}
                    isNetwork={board.isNetwork}
                    stockTargetName={board.stockTargetName}
                    conversions={board.conversions}
                    unitOptions={board.unitOptions}
                    dbCategories={board.dbCategories}
                    addItemSheetOpen={board.addItemSheetOpen}
                    setAddItemSheetOpen={board.setAddItemSheetOpen}
                    ingForm={board.ingForm}
                    setIngForm={board.setIngForm}
                    creatingIsLoading={board.creatingIsLoading}
                    openingQty={board.openingQty}
                    openingValue={board.openingValue}
                    onCreateIngredient={board.onCreateIngredient}
                    onEdit={board.openEditIngredient}
                    onDelete={board.askDeleteIngredient}
                    setCategoryModalOpen={board.setCategoryModalOpen}
                />
            ) : null}

            {tab === "receive" && board.canReceiveStock ? (
                <>
                    <ReceiveHistoryView
                        locationId={board.locationId}
                        stockTargetName={board.stockTargetName}
                        onOpenReceiveSheet={() =>
                            board.setReceiveSheetOpen(true)
                        }
                        showMoney={board.showMoney}
                    />
                    <ReceiveStockSheet
                        showMoney={board.showMoney}
                        open={board.receiveSheetOpen}
                        onClose={() => board.setReceiveSheetOpen(false)}
                        locationId={board.locationId}
                        stockTargetName={board.stockTargetName}
                        onSuccess={() => {
                            /* Cache auto-invalidated via invalidatesTags: ["Inventory"] on the mutation */
                        }}
                    />
                </>
            ) : null}

            {tab === "handovers" && board.canReceiveStock ? (
                <PurchaseHandoversPanel
                    locationId={board.locationId}
                    stockTargetName={board.stockTargetName}
                />
            ) : null}

            {tab === "station-issue" &&
            board.canViewStationFlow &&
            board.stationInventoryEnabled ? (
                <StoreStationQueuePanel
                    locationId={board.locationId || undefined}
                    readOnly={!board.canReceiveStock}
                />
            ) : null}

            {tab === "waste" && board.canWasteStock ? (
                <InventoryWastePanel
                    wasteForm={board.wasteForm}
                    setWasteForm={board.setWasteForm}
                    ingredientOptions={board.ingredientOptions}
                    wasteTried={board.wasteTried}
                    selectedWaste={board.selectedWaste}
                    wasteQty={board.wasteQty}
                    wasteTotal={board.wasteTotal}
                    showMoney={board.showMoney}
                    wastingIsLoading={board.wastingIsLoading}
                    onWaste={board.onWaste}
                />
            ) : null}

            {tab === "yield" && board.canProduce ? (
                <InventoryYieldPanel
                    yieldForm={board.yieldForm}
                    setYieldForm={board.setYieldForm}
                    ingredientOptions={board.ingredientOptions}
                    yieldTried={board.yieldTried}
                    selectedYield={board.selectedYield}
                    yieldTrim={board.yieldTrim}
                    yieldPctPreview={board.yieldPctPreview}
                    yieldEpCostPreview={board.yieldEpCostPreview}
                    showMoney={board.showMoney}
                    yieldSheetOpen={board.yieldSheetOpen}
                    editingYieldId={board.editingYieldId}
                    yieldTestsLoading={board.yieldTestsLoading}
                    yieldTests={board.yieldTestsRes?.data ?? []}
                    yieldingIsLoading={board.yieldingIsLoading}
                    updatingYieldIsLoading={board.updatingYieldIsLoading}
                    onSubmitYield={board.onYieldTest}
                    onEditYield={board.beginEditYield}
                    onDeleteYield={board.askDeleteYield}
                    onOpenNewYield={board.openCreateYieldSheet}
                    onCloseYieldSheet={board.closeYieldSheet}
                />
            ) : null}

            {tab === "counts" && board.canCountStock ? (
                <InventoryCountsPanel
                    startingIsLoading={board.startingIsLoading}
                    onStartCount={board.onStartCount}
                    activeCountId={board.activeCountId}
                    setActiveCountId={board.setActiveCountId}
                    countsRows={board.counts.data?.data ?? []}
                    countDetailData={board.countDetail.data?.data}
                    countEdits={board.countEdits}
                    setCountEdits={board.setCountEdits}
                    countUnits={board.countUnits}
                    setCountUnits={board.setCountUnits}
                    savingLinesIsLoading={board.savingLinesIsLoading}
                    postingIsLoading={board.postingIsLoading}
                    deletingCountIsLoading={board.deletingCountIsLoading}
                    onSaveCountLines={board.onSaveCountLines}
                    onPostCount={board.onPostCount}
                    onDeleteCount={id => void board.onDeleteCount(id)}
                    isStationStore={
                        board.selectedLocation?.type === "STATION_STORE"
                    }
                    countScope={board.countScope}
                    setCountScope={board.setCountScope}
                    lookupControls={board.countIngredientPicker.controls}
                    ingredientOptions={board.countIngredientPicker.rows.map(
                        i => ({
                            id: i.id,
                            name: i.name,
                            unit: i.unit,
                        }),
                    )}
                    selectedIngredientIds={board.selectedCountIngredientIds}
                    setSelectedIngredientIds={
                        board.setSelectedCountIngredientIds
                    }
                />
            ) : null}

            {tab === "produce" && board.isNetwork && board.canProduce ? (
                <InventoryProductionPanel
                    locationId={
                        board.locationId ||
                        board.myBranchStore?.id ||
                        board.mainLocation?.id ||
                        ""
                    }
                    locationLabel={board.stockTargetName}
                />
            ) : null}
            {tab === "send" &&
            board.isNetwork &&
            board.canOperateCentral &&
            board.canTransfer ? (
                <SendTransferPanel />
            ) : null}
            {tab === "request" && board.isNetwork && board.canTransfer ? (
                <RequestSupplyPanel />
            ) : null}
            {tab === "pending-supply" &&
            board.isNetwork &&
            board.canOperateCentral &&
            board.canTransfer ? (
                <PendingSupplyPanel />
            ) : null}
            {tab === "my-requests" && board.isNetwork && board.canTransfer ? (
                <MySupplyRequestsPanel />
            ) : null}
            {tab === "incoming" && board.isNetwork && board.canTransfer ? (
                <IncomingTransfersPanel />
            ) : null}
            {tab === "outgoing" &&
            board.isNetwork &&
            board.canOperateCentral &&
            board.canTransfer ? (
                <OutgoingTransfersPanel />
            ) : null}

            {tab === "ledger" ? (
                <InventoryLedgerTab
                    isLoading={board.ledger.isLoading}
                    rows={board.ledger.data?.data ?? []}
                    showMoney={board.showMoney}
                    conversions={board.conversions}
                    inventoryBasePath={board.inventoryBasePath}
                    onOpenEntry={path => board.router.push(path as never)}
                    ledgerTypeLabel={board.ledgerTypeLabel}
                />
            ) : null}

            {tab === "materials" ? <InventoryMaterialsPanel /> : null}
            {tab === "categories" ? <InventoryCategoriesPanel /> : null}
            {tab === "units" ? <InventoryUnitsPanel /> : null}
            {tab === "vendors" && board.canManageVendors ? (
                <InventoryVendorsPanel />
            ) : null}
            {tab === "drivers" &&
            board.canOperateCentral &&
            board.canManageInventory ? (
                <InventoryDriversPanel />
            ) : null}
        </>
    );
}
