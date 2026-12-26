"use client";

import { Info } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { GuestMenuCatalog } from "./guest-menu/GuestMenuCatalog";
import { GuestMenuHeaderAndStatus } from "./guest-menu/GuestMenuHeaderAndStatus";
import {
    GuestCartDrawerModal,
    GuestItemModifierModal,
} from "./guest-menu/GuestMenuOrderModals";
import {
    GuestFeedbackModal,
    GuestServiceBellModal,
    GuestWifiModal,
} from "./guest-menu/GuestServiceModals";
import { useGuestTableOrdering } from "./guest-menu/useGuestTableOrdering";

export default function GuestTableOrderingView({
    slug,
    tableId,
}: {
    slug: string;
    tableId: string;
}) {
    const g = useGuestTableOrdering(slug, tableId);

    if (g.isLoading) {
        return (
            <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-white">
                <div className="relative flex size-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-500">
                    <RestorchSpinner className="size-8 " />
                </div>
                <h2 className="text-base font-bold">
                    {g.t("connectingTitle")}
                </h2>
                <p className="text-xs text-slate-400">
                    {g.t("connectingDesc")}
                </p>
            </div>
        );
    }

    if (g.error || !g.data) {
        return (
            <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center text-slate-800 dark:bg-slate-950 dark:text-slate-100">
                <div className="flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                    <Info className="size-6" />
                </div>
                <div>
                    <h1 className="text-xl font-bold">
                        {g.t("tableNotFoundTitle")}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 max-w-sm dark:text-slate-400">
                        {g.t("tableNotFoundDesc")}
                    </p>
                </div>
                <Button
                    onClick={() => void g.refetch()}
                    variant="outline"
                    className="text-xs"
                >
                    {g.t("tryAgainBtn")}
                </Button>
            </div>
        );
    }

    return (
        <div className="min-h-svh bg-slate-100/70 pb-32 text-slate-900 selection:bg-amber-500/30 dark:bg-slate-950 dark:text-slate-100">
            <div className="mx-auto w-full max-w-4xl lg:max-w-5xl sm:px-4 sm:pt-4 md:pt-6">
                <GuestMenuHeaderAndStatus
                    tenant={g.tenant}
                    table={g.table}
                    config={g.config}
                    activeSession={g.activeSession}
                    search={g.search}
                    onChangeSearch={g.setSearch}
                    dietaryTags={g.dietaryTags}
                    selectedDiet={g.selectedDiet}
                    onSelectDiet={g.setSelectedDiet}
                    featured={g.featured}
                    onOpenFeedback={g.openFeedback}
                    onOpenWifi={() => g.setWifiModalOpen(true)}
                    onOpenService={() => g.setServiceModalOpen(true)}
                    onItemClick={g.handleItemClick}
                />

                <GuestMenuCatalog
                    itemsCount={g.items.length}
                    categories={g.categories}
                    activeCategory={g.activeCategory}
                    onSelectCategory={g.setActiveCategory}
                    filteredItems={g.filteredItems}
                    groupedSections={g.groupedSections}
                    allowGuestOrders={g.config?.allowGuestOrders}
                    onItemClick={g.handleItemClick}
                    onOpenFeedback={g.openFeedback}
                    cartCount={g.cartItemCount}
                    cartTotal={g.cartTotal}
                    onOpenCart={() => g.setCartOpen(true)}
                />
            </div>

            <GuestItemModifierModal
                item={g.customizingItem}
                selectedOptionIds={g.selectedOptionIds}
                onToggleOption={g.toggleModifierOption}
                comment={g.customizingComment}
                onChangeComment={g.setCustomizingComment}
                quantity={g.customizingQuantity}
                onChangeQuantity={g.setCustomizingQuantity}
                currentPrice={g.currentCustomizingPrice}
                onClose={() => g.setCustomizingItem(null)}
                onAddToCart={g.addToCart}
            />

            <GuestCartDrawerModal
                open={g.cartOpen}
                tableDisplayName={g.table?.displayName}
                cart={g.cart}
                cartTotal={g.cartTotal}
                customerCount={g.customerCount}
                onChangeCustomerCount={g.setCustomerCount}
                orderNotes={g.orderNotes}
                onChangeOrderNotes={g.setOrderNotes}
                isSubmittingOrder={g.isSubmittingOrder}
                onRemoveLine={g.removeFromCart}
                onSendOrder={g.handleSendOrder}
                onClose={() => g.setCartOpen(false)}
            />

            <GuestServiceBellModal
                open={g.serviceModalOpen}
                isSubmittingService={g.isSubmittingService}
                onServiceCall={g.handleServiceCall}
                onClose={() => g.setServiceModalOpen(false)}
            />

            <GuestWifiModal
                open={g.wifiModalOpen}
                config={g.config}
                onClose={() => g.setWifiModalOpen(false)}
            />

            <GuestFeedbackModal
                open={g.feedbackModalOpen}
                tableDisplayName={g.table?.displayName}
                tableLocationName={g.table?.locationName}
                feedbackSubmitted={g.feedbackSubmitted}
                feedbackRating={g.feedbackRating}
                onChangeRating={g.setFeedbackRating}
                feedbackName={g.feedbackName}
                onChangeName={g.setFeedbackName}
                feedbackComment={g.feedbackComment}
                onChangeComment={g.setFeedbackComment}
                isSubmittingFeedback={g.isSubmittingFeedback}
                onSubmitFeedback={g.handleSubmitFeedback}
                onClose={() => g.setFeedbackModalOpen(false)}
            />
        </div>
    );
}
