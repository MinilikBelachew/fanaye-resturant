"use client";

import dynamic from "next/dynamic";

export const InventoryStockTab = dynamic(() => import("../InventoryStockTab"), {
    ssr: false,
});
export const InventoryLedgerTab = dynamic(
    () => import("../InventoryLedgerTab"),
    { ssr: false },
);
export const InventoryProductionPanel = dynamic(
    () => import("../../flow/InventoryProductionPanel"),
    { ssr: false },
);
export const InventoryMaterialsPanel = dynamic(
    () => import("../../materials/InventoryMaterialsPanel"),
    { ssr: false },
);
export const InventoryCategoriesPanel = dynamic(
    () =>
        import("../../materials/InventoryCategoriesPanel").then(m => ({
            default: m.InventoryCategoriesPanel,
        })),
    { ssr: false },
);
export const InventoryUnitsPanel = dynamic(
    () =>
        import("../../materials/InventoryUnitsPanel").then(m => ({
            default: m.InventoryUnitsPanel,
        })),
    { ssr: false },
);
export const InventoryVendorsPanel = dynamic(
    () =>
        import("../../materials/InventoryVendorsPanel").then(m => ({
            default: m.InventoryVendorsPanel,
        })),
    { ssr: false },
);
export const InventoryDriversPanel = dynamic(
    () =>
        import("../../materials/InventoryDriversPanel").then(m => ({
            default: m.InventoryDriversPanel,
        })),
    { ssr: false },
);
export const SendTransferPanel = dynamic(
    () =>
        import("../../flow/InventoryTransferPanels").then(m => ({
            default: m.SendTransferPanel,
        })),
    { ssr: false },
);
export const IncomingTransfersPanel = dynamic(
    () =>
        import("../../flow/InventoryTransferPanels").then(m => ({
            default: m.IncomingTransfersPanel,
        })),
    { ssr: false },
);
export const OutgoingTransfersPanel = dynamic(
    () =>
        import("../../flow/InventoryTransferPanels").then(m => ({
            default: m.OutgoingTransfersPanel,
        })),
    { ssr: false },
);
export const RequestSupplyPanel = dynamic(
    () =>
        import("../../flow/InventorySupplyPanels").then(m => ({
            default: m.RequestSupplyPanel,
        })),
    { ssr: false },
);
export const PendingSupplyPanel = dynamic(
    () =>
        import("../../flow/InventorySupplyPanels").then(m => ({
            default: m.PendingSupplyPanel,
        })),
    { ssr: false },
);
export const MySupplyRequestsPanel = dynamic(
    () =>
        import("../../flow/InventorySupplyPanels").then(m => ({
            default: m.MySupplyRequestsPanel,
        })),
    { ssr: false },
);
export const InventoryIngredientsTab = dynamic(
    () => import("../InventoryIngredientsTab"),
    { ssr: false },
);
export const InventoryWastePanel = dynamic(
    () => import("../InventoryWastePanel"),
    { ssr: false },
);
export const InventoryYieldPanel = dynamic(
    () => import("../InventoryYieldPanel"),
    { ssr: false },
);
export const InventoryCountsPanel = dynamic(
    () => import("../InventoryCountsPanel"),
    { ssr: false },
);
