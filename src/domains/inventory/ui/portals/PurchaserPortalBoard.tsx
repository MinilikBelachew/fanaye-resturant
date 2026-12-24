"use client";

import { Boxes, Plus, RefreshCw, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { NewBuySideSheet, ReceiptLightbox } from "./purchaser/NewBuySideSheet";
import { PurchaserCatalogTab } from "./purchaser/PurchaserCatalogTab";
import { PurchaserHandoversTab } from "./purchaser/PurchaserHandoversTab";
import { usePurchaserPortal } from "./purchaser/usePurchaserPortal";

export default function PurchaserPortalBoard() {
    const portal = usePurchaserPortal();
    const { t } = portal;

    return (
        <div className="space-y-3 sm:space-y-5">
            {portal.confirmDialog}
            {/* Hero Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-3 shadow-2xs sm:gap-4 sm:p-5">
                <div className="min-w-0 space-y-0.5 sm:space-y-1">
                    <h1 className="text-[16px] font-bold tracking-tight text-foreground sm:text-[20px]">
                        {t("pageTitle")}
                    </h1>
                    <p className="hidden text-[13px] text-slate-gray sm:block">
                        {t("pageSubtitle")}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            portal.refetch();
                            portal.refetchIngredients();
                        }}
                        disabled={portal.isFetching}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-secondary sm:h-10 sm:px-3.5 sm:text-[13px]"
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                portal.isFetching && "animate-spin",
                            )}
                        />
                        <span className="hidden sm:inline">{t("refresh")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => portal.openNewBuySheet()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-[12px] font-semibold text-white shadow-xs hover:bg-primary/90 sm:h-10 sm:gap-2 sm:px-4 sm:text-[13px]"
                    >
                        <Plus className="size-4" />
                        {t("newBuy")}
                    </button>
                </div>
            </div>

            {/* Top View Tabs: My Purchases vs Already-Created Catalog Items */}
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto border-b border-hairline pb-3 sm:gap-2">
                <button
                    type="button"
                    onClick={() => portal.setMainTab("purchases")}
                    className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors",
                        portal.mainTab === "purchases"
                            ? "border-foreground bg-foreground text-background font-semibold"
                            : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <ShoppingBag className="size-3.5" />
                    <span>{t("tabPurchases")}</span>
                    {portal.pendingCount > 0 ? (
                        <span
                            className={cn(
                                "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                                portal.mainTab === "purchases"
                                    ? "bg-background/20 text-background"
                                    : "bg-amber-500/20 text-amber-700 dark:text-amber-300",
                            )}
                        >
                            {portal.pendingCount}
                        </span>
                    ) : null}
                </button>
                <button
                    type="button"
                    onClick={() => portal.setMainTab("catalog")}
                    className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors",
                        portal.mainTab === "catalog"
                            ? "border-foreground bg-foreground text-background font-semibold"
                            : "border-hairline bg-card text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <Boxes className="size-3.5" />
                    <span>{t("tabCatalog")}</span>
                    <span
                        className={cn(
                            "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                            portal.mainTab === "catalog"
                                ? "bg-background/20 text-background"
                                : "bg-secondary text-slate-gray",
                        )}
                    >
                        {portal.ingredientsRes?.meta.total ?? 0}
                    </span>
                </button>
            </div>

            {portal.mainTab === "purchases" ? (
                <PurchaserHandoversTab
                    pendingCount={portal.pendingCount}
                    acceptedCount={portal.acceptedCount}
                    rejectedCount={portal.rejectedCount}
                    filterPills={portal.filterPills}
                    statusFilter={portal.statusFilter}
                    onChangeStatusFilter={portal.setStatusFilter}
                    searchQuery={portal.searchQuery}
                    onChangeSearchQuery={portal.setSearchQuery}
                    isLoading={portal.isLoading}
                    handovers={portal.handovers}
                    isCancelling={portal.isCancelling}
                    onCancelPurchase={id =>
                        void portal.handleCancelPurchase(id)
                    }
                    onPreviewReceipt={url => portal.setPreviewReceiptUrl(url)}
                />
            ) : (
                <PurchaserCatalogTab
                    catalogSearch={portal.catalogSearch}
                    onChangeCatalogSearch={portal.setCatalogSearch}
                    catalogCategoryId={portal.catalogCategoryId}
                    onChangeCatalogCategoryId={portal.setCatalogCategoryId}
                    categories={portal.categories}
                    catalogPage={portal.catalogPage}
                    totalPages={portal.ingredientsRes?.meta.totalPages ?? 1}
                    setCatalogPage={portal.setCatalogPage}
                    ingredientsLoading={portal.ingredientsLoading}
                    filteredCatalogItems={portal.filteredCatalogItems}
                    onBuyItem={item => portal.openNewBuySheet(item)}
                />
            )}

            <NewBuySideSheet
                open={portal.sheetOpen}
                onClose={() => portal.setSheetOpen(false)}
                onSubmit={portal.handleSubmitHandover}
                locations={portal.locations}
                selectedLocationId={portal.selectedLocationId}
                onSelectLocationId={portal.setSelectedLocationId}
                vendorFormOpen={portal.vendorFormOpen}
                onToggleVendorForm={() =>
                    portal.setVendorFormOpen(prev => !prev)
                }
                vendorForm={portal.vendorForm}
                setVendorForm={portal.setVendorForm}
                isCreatingVendor={portal.isCreatingVendor}
                onCreateVendor={portal.handleCreateVendor}
                vendorControls={portal.vendorLookup.controls}
                vendorId={portal.vendorId}
                activeVendors={portal.activeVendors}
                onChooseVendor={v => {
                    portal.vendorLookup.choose(v);
                    portal.setVendorId(v === "__none__" ? "" : v);
                }}
                ingredientControls={portal.controls}
                ingredients={portal.ingredients}
                lines={portal.lines}
                setLines={portal.setLines}
                onUpdateLine={portal.updateLine}
                onIngredientChange={portal.handleIngredientChange}
                triedSubmit={portal.triedSubmit}
                validLinesCount={portal.validLines.length}
                invoiceRef={portal.invoiceRef}
                onChangeInvoiceRef={portal.setInvoiceRef}
                note={portal.note}
                onChangeNote={portal.setNote}
                receiptInputId={portal.receiptInputId}
                receiptInputRef={portal.receiptInputRef}
                receiptUrl={portal.receiptUrl}
                onClearReceiptUrl={() => portal.setReceiptUrl("")}
                onReceiptFile={portal.handleReceiptFile}
                onPreviewReceipt={portal.setPreviewReceiptUrl}
                isUploadingReceipt={portal.isUploadingReceipt}
                totalEstimated={portal.totalEstimated}
                isSubmitting={portal.isSubmitting}
            />

            <ReceiptLightbox
                url={portal.previewReceiptUrl}
                onClose={() => portal.setPreviewReceiptUrl(null)}
            />
        </div>
    );
}
