"use client";

import type { Tab } from "./inventoryBoardTypes";
import { useInventoryBoardActions } from "./useInventoryBoardActions";
import { useInventoryBoardQueries } from "./useInventoryBoardQueries";

export function useInventoryBoard(initialTab?: Tab) {
    const queries = useInventoryBoardQueries(initialTab);
    const actions = useInventoryBoardActions({
        locationId: queries.locationId,
        branchStores: queries.branchStores,
        canEditOpeningStock: queries.canEditOpeningStock,
        activeCountId: queries.activeCountId,
        setActiveCountId: queries.setActiveCountId,
        countScope: queries.countScope,
        selectedCountIngredientIds: queries.selectedCountIngredientIds,
        countDetailData: queries.countDetail.data?.data,
        ingredientOptions: queries.ingredientOptions,
        selectStockLocation: queries.selectStockLocation,
    });

    return {
        ...queries,
        ...actions,
    };
}
