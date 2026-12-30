"use client";

import { InventoryBannersAndFallbacks } from "./inventory-board/InventoryBannersAndFallbacks";
import { InventoryBoardModals } from "./inventory-board/InventoryBoardModals";
import { InventoryTabContent } from "./inventory-board/InventoryTabContent";
import {
    InventoryBoardPager,
    InventoryToolbarAndFilters,
} from "./inventory-board/InventoryToolbarAndFilters";
import type { Tab } from "./inventory-board/inventoryBoardTypes";
import { LocationSwitcherBar } from "./inventory-board/LocationSwitcherBar";
import { useInventoryBoard } from "./inventory-board/useInventoryBoard";

export default function InventoryBoard({
    initialTab,
}: { initialTab?: Tab } = {}) {
    const board = useInventoryBoard(initialTab);

    return (
        <div className="space-y-4">
            <LocationSwitcherBar
                network={board.network}
                locations={board.locations}
                locationId={board.locationId}
                isBranchScoped={board.isBranchScoped}
                singleLocation={board.singleLocation}
                canManageLocations={board.canManageLocations}
                canOperateCentral={board.canOperateCentral}
                isNetwork={board.isNetwork}
                enablingMainIsLoading={board.enablingMainIsLoading}
                disablingMainIsLoading={board.disablingMainIsLoading}
                onSelectLocation={board.selectStockLocation}
                onEditLocation={board.openEditLocation}
                onEnableMainWarehouse={() => void board.onEnableMainWarehouse()}
                onDisableMainWarehouse={board.onDisableMainWarehouse}
            />

            <InventoryBannersAndFallbacks
                routeCategory={board.routeCategory}
                isNetwork={board.isNetwork}
                inventoryBasePath={board.inventoryBasePath}
                canEnableMain={board.canEnableMain}
                enablingMainIsLoading={board.enablingMainIsLoading}
                canReceiveStock={board.canReceiveStock}
                pendingHandoversCount={board.pendingHandoversCount}
                tab={board.tab}
                pathname={board.pathname}
                handoverBanner={board.handoverBanner}
                stationInventoryEnabled={board.stationInventoryEnabled}
                pendingStationRequestsCount={board.pendingStationRequestsCount}
                stationBanner={board.stationBanner}
                onNavigate={href => board.router.push(href)}
                onGoToTab={board.goToTab}
                onEnableMainWarehouse={() => void board.onEnableMainWarehouse()}
            />

            <InventoryToolbarAndFilters
                routeCategory={board.routeCategory}
                isNetwork={board.isNetwork}
                tab={board.tab}
                currentCategoryTabs={board.currentCategoryTabs}
                getTabBadge={board.getTabBadge}
                goToTab={board.goToTab}
                q={board.q}
                setQ={board.setQ}
                resetPageOnSearch={board.resetPageOnSearch}
                ledgerType={board.ledgerType}
                setLedgerType={board.setLedgerType}
                setPage={board.setPage}
                ledgerFilterLabel={board.ledgerFilterLabel}
                selectedLocation={board.selectedLocation}
                itemScope={board.itemScope}
                setItemScope={board.setItemScope}
                selectedCategoryId={board.selectedCategoryId}
                setSelectedCategoryId={board.setSelectedCategoryId}
                dbCategories={board.dbCategories}
                canManageVendors={board.canManageVendors}
                canOperateCentral={board.canOperateCentral}
                canManageInventory={board.canManageInventory}
                canCreateItem={board.canCreateItem}
                lowStockOnly={board.lowStockOnly}
                setLowStockOnly={board.setLowStockOnly}
                negativeOnly={board.negativeOnly}
                setNegativeOnly={board.setNegativeOnly}
                negativeCount={board.negativeCount}
                onOpenAddItemSheet={() => board.setAddItemSheetOpen(true)}
            />

            <InventoryTabContent board={board} />

            <InventoryBoardPager
                meta={board.meta}
                tab={board.tab}
                page={board.page}
                ledgerIsFetching={board.ledger.isFetching}
                ledgerLastRowId={board.ledger.currentData?.data.at(-1)?.id}
                ledgerScope={board.ledgerScope}
                setLedgerAnchor={board.setLedgerAnchor}
                setPage={board.setPage}
            />

            <InventoryBoardModals
                editingLocation={board.editingLocation}
                setEditingLocation={board.setEditingLocation}
                editName={board.editName}
                setEditName={board.setEditName}
                editCode={board.editCode}
                setEditCode={board.setEditCode}
                onSaveLocationEdit={e => void board.onSaveLocationEdit(e)}
                updatingLocationIsLoading={board.updatingLocationIsLoading}
                canOperateCentral={board.canOperateCentral}
                disablingMainIsLoading={board.disablingMainIsLoading}
                onDisableMainWarehouse={board.onDisableMainWarehouse}
                editingIngredient={board.editingIngredient}
                setEditingIngredient={board.setEditingIngredient}
                editIngForm={board.editIngForm}
                setEditIngForm={board.setEditIngForm}
                onSaveIngredientEdit={e => void board.onSaveIngredientEdit(e)}
                updatingIngredientIsLoading={board.updatingIngredientIsLoading}
                unitOptions={board.unitOptions}
                dbCategories={board.dbCategories}
                showMoney={board.showMoney}
                canEditOpeningStock={board.canEditOpeningStock}
                stockTargetName={board.stockTargetName}
                confirmDialog={board.confirmDialog}
                setConfirmDialog={board.setConfirmDialog}
                confirmBusy={board.confirmBusy}
                deletingIngredientIsLoading={board.deletingIngredientIsLoading}
                deletingYieldIsLoading={board.deletingYieldIsLoading}
                yieldingIsLoading={board.yieldingIsLoading}
                updatingYieldIsLoading={board.updatingYieldIsLoading}
                onRunConfirm={() => void board.runConfirm()}
                categoryModalOpen={board.categoryModalOpen}
                setCategoryModalOpen={board.setCategoryModalOpen}
                onSelectCategoryFromModal={categoryId =>
                    board.setIngForm(s => ({ ...s, categoryId }))
                }
                unitModalOpen={board.unitModalOpen}
                setUnitModalOpen={board.setUnitModalOpen}
                vendorModalOpen={board.vendorModalOpen}
                setVendorModalOpen={board.setVendorModalOpen}
                driverModalOpen={board.driverModalOpen}
                setDriverModalOpen={board.setDriverModalOpen}
                showDisableWarehouseModal={board.showDisableWarehouseModal}
                setShowDisableWarehouseModal={
                    board.setShowDisableWarehouseModal
                }
                onExecuteDisableMainWarehouse={() =>
                    void board.executeDisableMainWarehouse()
                }
            />
        </div>
    );
}
